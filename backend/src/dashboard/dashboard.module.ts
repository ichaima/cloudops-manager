import { ApiBearerAuth } from '@nestjs/swagger';
import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';
import { In, MoreThan, Not, Repository } from 'typeorm';
import { Alert, AlertStatus, Application, AppStatus, Metric, Project, Server, ServerStatus } from '../entities';

class DashboardQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() projectId?: number;
}

const countBy = <T>(list: T[], key: (item: T) => string) =>
  list.reduce<Record<string, number>>((acc, item) => ({ ...acc, [key(item)]: (acc[key(item)] ?? 0) + 1 }), {});
const average = (values: number[]) => (values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : 0);

@Injectable()
class DashboardService {
  constructor(
    @InjectRepository(Project) private projects: Repository<Project>,
    @InjectRepository(Server) private servers: Repository<Server>,
    @InjectRepository(Application) private apps: Repository<Application>,
    @InjectRepository(Alert) private alerts: Repository<Alert>,
    @InjectRepository(Metric) private metrics: Repository<Metric>,
  ) {}

  async summary(projectId?: number) {
    const servers = await this.servers.findBy(projectId ? { projectId } : {});
    const ids = servers.map((s) => s.id);
    const apps = await this.apps.findBy({ serverId: In(ids) });
    const active = await this.alerts.find({
      where: { status: Not(AlertStatus.RESOLVED), rule: { serverId: In(ids) } },
      relations: { rule: true }, withDeleted: true, order: { createdAt: 'DESC' },
    });
    const metrics = await this.metrics.find({
      where: { serverId: In(ids), timestamp: MoreThan(new Date(Date.now() - 10 * 60_000)) },
      order: { timestamp: 'ASC' },
    });
    // Le simulateur donne le même horodatage à tous les serveurs : on groupe dessus.
    const ticks = new Map<string, Metric[]>();
    for (const m of metrics) {
      const key = m.timestamp.toISOString();
      ticks.set(key, [...(ticks.get(key) ?? []), m]);
    }
    const history = [...ticks].map(([timestamp, list]) => ({
      timestamp,
      cpuUsage: average(list.filter((m) => m.isUp).map((m) => m.cpuUsage)),
      ramUsage: average(list.filter((m) => m.isUp).map((m) => m.ramUsage)),
    }));
    return {
      counters: {
        projects: projectId ? 1 : await this.projects.count(),
        servers: servers.length,
        serversRunning: servers.filter((s) => s.status === ServerStatus.RUNNING).length,
        applications: apps.length,
        applicationsInError: apps.filter((a) => a.status === AppStatus.ERROR).length,
        activeAlerts: active.length,
      },
      availability: metrics.length ? average(metrics.map((m) => (m.isUp ? 100 : 0))) : null,
      history,
      serversByProvider: countBy(servers, (s) => s.provider),
      alertsBySeverity: countBy(active, (a) => a.severity),
      recentAlerts: active.slice(0, 5),
    };
  }
}

@ApiBearerAuth()
@Controller('dashboard')
class DashboardController {
  constructor(private dashboard: DashboardService) {}
  @Get() summary(@Query() q: DashboardQueryDto) { return this.dashboard.summary(q.projectId); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Project, Server, Application, Alert, Metric])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}

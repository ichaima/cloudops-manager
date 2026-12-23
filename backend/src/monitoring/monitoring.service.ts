import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { AlertsService } from '../alerts/alerts.service';
import { Metric, Server, ServerStatus } from '../entities';

const clamp = (v: number) => Math.round(Math.min(100, Math.max(1, v)) * 10) / 10;

// Valeur suivante : petite variation autour de la précédente, avec des pics rares.
export function nextValue(previous: number) {
  if (Math.random() < 0.04) return clamp(88 + Math.random() * 12);
  return clamp(previous + (Math.random() - 0.5) * 14 + (45 - previous) * 0.15);
}

@Injectable()
export class MonitoringService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Simulateur');
  private running = false;

  constructor(
    @InjectRepository(Metric) private metrics: Repository<Metric>,
    @InjectRepository(Server) private servers: Repository<Server>,
    private alerts: AlertsService,
    private scheduler: SchedulerRegistry,
  ) {}

  onModuleInit() {
    const seconds = Math.max(2, Number(process.env.METRICS_INTERVAL_SECONDS) || 10);
    const timer = setInterval(() => void this.tick(), seconds * 1000);
    this.scheduler.addInterval('metrics', timer);
    this.logger.log(`Mesures générées toutes les ${seconds} s`);
  }
  onModuleDestroy() {
    this.scheduler.deleteInterval('metrics');
  }

  async tick() {
    if (this.running) return; // évite deux exécutions simultanées
    this.running = true;
    try {
      const timestamp = new Date();
      for (const server of await this.servers.find()) {
        if (server.status === ServerStatus.MAINTENANCE) continue;
        const last = await this.metrics.findOne({ where: { serverId: server.id }, order: { timestamp: 'DESC' } });
        const isUp = server.status === ServerStatus.RUNNING && Math.random() > 0.01;
        const metric = await this.metrics.save({
          serverId: server.id, timestamp, isUp,
          cpuUsage: isUp ? nextValue(last?.cpuUsage || 40) : 0,
          ramUsage: isUp ? nextValue(last?.ramUsage || 50) : 0,
        });
        await this.alerts.evaluate(server, metric);
      }
      const hours = Number(process.env.METRICS_RETENTION_HOURS) || 24;
      await this.metrics.delete({ timestamp: LessThan(new Date(Date.now() - hours * 3600_000)) });
    } catch (e) {
      this.logger.error(e);
    } finally {
      this.running = false;
    }
  }

  async history(serverId: number, minutes: number) {
    const points = await this.metrics.find({
      where: { serverId, timestamp: MoreThan(new Date(Date.now() - minutes * 60_000)) },
      order: { timestamp: 'ASC' },
    });
    const up = points.filter((p) => p.isUp).length;
    return { points, availability: points.length ? Math.round((up / points.length) * 1000) / 10 : null };
  }
}

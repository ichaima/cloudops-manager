import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsModule } from './alerts/alerts.module';
import { ApplicationsModule } from './applications/applications.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './common/jwt-auth.guard';
import { Public } from './common/decorators';
import { RolesGuard } from './common/roles.guard';
import { DashboardModule } from './dashboard/dashboard.module';
import { ALL_ENTITIES } from './entities';
import { EnvironmentsModule } from './environments/environments.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { ProjectsModule } from './projects/projects.module';
import { SeedService } from './seed/seed.service';
import { ServersModule } from './servers/servers.module';
import { TeamsModule } from './teams/teams.module';
import { UsersModule } from './users/users.module';

@Controller('health')
class HealthController {
  @Public()
  @Get()
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET est obligatoire');
        return {
          type: 'postgres' as const,
          host: process.env.DB_HOST,
          port: Number(process.env.DB_PORT ?? 5432),
          username: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
          entities: ALL_ENTITIES,
          synchronize: process.env.DB_SYNC === 'true',
        };
      },
    }),
    TypeOrmModule.forFeature(ALL_ENTITIES),
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: '8h' } }),
    }),
    ScheduleModule.forRoot(),
    AuthModule, UsersModule, TeamsModule, ProjectsModule, EnvironmentsModule,
    ServersModule, ApplicationsModule, MonitoringModule, AlertsModule, DashboardModule,
  ],
  controllers: [HealthController],
  providers: [
    SeedService,
    // L'ordre compte : on authentifie d'abord, on vérifie le rôle ensuite.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}

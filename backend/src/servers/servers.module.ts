import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule, Application, Server } from '../entities';
import { ServersController } from './servers.controller';
import { ServersService } from './servers.service';

@Module({ imports: [TypeOrmModule.forFeature([Server, AlertRule, Application])], controllers: [ServersController], providers: [ServersService] })
export class ServersModule {}

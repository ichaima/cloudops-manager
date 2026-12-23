import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Application, Environment, Server } from '../entities';
import { ApplicationsController } from './applications.controller';
import { ApplicationsService } from './applications.service';

@Module({ imports: [TypeOrmModule.forFeature([Application, Server, Environment])], controllers: [ApplicationsController], providers: [ApplicationsService] })
export class ApplicationsModule {}

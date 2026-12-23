import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { orNotFound } from '../common/find';
import { Application, Environment, Server } from '../entities';
import { ApplicationQueryDto, CreateApplicationDto, UpdateApplicationDto } from './applications.dto';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application) private apps: Repository<Application>,
    @InjectRepository(Server) private servers: Repository<Server>,
    @InjectRepository(Environment) private envs: Repository<Environment>,
  ) {}

  findAll({ serverId, status, envType }: ApplicationQueryDto) {
    return this.apps.find({
      where: { ...(serverId && { serverId }), ...(status && { status }), ...(envType && { environment: { type: envType } }) },
      relations: { server: true, environment: { project: true } },
      order: { name: 'ASC' },
    });
  }
  // Règle de cohérence : le serveur et l'environnement appartiennent au même projet.
  private async check(serverId: number, environmentId: number) {
    const server = await orNotFound(this.servers.findOneBy({ id: serverId }), 'Serveur');
    const env = await orNotFound(this.envs.findOneBy({ id: environmentId }), 'Environnement');
    if (server.projectId !== env.projectId)
      throw new BadRequestException("L'environnement et le serveur doivent appartenir au même projet");
  }
  async create(dto: CreateApplicationDto) {
    await this.check(dto.serverId, dto.environmentId);
    return this.apps.save(this.apps.create(dto));
  }
  async update(id: number, dto: UpdateApplicationDto) {
    const app = await orNotFound(this.apps.findOneBy({ id }), 'Application');
    await this.check(dto.serverId ?? app.serverId, dto.environmentId ?? app.environmentId);
    await this.apps.update(id, dto);
    return this.apps.findOneBy({ id });
  }
  async remove(id: number) {
    await this.apps.remove(await orNotFound(this.apps.findOneBy({ id }), 'Application'));
    return { deleted: true };
  }
}

import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { orNotFound } from '../common/find';
import { AlertRule, Application, MetricType, Server, Severity } from '../entities';
import { CreateServerDto, ServerQueryDto, UpdateServerDto } from './servers.dto';

@Injectable()
export class ServersService {
  constructor(
    @InjectRepository(Server) private servers: Repository<Server>,
    @InjectRepository(AlertRule) private rules: Repository<AlertRule>,
    @InjectRepository(Application) private apps: Repository<Application>,
  ) {}

  findAll({ search, provider, status, projectId }: ServerQueryDto) {
    return this.servers.find({
      where: {
        ...(search && { name: ILike(`%${search}%`) }),
        ...(provider && { provider: ILike(provider) }),
        ...(status && { status }),
        ...(projectId && { projectId }),
      },
      relations: { project: true },
      order: { name: 'ASC' },
    });
  }
  findOne(id: number) {
    return orNotFound(this.servers.findOne({
      where: { id }, relations: { project: true, applications: { environment: true } },
    }), 'Serveur');
  }
  async create(dto: CreateServerDto) {
    const server = await this.servers.save(this.servers.create(dto));
    // Seuils par défaut, modifiables ensuite.
    await this.rules.save([
      { serverId: server.id, metricType: MetricType.CPU, threshold: 90, severity: Severity.CRITICAL },
      { serverId: server.id, metricType: MetricType.RAM, threshold: 85, severity: Severity.WARNING },
    ]);
    return this.findOne(server.id);
  }
  async update(id: number, dto: UpdateServerDto) {
    const current = await this.findOne(id);
    if (dto.projectId && dto.projectId !== current.projectId && (await this.apps.countBy({ serverId: id })))
      throw new ConflictException("Retirez les applications avant de changer le serveur de projet");
    await this.servers.update(id, dto);
    return this.findOne(id);
  }
  async remove(id: number) {
    await this.findOne(id);
    await this.servers.delete(id);
    return { deleted: true };
  }
}

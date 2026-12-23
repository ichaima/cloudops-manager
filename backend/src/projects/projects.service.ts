import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { orNotFound } from '../common/find';
import { Environment, EnvType, Project } from '../entities';
import { CreateProjectDto, ProjectQueryDto, UpdateProjectDto } from './projects.dto';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private projects: Repository<Project>,
    @InjectRepository(Environment) private environments: Repository<Environment>,
  ) {}

  findAll({ search, teamId }: ProjectQueryDto) {
    return this.projects.find({
      where: { ...(search && { name: ILike(`%${search}%`) }), ...(teamId && { teamId }) },
      relations: { team: true, environments: true, servers: true },
      order: { name: 'ASC' },
    });
  }
  findOne(id: number) {
    return orNotFound(this.projects.findOne({
      where: { id }, relations: { team: { members: true }, environments: true, servers: true },
    }), 'Projet');
  }
  async create(dto: CreateProjectDto) {
    const project = await this.projects.save(this.projects.create(dto));
    // Chaque projet démarre avec les trois environnements du cahier des charges.
    await this.environments.save(Object.values(EnvType).map((type) => ({ name: type.toLowerCase(), type, projectId: project.id })));
    return this.findOne(project.id);
  }
  async update(id: number, dto: UpdateProjectDto) {
    await this.findOne(id);
    await this.projects.update(id, dto);
    return this.findOne(id);
  }
  async remove(id: number) {
    await this.findOne(id);
    await this.projects.delete(id);
    return { deleted: true };
  }
}

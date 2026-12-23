import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import {
  AlertRule, Application, Environment, EnvType, MetricType, Project, Role, Server, Severity, Team, User,
} from '../entities';

// Crée le premier administrateur et, si SEED_DEMO=true, un jeu de données de démonstration.
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Team) private teams: Repository<Team>,
    @InjectRepository(Project) private projects: Repository<Project>,
    @InjectRepository(Environment) private envs: Repository<Environment>,
    @InjectRepository(Server) private servers: Repository<Server>,
    @InjectRepository(Application) private apps: Repository<Application>,
    @InjectRepository(AlertRule) private rules: Repository<AlertRule>,
  ) {}

  async onApplicationBootstrap() {
    if (await this.users.count()) return;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) return;
    const hash = await bcrypt.hash(password, 10);
    const demo = process.env.SEED_DEMO === 'true';
    const users = await this.users.save([
      { email: email.toLowerCase(), password: hash, fullName: 'Administrateur', role: Role.ADMIN },
      ...(demo ? [
        { email: 'devops@cloudops.local', password: hash, fullName: 'Dali DevOps', role: Role.DEVOPS },
        { email: 'viewer@cloudops.local', password: hash, fullName: 'Vera Viewer', role: Role.VIEWER },
      ] : []),
    ]);
    new Logger('Seed').log(`Compte administrateur créé : ${email}`);
    if (!demo) return;

    const team = await this.teams.save({ name: 'Équipe Web', members: users });
    const project = await this.projects.save({ name: 'Site e-commerce', description: 'Boutique en ligne', teamId: team.id });
    const [, , prod] = await this.envs.save(
      Object.values(EnvType).map((type) => ({ name: type.toLowerCase(), type, projectId: project.id })),
    );
    const servers = await this.servers.save([
      { name: 'web-01', provider: 'OVH', region: 'gra', cpu: 4, ram: 8, storage: 160, ip: '10.0.0.11', projectId: project.id },
      { name: 'db-01', provider: 'AWS', region: 'eu-west-3', cpu: 8, ram: 32, storage: 500, ip: '10.0.0.12', projectId: project.id },
    ]);
    await this.apps.save([
      { name: 'boutique-front', version: '1.4.0', serverId: servers[0].id, environmentId: prod.id },
      { name: 'postgresql', version: '16', serverId: servers[1].id, environmentId: prod.id },
    ]);
    await this.rules.save(servers.flatMap((s) => [
      { serverId: s.id, metricType: MetricType.CPU, threshold: 90, severity: Severity.CRITICAL },
      { serverId: s.id, metricType: MetricType.RAM, threshold: 85, severity: Severity.WARNING },
    ]));
  }
}

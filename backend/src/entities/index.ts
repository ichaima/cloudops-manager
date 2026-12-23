// Traduction directe du diagramme de classes en entités TypeORM.
import {
  Column, CreateDateColumn, DeleteDateColumn, Entity, Index, JoinTable, ManyToMany,
  ManyToOne, OneToMany, PrimaryGeneratedColumn, Relation,
} from 'typeorm';

export enum Role { ADMIN = 'ADMIN', DEVOPS = 'DEVOPS', VIEWER = 'VIEWER' }
export enum EnvType { DEV = 'DEV', STAGING = 'STAGING', PROD = 'PROD' }
export enum ServerStatus { RUNNING = 'RUNNING', OFFLINE = 'OFFLINE', MAINTENANCE = 'MAINTENANCE' }
export enum AppStatus { RUNNING = 'RUNNING', STOPPED = 'STOPPED', ERROR = 'ERROR' }
export enum MetricType { CPU = 'CPU', RAM = 'RAM' }
export enum Severity { INFO = 'INFO', WARNING = 'WARNING', CRITICAL = 'CRITICAL' }
export enum AlertStatus { OPEN = 'OPEN', ACKNOWLEDGED = 'ACKNOWLEDGED', RESOLVED = 'RESOLVED' }

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @Column({ select: false }) password: string; // haché, jamais renvoyé par défaut
  @Column() fullName: string;
  @Column({ type: 'enum', enum: Role, default: Role.VIEWER }) role: Role;
  @ManyToMany(() => Team, (t) => t.members) teams: Relation<Team[]>;
}

@Entity('teams')
export class Team {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) name: string;
  @ManyToMany(() => User, (u) => u.teams) @JoinTable({ name: 'team_members' }) members: Relation<User[]>;
  @OneToMany(() => Project, (p) => p.team) projects: Relation<Project[]>;
}

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) name: string;
  @Column({ default: '' }) description: string;
  @CreateDateColumn() createdAt: Date;
  @Column() teamId: number;
  @ManyToOne(() => Team, (t) => t.projects, { onDelete: 'RESTRICT' }) team: Relation<Team>;
  @OneToMany(() => Environment, (e) => e.project) environments: Relation<Environment[]>;
  @OneToMany(() => Server, (s) => s.project) servers: Relation<Server[]>;
}

@Entity('environments')
@Index(['projectId', 'name'], { unique: true })
export class Environment {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ type: 'enum', enum: EnvType }) type: EnvType;
  @Column() projectId: number;
  // Composition : supprimer le projet supprime ses environnements.
  @ManyToOne(() => Project, (p) => p.environments, { onDelete: 'CASCADE' }) project: Relation<Project>;
}

@Entity('servers')
export class Server {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) name: string;
  @Column() provider: string;
  @Column() region: string;
  @Column('int') cpu: number; // vCPU
  @Column('int') ram: number; // Go
  @Column('int') storage: number; // Go
  @Column({ unique: true }) ip: string;
  @Column({ type: 'enum', enum: ServerStatus, default: ServerStatus.RUNNING }) status: ServerStatus;
  @Column() projectId: number;
  @ManyToOne(() => Project, (p) => p.servers, { onDelete: 'RESTRICT' }) project: Relation<Project>;
  @OneToMany(() => Application, (a) => a.server) applications: Relation<Application[]>;
}

@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column() version: string;
  @Column({ type: 'enum', enum: AppStatus, default: AppStatus.RUNNING }) status: AppStatus;
  @Column() serverId: number;
  @ManyToOne(() => Server, (s) => s.applications, { onDelete: 'CASCADE' }) server: Relation<Server>;
  @Column() environmentId: number;
  @ManyToOne(() => Environment, { onDelete: 'RESTRICT' }) environment: Relation<Environment>;
}

@Entity('metrics')
@Index(['serverId', 'timestamp'])
export class Metric {
  @PrimaryGeneratedColumn() id: number;
  @Column('float') cpuUsage: number;
  @Column('float') ramUsage: number;
  @Column() isUp: boolean;
  @Column({ type: 'timestamptz' }) timestamp: Date;
  @Column() serverId: number;
  @ManyToOne(() => Server, { onDelete: 'CASCADE' }) server: Relation<Server>;
}

@Entity('alert_rules')
export class AlertRule {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'enum', enum: MetricType }) metricType: MetricType;
  @Column('float') threshold: number;
  @Column({ type: 'enum', enum: Severity }) severity: Severity;
  @Column() serverId: number;
  @ManyToOne(() => Server, { onDelete: 'CASCADE' }) server: Relation<Server>;
  // Suppression logique : l'historique des alertes reste lisible.
  @DeleteDateColumn() deletedAt: Date | null;
}

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn() id: number;
  @Column() message: string;
  @Column({ type: 'enum', enum: Severity }) severity: Severity;
  @Column({ type: 'enum', enum: AlertStatus, default: AlertStatus.OPEN }) status: AlertStatus;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) resolvedAt: Date | null;
  @Column() ruleId: number;
  @ManyToOne(() => AlertRule, { onDelete: 'CASCADE' }) rule: Relation<AlertRule>;
}

export const ALL_ENTITIES = [User, Team, Project, Environment, Server, Application, Metric, AlertRule, Alert];

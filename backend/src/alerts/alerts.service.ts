import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { orNotFound } from '../common/find';
import { Alert, AlertRule, AlertStatus, Metric, MetricType, Server } from '../entities';
import { AlertQueryDto, CreateRuleDto, UpdateRuleDto } from './alerts.dto';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert) private alerts: Repository<Alert>,
    @InjectRepository(AlertRule) private rules: Repository<AlertRule>,
  ) {}

  // Appelée par le simulateur après chaque mesure.
  async evaluate(server: Server, metric: Metric) {
    if (!metric.isUp) return;
    for (const rule of await this.rules.findBy({ serverId: server.id })) {
      const value = rule.metricType === MetricType.CPU ? metric.cpuUsage : metric.ramUsage;
      if (value <= rule.threshold) continue;
      // Un seul incident actif par règle : pas d'avalanche d'alertes identiques.
      if (await this.alerts.existsBy({ ruleId: rule.id, status: Not(AlertStatus.RESOLVED) })) continue;
      await this.alerts.save({
        ruleId: rule.id,
        severity: rule.severity,
        message: `${server.name} : ${rule.metricType} à ${value} % (seuil ${rule.threshold} %)`,
      });
    }
  }

  findAll({ status, severity, serverId }: AlertQueryDto) {
    return this.alerts.find({
      where: { ...(status && { status }), ...(severity && { severity }), ...(serverId && { rule: { serverId } }) },
      relations: { rule: { server: true } },
      withDeleted: true, // garde les alertes dont la règle a été supprimée
      order: { createdAt: 'DESC' },
      take: 200,
    });
  }

  async changeStatus(id: number, status: AlertStatus) {
    const alert = await orNotFound(this.alerts.findOneBy({ id }), 'Alerte');
    if (alert.status === AlertStatus.RESOLVED) throw new ConflictException('Alerte déjà résolue');
    return this.alerts.save({ ...alert, status, resolvedAt: status === AlertStatus.RESOLVED ? new Date() : null });
  }

  findRules(serverId?: number) {
    return this.rules.find({ where: serverId ? { serverId } : {}, relations: { server: true }, order: { id: 'ASC' } });
  }
  createRule(dto: CreateRuleDto) { return this.rules.save(this.rules.create(dto)); }
  async updateRule(id: number, dto: UpdateRuleDto) {
    const rule = await orNotFound(this.rules.findOneBy({ id }), 'Seuil');
    return this.rules.save({ ...rule, ...dto });
  }
  async removeRule(id: number) {
    await orNotFound(this.rules.findOneBy({ id }), 'Seuil');
    await this.alerts.update({ ruleId: id, status: Not(AlertStatus.RESOLVED) }, { status: AlertStatus.RESOLVED, resolvedAt: new Date() });
    await this.rules.softDelete(id);
    return { deleted: true };
  }
}

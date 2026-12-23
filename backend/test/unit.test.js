// Tests unitaires (sans base de données) :  npm test
require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert');
const { RolesGuard } = require('../dist/common/roles.guard');
const { AlertsService } = require('../dist/alerts/alerts.service');
const { LoginLimiter } = require('../dist/auth/login-limiter');
const { nextValue } = require('../dist/monitoring/monitoring.service');

const context = (role) => ({
  getHandler: () => null,
  getClass: () => null,
  switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
});

test('RolesGuard refuse un Viewer et accepte un DevOps', () => {
  const guard = new RolesGuard({ getAllAndOverride: () => ['ADMIN', 'DEVOPS'] });
  assert.throws(() => guard.canActivate(context('VIEWER')));
  assert.strictEqual(guard.canActivate(context('DEVOPS')), true);
});

async function evaluate(cpuUsage, alreadyActive = false) {
  const saved = [];
  const rules = { findBy: async () => [{ id: 1, metricType: 'CPU', threshold: 90, severity: 'CRITICAL' }] };
  const alerts = { existsBy: async () => alreadyActive, save: async (a) => saved.push(a) };
  await new AlertsService(alerts, rules).evaluate({ id: 1, name: 'web-01' }, { isUp: true, cpuUsage, ramUsage: 10 });
  return saved;
}

test('une alerte est créée au-dessus du seuil seulement', async () => {
  assert.strictEqual((await evaluate(90)).length, 0);
  assert.strictEqual((await evaluate(95))[0].severity, 'CRITICAL');
});

test('pas de doublon tant qu’une alerte est active', async () => {
  assert.strictEqual((await evaluate(99, true)).length, 0);
});

test('le simulateur reste entre 1 et 100 %', () => {
  let value = 50;
  for (let i = 0; i < 2000; i++) {
    value = nextValue(value);
    assert.ok(value >= 1 && value <= 100);
  }
});

test('le limiteur bloque après 5 échecs puis libère', () => {
  const limiter = new LoginLimiter(5, 1000);
  for (let i = 0; i < 5; i++) limiter.fail('a@b.tn', 0);
  assert.throws(() => limiter.check('a@b.tn', 500));
  assert.doesNotThrow(() => limiter.check('a@b.tn', 1500));
});

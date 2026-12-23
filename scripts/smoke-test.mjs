// Test de bout en bout de l'API :  node scripts/smoke-test.mjs
// Variables facultatives : API_URL, ADMIN_EMAIL, ADMIN_PASSWORD
const API = process.env.API_URL ?? "http://localhost:3001";
const email = process.env.ADMIN_EMAIL ?? "admin@cloudops.local";
const password = process.env.ADMIN_PASSWORD ?? "Admin123!";
let failures = 0;

async function call(method, path, token, body) {
  const r = await fetch(API + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: r.status, data: await r.json().catch(() => null) };
}
function check(label, ok, info = "") {
  console.log(`${ok ? "OK  " : "ECHEC"} ${label} ${ok ? "" : JSON.stringify(info)}`);
  if (!ok) failures++;
}
async function expect(label, status, ...args) {
  const r = await call(...args);
  check(`${label} (${status})`, r.status === status, r);
  return r.data;
}

const stamp = Date.now();
const admin = (await expect("Connexion admin", 200, "POST", "/auth/login", null, { email, password })).access_token;
await expect("Sans jeton", 401, "GET", "/servers");
await expect("Mauvais mot de passe", 401, "POST", "/auth/login", null, { email, password: "faux-faux" });

await expect("Inscription avec rôle imposé refusée", 400, "POST", "/auth/register", null, { email: `x${stamp}@t.tn`, fullName: "X", password: "Secret123!", role: "ADMIN" });
const viewerUser = await expect("Inscription", 201, "POST", "/auth/register", null, { email: `v${stamp}@t.tn`, fullName: "Viewer test", password: "Secret123!" });
check("Rôle par défaut VIEWER, mot de passe non renvoyé", viewerUser.role === "VIEWER" && !viewerUser.password, viewerUser);
const opsUser = await expect("Admin crée un DevOps", 201, "POST", "/users", admin, { email: `d${stamp}@t.tn`, fullName: "Ops test", password: "Secret123!", role: "DEVOPS" });
const login = async (e) => (await call("POST", "/auth/login", null, { email: e, password: "Secret123!" })).data.access_token;
const viewer = await login(viewerUser.email);
const ops = await login(opsUser.email);

const team = await expect("Créer une équipe", 201, "POST", "/teams", admin, { name: `T${stamp}`, memberIds: [opsUser.id] });
await expect("DevOps ne crée pas de projet", 403, "POST", "/projects", ops, { name: "non", teamId: team.id });
const project = await expect("Créer un projet", 201, "POST", "/projects", admin, { name: `P${stamp}`, teamId: team.id });
check("3 environnements créés", project.environments.length === 3, project);
const other = await expect("Second projet", 201, "POST", "/projects", admin, { name: `Q${stamp}`, teamId: team.id });

const spec = { name: `srv${stamp}`, provider: "OVH", region: "gra", cpu: 2, ram: 4, storage: 40, ip: `10.${stamp % 250}.${Math.floor(stamp / 250) % 250}.7`, projectId: project.id };
await expect("Viewer ne crée pas de serveur", 403, "POST", "/servers", viewer, spec);
await expect("IP invalide", 400, "POST", "/servers", ops, { ...spec, ip: "abc" });
const server = await expect("DevOps crée un serveur", 201, "POST", "/servers", ops, spec);
await expect("Doublon", 409, "POST", "/servers", ops, spec);
await expect("Filtre par statut", 200, "GET", "/servers?status=RUNNING&search=srv", viewer);

const app = { name: "api", version: "1.0", serverId: server.id, environmentId: project.environments[0].id };
await expect("Environnement d'un autre projet", 400, "POST", "/applications", ops, { ...app, environmentId: other.environments[0].id });
await expect("Créer une application", 201, "POST", "/applications", ops, app);
await expect("Projet avec serveurs non supprimable", 409, "DELETE", `/projects/${project.id}`, admin);

await expect("Seuil CPU à 1 %", 201, "POST", "/alert-rules", ops, { serverId: server.id, metricType: "CPU", threshold: 1, severity: "INFO" });
console.log("... attente de deux cycles du simulateur");
await new Promise((r) => setTimeout(r, (Number(process.env.WAIT) || 25) * 1000));
const history = await expect("Historique des mesures", 200, "GET", `/monitoring/servers/${server.id}`, viewer);
check("Au moins 2 mesures", history.points.length >= 2, history);
const alerts = await expect("Historique des alertes", 200, "GET", `/alerts?serverId=${server.id}&severity=INFO`, viewer);
check("Une seule alerte active par seuil", alerts.length === 1, alerts);
const id = alerts[0]?.id;
await expect("Viewer ne peut pas acquitter", 403, "PATCH", `/alerts/${id}/acknowledge`, viewer);
await expect("Acquitter", 200, "PATCH", `/alerts/${id}/acknowledge`, ops);
await expect("Résoudre", 200, "PATCH", `/alerts/${id}/resolve`, ops);
await expect("Déjà résolue", 409, "PATCH", `/alerts/${id}/resolve`, ops);
const dash = await expect("Dashboard filtré", 200, "GET", `/dashboard?projectId=${project.id}`, viewer);
check("Compteur serveurs = 1", dash.counters.servers === 1, dash.counters);

await expect("Champ null refusé", 400, "PATCH", `/servers/${server.id}`, ops, { name: null });
await expect("Identifiant hors limites", 400, "GET", "/servers/99999999999", viewer);
await expect("Nom vide (espaces) refusé", 400, "POST", "/projects", admin, { name: "   ", teamId: team.id });
const rules = (await call("GET", `/alert-rules?serverId=${server.id}`, ops)).data;
await expect("Supprimer un seuil", 200, "DELETE", `/alert-rules/${rules.find((r) => r.threshold === 1).id}`, ops);
const kept = (await call("GET", `/alerts?serverId=${server.id}&severity=INFO`, ops)).data;
check("L'alerte reste dans l'historique", kept.some((a) => a.id === id), kept);
const target = { email: `brute${stamp}@t.tn`, password: "mauvais-mot" };
for (let i = 0; i < 5; i++) await call("POST", "/auth/login", null, target);
await expect("Force brute bloquée", 429, "POST", "/auth/login", null, target);

// Nettoyage
await expect("Supprimer le serveur", 200, "DELETE", `/servers/${server.id}`, ops);
for (const p of [project, other]) await call("DELETE", `/projects/${p.id}`, admin);
await call("DELETE", `/teams/${team.id}`, admin);
for (const u of [viewerUser, opsUser]) await call("DELETE", `/users/${u.id}`, admin);
await expect("Compte supprimé : ancien jeton refusé", 401, "GET", "/auth/me", viewer);

console.log(failures ? `\n${failures} échec(s)` : "\nTous les tests passent");
process.exit(failures ? 1 : 0);

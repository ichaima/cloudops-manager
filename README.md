# CloudOps Manager

Mini-console d’administration d’infrastructure : projets, équipes, serveurs, applications, monitoring CPU/RAM simulé, alertes et dashboard. Mini projet CIM 2026-2027.

| Partie | Technologies |
|---|---|
| Frontend | Next.js 16 (App Router), TypeScript, Bootstrap 5 |
| Backend | NestJS 11, TypeScript, API REST |
| Données | PostgreSQL 16, TypeORM |
| Sécurité | JWT, Guards, rôles ADMIN / DEVOPS / VIEWER |
| Déploiement | Docker, Docker Compose |

```mermaid
flowchart LR
  N[Navigateur] -->|cookie httpOnly| F[Next.js :3000]
  F -->|REST + JWT| B[NestJS :3001]
  B --> D[(PostgreSQL)]
  S[Simulateur] --> B
```

![Dashboard](docs/captures/dashboard.png)

| Monitoring d’un serveur | Alertes |
|---|---|
| ![Serveur](docs/captures/serveur.png) | ![Alertes](docs/captures/alertes.png) |

## Lancer avec Docker (recommandé)

```bash
cp .env.example .env      # puis modifier DB_PASSWORD, JWT_SECRET, ADMIN_PASSWORD
docker compose up -d --build
docker compose ps         # les 3 services doivent être « running »
```

Site : http://localhost:3000

Comptes créés au premier démarrage (mot de passe = `ADMIN_PASSWORD`) : `admin@cloudops.local`, et avec `SEED_DEMO=true` : `devops@cloudops.local`, `viewer@cloudops.local`.

Les comptes ne sont créés que si la base est vide. Changer `DB_PASSWORD` ou `ADMIN_PASSWORD` après le premier démarrage n’a pas d’effet sur la base existante : `docker compose down -v` la remet à zéro (**efface toutes les données**).

## Lancer sans Docker (développement)

Prérequis : Node.js 22 et PostgreSQL. Créer la base :

```bash
psql -U postgres -c "create user cloudops password 'cloudops'" -c "create database cloudops owner cloudops"
```

Terminal 1 (API, port 3001) :

```bash
cd backend && cp .env.example .env && npm ci && npm run start:dev
```

Terminal 2 (site, port 3000) :

```bash
cd frontend && cp .env.example .env.local && npm ci && npm run dev
```

`JWT_SECRET` doit être identique dans les deux fichiers.

## Déployer sur une VM ou un VPS (Ubuntu)

```bash
curl -fsSL https://get.docker.com | sudo sh
git clone https://github.com/ichaima/cloudops-manager.git
cd cloudops-manager
cp .env.example .env
openssl rand -hex 32      # à coller dans JWT_SECRET
nano .env
sudo docker compose up -d --build
```

Ouvrir le port TCP 3000 dans le pare-feu du fournisseur, puis visiter `http://IP_DE_LA_VM:3000`. Pour une VM VirtualBox, utiliser le mode réseau « pont » (bridge) et `ip a` pour trouver l’adresse. Prévoir au moins 2 Go de RAM pour la construction des images.

En HTTP, les mots de passe circulent en clair : pour une mise en ligne réelle, ajouter un reverse proxy HTTPS (Caddy, Nginx) et mettre `COOKIE_SECURE=true`.

## Commandes utiles

```bash
docker compose logs -f backend   # journaux de l’API
docker compose down              # arrêter (les données sont conservées)
docker compose up -d --build     # reconstruire après une modification
node scripts/smoke-test.mjs      # tests de l’API (API démarrée, Node 22)
```

Le script de test utilise le compte admin : passer `ADMIN_PASSWORD=...` devant la commande s’il a été changé. Il dure environ 30 secondes.

## Documentation de l’API et tests

- Swagger : http://localhost:3001/docs (depuis la machine qui exécute l’API). Appeler `/auth/login`, puis coller le jeton dans « Authorize ».
- Tests unitaires : `cd backend && npm test`
- Test de bout en bout : `node scripts/smoke-test.mjs`
- GitHub Actions (`.github/workflows/ci.yml`) : à chaque push, tests, construction Docker et test des conteneurs.

## Droits par rôle

| Action | Viewer | DevOps | Admin |
|---|:-:|:-:|:-:|
| Consulter dashboard, monitoring, projets, serveurs, applications, alertes | oui | oui | oui |
| Modifier son profil | oui | oui | oui |
| Gérer serveurs, applications, seuils ; acquitter / résoudre | non | oui | oui |
| Gérer utilisateurs, équipes, projets, environnements | non | non | oui |

Détails des choix : [docs/EXPLICATIONS.md](docs/EXPLICATIONS.md). Publication sur GitHub : [docs/GUIDE_GIT.md](docs/GUIDE_GIT.md).

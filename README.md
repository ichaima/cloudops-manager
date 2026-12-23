<div align="center">

# CloudOps Manager

**Mini-console d'administration d'infrastructure cloud**
*Projets · Serveurs · Applications · Monitoring CPU/RAM · Alertes · Dashboard*

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20r%C3%B4les-4D4D4D)

</div>

---

## 📖 À propos

CloudOps Manager est mon mini projet **CIM 2026-2027**. Une entreprise y centralise ses projets, ses serveurs et les applications qui tournent dessus, suit l'état de chaque machine (CPU, RAM, disponibilité) et reçoit une alerte dès qu'un seuil est dépassé.

C'est une console volontairement réduite : les serveurs sont de simples fiches en base (aucune machine réelle n'est créée) et les mesures sont **simulées** par un job qui tourne dans l'API. Le reste est réel : authentification, droits par rôle, règles métier, historique des incidents, conteneurisation et déploiement sur une VM.

## 🖼️ Aperçu

![Dashboard](docs/captures/dashboard.png)

| Monitoring d'un serveur | Alertes et historique |
|---|---|
| ![Serveur](docs/captures/serveur.png) | ![Alertes](docs/captures/alertes.png) |

---

## ✨ Fonctionnalités

Trois rôles, hérités les uns des autres : un DevOps peut tout ce que peut un Viewer, un Admin tout ce que peut un DevOps.

| Action | Viewer | DevOps | Admin |
|---|:-:|:-:|:-:|
| Consulter dashboard, monitoring, projets, serveurs, applications, alertes | ✅ | ✅ | ✅ |
| Modifier son profil et son mot de passe | ✅ | ✅ | ✅ |
| Gérer serveurs et applications | ❌ | ✅ | ✅ |
| Régler les seuils, acquitter et résoudre les alertes | ❌ | ✅ | ✅ |
| Gérer projets, équipes et environnements | ❌ | ❌ | ✅ |
| Gérer utilisateurs et rôles | ❌ | ❌ | ✅ |

**Par module**

- **Authentification** : inscription (compte Viewer), connexion, JWT de 8 h, profil. Les comptes DevOps et Admin sont créés par un administrateur.
- **Projets** : CRUD, affectation à une équipe, trois environnements (dev, staging, prod) créés automatiquement, filtres par nom et par équipe.
- **Serveurs** : fournisseur, région, CPU, RAM, stockage, IP (validée et unique), statut. Deux seuils par défaut à la création : CPU > 90 % et RAM > 85 %.
- **Applications** : version, statut, serveur et environnement. Un serveur et un environnement de projets différents sont refusés.
- **Monitoring** : une mesure toutes les 10 secondes par serveur, historique sur 5 min, 15 min, 1 h ou 24 h, disponibilité en pourcentage, graphique CPU/RAM.
- **Alertes** : seuils configurables par serveur, trois niveaux de gravité, historique conservé même si le seuil est supprimé.
- **Dashboard** : compteurs, disponibilité, courbe moyenne, répartition par fournisseur et par gravité, filtre par projet, actualisation automatique.

### Cycle de vie d'une alerte

```mermaid
stateDiagram-v2
    [*] --> OPEN: mesure au-dessus du seuil
    OPEN --> ACKNOWLEDGED: acquittée
    OPEN --> RESOLVED: résolue
    ACKNOWLEDGED --> RESOLVED: résolue
    RESOLVED --> [*]
```

Tant qu'une alerte n'est pas résolue pour un seuil donné, l'API n'en crée pas de nouvelle. Sans cette règle, un serveur resté à 95 % de CPU produirait une alerte toutes les dix secondes.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    B["Navigateur"] -->|"cookie httpOnly"| F["Next.js 16<br/>port 3000"]
    F -->|"REST + JWT"| A
    subgraph API["NestJS 11, port 3001"]
        A["Controllers<br/>Guards JWT et rôles"]
        S["Simulateur de mesures<br/>toutes les 10 s"]
    end
    A --> D[("PostgreSQL 16")]
    S --> D
```

Le navigateur ne parle jamais directement à l'API. Les pages et les formulaires s'exécutent côté serveur Next.js (Server Components et Server Actions), qui ajoute le jeton JWT à chaque appel. Le jeton reste dans un cookie `httpOnly`, illisible par du JavaScript, et il n'y a pas de CORS à configurer. Seul le port 3000 est exposé ; l'API n'écoute que sur `127.0.0.1` et la base reste interne au réseau Docker.

### Modèle de données

```mermaid
erDiagram
    TEAM }o--o{ USER : "membres"
    TEAM ||--o{ PROJECT : "gère"
    PROJECT ||--o{ ENVIRONMENT : "contient"
    PROJECT ||--o{ SERVER : "possède"
    SERVER ||--o{ APPLICATION : "héberge"
    ENVIRONMENT ||--o{ APPLICATION : "accueille"
    SERVER ||--o{ METRIC : "produit"
    SERVER ||--o{ ALERT_RULE : "surveillé par"
    ALERT_RULE ||--o{ ALERT : "déclenche"
```

Les entités sont dans [`backend/src/entities/index.ts`](backend/src/entities/index.ts), traduites du diagramme de classes fourni avec le sujet.

### Structure du dépôt

```
cloudops-manager/
├── backend/                  # API NestJS
│   ├── src/
│   │   ├── entities/         #   les 9 entités TypeORM
│   │   ├── common/           #   guards JWT et rôles, validation, gestion des erreurs
│   │   ├── auth/ users/ teams/ projects/ environments/
│   │   ├── servers/ applications/
│   │   ├── monitoring/       #   simulateur de mesures et historique
│   │   ├── alerts/           #   seuils, détection, cycle de vie des alertes
│   │   ├── dashboard/ seed/
│   └── test/                 #   tests unitaires
├── frontend/                 # Application Next.js (App Router)
│   ├── app/                  #   une page par dossier
│   ├── actions/              #   Server Actions : auth et CRUD
│   ├── components/           #   formulaire générique, graphiques SVG, tableaux
│   ├── lib/                  #   appel à l'API, session, types
│   └── proxy.ts              #   redirection des visiteurs non connectés
├── scripts/smoke-test.mjs    # test de bout en bout de l'API
├── docs/                     # explications détaillées et captures
├── .github/workflows/ci.yml  # intégration continue
└── docker-compose.yml
```

---

## 🛠️ Stack technique

| Domaine | Technologies |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Bootstrap 5, graphiques en SVG maison |
| Backend | NestJS 11, TypeScript, API REST, class-validator, Swagger |
| Base de données | PostgreSQL 16, TypeORM 0.3 |
| Sécurité | JWT (`@nestjs/jwt`, `jose`), bcrypt, guards globaux, contrôle d'accès par rôle |
| Infrastructure | Docker, Docker Compose, GitHub Actions |
| Tests | `node:test` (unitaires), script de bout en bout |

---

## 🚀 Installation et lancement

### Avec Docker (recommandé)

Prérequis : Docker et Docker Compose.

```bash
git clone https://github.com/ichaima/cloudops-manager.git
cd cloudops-manager
cp .env.example .env
```

Éditer `.env` : au minimum `DB_PASSWORD`, `ADMIN_PASSWORD` et `JWT_SECRET` (`openssl rand -hex 32` en génère un). Puis :

```bash
docker compose up -d --build
docker compose ps
```

Le site est sur **http://localhost:3000**. Au premier démarrage, trois comptes sont créés, tous avec le mot de passe `ADMIN_PASSWORD` : `admin@cloudops.local`, `devops@cloudops.local` et `viewer@cloudops.local`, avec quelques données d'exemple (`SEED_DEMO=true`). La création n'a lieu que si la base est vide ; `docker compose down -v` la remet à zéro.

### En développement (sans Docker)

Prérequis : Node.js 22 et un PostgreSQL local.

```bash
psql -U postgres -c "create user cloudops password 'cloudops'" -c "create database cloudops owner cloudops"

# terminal 1, API sur le port 3001
cd backend && cp .env.example .env && npm ci && npm run start:dev

# terminal 2, site sur le port 3000
cd frontend && cp .env.example .env.local && npm ci && npm run dev
```

`JWT_SECRET` doit être identique dans les deux fichiers.

### Variables d'environnement

| Variable | Rôle | Valeur par défaut |
|---|---|---|
| `DB_PASSWORD` | Mot de passe PostgreSQL | obligatoire |
| `JWT_SECRET` | Clé de signature des jetons | obligatoire |
| `ADMIN_PASSWORD` | Mot de passe des comptes créés au démarrage | obligatoire |
| `ADMIN_EMAIL` | Adresse du premier administrateur | `admin@cloudops.local` |
| `SEED_DEMO` | Crée aussi les comptes DevOps et Viewer et des données d'exemple | `true` |
| `ALLOW_REGISTRATION` | `false` désactive l'inscription publique | `true` |
| `METRICS_INTERVAL_SECONDS` | Fréquence du simulateur | `10` |
| `WEB_PORT` | Port public du site | `3000` |
| `COOKIE_SECURE` | À mettre à `true` derrière HTTPS | `false` |

---

## ☁️ Déploiement sur une VM

Testé sur Ubuntu Server 24.04 (VirtualBox, 3,4 Go de RAM).

```bash
curl -fsSL https://get.docker.com | sudo sh
git clone https://github.com/ichaima/cloudops-manager.git
cd cloudops-manager
cp .env.example .env && nano .env
sudo docker compose up -d --build
```

La première construction prend entre cinq et dix minutes. Ouvrir ensuite le port 3000 de la VM (redirection de ports en mode NAT, ou réseau par pont). En HTTP, les mots de passe circulent en clair : pour une vraie mise en ligne, placer un reverse proxy HTTPS (Caddy, Nginx) devant le site et passer `COOKIE_SECURE` à `true`.

---

## 🧪 Tests et documentation de l'API

```bash
cd backend && npm test          # tests unitaires : guard, alertes, simulateur, limiteur de connexion
node scripts/smoke-test.mjs     # scénario complet contre l'API démarrée
```

Le script de bout en bout vérifie les droits de chaque rôle, les règles métier, la détection des alertes et leur historique. Il tourne aussi sur GitHub Actions à chaque push, après construction des conteneurs.

La documentation Swagger est servie sur `http://localhost:3001/docs` (depuis la machine qui exécute l'API) : appeler `/auth/login`, puis coller le jeton dans « Authorize ».

---

## 🧠 Choix techniques

- **Jeton dans un cookie `httpOnly`, appels à l'API côté serveur.** Un script malveillant injecté dans la page ne peut pas lire le jeton.
- **Rôle relu en base à chaque requête.** Un compte supprimé ou rétrogradé perd ses droits immédiatement, sans attendre l'expiration du JWT.
- **Guards globaux.** Une nouvelle route est protégée par défaut ; il faut un `@Public()` explicite pour l'ouvrir.
- **Seuils supprimés logiquement.** Les anciennes alertes restent consultables dans l'historique.
- **Graphiques en SVG.** Aucune dépendance, et chaque courbe se lit dans le code.
- **Actualisation par `router.refresh()`.** Plus simple que des WebSockets et suffisant pour une mesure toutes les dix secondes.
- **Limiteur de connexion par adresse e-mail.** Toutes les requêtes arrivent du serveur Next.js ; un compteur par IP bloquerait tout le monde d'un coup.

La conception détaillée (architecture, sécurité, simulateur, déploiement) est dans [`docs/CONCEPTION.md`](docs/CONCEPTION.md).

---

## 🗺️ Limites connues et perspectives

- [ ] Remplacer `synchronize` de TypeORM par des **migrations** (`DB_SYNC=true` suffit pour ce projet, pas pour la production)
- [ ] Servir le site en **HTTPS** avec un reverse proxy
- [ ] Remplacer le simulateur par un **agent de collecte** réel (Prometheus, node_exporter)
- [ ] Alerte de **serveur hors ligne**, en plus des seuils CPU et RAM
- [ ] **Notifications** par e-mail ou webhook à la création d'une alerte
- [ ] Limiteur de connexion partagé (Redis) si l'API tourne sur plusieurs instances
- [ ] Mise à jour de TypeORM : `npm audit` signale trois alertes modérées dans `glob` et `minimatch`, dépendances de la version 0.3

---

## 👩‍💻 Auteure

**Chaima Baraket** — Mini projet CIM, 2026-2027

🔗 [GitHub : @ichaima](https://github.com/ichaima) · [LinkedIn](https://www.linkedin.com/in/chaimabaraket/)

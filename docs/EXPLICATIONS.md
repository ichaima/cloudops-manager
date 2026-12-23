# Comprendre et présenter CloudOps Manager

## 1. L’architecture en une image

```
Navigateur ──► Next.js (3000) ──► NestJS (3001) ──► PostgreSQL (5432)
             cookie httpOnly     en-tête Bearer      volume pgdata
```

Le navigateur ne parle **jamais** directement à l’API. Les pages (Server Components) et les formulaires (Server Actions) s’exécutent sur le serveur Next.js, qui ajoute le jeton JWT. Conséquences :

- le jeton est illisible par du JavaScript malveillant (protection contre le vol par XSS) ;
- pas besoin de configurer CORS ;
- la base et l’API ne sont pas exposées sur Internet.

## 2. Ce qui vient du cours, ce qui change

| Repris du dépôt de classe | Changement | Pourquoi |
|---|---|---|
| `proxy.js`, `jose`, cookie `httpOnly` | en `.ts` ; le cookie contient directement le JWT de l’API | TypeScript imposé ; un seul jeton à gérer |
| `lib/api.js`, `APIError` | l’URL vient de `API_URL` | `localhost` ne marche pas entre conteneurs |
| `useActionState` et Server Actions | un formulaire générique `ResourceForm` | 7 ressources sans répéter 7 formulaires |
| Filtres par formulaire GET, `loading`, `error`, `not-found`, Bootstrap | identiques | |
| Rôles `admin` / `user` | `ADMIN`, `DEVOPS`, `VIEWER` | cahier des charges |
| Base MySQL | PostgreSQL | les deux sont autorisés ; le point 8 du sujet cite PostgreSQL |

## 3. Backend : le chemin d’une requête

1. **JwtAuthGuard** : lit `Authorization: Bearer …`, vérifie la signature et l’expiration, puis relit l’utilisateur en base. Les routes `@Public()` (login, inscription, health) sont exemptées.
2. **RolesGuard** : compare le rôle avec `@Roles(...)`.
3. **ValidationPipe** : valide le corps avec les DTO (`class-validator`) et refuse les champs inconnus. C’est ce qui empêche de s’inscrire avec `"role": "ADMIN"`.
4. **Controller** → **Service** (règles métier) → **Repository** TypeORM.
5. **DbErrorFilter** : un doublon ou une clé étrangère devient une erreur 409 lisible.

Les deux guards sont **globaux** : une nouvelle route est protégée par défaut. 401 signifie « je ne sais pas qui vous êtes », 403 « vous n’avez pas le droit ».

Masquer un bouton dans le frontend est seulement du confort. La vraie sécurité est dans l’API.

## 4. Modèle de données

Les 9 classes du diagramme sont dans `backend/src/entities/index.ts`.

- **Composition** (losange noir) : Projet → Environnements et Serveur → Mesures utilisent `onDelete: 'CASCADE'`.
- **Team ↔ User** : plusieurs à plusieurs (table `team_members`).
- **RESTRICT** : on ne supprime pas un projet qui a des serveurs, ni une équipe qui a des projets.
- **Supprimer un serveur** supprime aussi ses applications, mesures, seuils et alertes.

Ajouts par rapport au diagramme, à signaler au professeur :

- `Alert.resolvedAt` : date de résolution, utile pour l’historique ;
- `AlertRule.deletedAt` : suppression logique, pour que les anciennes alertes restent visibles ;
- les statuts et types sont des `enum` au lieu de simples `string`, pour refuser les valeurs incohérentes.

Règle ajoutée : une application doit être sur un serveur et dans un environnement du **même projet**.

## 5. Les modules du sujet

**Authentification.** Mot de passe haché avec bcrypt (jamais stocké en clair, `select: false`). JWT valable 8 h, contenant `sub` (identifiant) et `role`. L’inscription publique crée un Viewer ; l’admin crée les DevOps et les autres admins. Le premier admin est créé au démarrage.

**Projets.** Créer un projet crée automatiquement dev, staging et prod. Filtres par nom et par équipe.

**Serveurs.** Ce sont des fiches en base, aucun serveur réel n’est créé. IP validée et unique. Deux seuils par défaut : CPU > 90 % (critique) et RAM > 85 % (avertissement).

**Monitoring** (`monitoring.service.ts`). Un intervalle NestJS s’exécute toutes les `METRICS_INTERVAL_SECONDS`. La nouvelle valeur part de la précédente (courbe réaliste), avec 4 % de pics pour déclencher des alertes et 1 % de pannes pour la disponibilité.
- Serveur `OFFLINE` : mesure avec `isUp = false`.
- Serveur `MAINTENANCE` : aucune mesure.
- Disponibilité = mesures « up » ÷ mesures totales sur la période.
- Les mesures de plus de 24 h sont supprimées pour que la base ne grossisse pas sans fin.

**Alertes.** Après chaque mesure, on compare avec les seuils. S’il existe déjà une alerte non résolue pour ce seuil, on n’en recrée pas : sinon on aurait une alerte toutes les 10 s. Cycle : `OPEN` → `ACKNOWLEDGED` (« je m’en occupe ») → `RESOLVED`. La résolution est manuelle ; si le problème persiste, une nouvelle alerte est créée.

**Dashboard.** Compteurs, disponibilité, courbe moyenne sur 10 minutes, répartition par fournisseur et par gravité, filtre par projet.

**Mise à jour périodique.** `AutoRefresh` appelle `router.refresh()` toutes les 10 s. Choix plus simple que les WebSockets, suffisant ici.

**Graphiques.** SVG écrit à la main (`Charts.tsx`) : aucune dépendance, et chaque ligne est explicable. `y = 180 - valeur × 1,7` convertit un pourcentage en pixels.

## Qualité et sécurité

- **Swagger** (`/docs`) : documentation générée à partir des contrôleurs et des DTO.
- **Anti force brute** (`login-limiter.ts`) : 5 échecs sur une adresse la bloquent 1 minute (réponse 429). On compte par e-mail et non par IP, car toutes les requêtes arrivent du serveur Next.js. Défaut connu : quelqu’un peut bloquer volontairement le compte d’un autre pendant 1 minute.
- **TrimPipe** : « "   " » n’est pas un nom valide.
- **ALLOW_REGISTRATION=false** : ferme l’inscription publique sur un serveur exposé.
- **Tests** : unitaires (guard, alertes, simulateur, limiteur) et bout en bout.
- **CI GitHub Actions** : vérifie tout à chaque push, y compris Docker.

## 6. Docker

- **Dockerfile en deux étapes** : on compile dans la première, on ne garde que le résultat dans la seconde (image plus petite).
- **`npm ci`** installe exactement les versions du `package-lock.json`.
- **`USER node`** : le programme ne tourne pas en administrateur.
- **healthcheck + `depends_on`** : l’API attend que PostgreSQL réponde, le site attend l’API.
- **Volume `pgdata`** : les données survivent à `docker compose down`.
- **`.env`** : les secrets ne sont pas dans Git.

## 7. Limites (à dire honnêtement)

- `DB_SYNC=true` laisse TypeORM créer les tables. Pratique pour un mini projet ; en production on utiliserait des **migrations**.
- Les métriques sont simulées.
- Pas de HTTPS ni de rafraîchissement de jeton ; le limiteur de connexion est en mémoire.
- `npm audit` signale 3 alertes modérées dans `glob`/`minimatch`, des dépendances de TypeORM 0.3. La correction proposée impose TypeORM 1.x, un changement majeur non testé ici. Les motifs de fichiers ne viennent jamais de l’utilisateur.
- L’historique des alertes affiche les 200 plus récentes.
- Les équipes organisent les projets mais ne restreignent pas la visibilité : le sujet définit les droits par rôle.
- Tout le monde voit les données, conformément au rôle « lecture seule ».

## 8. Questions probables du professeur

**Différence entre authentification et autorisation ?** Qui êtes-vous (JwtAuthGuard) ; qu’avez-vous le droit de faire (RolesGuard).

**Que contient un JWT ? Est-il chiffré ?** En-tête, données, signature. Il est signé, pas chiffré : on peut le lire mais pas le modifier sans le secret.

**Pourquoi relire l’utilisateur en base si le rôle est dans le jeton ?** Pour qu’un compte supprimé ou rétrogradé perde ses droits immédiatement. Coût : une requête de plus.

**Pourquoi `proxy.ts` si l’API vérifie déjà ?** Pour rediriger tôt vers la connexion. L’API reste la protection réelle.

**Server Component ou Client Component ?** Serveur par défaut. `"use client"` seulement pour l’état ou les événements : formulaires, suppression avec confirmation, actualisation.

**Pourquoi une liste blanche dans `actions/crud.ts` ?** Une Server Action peut être appelée avec des arguments modifiés ; on limite les chemins d’API possibles.

**Comment ajouter une mesure « disque » ?** Ajouter la colonne dans `Metric`, la valeur dans `MetricType`, la générer dans `tick()`, adapter la comparaison dans `evaluate()` et le graphique.

## 9. Scénario de démonstration (5 à 7 minutes)

1. `docker compose ps` : les trois conteneurs.
2. Connexion admin : dashboard.
3. Créer une équipe, puis un projet (montrer les 3 environnements).
4. Créer un serveur, puis une application.
5. Sur la page du serveur, ajouter un seuil CPU à 10 % : une alerte apparaît après quelques secondes.
6. L’acquitter, supprimer ce seuil, montrer qu’elle reste dans l’historique.
7. Connexion viewer : les boutons de gestion ont disparu.
8. `node scripts/smoke-test.mjs` : preuve que l’API refuse les actions interdites.

Avant la présentation, ouvrez ces fichiers et expliquez-les à voix haute : `entities/index.ts`, les deux guards, `monitoring.service.ts`, `alerts.service.ts`, `lib/api.ts`.

# Dossier de conception : CloudOps Manager

Ce document présente les choix de conception du projet : le périmètre, l'architecture, le modèle de données, la sécurité, le fonctionnement du monitoring et des alertes, puis la conteneurisation. Le README décrit l'installation ; ici, il s'agit d'expliquer pourquoi l'application est construite ainsi.

## 1. Contexte et périmètre

Le sujet demande une mini-console d'administration d'infrastructure : une entreprise suit ses projets, ses serveurs et leurs applications, observe l'état des machines et traite des alertes.

Le périmètre est volontairement borné :

- **Les serveurs sont des fiches en base.** L'application ne crée ni ne pilote aucune machine réelle.
- **Les mesures sont simulées.** Un job de l'API produit des valeurs de CPU et de RAM, ce que le sujet autorise explicitement.
- **Tout le reste est réel** : authentification, droits par rôle, règles de cohérence, historique des incidents, conteneurisation, déploiement.

Technologies imposées : Next.js et NestJS en TypeScript, TypeORM, JWT et guards, Docker Compose. J'ai retenu PostgreSQL, que le sujet cite pour le déploiement ; en cours, nous avions travaillé avec MySQL, et TypeORM permettrait de passer de l'un à l'autre en changeant surtout le pilote.

## 2. Acteurs et droits

Le diagramme des cas d'utilisation montre trois acteurs liés par héritage : l'Admin hérite du DevOps, qui hérite du Viewer. J'ai traduit cet héritage tel quel dans les droits.

| Rôle | Cas d'utilisation |
|---|---|
| Viewer | S'authentifier, gérer son profil, consulter dashboard, monitoring, projets, serveurs, applications et historique des alertes |
| DevOps | Tout ce que fait le Viewer, plus gérer serveurs et applications, régler les seuils, acquitter et résoudre les alertes |
| Admin | Tout ce que fait le DevOps, plus gérer utilisateurs et rôles, projets, équipes et environnements |
| Simulateur (acteur système) | Enregistrer les métriques, ce qui peut déclencher une alerte |

L'inscription publique crée toujours un Viewer : le rôle n'est jamais choisi par le client. Les comptes DevOps et Admin sont créés par un administrateur, et le premier administrateur est créé au démarrage à partir des variables d'environnement.

## 3. Architecture

L'application tourne dans trois conteneurs : Next.js (interface), NestJS (API REST) et PostgreSQL (données). Le simulateur de mesures est un composant de l'API, pas un quatrième service : il partage le même accès à la base et déclenche directement l'évaluation des seuils.

Le navigateur ne communique jamais avec l'API. Les pages sont des Server Components et les formulaires des Server Actions : ils s'exécutent sur le serveur Next.js, qui appelle l'API en ajoutant le jeton. Ce choix a trois conséquences :

1. Le JWT est stocké dans un cookie `httpOnly`, donc illisible par du JavaScript. Une faille XSS ne permettrait pas de le voler.
2. Aucune configuration CORS n'est nécessaire.
3. L'API et la base ne sont pas exposées : seul le port 3000 est publié ; l'API écoute sur `127.0.0.1` et la base reste dans le réseau interne de Docker.

Chaque module NestJS suit le même découpage : un contrôleur (routes et droits), un service (règles métier), des DTO (forme et validation des données entrantes).

## 4. Modèle de données

Les neuf classes du diagramme (`User`, `Team`, `Project`, `Environment`, `Server`, `Application`, `Metric`, `AlertRule`, `Alert`) sont des entités TypeORM dans `backend/src/entities/index.ts`.

**Politique de suppression**

- Les compositions du diagramme (Projet vers Environnements, Serveur vers Mesures) sont en `CASCADE`.
- Les autres liens sont en `RESTRICT` : on ne supprime pas un projet qui possède des serveurs, ni une équipe qui possède des projets. L'API renvoie alors une erreur 409 explicite.
- Supprimer un serveur supprime ses applications, ses mesures, ses seuils et ses alertes.

**Ajouts par rapport au diagramme**

| Ajout | Raison |
|---|---|
| Statuts et types en `enum` plutôt qu'en `string` | La base refuse les valeurs incohérentes |
| `Alert.resolvedAt` | Dater la résolution dans l'historique des incidents |
| `AlertRule.deletedAt` (suppression logique) | Les alertes d'un seuil supprimé doivent rester consultables |
| `Project.teamId`, `Server.projectId` en colonnes explicites | Simplifier les filtres |
| Unicité du nom de serveur, de l'IP et du couple projet/environnement | Éviter les doublons |

**Règle de cohérence ajoutée.** Une application est hébergée sur un serveur et rattachée à un environnement ; les deux doivent appartenir au même projet. Le service refuse sinon la création (erreur 400), et un serveur portant des applications ne peut pas changer de projet.

## 5. Sécurité

**Authentification.** Les mots de passe sont hachés avec bcrypt, exclus des requêtes par défaut (`select: false`) et jamais renvoyés. À la connexion, l'API émet un JWT valable huit heures. Le même secret sert côté Next.js : le fichier `proxy.ts` vérifie la signature avec `jose` pour rediriger tôt les visiteurs non connectés.

**Autorisation.** Deux guards sont déclarés globalement, dans cet ordre :

1. `JwtAuthGuard` vérifie la signature et l'expiration, puis **relit l'utilisateur en base**. Un compte supprimé ou dont le rôle change perd ses droits immédiatement, sans attendre l'expiration du jeton. Le coût est une requête de plus par appel.
2. `RolesGuard` compare le rôle de l'utilisateur à la liste du décorateur `@Roles(...)`.

Comme les guards sont globaux, toute nouvelle route est protégée par défaut ; ouvrir une route demande un `@Public()` explicite. Une absence de jeton donne un 401, un rôle insuffisant un 403.

Masquer un bouton dans l'interface n'est que du confort : la vraie barrière est dans l'API. Le script de test appelle directement l'API avec chaque rôle pour le vérifier.

**Validation.** Chaque entrée passe par un `TrimPipe` (suppression des espaces autour des textes, sauf mots de passe) puis par un `ValidationPipe` configuré avec `whitelist` et `forbidNonWhitelisted`. Ce dernier refuse les champs inconnus, ce qui empêche par exemple de s'inscrire en envoyant `"role": "ADMIN"`. Un filtre d'exceptions convertit les erreurs PostgreSQL en réponses lisibles : doublon et clé étrangère en 409, valeur nulle, hors limites ou mal formée en 400.

**Autres protections.**

- Limitation des tentatives de connexion : cinq échecs sur une adresse e-mail la bloquent une minute. Je compte par adresse et non par IP, car toutes les requêtes arrivent du serveur Next.js.
- Un administrateur ne peut ni supprimer son compte ni changer son propre rôle.
- Le changement de mot de passe exige le mot de passe actuel.
- Les Server Actions ne transmettent à l'API que des ressources d'une liste blanche, puisqu'une action peut être appelée avec des arguments modifiés.
- `ALLOW_REGISTRATION=false` ferme l'inscription publique sur un déploiement exposé.

## 6. Monitoring et alertes

**Le simulateur** (`monitoring.service.ts`) s'exécute à intervalle régulier (10 secondes par défaut) et produit une mesure par serveur :

- chaque valeur part de la précédente, avec une variation aléatoire et un léger rappel vers 45 %, ce qui donne des courbes plausibles ;
- environ 4 % des mesures sont des pics entre 88 et 100 %, afin que des seuils réalistes finissent par se déclencher ;
- un serveur `RUNNING` a environ 1 % de chances d'être indisponible à une mesure, ce qui alimente le calcul de disponibilité ;
- un serveur `OFFLINE` produit des mesures marquées indisponibles, et un serveur en `MAINTENANCE` n'en produit aucune ;
- les mesures de plus de 24 heures sont supprimées, pour que la table ne grossisse pas indéfiniment ;
- un verrou empêche deux cycles de s'exécuter en même temps si l'un dure trop longtemps.

**La disponibilité** est le rapport entre le nombre de mesures « en ligne » et le nombre total de mesures sur la période choisie.

**Les alertes** sont évaluées après chaque mesure. Un seuil porte sur le CPU ou la RAM, avec une valeur et une gravité (INFO, WARNING, CRITICAL). À la création d'un serveur, deux seuils par défaut sont ajoutés : CPU supérieur à 90 % (critique) et RAM supérieure à 85 % (avertissement).

Si la mesure dépasse le seuil, une alerte est créée, **sauf s'il existe déjà une alerte non résolue pour ce seuil**. Cette règle évite qu'un serveur resté à 95 % de CPU génère une alerte toutes les dix secondes. Le cycle de vie est : ouverte, acquittée (quelqu'un s'en occupe), résolue. Une alerte résolue ne peut plus changer d'état ; si le dépassement continue, une nouvelle alerte est créée à la mesure suivante.

Supprimer un seuil résout ses alertes ouvertes puis le supprime logiquement : l'historique des incidents est conservé.

## 7. Interface

- **Un formulaire générique.** Les sept ressources modifiables (projets, équipes, environnements, serveurs, applications, utilisateurs, seuils) partagent un composant `ResourceForm` : chaque page décrit ses champs, le composant gère l'envoi, les erreurs et l'état. Cela évite sept formulaires quasi identiques.
- **Des filtres dans l'URL.** Les filtres sont de simples formulaires GET : la page serveur lit les paramètres et interroge l'API. Une vue filtrée peut donc être partagée ou rechargée.
- **Une actualisation périodique.** Un petit composant appelle `router.refresh()` toutes les dix secondes : les Server Components sont recalculés sans recharger la page. Un mécanisme de WebSocket serait disproportionné pour une mesure toutes les dix secondes.
- **Des graphiques en SVG** écrits dans le projet, sans bibliothèque : courbes CPU et RAM, barres de répartition.
- **Les états limites** sont gérés : écrans de chargement, page d'erreur avec bouton « Réessayer » quand l'API est injoignable, page « introuvable ».

## 8. Conteneurisation et déploiement

- **Dockerfiles en deux étapes.** La première compile ; la seconde ne garde que le résultat, avec les dépendances de production. Les conteneurs s'exécutent avec l'utilisateur `node`, pas en administrateur. Le frontend utilise la sortie `standalone` de Next.js pour une image légère.
- **`npm ci`** installe exactement les versions du fichier de verrouillage.
- **Ordre de démarrage.** La base et l'API ont un contrôle de santé, et `depends_on` avec `service_healthy` impose : base, puis API, puis site.
- **Persistance.** Les données PostgreSQL sont dans un volume nommé `pgdata` : elles survivent à `docker compose down`.
- **Secrets.** Ils sont lus dans un fichier `.env` exclu du dépôt. Le fichier Compose refuse de démarrer si `DB_PASSWORD`, `JWT_SECRET` ou `ADMIN_PASSWORD` manquent.
- **Réseau.** Le site communique avec l'API par le nom de service Docker (`http://backend:3001`), ce qui explique pourquoi l'adresse de l'API est une variable d'environnement et non `localhost`.

L'application a été déployée et vérifiée sur une machine virtuelle Ubuntu Server 24.04 sous VirtualBox, avec une redirection de port pour y accéder depuis le poste hôte.

## 9. Qualité

- **Tests unitaires** (`npm test`) : guard des rôles, détection et non-duplication des alertes, bornes du simulateur, limiteur de connexion.
- **Test de bout en bout** (`scripts/smoke-test.mjs`) : une quarantaine de vérifications contre l'API réelle, dont les droits de chaque rôle, les règles de cohérence, l'apparition d'une alerte après un seuil bas, la conservation de l'historique après suppression du seuil et le blocage après des échecs de connexion.
- **Intégration continue** : un workflow GitHub Actions construit les conteneurs, exécute les tests unitaires puis le test de bout en bout à chaque push.
- **Documentation de l'API** : Swagger est servi sur `/docs`.

## 10. Limites et pistes d'amélioration

- **Migrations.** Le schéma est créé par `synchronize` de TypeORM (`DB_SYNC=true`). C'est pratique pour ce projet ; en production, des migrations versionnées seraient nécessaires.
- **HTTPS.** Le déploiement est en HTTP. Un reverse proxy (Caddy ou Nginx) et `COOKIE_SECURE=true` seraient indispensables hors réseau local.
- **Collecte réelle.** Le simulateur serait remplacé par un agent de collecte (node_exporter, Prometheus).
- **Alertes de disponibilité et notifications.** Aujourd'hui, seuls le CPU et la RAM déclenchent des alertes, et aucune notification n'est envoyée.
- **Limiteur de connexion.** Il est en mémoire, donc propre à une instance ; avec plusieurs instances, il faudrait un stockage partagé.
- **Dépendances.** `npm audit` signale trois alertes de gravité modérée dans `glob` et `minimatch`, dépendances de TypeORM 0.3. Elles n'interviennent pas sur des données fournies par l'utilisateur, mais une mise à jour majeure de TypeORM les corrigerait.

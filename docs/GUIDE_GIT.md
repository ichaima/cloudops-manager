# Publier le projet sur https://github.com/ichaima

## 1. Préparer
Installer Git (https://git-scm.com), décompresser le zip, puis ouvrir un terminal **dans le dossier `cloudops-manager`** (celui qui contient `docker-compose.yml`).

```bash
git config --global user.name "Votre Nom"
git config --global user.email "votre-email-github@exemple.com"
```

## 2. Créer le dépôt vide
Sur GitHub : **+** → **New repository** → nom `cloudops-manager` → Public (ou Private, puis inviter le professeur dans Settings → Collaborators).
Ne cochez **ni** README, **ni** .gitignore, **ni** licence.

## 3. Envoyer le code, en commits lisibles
Lancer les lignes une par une :

```bash
git init -b main

git add .gitignore README.md docker-compose.yml .env.example
git commit -m "Structure du projet et Docker Compose"

git add backend
git commit -m "API NestJS : authentification, ressources, monitoring et alertes"

git add frontend
git commit -m "Interface Next.js : dashboard et gestion"

git add scripts docs .github
git commit -m "Tests, integration continue et documentation"

git status
git remote add origin https://github.com/ichaima/cloudops-manager.git
git push -u origin main
```

Git ouvre en général une fenêtre de connexion. S’il demande un mot de passe dans le terminal, il faut un **jeton** et non le mot de passe GitHub : Settings → Developer settings → Personal access tokens → Fine-grained tokens, accès à ce seul dépôt, permissions **Contents** et **Workflows** : Read and write (la seconde sert au fichier de CI). Ne partagez ce jeton avec personne.

## 4. Vérifier
- Le fichier `.env` ne doit **pas** apparaître sur GitHub (seulement `.env.example`).
- `node_modules` ne doit pas apparaître.
- Test final : cloner dans un autre dossier et suivre le README.

Ouvrez ensuite l’onglet **Actions** du dépôt : la coche verte indique que les tests et Docker fonctionnent. En cas de croix rouge, ouvrez l’étape en échec et copiez son message.

## 5. Modifications suivantes

```bash
git add -A
git commit -m "Description du changement"
git push
```

## Problèmes fréquents

| Message | Solution |
|---|---|
| `remote origin already exists` | `git remote set-url origin https://github.com/ichaima/cloudops-manager.git` |
| `rejected ... fetch first` | Le dépôt n’était pas vide : `git pull --rebase origin main` puis `git push` |
| `Repository not found` | Vérifier le nom du dépôt et le compte connecté |

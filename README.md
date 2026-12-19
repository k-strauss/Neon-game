# Neon-game

Plateforme de jeux navigateur gratuite, construite avec HTML, CSS, JavaScript et Rust/WebAssembly.

## Structure

- `assets/css/` : styles du site et des jeux.
- `assets/js/` : interface, audio et sauvegardes navigateur.
- `assets/images/` et `assets/sounds/` : ressources visuelles et sonores.
- `rust/` : moteur Rust compilé en WebAssembly.
- `.github/workflows/` : automatisation CI/CD et publication GitHub Pages.

## Développement

Le dépôt utilise un workspace Cargo à la racine. Le crate WebAssembly se trouve dans `rust/`.

Le premier jeu prévu est un platformer rythmique original de style géométrique néon.


## Fonctionnalités actuelles — Neon Dash

- Jeu de plateforme rythmique avec séquences de course et de vaisseau.
- Moteur Rust/WebAssembly avec simulation JavaScript de secours.
- Mode pratique avec checkpoints, orbes et pads.
- Statistiques locales : records, victoires, morts et tentatives.
- Collection de quatre badges avec descriptions, état verrouillé/débloqué et notification lors d'un déblocage.
- Progression conservée dans le stockage local du navigateur.

Les données de progression sont enregistrées sur l'appareil utilisé et ne sont pas synchronisées entre navigateurs.


## Phase 12 — Finalisation et contrôles

Le workflow de publication vérifie maintenant la syntaxe JavaScript, exécute les tests unitaires Rust, compile le moteur en WebAssembly puis prépare et publie le site sur GitHub Pages. L'activation de GitHub Pages est demandée automatiquement au workflow.

Les tests du moteur couvrent le démarrage, le saut, les collisions, les checkpoints du mode pratique, la poussée du vaisseau et la fin du niveau.


### Publication GitHub Pages

Le workflow valide et prépare toujours l'artefact du site. Le déploiement automatique s'exécute dès que GitHub Pages est activé dans les paramètres du dépôt. Pour autoriser cette dernière étape, ouvrir **Settings → Pages → Build and deployment**, puis choisir **GitHub Actions** comme source. Le jeton d'automatisation actuel ne dispose pas des droits d'administration nécessaires pour créer lui-même le site Pages.

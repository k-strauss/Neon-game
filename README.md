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

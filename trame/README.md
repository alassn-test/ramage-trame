# Trame

Studio de composition musicale dans le navigateur, en français : séquenceur, piano roll, arrangement, sons, mixeur, courbes, export.

## Ouvrir

Double-cliquez sur `index.html`. Rien à installer, rien à compiler. Une connexion ne sert qu'à charger la police Archivo ; sans elle, Arial prend le relais.

## Fichiers

- `js/core.js` modèle du projet, réglages, historique, stockage
- `js/dsp.js` percussions, cordes, étirement, WAV, MIDI, ZIP
- `js/engine.js` moteur Web Audio, effets, lecture, rendu hors ligne
- `js/library.js` sons, kits, morceaux d'exemple, générateur d'idées
- `js/ui.js`, `js/grid.js`, `js/panels.js`, `js/app.js` interface
- `vendor/lamejs.iife.js` encodeur MP3, licence LGPL 3.0 (`vendor/lamejs-LICENSE.txt`)
- `replica/` reconnaissance, comparaison de fonctions, tests
- `tests/` à lancer avec Node et Playwright

## Vérifier

    LC_ALL=C.UTF-8 node tests/actions.cjs     usage réel, 78 vérifications
    node tests/host.cjs                       comportement dans une page claude.ai simulée
    node tests/perf.cjs 0 8                   tenue de la lecture en direct
    node tests/render.cjs <dossier> all       rendu des morceaux d'exemple en WAV
    node tests/shot.cjs <dossier>             captures d'écran

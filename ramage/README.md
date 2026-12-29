# Ramage

Studio de voix dans le navigateur, en français : faire lire un texte, mélanger des voix, copier la sienne, monter un dialogue, changer la voix d'un enregistrement, ajouter des bruitages. Tout est calculé sur l'appareil, sans compte ni crédits.

## Ouvrir

Le moteur a besoin d'un petit serveur local (un double-clic sur `index.html` ne suffit pas) :

    cd ramage
    python3 -m http.server 8080

puis ouvrez http://localhost:8080. Rien d'autre à installer, et cela marche sans connexion.

## Fichiers

- `js/worker.js` le moteur : modèles, spectre, transfert de timbre
- `js/moteur.js` pilotage : phrases, voix, enchaînement
- `js/texte.js` nombres, heures, prix, sigles, découpage
- `js/oiseaux.js` les plumages et leurs mélanges
- `js/son.js` écoute, effets, WAV, MP3, ZIP, SRT ; `js/bruitages.js` les 22 bruitages
- `js/garde.js` stockage ; `js/app.js` et `js/vues.js` l'interface
- `models/` Supertonic 3 et OpenVoice V2 réduits à 8 bits ; `licences/` leurs textes

## Règles

Les voix de Supertonic 3 sont sous licence OpenRAIL-M : usage commercial permis, mais pas pour tromper, usurper une identité, nuire à des mineurs, désinformer ou donner un avis médical, et il faut signaler une voix de synthèse qui pourrait passer pour réelle. Ces règles suivent les fichiers. Ne copiez une voix qu'avec l'accord de la personne.

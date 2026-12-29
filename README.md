# ramage-trame

Deux logiciels en français qui tournent dans le navigateur.

- [`ramage/`](ramage/README.md) : studio de voix (lecture de texte, mélange et copie de voix, dialogues, bruitages)
- [`trame/`](trame/README.md) : studio de composition musicale

## Utiliser sur son ordinateur

Bouton vert **Code → Download ZIP**, puis décompressez.

- **Trame** : double-cliquez sur `trame/index.html`.
- **Ramage** : il faut un petit serveur local. Avec Python installé, dans un terminal ouvert dans le dossier décompressé :

      python -m http.server 8080 --directory ramage

  puis ouvrez http://localhost:8080.

Les licences des voix et des outils utilisés par Ramage sont dans `ramage/licences/`.

# Vérifications

| Quoi | Commande |
|---|---|
| Nombres, heures, prix, découpage | `node tests/texte.cjs` |
| Actions de l'interface (moteur factice) | `node tests/actions.cjs parler`, puis `dialogue`, `voix fichier.wav`, `hote` |
| Vrai moteur, de bout en bout | `node tests/moteur.cjs dossier` (avec un `ref.wav` de voix dans le dossier) |
| Démarrage dans un cadre isolé | `node tests/cadre.cjs meme`, `isole`, `sansfetch` |
| Contrastes, dont 400 mélanges | `node tests/contraste.cjs` |
| Captures | `node tests/vue.cjs dossier 390 844 light parler voix` |

Non vérifié : écoute par une personne, Safari et Firefox, un vrai téléphone, un vrai micro, la page ouverte dans un vrai compte.

# Tests

Date : 2026-12-29. Chromium sans écran, 4 cœurs. Lancés avec `tests/*.cjs`.

| Parcours | Ce qui est vérifié | Résultat |
| --- | --- | --- |
| F01 Rythme | ajouter, enlever, peindre, force, roulement, doubler, couper, isoler, annuler | réussi |
| F02 Arrangement | poser, déplacer, répéter, couper, dupliquer, supprimer, boucler, renommer une piste | réussi |
| F03 Mélodie | poser, déplacer, étirer, copier, accords, gamme, arpège, copier-coller, idées pour chaque son | réussi |
| F04 Automation | depuis un bouton d'effet, courbe créée, point ajouté | réussi |
| F05 Voix | prise de 2 s posée au bon endroit, micro simulé | réussi |
| F06 Export | MP3 256 kbit/s, WAV 24 bits, ZIP des pistes, MIDI, chacun relu par un autre outil | réussi |
| F07 Reprise | sauvegarde automatique, rechargement, fichier rouvert dans un navigateur neuf, sons compris | réussi |
| Lecture | 8 s sur deux morceaux d’exemple (afro et house), 60 images par seconde, aucune note en retard | réussi |
| Téléphone | 390 px, toucher, aucun débordement | réussi, émulation seulement |

Non vérifié : écoute à l'oreille, vrai clavier MIDI, vrai micro, Safari, Firefox, vrai téléphone.

## Défauts trouvés et corrigés

- L'onglet actif, les outils et les boutons M, S n'affichaient pas leur état.
- Le menu d'aimantation était blanc sur blanc en thème clair.
- Les noms de pistes et de clips étaient coupés net.
- Un double-clic sur une courbe effaçait le point qu'il venait de créer.
- L'import MIDI ignorait les pistes au-delà de la douzième.
- Les envois n'étaient pas automatisables.
- Le blanc sur rouge du bouton principal manquait de contraste (4,1 pour 4,5 requis).
- Trois morceaux d’exemple dépassaient légèrement 0 dB en crête réelle.

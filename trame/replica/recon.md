# Reconnaissance : station de composition sur ordinateur

Périmètre : composer, arranger, mixer et exporter un morceau, sans extension tierce.
Pour : quelqu'un qui veut faire un morceau aujourd'hui, en français, sans installer de logiciel.
Date : 2026-12-29

Les pages ci-dessous ont été consultées par résumé de recherche, pas lues une à une.

## Sources

| # | Source | Ce qu'on y prend |
| --- | --- | --- |
| 1 | [Séquenceur](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/channelrack.htm) | une ligne par son, une case par pas, volume et panoramique par ligne |
| 2 | [Piano roll](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll.htm) | dessin, accords, gammes, glissés, notes fantômes, bande de force |
| 3 | [Arrangement](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist.htm) | clips de motif, d'audio et d'automation sur des pistes libres |
| 4 | [Méthode de travail](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_workflow.htm) | motif, puis arrangement, puis mixeur, puis export |
| 5 | [Fenêtres](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_interface.htm) | cinq fenêtres flottantes |

## Boucle centrale

Écrire un motif, l'entendre tout de suite, le poser sur une ligne de temps, équilibrer, exporter.

## Écrans de Trame

| ID | Écran | Accès | Rôle |
| --- | --- | --- | --- |
| S01 | Arrangement | toujours en haut, onglet « Morceau » sur téléphone | poser, couper, répéter les clips |
| S02 | Séquenceur | onglet | rythmes à la case, force, roulements |
| S03 | Piano roll | onglet | notes, accords, gamme, glissés |
| S04 | Son | onglet | réglages de l'instrument, échantillon |
| S05 | Mixeur | onglet | volumes, effets, envois |
| S06 | Courbes | onglet | automation |
| S07 | Sons | panneau de gauche | bibliothèque, import, micro |
| S08 | Exporter | bouton en haut à droite | MP3, WAV, pistes, MIDI |

## Parcours

- F01 Écrire un rythme et l'entendre : S02, 2 clics.
- F02 Poser un motif sur le morceau : S01, 1 clic.
- F03 Écrire une mélodie dans la gamme : S03, 1 clic par note.
- F04 Automatiser un réglage : S05, S06, 3 clics.
- F05 Enregistrer une voix : S07, S01, 3 clics.
- F06 Exporter un MP3 : S08, 2 clics.
- F07 Reprendre le travail plus tard : menu, « Mes projets ».

## Modèle de données

Projet 1-n Son, 1-n Motif, 1-n Clip, 1-n Courbe, 1-16 Tranches de mixeur.
Motif : longueur et notes par son. Clip : motif, audio ou courbe, piste, début, longueur, décalage.

## Hors périmètre

- Extensions VST : un navigateur ne peut pas les charger.
- Sons, instruments et morceaux d'usine de l'original : sous licence, rien n'en est repris.
- Nom, logo, textes, couleurs et code de l'original.

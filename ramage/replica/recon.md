# Reconnaissance

But : un studio de voix gratuit, en français, que l'on utilise soi-même. Seules les fonctions sont reprises ; ni code, ni textes, ni visuels, ni nom de l'original.

Fonctions relevées dans la documentation publique de l'éditeur (décembre 2026) :
- voix et bibliothèque : https://elevenlabs.io/docs/overview/capabilities/voices
- création par description : https://elevenlabs.io/voice-design
- copie instantanée, une à deux minutes d'extrait : https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/instant-voice-cloning
- changement de voix : https://elevenlabs.io/docs/overview/capabilities/voice-changer.md
- studio long format : https://elevenlabs.io/docs/eleven-creative/products/studio

Reproches lus dans les avis publics : prix jugés peu clairs, crédits perdus, corrections facturées (https://www.trustpilot.com/review/elevenlabs.io?page=7). D'où trois choix : aucun crédit, « autre interprétation » sans limite, calcul sur l'appareil.

## Moteurs comparés
| Moteur | Licence | Français | Copie de voix | Décision |
|---|---|---|---|---|
| Supertonic 3 | OpenRAIL-M (usage commercial permis, usages nuisibles interdits) | oui, 31 langues | non | retenu pour la parole |
| OpenVoice V2 | MIT | toutes langues | oui, timbre | retenu pour la copie et le changement de voix |
| Pocket TTS | CC-BY 4.0, copie de voix derrière un accord à signer | oui | oui | écarté : l'accord doit être signé par la personne elle-même |
| Kokoro | Apache 2.0 | une voix | non | écarté |
| Piper | selon la voix | oui | non | écarté : moins naturel, phonétiseur à part |

## Mesures (voix fabriquées en français, notées par des programmes, pas par des personnes)
- Compression 8 bits : note globale DNSMOS 3,44 contre 3,46 à l'origine, même taux de mots mal reconnus (8,1 %, Whisper small). Dans le navigateur, sur un autre texte : 3,42 à 3,44.
- Copie de voix, 6 personnes et 2 voix porteuses chacune : ressemblance de 0,24 à 0,61, moyenne 0,53. Avant la copie : -0,04 à 0,55, moyenne 0,21. Entre deux moitiés d'un même enregistrement : 0,65 à 0,87. Une personne sur six reste mal copiée (0,24 et 0,29).
- Changement de voix : ressemblance de 0,30 à 0,43 à la voix visée en Python, de 0,18 à 0,28 dans le navigateur, contre 0,07 à 0,23 au départ. 16 à 27 % des mots mal reconnus, sur des enregistrements qui n'en étaient pas exempts.
- Accentuer le timbre (1,3 et 1,6) ou passer deux fois : essayé, moins ressemblant ou moins compréhensible. Écarté.
- Vitesse ici, sur un seul cœur : 1 s de voix en 0,8 s ; avec copie de voix, 3 s ; changement de voix, 2 s.

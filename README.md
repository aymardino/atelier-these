# Atelier de thèse

Une app web personnelle pour apprendre pendant une thèse : formations, quiz à révisions espacées, lectures, temps de travail,
registre d'usage de l'IA. Elle s'installe sur le téléphone et marche hors ligne.

**Ce dépôt ne contient que le code.** L'app est vide tant qu'elle n'est pas reliée à un dépôt GitHub privé, qui contient les
formations, les notes et les trouvailles de l'agent de veille.

## Comment c'est fait

| Fichier | Rôle |
| --- | --- |
| `index.html` | La page, et la règle de sécurité qui n'autorise que `api.github.com` |
| `app.js` | L'affichage et les actions |
| `langue.js` | La version anglaise de l'interface. Les textes français restent dans `app.js` |
| `apparence.js` | Clair, papier ou sombre, choisi avant le premier affichage |
| `stockage.js` | L'enregistrement sur l'appareil et la synchronisation avec GitHub |
| `fusion.js` | La règle qui réunit deux appareils : pour chaque fiche, la plus récente gagne |
| `sw.js` | Le mode hors ligne |
| `tests/` | Les tests de la fusion |

Ni framework, ni compilation : ce qui est dans le dépôt est ce qui s'exécute. Les raisons sont dans [DECISIONS.md](DECISIONS.md).

## Lancer en local

```bash
python -m http.server 8000      # puis http://localhost:8000
node --test tests/fusion.test.mjs
```

## Mettre en ligne

*Settings → Pages → Build and deployment → Source : GitHub Actions.* Ensuite, chaque envoi sur `main` passe les tests puis met
l'app à jour.

## Le jeton GitHub

Jeton « fine-grained », limité au seul dépôt de données, avec *Contents : Read and write*, et *Actions : Read and write* pour
lancer l'agent depuis l'app. Il est gardé dans le navigateur de l'appareil. Les autres pages publiées sous la même adresse
`pseudo.github.io` partagent ce stockage : n'y publie que du code à toi. En cas de doute, supprime le jeton sur GitHub, l'accès est
coupé aussitôt et les données restent dans le dépôt.

Polices : Barlow, licence OFL (`fonts/LICENSE`).

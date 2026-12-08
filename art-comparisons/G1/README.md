# G1 — Morphologie des montagnes (prototypes non adoptés)

Statut : **en attente du choix de l'auteur**. Aucun preset du studio ni fichier `src/` modifié par cette comparaison.

Rejouer depuis la racine, avec les deux serveurs locaux lancés :

```powershell
npm run dev
npm run dev:reader
npx tsx art-comparisons/G1/capture.ts
```

Le script charge le vrai Full JSON Mundokaï3, les assets KayKit actuels et la seed509389235. Les plaines sous1.4 unité, les côtes/masques, les polygones XY et les IDs restent intacts. Seule la hauteur des massifs est interpolée sur un réseau de contrôle triangulé ; A ajoute un relief de crêtes déterministe. Les altitudes des objets/lieux/tracés sont reposées par delta ; leurs X/Z ne changent pas.

- **A — Crêtes fines** : réseau de contrôle3 sommets, détails de crête0.34 ; silhouette plus découpée et petits plans rocheux.
- **B — Grandes facettes** : réseau8 sommets, sans ajout de petites crêtes ; masses plus calmes/lisibles, au risque de tendre vers une pyramide sur certains sommets.

Amplitude maximum identique, neige du nord et des sommets commune aux deux. Les couleurs proviennent du même masque d'altitude de base pour ne pas introduire un arbitrage de palette dans G1. La référence récente est `reference/style_target_review.png` ; sa géographie n'est pas reproduite. Le nord beige de cette image n'est pas repris : le nord des prototypes est enneigé.

`cameras.json` verrouille le cadrage ; `metrics.json` contient les mesures réelles. Les deux détails ont20 appels de rendu et180938 triangles sous Chromium SwiftShader, **pas une mesure FPS sur GPU matériel**. Coût géométrique identique : le nombre de sommets/triangles reste constant.

`a-global.png`, `a-detail.png`, `b-global.png`, `b-detail.png` sont des captures du viewer Three.js réel. `comparison.html` les dispose côte à côte. Les ZIP sont des scènes baked de travail ; le mode de normales plates commun aux deux est appliqué par le script de capture dans le renderer (pas dans le bundle). Rejouer le script pour reproduire exactement la comparaison, plutôt que présumer que l'ouverture directe du ZIP suffit à adopter le preset.

Forêts, échelle des arbres, eau et implantations restent ceux du POC : ce ne sont pas les gates G2–G5 et ne sont pas présentés comme achevés artistiquement. Le choix final de morphologie appartient à l'auteur ; aucun silence n'est une validation.

Le masque provisoire de neige du nord utilise v normalisé, commun aux deux. Il ne prétend pas encore exploiter température/précipitations ; la solution climatique et le matériau neige relèvent du jalon G3.

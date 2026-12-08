# AGENTS.md — Azgaar → Diorama 3D

## Mission
Construire un POC autonome **Azgaar JSON Full → diorama fantasy 3D stylisé → SceneBundle portable**, puis un **mini-éditeur artistique** (végétation, sol, altitude). Le résultat doit pouvoir être affiché plus tard dans Multitude sans y embarquer l'éditeur ni modifier sa géographie canonique.

Les derniers retours explicites et la dernière image validée priment. Cible actuelle : diorama fantasy non photoréaliste, crêtes fines et abaissées, paysages continentaux diversifiés, petits arbres Quaternius en masses contiguës, recette de rendu M3 conservée, lieux rouges limités au continent ouest. Références : `reference/style_target_review.png` pour le style et `reference/biome_inspiration.png` pour la diversité/échelle ; `style_reference.png` est historique. Pas de forêt réaliste exhaustive ni de rendu criard.

## Priorité documentaire
1. Demande actuelle de l'utilisateur et retours visuels les plus récents.
2. `docs/EDITOR_SPEC.md` et `docs/ART_DIRECTION.md` (décisions V2).
3. `docs/SCENEBUNDLE_CONTRACT.md` et `docs/ROADMAP.md`.
4. `docs/ETUDE_RND_V1.md` et `docs/BRIEF_BUILD_V1.md` (socle initial ; V2 prévaut en cas d'écart).

## Méthode de travail — ni bureaucratie ni improvisation
- **Petite tâche :** comprendre → modifier → vérifier. Aucun rituel multi-agent obligatoire.
- **Tranche significative :** identifier les inconnues, décider des frontières, découper en unité démontrable, implémenter, tester, regarder le résultat dans le navigateur, inscrire la décision importante dans `docs/DECISIONS.md`.
- **Chantier incertain :** utiliser un explorateur pour vérifier sources/API/alternatives avant de choisir. Ne pas transformer chaque question mineure en recherche exhaustive.
- Après chaque jalon, mettre à jour **une ligne** de `docs/ROADMAP.md` : fait / en cours / bloqué, preuve test et capture, prochain pas.
- Corriger les vrais problèmes avant de polir ou multiplier les abstractions. Expliquer honnêtement ce qui est encore placeholder ou non testé.

## Sous-agents : rôles et coordination
Les rôles disponibles dans `.codex/agents/` sont `explorateur`, `architecte`, `developpeur`, `testeur`, `directeur_artistique`.
- **Explorateur :** vérifie hypothèses, recherche bibliothèques et APIs, compare options et apporte des références. Ne modifie pas le code.
- **Architecte :** vérifie formats, séparation import/génération/viewer/éditeur, portabilité et risques de dette. Ne modifie pas le code.
- **Développeur :** implémente un morceau explicitement délimité ; rend compte des fichiers et tests. Plusieurs développeurs simultanés seulement si leurs fichiers sont disjoints.
- **Testeur :** teste et critique les flux réels, défauts de données, UX du pinceau, régressions, performances. Par défaut lecture/revue ; peut écrire des tests si le coordinateur lui attribue explicitement `tests/`.

**Ne pas lancer quatre agents à chaque tour.** Favoriser au maximum 2–3 sous-agents simultanés pour des tâches indépendantes. L'agent principal est le coordinateur/intégrateur : il attribue les fichiers, attend les retours, résout les conflits et assume le résultat final. Les sous-agents partagent les droits du parent : les consignes « lecture seule » de rôle sont comportementales, pas une sandbox de sécurité.

## Frontières et invariants
- React/Vite/TypeScript strict ; Three.js + React Three Fiber. Pas de backend, auth, IA, Supabase ou modifications du repo Multitude.
- L'**Azgaar source est immuable**. La génération est reproductible avec une seed ; les retouches sont **des overrides non destructifs** avec undo/redo.
- Séparer `azgaar/`, `generation/`, `viewer/`, `editor/`, `export/` et une UI de démonstration. Ne pas glisser du code d'éditeur dans le viewer portable.
- **SceneBundle = affichage seul**, pas d'éditeur ; **projet éditable = source + paramètres + strokes/overrides**. Respecter version, coordonnées et IDs Azgaar ; pas de faux IDs Multitude.
- Les frontières politiques, la hiérarchie des lieux et les données de lore ne changent jamais lorsqu'on peint sol, arbres ou altitude.
- Les placeholders techniques doivent être identifiés. Ne pas revendiquer une fidélité visuelle ou un support Azgaar réel sans vérification.
- Préférer quelques modèles végétaux harmonisés, des arbres plus petits et des bosquets compacts pouvant se toucher, sans simulation arbre par arbre exhaustive. Ne pas construire un éditeur Blender bis.

## Check-up de qualité
- Après changement de logique : `typecheck`, tests ciblés, puis build lorsque la tranche est prête.
- Après changement visuel/éditeur : ouvrir le navigateur si possible, capturer une vue globale ET une vue rapprochée, comparer à la référence prioritaire `reference/style_target_review.png`, tester au moins un trait de pinceau, Undo/Redo et navigation.
- Après changement de données/export : tester un round-trip projet éditable et un round-trip SceneBundle dans un lecteur indépendant.
- Signaler tout test non exécuté, avec raison. Ne pas inventer FPS, screenshots ou validation utilisateur.
- Avant livraison : lister ce qui marche, les limites connues, preuves (tests/captures), dépendances/assets et le prochain jalon.

## Scope creep et liberté de décision
Tu peux expérimenter librement dans une branche ou un module isolé. Supprime les expériences non retenues. Demande une décision utilisateur seulement lorsqu'elle change sensiblement l'identité visuelle, impose un coût/licence, nécessite un actif absent, ou rompt un contrat d'intégration. Sinon, prends une décision réversible et documente-la brièvement.

## Direction artistique : l'auteur valide, Codex réalise

- **Dernier retour auteur, après G5 : la base est acceptée uniquement pour avancer ; sa qualité visuelle n’est pas validée.** Passer à une vraie couche de textures, shading et outils de matériaux ; supprimer la grille visuelle de l’eau et adoucir le sol. Autorisation d’une passe cohérente de matériaux/éclairage/assets, sans nouvelle sollicitation à chaque réglage ou petit pas. Montrer un avant/après substantiel testé ; ne pas figer les anciens presets comme résultat abouti.

- La direction artistique cible est définie par les **derniers retours explicites de l'utilisateur** et la **dernière image validée**, et non par les instructions anciennes devenues contradictoires. Avant la prochaine passe artistique, réconcilier `docs/ART_DIRECTION.md` avec ces retours ; ne pas les mélanger silencieusement.
- Codex reste autonome sur les choix **techniques, réversibles et sans impact visuel significatif**. Il ne demande pas une approbation pour chaque paramètre, fonction, shader ou correction de bug.
- Pour chaque **arbitrage artistique structurant** (morphologie des montagnes, style/échelle/densité des forêts, palette neige/biomes, langage visuel de l'eau, traitement lumière/ombres, échelle des implantations), activer le protocole `docs/ART_REVIEW_PROTOCOL.md`.
- Avant de figer une direction artistique non encore validée, produire **2 variantes A/B réellement rendues dans l'application**, aux mêmes source Azgaar, seed, caméra, zoom et cadrage. N'en faire 3 que si deux options ne suffisent pas. Présenter des différences qui comptent visuellement, pas deux nuances invisibles.
- Solliciter une **décision courte** : visuels côte à côte, A/B, compromis, coût technique/performance, recommandation motivée, question unique « A, B, ou à ajuster ? ». Ne pas exposer des paramètres bruts si l'auteur peut juger un résultat.
- **Format préféré par l’auteur : question Codex intégrée.** Présenter d’abord les captures réelles, puis utiliser `request_user_input_async` si disponible (sinon `request_user_input` lorsque le mode l’autorise), avec une question courte et 2–3 choix clairs. Continuer les tâches indépendantes pendant l’attente ; seule l’intégration dépendante du choix attend une réponse explicite. Si aucun outil de question n’est disponible, poser une seule question courte dans la réponse finale. Ne pas répéter la question ni demander de reconfirmer un choix déjà validé. Les checks techniques restent autonomes.
- **Suspendre l'intégration finale du choix artistique jusqu'à réponse explicite.** Les prototypes restent sur presets/branches isolés ; continuer éventuellement des tâches techniques indépendantes. Ne jamais transformer un silence en validation.
- Une fois l'option choisie, consigner le choix dans `docs/DECISIONS.md`, mettre à jour les presets/art direction puis implémenter. Un choix validé ne doit pas être rouvert à chaque build sans élément nouveau.
- Regrouper les détails liés dans une seule revue. Viser **4–5 checkpoints artistiques majeurs** sur la passe complète ; un nouveau checkpoint hors jalon n'est justifié que par une divergence importante ou une conséquence coûteuse/difficilement réversible.
- Les captures servent de preuves : ce sont des **screenshots du moteur Three.js réel**, jamais des images générées par une IA présentées comme exécution du code. Si la capture est impossible, signaler le blocage au lieu d'inventer une validation.
- Le sous-agent `directeur_artistique` critique, propose et compare. **Il ne valide jamais à la place de l'utilisateur**, et n'est pas sollicité à chaque petit changement. L'agent principal présente la décision et attend la réponse.
- Si le mode d'exécution ne permet pas de demander une décision interactive, produire un dossier de revue et **arrêter uniquement la tranche artistique bloquée** ; ne pas choisir silencieusement.


## Dernier retour auteur — M3

Les valeurs demandées sont enregistrées exactement dans `STORYBOOK_SURFACE` (eau RGB25/120/159 = #19789f). Exclure les variantes KayKit `Tree_3_*` du casting actuel, masquer les maisons sans supprimer les lieux Azgaar. Réduire les arbres et densifier les bosquets avec mesure du coût. Corriger la quasi-absence des herbes/buissons/rochers avec les modèles déjà présents ; attendre les futurs assets choisis par l'auteur, ne pas faire un nouveau casting externe. La direction M2 est jugée plus agréable, pas finale. Continuer à rapprocher volumes, regroupements et transitions de l'image cible ; ne pas confondre la liste de corrections avec tout le plan artistique restant.

## Dernier retour auteur — M4, continent et biomes par État

Priorité à la richesse territoriale, avec moins de changement à l'identité de rendu M3. Chaque État terrestre devient une zone naturelle identifiable : survol léger + nom discret, clic + sélection/nom clairs. La nouvelle image `reference/biome_inspiration.png` guide uniquement diversité/échelle, pas le style. Palette de sol et nature Quaternius 150+ remplacent le casting nature actuel ; MegaKit uniquement arbres rouges. Réintroduire au maximum3 châteaux rouges (capitales),8 stands de tir à l'arc rouges (villes),12 petites maisons rouges (villages), liés aux vrais lieux Azgaar. Les packs Craftpix optionnels restent hors export faute de droits compatibles avec un SceneBundle réutilisable ; aucun achat. Réglages M3 conservés exactement, source/biomes canoniques/IDs/relief/côtes préservés. Le profil artistique régional est explicite et portable, pas une modification des biomes source. Conserver les profils historiques pour les anciens projets.

## Dernier retour auteur — M5, priorité au continent ouest

Conserver les réglages de rendu. Remplacer80% de la surface non montagneuse de Yultoch par une forêt amazonienne dense ; protéger hauts reliefs et pentes. Retirer la glace du côté est d'Ulagon, garder l'ouest glaciaire. Sélectionner les vrais lieux sur le continent ouest, sans les déplacer. Le profil explicite `western-continent-v1` et `settlementFocus:west` préservent les replays historiques M4. Deux variantes de canopée dérivées du même pack Quaternius CC0 permettent une densité accrue sous le même budget de triangles. Ouvrir sur le continent ouest avec bouton dédié, conserver la vue globale.

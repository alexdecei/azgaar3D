# Codex — Décision assets KayKit / Azgaar Diorama 3D

Tu travailles sur le POC autonome **Azgaar → Diorama 3D**, dont le harnais et les décisions sont définis dans `AGENTS.md`, `docs/ART_DIRECTION.md`, `docs/EDITOR_SPEC.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md` et le contrat SceneBundle. Ce message est une **mise à jour de direction artistique et du pipeline d’assets**, PAS une demande de recommencer le projet ni de remplacer son architecture.

## Décision de l’auteur — désormais prioritaire

**KayKit — Forest Nature Pack (Kay Lousberg) devient la bibliothèque principale des assets naturels.**

Sources officielles :
- https://kaylousberg.com/game-assets/forest-nature-pack
- https://kaylousberg.itch.io/kaykit-forest
- Téléchargement : https://kaylousberg.itch.io/kaykit-forest/purchase

Le style du pack est validé comme direction de départ pour les arbres, buissons, herbes, rochers et certaines pièces de terrain. La **référence artistique ultime demeure `reference/style_reference.png`** : carte-diorama douce, reliefs arrondis, volumes réels, grands arbres symboliques assez peu nombreux, matériaux mats, couleurs naturelles. Ne rends PAS tous les modèles du pack à l’écran. Ne crée PAS une forêt dense. Ne transforme PAS la carte en plateau de tuiles répétitives.

### Versions : bien distinguer les licences d’accès

Le site de l’auteur distingue :
- **FREE** : plus de 100 modèles (arbres, roches, buissons, herbe), gratuit ;
- **EXTRA** : à partir de **9,99 USD**, plus de 200 modèles uniques, 8 variantes de couleur et **terrain modulaire** ;
- **SOURCE** : à partir de **14,99 USD**, ajoute les fichiers Blender éditables.

Formats annoncés : glTF, FBX, OBJ. Matériaux : **une texture atlas dégradée partagée de 1024 × 1024** (réductible si nécessaire). Licence annoncée : **CC0**, usage commercial autorisé, attribution non obligatoire ; conserver quand même un fichier de provenance/crédits. Le créateur demande de ne pas revendre les fichiers inchangés comme un pack autonome.

**Ne pars pas du principe que les plateaux et terrains modulaires sont dans FREE : ils sont annoncés dans EXTRA.** Ne cherche pas à contourner un achat ou un téléchargement non public. Si le ZIP FREE est accessible librement, récupère-le et inspecte-le ; sinon indique-moi précisément où le déposer. Si une archive EXTRA est présente localement, utilise-la également. Si elle n'est pas disponible, continue sur FREE sans bloquer le POC, en distinguant explicitement le contenu absent.

## Ce que tu dois faire maintenant

### 1. Audit et inventaire concret

- Inspecte l’état ACTUEL du dépôt et du pipeline d’assets avant de modifier quoi que ce soit.
- Identifie les assets déjà téléchargés ; vérifie leur provenance et leurs noms réels dans l’archive. N’invente pas de noms de fichiers.
- Catalogue les modèles utilisables : **conifères, feuillus arrondis, buissons, herbes en touffes, roches, ensembles de roches et, si EXTRA disponible, plateaux / terrain modulaire**.
- Crée un registre typé d’assets stable (`AssetRegistry` existant à adapter), avec pour chaque entrée : identifiant interne, catégorie, chemin, variante, provenance, version/tier, échelle, pivot, hauteur de référence et éventuelles restrictions. Ce registre, et non les noms de fichiers KayKit, sera utilisé par les règles de biomes et les pinceaux.

### 2. Sélection artistique limitée

- Utilise **KayKit comme source par défaut**, plutôt qu’un mélange opportuniste de Quaternius/Kenney et d'objets procéduraux discordants.
- Commence avec **12 à 18 modèles maximum**, bien choisis : environ 3 conifères, 3–4 feuillus, 2 buissons, 2 touffes d’herbe, 3 roches et, si disponible, 1–3 pièces de terrain ou plateaux. Ce sont des ordres de grandeur, pas des quotas rigides.
- Génère une **planche d'inspection réelle** dans le navigateur : chaque modèle sur le même sol, à échelle comparable, même caméra, même lumière, avec son nom de fichier réel. Prévois un rendu de jour avec la palette de la référence.
- Sélectionne les meilleurs candidats en fonction de leur silhouette, de leur matériau et de l'image de référence. Écarte ceux qui font trop jeu mobile flashy, trop cubique ou trop réaliste.
- Garde les proportions des familles globalement constantes. Les rotations varient, mais pas une échelle arbitraire différente pour chaque arbre.
- Ne présente pas de cerisier comme disponible si aucun modèle approprié n’existe réellement. L’import GLB personnalisé doit rester possible via l’architecture prévue.

### 3. Intégration technique Three.js / React Three Fiber

- Privilégie **glTF** comme format source puis, si cela simplifie la livraison, prétraite en **GLB** ; conserve correctement l'atlas, les chemins de textures, les UV, l'orientation et les pivots.
- Vérifie réellement le rendu des matériaux dans Three.js, notamment la correspondance avec l'atlas couleur. N’applique pas une teinte globale naïve qui recolore aussi les troncs et les roches.
- Partage les géométries et matériaux. Utilise l'instancing uniquement là où il simplifie effectivement le rendu ; nous ne cherchons pas à afficher 20 000 arbres.
- Les bosquets restent des **représentations symboliques**, générées de façon déterministe depuis biomes, densité artistique, seed et éventuels coups de pinceau.
- Le pinceau végétation choisit une **famille visuelle via le registre**. Le pinceau sol demeure indépendant des modèles : couleur/matériau de terrain sur la géométrie Azgaar.
- Les **plateaux/terrains modulaires KayKit (EXTRA)** servent au besoin d’ornements locaux : affleurements, bords rocheux, détails de falaise. **Ne remplace pas le terrain continu issu d’Azgaar par une grille de tuiles KayKit** ; garde côtes, hauteur, rivières, masques et coordonnées synchronisés.

### 4. Portabilité / export vers Multitude

- Le projet éditable garde les choix de familles, les paramètres de palette, les placements et les overrides.
- Le `SceneBundle` doit être autonome, inclure **uniquement les modèles effectivement référencés**, leurs textures et les données de placement nécessaires au viewer portable ; aucun runtime de l’éditeur et aucune dépendance à un dossier `assets-src` externe.
- Fournis un manifest versionné avec les informations d’asset nécessaires à la reconstruction du rendu, en respectant `docs/SCENEBUNDLE_CONTRACT.md`.
- Un viewer React indépendant doit pouvoir relire le SceneBundle avec les mêmes apparences et positions.
- Conserve un document de provenance `docs/ASSET_SOURCES.md` (créateur, URL, tier, version/date, licence, fichiers réellement utilisés).

### 5. Checks et présentation

- Typecheck, build, tests de registre/chargement/placements déterministes et round-trip SceneBundle.
- Vérification visuelle obligatoire : **planche des assets**, **vue globale**, **zoom sur un bosquet**, **zoom sur une zone rocheuse / plateau**, en clair et à lumière cohérente. Compare au fichier `reference/style_reference.png`.
- Note les différences esthétiques réelles et corrige la plus importante ; n'affirme pas une fidélité parfaite sans validation visuelle de l'auteur.
- Mets à jour `docs/ART_DIRECTION.md` (KayKit désormais prioritaire), `docs/DECISIONS.md` et la ligne de `docs/ROADMAP.md` concernée. Ne réécris pas inutilement le reste de la roadmap.

## Coordination du harnais

Utilise les sous-agents existants **seulement lorsque leur délégation est utile** : `explorateur` pour vérifier éditions/fichiers/licences, `developpeur` pour l’intégration isolée, `testeur` pour la revue des chargements/export/performance, `architecte` seulement si le contrat SceneBundle doit changer. Évite de lancer tous les sous-agents pour une simple correction de matériau.

Tu peux prendre des décisions d’implémentation réversibles sans me consulter. **Demande-moi seulement le ZIP payant si les plateaux EXTRA sont nécessaires et indisponibles**, ou si une vraie décision artistique doit être tranchée. Ne te bloque pas en attendant : avance avec FREE et les ressources réellement disponibles.

### Rapport final attendu

Indique brièvement : édition utilisée (FREE / EXTRA), inventaire des fichiers réellement présents, sélection d'assets, captures produites, modifications techniques, tests exécutés, fidélité visuelle et limitations. **Ne te contente pas d’une étude : intègre les assets dans le POC déjà existant.**

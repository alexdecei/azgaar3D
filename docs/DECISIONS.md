# Journal de décisions — format léger

L'objectif est de permettre à Codex de reprendre le projet sans relire toute une conversation. Ne consigner que les choix qui ont une vraie conséquence sur l'architecture, l'esthétique ou les formats.

| Date | Décision | Motif / preuve | Conséquence |
|---|---|---|---|
| 2026-11-13 | POC Codex autonome, Multitude non modifié | R&D isolée, viewer portable | Repo distinct, SceneBundle |
| 2026-11-13 | Sous-agents spécialisés seulement si utile | Meilleure exploration/revue, moins de conflit et de coût | 4 rôles, ≤3 simultanés |
| 2026-11-13 | Mini-éditeur artistique non destructif V2 | Corriger la vision artistique sans régénérer tout le Monde | Layers de strokes sol/végétation/hauteur |
| 2026-11-13 | Azgaar immuable | Éviter double vérité géographique | Overrides uniquement visuels |
| 2026-11-13 | Projet éditable distinct du SceneBundle | Intégration Multitude simple | Bundle baked, viewer sans éditeur |

Pour une nouvelle décision, ajouter **une ligne** indiquant alternatives étudiées uniquement si elles ont réellement compté.

| 2026-11-13 | Normaliser les arrays d'objets réellement exportés ; respecter pack.h | Export utilisateur 1.158.0 : 4 768 hauteurs pack différentes de grid[g] | grid sert à contrôler provenance, pack gouverne littoral et interprétation du relief |
| 2026-11-13 | Heightfield régulier fixe et strokes UV isotropes | Sculptor remplace sa géométrie/topologie ; BufferAttributes suffisants | Pas de topologie adaptative ; previews locales et replay déterministe |
| 2026-11-13 | ZIP terrain.json + masque PNG24 et polygones pack exacts | Contrat autorise mesh équivalent ; masque discret modéré insuffisant pour frontières exactes | Viewer sans génération ; picking polygones XY indépendant des hauteurs |
| 2026-11-13 | Kenney Nature Kit 2.1 CC0, petit assortiment | Archive officielle et License.txt vérifiés ; galerie réelle | GLB conservés, matériaux mats/palette pastoral dans manifest ; pas de cerisier inventé |
| 2026-11-13 | Paramètres de génération en brouillon jusqu'à Appliquer | Revue architecte : sauvegarde avant Apply produisait une autre scène au reload | Paramètres persistés/scène changent atomiquement |
| 2026-11-13 | Conserver candidats végétaux masqués par pente en cache reconstructible | Testeur/architecte : reset relief restaurait hauteurs mais perdait arbres | Cache WeakMap jamais exporté ; replay le reconstruit depuis source/strokes |
| 2026-11-13 | Réduire amplitude par défaut 24→8 et recolorer les vrais matériaux | Premières captures : pics aiguille, palette cyan Kenney trop pâle | Correction artistique réversible ; aucune validation esthétique automatique |
| 2026-11-13 | KayKit FREE 1.0 remplace les arbres et roches Kenney | Nouvelles consignes auteur et casting réel ; 105 glTF inventoriés, 14 retenus | Registre typé catégories/familles/variantes/tier/pivot ; aucune dépendance EXTRA |
| 2026-11-13 | Préserver atlas et troncs ; régler seulement le feuillage vert | Consigne auteur contre teinte globale naïve ; galerie comparée | Transform colorimétrique sélectif, paramètres dans manifest ; UV/atlas intégrés au GLB |
| 2026-11-13 | Remplir matrices d'instances via onUpdate de l'objet | R3F peut reconstruire un objet sans remonter le composant React | Arbres réapparaissent ; test navigateur vérifie les positions des matrices et capture réelle |
| 2026-11-13 | Exporter seulement les modèles référencés par les placements | Nouveau pipeline KayKit ; registre de travail plus large que scène visible | Studio conserve tout le casting ; ZIP et viewer n'emportent que les modèles utiles |
| 2026-11-13 | Lacs à leur élévation source, rivières/routes lissées puis baked | Lac Azgaar ≠ mer ; polylignes de centres pack trop anguleuses | Patches d'eau source et courbes centripètes dans terrain/lines ; aucune simulation hydrologique |

| 2026-11-13 | Conserver le décalage de pose des petits rochers pendant les retouches | Capture rapprochée : posé au minimum de boîte, un bloc paraissait flotter sur pente | groundOffset de −25% hauteur déjà baked dans placement et préservé par sculpture/reset |

| 2026-11-13 | Conserver le contexte treeScale dans le manifest | À densité initiale nulle, aucun arbre ne pouvait fournir son échelle aux nouveaux traits | Métadonnée style, échelles toujours baked ; arbustes/herbes gardent leur hauteur de famille |

| 2026-11-13 | Auteur décide des orientations artistiques structurantes sur vrais A/B | Activation addendum et ART_REVIEW_PROTOCOL ; profils TOML analysés valides | G1 montagnes puis G2–G5 ; prototypes isolés, aucun silence ne vaut accord |
| 2026-11-13 | Nouvelle référence principale style_target_review.png | Image explicitement fournie par auteur ; brief de refonte archivé | Nord enneigé malgré beige de la cible ; carte canonique Azgaar conservée |

| 2026-11-13 | G1 : auteur choisit A crêtes fines, nettement abaissées | Retour explicite auteur ; avant/après caméra verrouillée | Relief excédant pied1.4 ×0.45 ; source/XY/plaines/couleurs/neige conservés ; prototype G1 tracé |
| 2026-11-13 | G1 abaissé approuvé ; checkpoints par questions Codex intégrées | « c’est ok » et préférence explicite pour préserver le flow | Conserver ce calibrage ; question interactive courte pour les prochains arbitrages, tâches indépendantes poursuivies et checks techniques autonomes |
| 2026-11-13 | Intégrer G1 sous preset diorama-v2, conserver pastoral-v1 | Test contre bundle accepté et ancien pic ; 36 tests + 3 E2E + 2 builds | Strokes rejoués après génération ; flatShading baked en métadonnée ; viewer sans génération ; exemples actualisés |
| 2026-11-13 | Accélérer le bookmark rapproché par index spatial | Nouveau test équivalent au classement historique, navigation réelle sur B 4526 arbres | Même cible et mêmes égalités, voisinage calculé une seule fois par candidat ; aucune nouvelle décision esthétique |
| 2026-11-13 | Auteur choisit G2 B, masses continues | Réponse explicite question Codex ; comparaison aux placements du prototype | forestStyle optionnel préserve les anciens projets ; nouveaux arbres/traits à .32 et espacement .30 ; contrôle terrestre exact ajouté |
| 2026-11-13 | Auteur choisit G3 B, olive et roche chaude, neige climatique commune | Réponse explicite question Codex ; couleurs comparées au ZIP choisi | materialStyle explicite préserve les anciens projets ; températures pack.g→grid.i ; neige biome/altitude si climat absent |
| 2026-11-13 | Joindre les berges des rubans de rivière/route | QA rapprochée : crans et rétrécissements sur très petits segments ; test ciblé | Sommets partagés, tracés/IDs immuables ; correction commune aux styles, pas un nouvel arbitrage artistique |
| 2026-11-13 | Auteur choisit G4 B, eau bleue légèrement satinée | Réponse explicite question Codex ; couleurs/matériau conformes à l’archive B | waterStyle satin par défaut des nouveaux projets, anciennes interprétations préservées ; G5 reste la validation d’ensemble |
| 2026-11-13 | G5 accepté pour avancer seulement ; accélérer vers textures/shading/outils | Critique explicite du rendu et des grilles, pas de validation esthétique | Passe M1 cohérente sans mini-gates ; recette portable version1, aperçu live, shading/texture sans modifier les données canoniques |

| 2026-11-13 | M2 : profil Atlas émeraude, éclairage et surfaces sélectives | Auteur demande une troisième passe esthétique, identité et recherche game art, critique le tout-mat | Références Valve/Riot/eau consultées ; recette `storybook-v1` portable, anciens fichiers conservés, pas de nouveau coût/asset ni mini-gates |
| 2026-11-13 | Dériver le littoral d'affichage des vrais polygones pack | Escaliers de grille visibles et géométrie M1 insuffisante malgré le shader | Éventails par cellule, côtes/lacs contraints, pose des décorations et rubans sur le même mesh ; aucun tableau canonique/baked muté, reconstruction viewer documentée |
| 2026-11-13 | Corriger sur captures les reflets répétitifs et la prairie grise | Critique indépendante du premier draft M2 | Retrait des crêtes additives à pois, halo réduit, roche limitée aux pentes élevées, bois atténué, intensité des ombres réduite ; silhouette des assets reste à travailler |

| 2026-11-13 | M3 : adopter exactement la recette auteur, retirer Tree_3 et masquer les maisons | Retour explicite : direction plus agréable, réglages détaillés et exclusions d'assets | Casting actuel12 modèles, archives historiques conservées ; `settlementStyle:none` ne supprime aucun lieu ni ID |
| 2026-11-13 | Ajouter un profil compact explicite au lieu de changer continuous | Auteur demande arbres plus petits et davantage d'assets avec coût raisonnable | .25 échelle / .25 espacement, variantes conifères pondérées ; anciens presets reproductibles ; pinceaux reprennent le contexte du manifest |
| 2026-11-13 | Corriger la répartition des accents existants avant tout nouveau casting | Seulement7 accents dans l'ancienne scène ; exclusions disproportionnées autour des lieux | Échantillonnage compact, dégagements réduits pour petits props, tailles adaptées, pas de touffes vertes sur les caps enneigés ; assets futurs choisis par l'auteur |

| 2026-11-13 | M4 : identité naturelle par État, distincte des biomes canoniques | Auteur demande un continent riche et des zones endémiques, image d'inspiration sans changement de style | `state-zones-v1`, métadonnées `biomeZones`, couleurs/props baked ; sources, hauteurs, côtes, masques politiques, IDs et biomes source inchangés ; overrides explicites et identités initiales figées dans le projet |
| 2026-11-13 | Survol/sélection par calque géométrique exact | Ancienne surbrillance peu visible avec le shader M2 et pas de nom près du pointeur | Polygones source projetés sur la surface, contour d'union par État, opacité faible puis sélection renforcée ; pas de mutation des couleurs baked ni de code d'éditeur dans le lecteur |
| 2026-11-13 | Remplacer la nature par Quaternius et limiter les lieux rouges | Packs explicitement choisis par l'auteur, limites3/8/12 | 26 modèles nature +2 MegaKit pourpres +3 bâtiments ; budgets/normalisation/CC0 embarqués, glTF/Blender→GLB ; protection des bâtiments face aux pinceaux |
| 2026-11-13 | Ne pas embarquer les packs optionnels Craftpix | Licence standard §1.2.1/2.2.1 interdit export réutilisable de l'art via app ; volcans Premium | Aucun achat ni copie des packs ; canyon en grès Quaternius CC0 et terres grises/arbres morts ; un vrai modèle de volcan nécessitera un actif autorisé |
| 2026-11-13 | Conserver l'échelle de distance source dans le bundle | Auteur veut retrouver la perception d'un continent immense | Métadonnée source optionnelle (4km/px sur Mundokaï3), affichage étendue10240km ; aucune fausse barre d'échelle à longueur fixe ni altitude physique déduite |
| 2026-11-13 | M5 : masque amazonien sur80% de Yultoch admissible, est d'Ulagon boréal | Demande explicite de l'auteur, sans retoucher ses réglages | Profil `western-continent-v1`, bruit cohérent classé par surface, exclusion altitude/pente ; retrait oriental déterminé sur la masse ouest, neige héritée et props enneigés supprimés à l'est ; sources/relief/biomes canoniques inchangés |
| 2026-11-13 | Priorité visuelle au vrai continent ouest | Auteur recentre les implantations et le travail sur ce continent | Sélection de burgs réels3/8/12 sur la principale feature ouest ; caméra optionnelle de focus et retour monde ; aucun déplacement de lieu |
| 2026-11-13 | Dériver deux canopées Quaternius légères pour la jungle | Densifier sans multiplier le coût géométrique | Modèles CC0 du pack déjà choisi,420/418 triangles, budget nature3,2M inchangé ; variantes exclues des pools M4 historiques |

# Revues artistiques — décisions de l'auteur

Le protocole `ART_REVIEW_PROTOCOL.md` est actif. Une recommandation d'agent ne vaut pas validation de l'auteur. Les rendus du premier POC ne sont pas une direction finale approuvée.

| ID | Sujet | A/B screenshots | Choix auteur | Statut | Preset/version |
|---|---|---|---|---|---|
| D-01 / G1 | Morphologie de montagnes anguleuses enneigées | `art-comparisons/G1/` (captures moteur) | A — crêtes fines ; version abaissée approuvée (« c’est ok ») | Validé | a-lowered/preset.json |
| D-02 / G2 | Continuité des forêts et petits arbres | `art-comparisons/G2/{a,b}-{detail,global,mountain}.png` | B — Masses continues, réponse explicite via question Codex | Validé | G2/variant-b.json |
| D-03 / G3 | Palette et neige climatique | `art-comparisons/G3/{a,b}-{detail,global,mountain}.png` | B — Olive et roche chaude, choix explicite via question Codex | Validé | G3/variant-b.json |
| D-04 / G4 | Eau et lumière naturelle | `art-comparisons/G4/{a,b}-{detail,global,mountain}.png` | B — Eau bleue légèrement satinée, réponse explicite via question Codex | Validé | G4/variant-b.json |
| D-05 / G5 | Ensemble et implantations symboliques | `art-comparisons/G5/{global,detail,mountain,settlement}.png` face à la référence | Base acceptée pour avancer uniquement ; rendu explicitement jugé très insuffisant | Base technique acceptée, qualité artistique à retravailler | G5/review.scene.zip |

Déjà tranché par l'auteur : nord froid enneigé ; montagnes anguleuses et enneigées ; petits arbres KayKit en masses compactes contiguës ; couleurs naturelles non ternes ; eau subtile ; lieux petits et cartographiques ; géographie Azgaar immuable. G1 ne remet pas ces objectifs en question.

La nouvelle image fournie est archivée dans `reference/style_target_review.png` et devient prioritaire. La neige du nord reste obligatoire malgré le beige montré dans son nord.

## D-01 — Première comparaison G1

A : crêtes fines, plus de ruptures et sommets secondaires. B : grands pans, plus simples mais trop pyramidaux dans ce prototype. Après inspection des vrais screenshots et de la nouvelle référence, recommandation coordinateur/critique initiale : **A comme base à retravailler**, avec versants moins verticaux, crêtes plus irrégulières et neige plus découpée. Les choix ultérieurs de l’auteur sont consignés ci-dessous.

Les deux prototypes ne valent pas direction aboutie. La neige nordique commune est un masque de latitude provisoire, non encore un modèle climatique Azgaar ; G3 devra exploiter les températures source et corriger la limite rectiligne. Forêts, eau et implantations restent hors du choix G1. Le flat shading est commun aux deux.

Comparaison reproductible : art-comparisons/G1/capture.ts, variant-a.json, variant-b.json et cameras.json. Planche comparison.html ; captures detail/global A et B. Source SHA et mesures dans metrics.json.

## Retour auteur — G1 A, montagnes nettement moins hautes

Choix explicite : « 1 - crête fine », avec demande « les montagnes doivent être vraiment moins hautes ». B est écarté. Ce retour valide l’orientation A, pas les autres jalons ni la validation finale G5.

Calibrage réversible : conserver les hauteurs jusqu’au pied1.4, puis multiplier le relief excédentaire par0.45. Les pics diminuent d’environ44% au total, le relief au-dessus du pied de55%. La source, les XY, les côtes, les plaines, les masques et les couleurs/neige ne changent pas. Objets/lieux/tracés sont reposés par delta vertical. Caméras et lumière identiques à la première revue.

Preuves et reproduction : `art-comparisons/G1/a-lowered/{before,after}-{detail,global}.png`, `preset.json`, `scene.zip` et `capture-lowered.ts`. Ce sont les prototypes G1 ; aucune réécriture du preset principal à ce stade. La suite doit conserver A et ces hauteurs réduites, puis préparer G2 sans réouvrir inutilement le choix de morphologie.

Validation explicite après présentation de la capture abaissée : « c’est ok ». Le calibrage G1 abaissé est adopté, sans valider G2–G5. L’auteur demande les prochains checkpoints sous forme de questions Codex intégrées pour préserver le fil du travail ; préférence ajoutée à `AGENTS.md` et au protocole.

Intégration G1 : `diorama-v2` est le preset des nouveaux projets. `pastoral-v1` reste inchangé pour les anciens. Géométrie/couleurs comparées numériquement au ZIP accepté à tolérance 1e-10 ; flatShading sérialisé dans le manifest pour le lecteur indépendant. 36 tests, 3 scénarios navigateur (pinceaux, Undo/Redo, projet et lecteur) et les deux builds passent. Les deux exemples sont régénérés.

## D-02 — Forêts G2

Même terrain G1, source, seed, petite échelle KayKit (.32), jitter déterministe, caméra et lumière. A garde des bosquets séparés et davantage de clairières ; B étend les mêmes candidats en masses continues. Les zones enneigées/nues, pentes fortes, rivages et couloirs autour des lieux/tracés sont exclus. A 2782 arbres ; B 4526. Ce sont des symboles instanciés, pas une simulation forestière. La palette/neige et l’eau restent celles du jalon précédent.

Coût réel au cadrage rapproché : A 1 954 814 triangles, B 3 115 432 ; 18 draw calls dans les deux cas. Mesure SwiftShader, aucun FPS matériel revendiqué. Les ZIP font environ 3.8/3.9 Mo. Le script vérifie les couches canoniques inchangées, reproductibilité et round-trip des deux bundles ; il passe aussi le contrôle TypeScript strict. Recommandation B pour la continuité de la référence ; aucune intégration de G2 avant choix explicite.

Vérification complémentaire : tous les placements partagés entre A et B sont identiques, pas seulement leurs IDs. Import B dans le studio, vue rapprochée, zoom et retour global réussis, aucune erreur navigateur (`navigation-check.json`). Le calcul du bookmark est accéléré sans changement de résultat ; total final 37 tests unitaires passés et deux builds relancés avec cette correction. Les 3 scénarios E2E complets avaient passé avant cette correction ; la navigation dense a ensuite été vérifiée par le script dédié.

Choix ultérieur explicite : **« B — Masses continues (recommandé) »**. Intégration dans `generation/forests.ts`, avant le replay des overrides. `forestStyle:'continuous'` est explicite dans les nouveaux projets ; l’absence conserve l’algorithme des anciens. Les petites échelles et l’espacement sont conservés pour les pinceaux via le contexte de style. Correction technique associée : vérifier les polygones pack exacts, car le seul masque régulier pouvait laisser quelques candidats sur l’eau à basse résolution. G3 reste une revue distincte.

Vérification d’intégration : les 4526 arbres par défaut correspondent au prototype B ; aucune suppression supplémentaire à résolution320 (le contrôle exact corrige les résolutions plus basses). 40 tests unitaires passent au lancement normal. Les trois E2E passent : pinceaux/Undo/Redo, import GLB, réglages, rechargement projet, lecteur indépendant et démontages. Durée 9.2 min sous SwiftShader, ce qui n’est pas un benchmark GPU matériel. Les essais unitaires lancés en concurrence avec ces rendus avaient rencontré un timeout de hook à10s ; la relance sans concurrence passe en9.07s au total. Les exemples .azd/ZIP contiennent maintenant B.

## D-03 — Palette et neige climatique

A sauge/roche froide, B olive/roche chaude. Même couverture de neige climatique (températures Azgaar via pack.g→grid.i) et d’altitude, relief G1, placements G2 B, source/seed/caméras/éclairage. Le masque neige ne dépend plus d’une bande de latitude rectiligne. La limite neige/roche reste une proposition à examiner, pas une fidélité revendiquée à la référence. Eau et implantations restent provisoires.

Le script G3 vérifie que seuls les buffers couleur changent, puis le round-trip et les valeurs RGB finies bornées. Captures global/detail/montagne dans le lecteur réel ; 18 draw calls et 3 115 432 triangles dans les deux variantes rapprochées, aucune erreur navigateur. G3 a été capturé avant le contrôle terrestre exact supplémentaire de G2 ; ce correctif technique ne change pas l’arbitrage de palette et doit être conservé à l’intégration. Aucun choix adopté tant que la question Codex n’a pas de réponse.

Réponse explicite ultérieure : **B — Olive et roche chaude (recommandé)**. Intégration dans `generation/materials.ts` et `generation/climate.ts`, provenance température conservée dans le parser. Le test compare les couleurs au bundle accepté à tolérance1e-12, les hauteurs et placements restent identiques. Un fixture vérifie des IDs grid réordonnés et l’absence de températures ; fallback sans latitude inventée. Les anciens projets sans `materialStyle` conservent leurs couleurs.

Validation technique :43 tests unitaires passent (dont climat, conformité G3 et round-trip eau). Le scénario navigateur peinture/UndoRedo/reload projet/lecteur indépendant et trois démontages remonte passe après G3, en6.4min sous SwiftShader. Captures `docs/captures/qa-edited.png` et `qa-independent-reader.png`. Les deux autres E2E avaient passé au jalon G2 ; ils ne sont pas revendiqués comme relancés à G3.

## D-04 — Eau G4

Même lumière naturelle, relief, forêts et palette G3 approuvés. A eau plus douce/mate ; B plus bleue/profonde, variations plus marquées et rugosité réduite. Teinte, amplitude de variation et rugosité changent ensemble, sans animation ni déplacement de côte. Les couleurs sont baked dans `terrain.oceanColors`, matériaux eau/lacs/rivières dans le contexte de style. Le viewer ne lit aucune source Azgaar et ne calcule pas de profondeur.

Les deux variantes :18 appels et3 210 150 triangles rapprochés ; aucune erreur navigateur. La grille océan ajoute94 718 triangles par rapport au plan historique ; aucun FPS matériel mesuré. Round-trip et invariants vérifiés. Recommandation B au regard de l’océan de la cible ; aucune eau nouvelle par défaut avant choix auteur.

Choix explicite ultérieur : **B — Eau bleue légèrement satinée (recommandé)**. Défaut `waterStyle:'satin'` activé pour les nouveaux projets, exemples ZIP et .azd régénérés. Les tests comparent buffers océaniques et matériau à l’archive B acceptée ; les anciennes données sans paramètre conservent l’eau historique. G5 reste à valider.

Contrôle réel de l’intégration dans le studio : buffers océaniques Float32 conformes au bundle accepté, rugosité .38 ; trait de sol visible, Undo/Redo rétablissent exactement les buffers ; eau et altitudes inchangées ; Space-pan ne peint pas. `G4/integration-check.json` et `integration-studio.png`, zéro erreur navigateur. 44 tests unitaires passent avec satin par défaut. Le contrôle ciblé évite de relancer les6min du scénario complet inchangé de projet/lecteur, passé à G3 ; la portabilité spécifique eau est vérifiée par le round-trip et la revue G5 dans le lecteur autonome.

Correction technique ultérieure, commune aux variantes : rubans continus pour les rivières/routes, afin d’éviter les crans dus aux quads indépendants et aux segments inférieurs à.01. Les points/IDs source ne changent pas ; les anciennes captures sont rafraîchies avec le même choix d’eau. Test de largeur constante, raccords et immutabilité des points dans `line-geometry.test.ts`. Les mesures exactes après cette correction sont dans `G4/metrics.json`.

## Préparation G5 — Implantations

Contrôle technique sur la base G3 seule, sans choisir l’eau à la place de l’auteur : `G5/symbols-check/`. Une maison symbolique pour les burgs ordinaires, petit groupe avec donjon pour les capitales source. Premier essai trop chargé et maisons côtières débordant de la terre : corrigé avant revue. Les glyphes hors terre exacte/sol échantillonné sont omis visuellement ; tous les lieux restent dans les données. Cela peut masquer de très petits lieux côtiers à cette résolution ; aucune localité n’est déplacée.

900 corps et toits instanciés vérifiés au rendu ; clic réel de la capitale source388 (burg, Zalargulukk), type/ID affichés par le lecteur ; zéro erreur navigateur. Terrain/props/régions/lieux/tracés et round-trip identiques. Glyphes procéduraux simples, pas des bâtiments fantasy détaillés ni une validation esthétique. Option non activée par défaut ; vraie revue d’ensemble après le choix G4.

Vérification finale de cette tranche :44 tests unitaires et deux builds passent. Scripts G4/G5 vérifiés en TypeScript strict. Captures G4 et symboles G5 refaites après correction des rubans ; zéro erreur, clic source388 conservé. Le scénario E2E complet d’édition avait passé juste avant la correction purement visuelle des rubans ; il n’a pas été relancé après, les tests ciblés de géométrie et ces contrôles navigateur couvrent cette correction. G4 et G5 restent des décisions auteur ouvertes.

Revue G5 après choix G4 : rendu combiné réel avec eau B et 900 corps/toits symboliques, source388 (burg) cliquée et affichée dans le lecteur ; invariants/round-trip inchangés, aucun chargement de source/générateur/éditeur. Captures présentées face à l’image d’intention. Limites annoncées : littoral régulier encore anguleux, bâtiments procéduraux simples et petits lieux côtiers parfois omis visuellement. Question de clôture G5 envoyée ; aucun défaut de glyphes activé et aucune validation artistique globale revendiquée avant sa réponse.

### Réponse G5 et nouvelle priorité

L’auteur dit que le résultat reste « très très moche » et que c’est « un tout petit pas ». Son « oui je valide » autorise **à continuer et accélérer**, pas à annoncer une direction artistique aboutie. Demande : vrais outils textures/shading et lissage de la grille de l’eau et du sol. Le coordinateur ne sollicite plus un vote pour chaque petit réglage ; il construit une passe cohérente M1, réversible et testée. Les glyphes sont conservés comme base symbolique, sans revendication de qualité d’assets.

M1 introduit une recette de matériaux version1, grain texture procédural, mélange continu herbe/roche/neige, projection triplanaire roche, normal/roughness shading réglables, eau à quatre sommets avec shading continu et profondeur visuelle filtrée, environnement PMREM généré localement, et variation du feuillage conservant atlas/troncs. Les captures initiales ont révélé un grain harmonique répétitif : remplacé par un bruit périodique irrégulier, avec bruit de gradient et normales interpolées pour éviter les motifs carrés. Aucune hauteur, région, position ou donnée canonique modifiée.

Preuves M1 :46 tests passent, deux builds et scripts de contrôle TS strict. `M1/workshop-checks.json` : réglages live, projet sauvegardé/rechargé exactement, trait sol, Undo/Redo des buffers, export puis lecteur indépendant/navigation et zéro erreur GLSL. `M1/checks.json` compare le rendu ancien/nouveau à source/seed/caméra égales et contrôle l’identité des cinq couches baked/canoniques. Océan47 829→4 sommets, 94 718 triangles de moins ; nombre d’appels identique, quelques textures supplémentaires. Logiciel SwiftShader, aucun FPS matériel revendiqué. Les lacs partagent le matériau d’eau et les rivières sa teinte ; les limites géométriques du littoral et les silhouettes d’assets restent à traiter. Recette par défaut des nouvelles scènes, anciens fichiers inchangés jusqu’à activation explicite dans l’atelier.

### M2 — Troisième passe, identité et finition

L'auteur critique le tout-mat et l'absence de finition, demande une recherche internet en game art et une amélioration visible. Direction proposée et implémentée : Atlas émeraude ; aucun vote intermédiaire demandé. Profil portable et réversible, anciens projets conservés. Recherche primaire Valve/Riot/eau résumée dans `art-comparisons/M2/README.md`.

Comparaison réelle à caméras égales : `art-comparisons/M2/comparison.html` et les quatre paires de captures. 49 tests et les deux builds passent ; contrôles navigateur atelier/projet/trait sol/UndoRedo/export/lecteur indépendants sans erreur. La dernière correction purement visuelle des couronnes/sous-bois a ensuite été recapturée dans le lecteur, avec contrôles GLSL et données. Les suites E2E historiques complètes et les FPS GPU matériel n'ont pas été mesurés à nouveau.

La revue indépendante a identifié deux écarts structurants : arbres encore trop individuels et terrain trop mou. Corrections de cette passe : arbres affichés moins hauts et plus larges, sous-bois relié, normales moins lissées ; les limites de silhouette des GLB et de composition des massifs demeurent. **Aucune validation esthétique de M2 revendiquée.**

### M3 — Réglages auteur, exclusions et densité

L'auteur juge M2 plus agréable, fournit la recette complète, exclut Tree_3 et maisons, demande de plus petits arbres, des forêts plus denses avec coût maîtrisé et des accents visibles. Il précise que la marge artistique concerne aussi le rapprochement global à la cible : composition des massifs, regroupements et transitions restent des axes réels, au-delà de sa liste de corrections.

Recette exacte adoptée ; profil compact .25 d'échelle/.25 d'espacement,6488 arbres,328 accents (108 buissons,158 herbes,62 roches),12 modèles actuels sans Tree_3, aucun asset externe choisi. Les maisons sont masquées avec `none`,1244 lieux/IDs inchangés. Les anciens projets explicites restent reproductibles. Gros plan `M3/after-accents.png` : les éléments existent et se rendent ; leur silhouette reste temporaire en attendant le casting auteur.

Captures identiques avant/après, terrain/régions/lieux/tracés exactement conservés. Coût réel du renderer :18 appels inchangés,~14,5% de triangles en plus pour43% d'arbres en plus. Aucun FPS matériel revendiqué. Atelier, projet sauvegardé/rechargé, trait sol et Undo/Redo, export, lecteur indépendant et navigation passent. Les pinceaux/reset du nouveau contexte compact sont couverts en unité, sans perte de placements. La composition des massifs et l'intégration des rubans de rivière restent les prochains gains structurants ; aucune fidélité finale à la cible annoncée.

### M4 — Continent et biomes endémiques par État

L'auteur demande de conserver davantage le style M3 et de travailler la richesse de la carte : zones par État, survol/nom léger et sélection/nom clair. Il fournit une inspiration de diversité et choisit Quaternius150+ comme nouveau set nature, MegaKit uniquement pour les arbres rouges et KayKit Medieval rouge pour3 châteaux/8 stands d'archerie/12 petites maisons. Autorisation de répartir les milieux avec une vision inspirée, sans reprendre le style de l'image d'écologie.

Le nouveau profil `state-zones-v1` est implémenté avec17 États terrestres et10 identités ; couleurs et placements d'affichage sont exportés, biomes source/relief/côtes/frontières/IDs/tracés/lieux canoniques conservés exactement. Les identités initiales sont enregistrées en overrides dans les projets. L'étendue10240km est tirée de l'échelle horizontale source, sans conversion physique des props/reliefs symboliques.

Le survol et la sélection fonctionnent dans le studio et le lecteur indépendant par polygones exacts. Le nom du survol reste distinct du nom sélectionné ; les calques ne mutent pas les buffers de sol. Les bâtiments rouges sont les vrais modèles demandés, liés à23 vrais burgs au maximum, protégés des pinceaux végétaux. Le casting actif31 GLB CC0 remplace la nature KayKit des nouveaux projets ; les anciens projets gardent leur casting embarqué.

Les packs Craftpix optionnels ne sont pas embarqués : volcans Premium, et licence standard incompatible avec l'export réutilisable via app pour les deux packs. Canyon interprété avec grès Quaternius, terres grises avec roches/arbres morts, pas de modèle de volcan revendiqué. Les sources, conversions, tailles et licences sont détaillées dans `ASSET_BIOMES.md`.

Preuves :59 tests /15 fichiers, typecheck et2 builds ; scénario navigateur M4 de contrôle exact des14 paramètres, sauvegarde/rechargement projet, peinture/UndoRedo, export/lecteur/navigation et survol/sélection avec noms ; captures globales, rapprochées et par biome. Les derniers réglages des zones et de leurs ombres sont recapturés avec le vrai preset, sans nouvelles assertions de qualité esthétique. Suite E2E historique complète et FPS GPU matériel non rerun/mesurés.

### M5 — Amazonie de Yultoch, est d'Ulagon et focus ouest

Demande explicite de l'auteur, sans nouvelle proposition d'identité visuelle : enrichir les paysages en gardant les réglages,80% de savane de Yultoch en Amazonie dense hors montagnes, est d'Ulagon sans glace, lieux surtout sur le continent ouest. Les valeurs M3 restent toutes identiques.

Le profil `western-continent-v1` traite une surface, pas un pourcentage d'arbres :936/1170 échantillons admissibles de Yultoch deviennent jungle ;1095 sont protégés par hauteur/pente. Canopées plus jointives, sol forestier et deux variantes légères du pack Quaternius existant. À Ulagon,1350/3309 échantillons orientaux deviennent boréaux ; neige héritée et modèles enneigés supprimés de cette partie, ouest glaciaire conservé. Le seuil est fondé sur le corps ouest de l'État, pas sur l'emprise de ses possessions éloignées.

Les23 implantations visibles sont sélectionnées parmi les vrais burgs de la principale masse terrestre ouest, aux coordonnées source ; tous les lieux restent conservés. Le focus initial est un bookmark facultatif, avec boutons ouest/monde. Masques, rapports et caméra sont portables, anciens projets M4 préservés. Les tests comparent exactement la génération sans profil M5 au ZIP M4.

Les captures réelles avant/après et les mesures sont dans `art-comparisons/M5/` :5474 props,3 416 239 triangles/40 appels/18 textures, contre3 416 249/38/18 avant. Aucun FPS matériel ni validation esthétique finale revendiqué. Les rivières et transitions de terrain restent des axes de progrès.

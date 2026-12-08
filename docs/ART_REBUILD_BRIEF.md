# AZGAAR DIORAMA — BUILD : refonte artistique du terrain et de la carte 3D

## 0. Mission et contexte

Nous poursuivons le projet **Azgaar → Diorama 3D**, dans le dépôt actuel.

Le socle technique a déjà été développé ou est en cours de développement : import Azgaar, génération du terrain, biomes, végétation KayKit, caméra, moteur Three.js / React Three Fiber, éditeur et SceneBundle.

Nous entamons maintenant un chantier majeur de **direction artistique, génération du relief et représentation cartographique**.

**Il ne s'agit pas de recommencer le projet.** Il faut auditer le rendu actuel, identifier les causes de ses faiblesses et améliorer l'implémentation existante.

Le harnais Codex, les sous-agents, les contrats d'export et les documents de travail existants restent applicables.

Je fournis deux images :

- **Image A — Rendu actuel de Codex :** état réel du moteur.
- **Image B — Direction artistique cible :** diorama low-poly avec montagnes anguleuses, forêts denses, eau travaillée, couleurs harmonieuses et petites implantations urbaines.

**L'image B devient notre référence artistique prioritaire.**

Il faut chercher à reproduire son langage visuel avec un véritable rendu 3D procédural et des assets utilisables dans le navigateur.

Il ne faut ni plaquer l'image cible comme texture, ni remplacer la géographie Azgaar par une image générée, ni produire un simple mockup.

Le résultat doit rester un environnement 3D navigable, réutilisable dans Multitude.

---

# 1. Diagnostic critique du résultat actuel

Le moteur fonctionne techniquement, mais son rendu reste assez loin de l'objectif artistique.

Voici les problèmes constatés.

### 1.1 Relief trop organique

Le terrain ressemble à une surface molle, lissée, presque liquide.

Les montagnes sont des bosses plutôt que de véritables massifs montagneux.

Les vallées manquent de structure.

La géométrie manque de directions et d'arêtes.

L'objectif est un terrain **low-poly stylisé**, avec des formes suffisamment simples pour rester lisibles, mais suffisamment construites pour exprimer les types de relief.

### 1.2 Montagnes insatisfaisantes

La montagne principale ressemble à une bosse surélevée et vaguement blanchie.

Elle ne possède pas :
- de sommets clairement identifiables ;
- d'arêtes ;
- de versants rocheux ;
- de ruptures de pente ;
- de crêtes ;
- de neige réellement intégrée aux sommets et aux pentes.

La référence cible présente de véritables massifs low-poly, constitués de volumes anguleux, de faces rocheuses et de surfaces enneigées.

C'est l'une des priorités du chantier.

### 1.3 Forêts mal représentées

Les arbres actuels sont trop gros par rapport au territoire.

Ils sont trop dispersés.

Certains paraissent isolés artificiellement au milieu des plaines.

On ne voit pas suffisamment de véritables surfaces forestières.

Ils donnent une impression de petits objets déposés au hasard sur une carte.

Nous voulons plutôt des **masses forestières compactes**, composées d'arbres plus petits, proches les uns des autres, voire avec des couronnes qui se touchent.

Le placement doit être organisé en bosquets, lisières et grands ensembles forestiers.

### 1.4 Couleurs ternes et peu maîtrisées

Le terrain est actuellement assez uniforme.

Les verts se rapprochent d'une boue verdâtre.

Les biomes sont peu distincts.

Les couleurs ne sont ni particulièrement naturelles, ni particulièrement attractives.

La référence cible possède au contraire :
- une palette naturelle légèrement désaturée ;
- des verts variés ;
- des ombres plus profondes ;
- de belles transitions roche / végétation / neige ;
- des surfaces bien différenciées.

Attention : je ne veux pas de couleurs très saturées ou flashy.

### 1.5 Eau plate et artificielle

L'océan ressemble à une surface bleue uniforme.

Les rivières ressemblent parfois à de simples lignes bleues sur le relief.

On ne ressent pas suffisamment la matérialité de l'eau.

Il faut travailler :
- les variations de teinte ;
- les profondeurs suggérées ;
- les reflets subtils ;
- les côtes ;
- l'apparence des cours d'eau ;
- leur intégration au relief.

Le tout doit rester low-poly et léger.

### 1.6 Mauvaise impression d'échelle

Le rendu ressemble actuellement davantage à une petite île qu'à une représentation d'un territoire immense.

Cette impression vient probablement de plusieurs facteurs :
- taille des arbres ;
- manque de grandes masses forestières ;
- relief peu hiérarchisé ;
- rapport entre montagnes et plaines ;
- position de caméra ;
- absence d'éléments permettant de suggérer l'occupation humaine du territoire.

Il faut revoir cette hiérarchie visuelle.

**Attention : ne modifie pas arbitrairement la forme du continent Azgaar pour corriger cette impression.** Travaille d'abord sur les proportions et le langage cartographique.

---

# 2. Nouvelle direction artistique

L'objectif est une **maquette fantasy 3D low-poly premium**, semblable à la référence fournie.

Les concepts clés sont :

- miniature cartographique ;
- relief géométrique stylisé ;
- montagnes anguleuses ;
- forêts en masses ;
- petites villes symboliques ;
- cours d'eau lisibles ;
- matériaux simples mais travaillés ;
- éclairage doux et directionnel ;
- profondeur réelle ;
- palette naturelle et harmonieuse.

Il ne faut PAS chercher :
- le photoréalisme ;
- les textures de sol photographiques ;
- les herbes réalistes ;
- les simulations physiques ;
- les effets cinématiques excessifs ;
- un aspect jeu mobile extrêmement saturé ;
- un décor constitué de milliers de props inutiles.

Le rendu doit donner l'impression d'observer un véritable petit monde.

## Point fondamental : low-poly ne veut pas dire géométrie grossière partout

Les collines peuvent rester relativement douces.

Les plaines peuvent posséder de grandes surfaces légèrement facettées.

Les montagnes doivent être anguleuses et structurées.

Les forêts doivent conserver des silhouettes simples mais agréables.

L'utilisation du flat shading et des normales lissées doit varier selon le type de surface.

Ne force pas toutes les surfaces à être triangulées brutalement.

---

# 3. Revoir la construction du relief

C'est le premier chantier technique important.

Les hauteurs Azgaar restent la source géographique.

Mais il faut revoir leur interprétation visuelle.

## 3.1 Relief par grandes formes

Rechercher une géométrie composée de :
- plaines ouvertes ;
- collines arrondies ;
- plateaux ;
- vallées ;
- chaînes montagneuses ;
- crêtes ;
- sommets.

Le terrain doit exprimer des différences de morphologie.

Une montagne ne doit pas être simplement une colline avec une altitude plus importante.

## 3.2 Maillage low-poly

Étudier et implémenter une approche permettant de produire :
- facettes lisibles ;
- directions de pente ;
- ruptures géométriques contrôlées ;
- formes triangulées ou polygonales cohérentes ;
- niveaux de détail adaptés.

Le maillage doit produire un résultat artistique, pas simplement révéler les triangles techniques.

La taille et l'orientation des facettes doivent être cohérentes avec les reliefs.

Les montagnes doivent présenter des faces plus nettes que les plaines.

## 3.3 Génération des montagnes

Étudier plusieurs techniques compatibles avec notre heightfield :

- accentuation contrôlée des crêtes ;
- modification locale de la distribution des altitudes ;
- masques de pente ;
- déformations orientées selon les chaînes ;
- subdivision locale ;
- éventuelle géométrie secondaire pour les sommets.

Ne pas ajouter du bruit aléatoire partout.

Le but est de construire **des silhouettes montagneuses crédibles**, pas de créer davantage d'irrégularités.

Conserver autant que possible la topologie géographique d'Azgaar.

Si une amélioration visuelle modifie les altitudes de rendu, elle ne doit pas modifier les données Azgaar originales.

## 3.4 Neige

**Correction importante : le nord du territoire doit être enneigé.**

Dans la référence générée, cette zone apparaît beige et désertique : c'est une erreur de représentation.

Elle doit être traitée comme un environnement froid et neigeux.

Distinguer deux règles :

1. Neige climatique liée aux régions froides, notamment au nord.
2. Neige d'altitude sur les montagnes.

La neige doit être un matériau visuel identifiable :
- blanc légèrement froid ;
- ombres bleu-gris ;
- accumulation sur les sommets ;
- surfaces neigeuses cohérentes ;
- transition progressive vers la roche ou la végétation.

Éviter de simplement colorer une grande zone en blanc uniforme.

Utiliser les informations climatiques Azgaar lorsqu'elles sont disponibles.

Prévoir des seuils et paramètres ajustables.

---

# 4. Revoir complètement la représentation des forêts

C'est la seconde priorité majeure.

## 4.1 Utiliser KayKit

KayKit Forest reste la banque d'assets principale.

Ne remplacer les assets que lorsqu'un modèle est réellement inadapté.

Vérifier :
- les modèles actuellement chargés ;
- leurs matériaux ;
- leur échelle ;
- leurs proportions ;
- leur orientation ;
- les éventuelles déformations à l'import.

Les arbres ne doivent pas être rendus comme des boules vertes sur un tronc si des modèles KayKit plus intéressants existent.

Privilégier les conifères et feuillus dont les silhouettes correspondent le mieux à la référence.

## 4.2 Réduire l'échelle des arbres

Les arbres du rendu actuel sont trop grands.

Ils doivent devenir des éléments cartographiques.

À l'échelle de la carte :
- une montagne doit dominer très largement les arbres ;
- une forêt doit être identifiée comme une surface ;
- un arbre isolé doit rester un détail.

Les proportions doivent être évaluées visuellement à la caméra de référence.

Ne pas utiliser une échelle géographique strictement réaliste : nous sommes dans une maquette.

## 4.3 Regrouper les arbres

Ne pas distribuer uniformément des arbres indépendants.

Mettre en place une logique de **forest patches / forest clusters**.

Chaque zone forestière génère une masse cohérente d'arbres :
- relativement proches ;
- parfois jointifs ;
- organisés en ensembles ;
- présentant des lisières irrégulières ;
- avec quelques clairières.

Les couronnes d'arbres peuvent se toucher.

Il ne faut pas imposer une distance minimale trop grande entre les arbres.

## 4.4 Ne pas créer une forêt réaliste

L'objectif n'est pas de simuler chaque arbre réel.

On utilise des arbres symboliques, mais une densité visuelle suffisante pour représenter clairement une forêt.

Un même bosquet peut utiliser :
- un modèle principal ;
- éventuellement une ou deux variantes ;
- quelques rotations ;
- de petites différences de teinte.

Éviter les différences de taille trop fortes.

Préserver une cohérence globale des dimensions.

## 4.5 Distribution par biomes

Les données Azgaar doivent guider :
- la présence de forêts ;
- leur densité ;
- leur type ;
- leur répartition.

Le générateur doit distinguer :
- forêts denses ;
- boisements clairsemés ;
- plaines ;
- haute montagne ;
- zones froides ;
- zones sèches.

Ne pas transformer toutes les zones vertes en forêts.

## 4.6 Éditeur

L'éditeur existant doit permettre :
- de peindre une forêt ;
- d'ajouter ou retirer de la végétation ;
- de changer la famille d'arbres ;
- d'ajuster la densité ;
- de corriger une lisière ;
- de peindre un bosquet compact.

Si les outils existent déjà, améliore leur comportement au lieu de les recréer.

Garder les modifications non destructives et reproductibles.

---

# 5. Refaire les matériaux du terrain

Je veux une vraie passe de terrain stylisé.

## 5.1 Éviter les textures photographiques

Ne pas utiliser de textures d'herbe ou de roche photoréalistes.

Nous voulons :
- couleurs par sommet lorsque pertinent ;
- palette par biome ;
- grandes variations chromatiques ;
- dégradés subtils ;
- matériaux simples ;
- shading propre.

Un bruit procédural peut être utilisé s'il apporte quelque chose, mais il doit rester discret.

Ne pas obtenir une surface bruitée ou sale.

## 5.2 Palette

S'inspirer directement de l'image cible.

Familles souhaitées :

- Plaines : vert sauge, vert mousse, olive doux.
- Prairies éclairées : vert plus clair, légèrement chaud.
- Forêts : verts plus profonds.
- Collines : mélanges de verts selon exposition et pente.
- Roches : gris-brun, pierre froide et ombres bleutées.
- Neige : blanc cassé froid et bleu-gris léger.
- Sols secs : ocre ou beige modéré.
- Eau : bleu turquoise atténué, bleu profond et reflets clairs.

La palette doit rester naturelle, pas flashy.

**Mais surtout pas terne.**

L'image doit rester lumineuse, attrayante et riche en nuances.

## 5.3 Transitions

Les limites de biomes ne doivent pas nécessairement former des découpages rigides.

Chercher des transitions visuelles cohérentes :
- prairie vers forêt ;
- prairie vers roche ;
- roche vers neige ;
- terrain vers plage ;
- plateau froid vers terrain enneigé.

La géométrie et les matériaux doivent travailler ensemble.

---

# 6. Revoir complètement l'océan

L'océan actuel est trop uniforme.

Je veux une surface low-poly stylisée, avec une vraie présence.

## 6.1 Variations de couleur

Prévoir au minimum :
- eau plus profonde au large ;
- teinte légèrement différente près des côtes ;
- variations douces de surface.

Ne pas obtenir un unique grand aplat bleu.

## 6.2 Réflexions

Ajouter des reflets très subtils :
- quelques highlights ;
- variations de luminosité ;
- légère brillance spéculaire ;
- éventuellement de petites ondulations.

Ne pas produire une eau réaliste ou un miroir.

## 6.3 Littoral

Améliorer les côtes avec :
- plages cohérentes ;
- éventuels rebords rocheux ;
- légère écume stylisée ;
- interface nette entre terre et eau.

Les reflets côtiers doivent rester discrets.

Éviter les grandes bordures turquoise artificielles entourant toute la carte.

## 6.4 Performance

Privilégier :
- un matériau léger ;
- une animation simple si elle apporte un bénéfice réel ;
- peu de passes de rendu.

Ne pas installer un moteur de simulation d'océan.

---

# 7. Revoir les fleuves et rivières

Les cours d'eau ne doivent plus ressembler à de simples traits bleu clair.

Préserver les tracés géographiques Azgaar, mais améliorer leur représentation.

Étudier :
- largeur variable ;
- léger modelé des berges ;
- surface située correctement par rapport au terrain ;
- variations de teinte ;
- highlights subtils ;
- intégration visuelle des confluences.

Les rivières principales doivent être identifiables à l'échelle générale.

Les petits cours d'eau doivent rester plus fins.

Éviter que tous les fleuves aient la même épaisseur et la même couleur.

Prendre garde aux superpositions incorrectes avec le terrain après modification du relief.

Si nécessaire, limiter d'abord les effets aux grands cours d'eau pour maîtriser la complexité.

---

# 8. Revoir la sensation d'échelle

Je veux une véritable **carte de monde fantasy**, pas un décor de petite île.

Cela ne nécessite pas de modifier la géographie originale.

Il faut travailler les signaux visuels d'échelle.

## 8.1 Hiérarchie

La lecture générale doit être :

1. Continent / grandes terres.
2. Grandes chaînes montagneuses.
3. Grandes zones forestières.
4. Réseau hydrographique.
5. Implantations humaines.
6. Petits détails naturels.

Les arbres individuels ne doivent pas dominer les grandes formes.

## 8.2 Caméra

Auditer les paramètres actuels :
- projection ;
- FOV ;
- pitch ;
- distance ;
- cadrage initial ;
- zoom minimum et maximum.

Rechercher une vue qui suggère une grande géographie explorable.

Le territoire doit rester lisible dans son ensemble.

Le zoom rapproché doit révéler les arbres, les montagnes et les petites villes.

Ne pas déformer la scène artificiellement pour obtenir cette impression.

## 8.3 Déclinaison selon le zoom

Étudier si certains éléments doivent évoluer selon le niveau de zoom.

Exemples :
- détails de végétation plus lisibles à proximité ;
- villages présents mais très discrets à grande distance ;
- effets d'eau plus subtils en vue générale.

Ne pas construire un système complexe de LOD si ce n'est pas nécessaire.

---

# 9. Ajouter quelques implantations urbaines

L'image cible montre de petites villes et villages.

Je veux expérimenter cette représentation.

On ne cherche PAS à construire des villes jouables ni à générer un quartier complet.

Il s'agit de petits assets cartographiques.

## Typologie

Prévoir trois familles :

### Capitale

Petit ensemble de bâtiments compact.

Éventuellement :
- quelques remparts ;
- un bâtiment central ;
- une tour ;
- plusieurs petites maisons.

La capitale doit être identifiable sans devenir un énorme objet au milieu du territoire.

### Ville

Quelques bâtiments regroupés.

Un édifice légèrement plus haut peut suffire.

### Village

Deux ou trois petits bâtiments symboliques.

Pas de grande infrastructure.

## Échelle

Très important :

**Un asset urbain doit rester du même ordre de grandeur qu'un petit groupe d'arbres.**

Les villages peuvent être à peine plus grands qu'un arbre.

La capitale est plus étendue, mais reste un symbole miniature.

L'implantation urbaine ne doit pas écraser la géographie.

## Placement

Réutiliser en priorité les villes Azgaar (*burgs*) lorsqu'elles existent.

Ne pas faire des villes inventées une donnée géographique canonique.

Pour le POC, produire éventuellement une démonstration limitée :
- une capitale ;
- deux villes ;
- trois villages.

Si les données source ne permettent pas de déduire leur hiérarchie, utiliser une configuration de démonstration clairement distincte du canon.

## Assets

Chercher d'abord des assets compatibles avec le style KayKit.

Ne pas introduire des bâtiments semi-réalistes, excessivement détaillés ou dotés de matériaux incompatibles.

Préparer une petite bibliothèque cohérente plutôt que multiplier les modèles.

La construction de nouvelles familles d'assets urbains ne doit pas retarder les corrections prioritaires du terrain.

---

# 10. Éclairage, ombres et finitions

Nous voulons un rendu vivant, sans photoréalisme.

Étudier les paramètres Three.js existants.

## Éclairage

Prévoir :
- lumière directionnelle douce ;
- ambiance naturelle ;
- contraste suffisant entre versants ;
- exposition maîtrisée.

Les versants montagneux doivent présenter des différences de luminosité.

Les arbres doivent paraître réellement posés sur le sol.

## Ombres

Conserver des ombres :
- douces ;
- lisibles ;
- pas excessivement noires.

Une occlusion légère peut aider à donner du volume aux forêts.

Ne pas multiplier les traitements coûteux.

## Color management

Vérifier :
- espace colorimétrique sRGB ;
- tone mapping ;
- exposition ;
- conversion correcte des couleurs et textures KayKit.

Un mauvais paramétrage colorimétrique peut fortement dégrader la palette.

## Effets

Autorisés si justifiés :
- reflets d'eau discrets ;
- atmosphère légère ;
- ombres douces ;
- variations de lumière.

À éviter :
- bloom excessif ;
- profondeur de champ importante ;
- brouillard épais ;
- couleurs fluorescentes ;
- filtres cinématiques lourds ;
- post-processing qui masque les défauts de géométrie.

La finition doit mettre en valeur le monde, pas le recouvrir d'effets.

---

# 11. Intégration à l'éditeur artistique

Nous disposons ou prévoyons des pinceaux pour la végétation, les couleurs et le relief.

La nouvelle direction artistique doit rester compatible avec ces outils.

Je veux pouvoir ajuster, au moins dans une section avancée :

- intensité du relief ;
- accentuation des montagnes ;
- facettage du terrain ;
- seuil de neige ;
- densité forestière ;
- échelle générale des arbres ;
- palette des biomes ;
- intensité des ombres ;
- réglages légers de l'eau.

Ces paramètres doivent être persistés.

Ne pas tout exposer dans l'interface principale.

Utiliser des presets et des réglages avancés.

Le preset par défaut doit reproduire au mieux la direction artistique validée.

Les corrections manuelles doivent rester non destructives et compatibles avec la régénération.

---

# 12. Méthode de travail Codex

Utilise le harnais et les sous-agents déjà présents.

Je veux un véritable contrôle qualité, sans imposer un processus bureaucratique.

Répartition conseillée :

**Explorateur R&D**
- examiner le rendu actuel ;
- comparer les techniques de relief stylisé ;
- examiner les modèles KayKit ;
- proposer les solutions raisonnables.

**Architecte / reviewer**
- vérifier les contrats du moteur ;
- préserver le découplage du SceneBundle ;
- repérer les risques de régression.

**Développeur**
- implémenter les modifications ;
- conserver des paramètres configurables ;
- limiter les abstractions nouvelles inutiles.

**Testeur / critique visuel**
- contrôler les fonctionnalités ;
- comparer les captures ;
- détecter les problèmes de rendu ;
- remonter les défauts restants.

Ne déclenche pas quatre sous-agents pour chaque changement mineur.

Mobilise-les lorsqu'ils apportent une réelle indépendance d'analyse.

Le coordinateur tranche et conserve la responsabilité finale.

---

# 13. Comparaison visuelle obligatoire

C'est l'une des exigences les plus importantes de ce chantier.

Une implémentation qui compile n'est pas nécessairement une réussite artistique.

À chaque jalon majeur, produire des captures réelles du moteur Three.js.

Comparer :

- rendu actuel ;
- rendu amélioré ;
- image cible.

Utiliser autant que possible les mêmes angles et niveaux de zoom.

Évaluer au minimum quatre vues :

### Vue générale

Vérifier :
- impression d'échelle ;
- géographie ;
- grandes forêts ;
- massifs montagneux ;
- cohérence générale.

### Vue montagne

Vérifier :
- silhouette ;
- arêtes ;
- facettes ;
- roche ;
- neige ;
- absence d'effet « grosse bosse molle ».

### Vue forêt

Vérifier :
- taille des arbres ;
- modèles ;
- densité ;
- proximité des couronnes ;
- lisières ;
- ombres.

### Vue eau / littoral

Vérifier :
- variation de bleu ;
- reflets ;
- rivières ;
- côtes ;
- intégration au relief.

Les captures doivent provenir de l'application réelle.

Ne pas les remplacer par des images générées par IA.

---

# 14. Ordre d'implémentation recommandé

Tu peux adapter l'ordre si le repo actuel le justifie.

Mais je conseille :

**A — Diagnostic**

Auditer les composants existants, repérer les causes précises des défauts et constituer des captures de référence.

**B — Relief**

Revoir les montagnes, la morphologie du terrain et le maillage low-poly.

**C — Neige et matériaux**

Revoir les biomes, les palettes, les transitions, le nord enneigé et la neige d'altitude.

**D — Forêts**

Revoir les modèles, les proportions, la densité et le placement en masses forestières.

**E — Eau**

Travailler océans, côtes, rivières et reflets.

**F — Lumière**

Reprendre éclairage, ombres, contraste et color management.

**G — Échelle et caméra**

Affiner les paramètres visuels et les différents niveaux de zoom.

**H — Implantations urbaines**

Ajouter les petites villes et villages, uniquement après stabilisation du paysage.

**I — Éditeur et export**

Vérifier la compatibilité des paramètres, pinceaux, sauvegardes et SceneBundle.

**J — Validation finale**

Captures comparatives, tests, revue visuelle, documentation.

Ne termine pas un jalon uniquement parce que le code compile.

Vérifie visuellement qu'il améliore effectivement le rendu.

---

# 15. Tests et non-régressions

Vérifier :

- import Azgaar inchangé ;
- correspondance des coordonnées ;
- cohérence des côtes ;
- continuité des rivières ;
- placement des biomes ;
- déterminisme de la végétation ;
- fonctionnement des pinceaux ;
- undo / redo ;
- sauvegarde ;
- export SceneBundle ;
- chargement du SceneBundle par le viewer indépendant ;
- sélection des régions ;
- caméra et zoom ;
- absence de régression majeure des performances.

Le budget GPU doit rester raisonnable.

Éviter de créer individuellement des centaines ou milliers de composants React inutiles.

Réutiliser les géométries et matériaux.

Conserver l'instancing si adapté.

Ne pas ajouter un système de shaders sophistiqué lorsqu'une solution plus simple suffit.

---

# 16. Critères d'acceptation artistique

Le résultat doit répondre aux critères suivants :

1. Les montagnes ne ressemblent plus à des bosses organiques, mais à des massifs low-poly construits.

2. La neige est clairement visible sur les sommets et dans les régions froides du nord.

3. Les forêts forment de véritables masses, pas des distributions régulières d'arbres isolés.

4. Les arbres sont plus petits, plus beaux et proportionnés au territoire.

5. Les surfaces du terrain possèdent des nuances naturelles, sans effet boue ou bruit photographique.

6. L'océan présente des variations visuelles et des reflets subtils.

7. Les fleuves possèdent une représentation plus aboutie que de simples traits bleus.

8. L'ensemble donne une impression de grande géographie représentée en miniature.

9. Les villes et villages sont de petits éléments secondaires cohérents avec le style.

10. La carte reste lisible, sobre, harmonieuse et stylisée.

11. Le rendu reste réalisable avec de vrais modèles, matériaux et géométries Three.js.

12. Les fonctionnalités existantes restent opérationnelles.

13. Le SceneBundle reste portable vers Multitude.

---

# 17. Degré de liberté

Tu as une liberté technique réelle.

Je ne veux pas imposer artificiellement une seule solution pour les shaders, le maillage ou les matériaux.

Tu peux :
- expérimenter plusieurs techniques ;
- comparer visuellement ;
- supprimer une approche insatisfaisante ;
- améliorer le pipeline existant ;
- utiliser des bibliothèques légères lorsque justifié.

Mais chaque décision doit répondre à un problème concret.

Ne construis pas un moteur de jeu complet.

Ne multiplie pas les architectures de rendu.

Ne refais pas le projet depuis zéro.

Ne te contente pas de retoucher quelques couleurs si la géométrie ou la composition reste incorrecte.

**Le regard artistique est maintenant une exigence aussi importante que la qualité technique.**

---

# 18. Documentation et livrables

Mettre à jour les documents persistants du dépôt, notamment :

- direction artistique ;
- décisions techniques ;
- roadmap ;
- statut du chantier.

Conserver la référence validée comme cible artistique du projet.

À la fin, fournir :

1. Diagnostic initial : quelles étaient les causes techniques des défauts ?
2. Modifications réalisées.
3. Décisions sur le terrain et les montagnes.
4. Nouvelle logique des forêts.
5. Nouvelle logique neige / biomes.
6. Matériaux et éclairage retenus.
7. Rendu des océans et rivières.
8. Assets urbains éventuellement ajoutés.
9. Captures avant/après comparables.
10. Résultats des tests.
11. Impact sur les performances.
12. Compatibilité de l'éditeur et du SceneBundle.
13. Points artistiques encore insatisfaisants.

Ne me fournis pas seulement un rapport technique disant que tout fonctionne.

Je veux une évaluation critique de la proximité avec l'image cible.

---

## Direction finale

Le projet doit passer de :

**« une heightmap Azgaar affichée en Three.js avec quelques arbres »**

à :

**« un véritable diorama cartographique low-poly, cohérent, esthétique, navigable et réutilisable dans Multitude ».**

La donnée Azgaar détermine la géographie.

Le moteur construit la représentation 3D.

KayKit fournit les éléments naturels.

La direction artistique détermine les proportions, les matériaux, les couleurs et la composition.

L'éditeur permet les corrections manuelles.

Le SceneBundle garantit la portabilité.

**La fidélité à l'image de référence est maintenant un critère de réussite majeur. Passe à l'implémentation, en conservant des validations visuelles entre les grands jalons.**
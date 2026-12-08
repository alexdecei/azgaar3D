# Préparation G5 — Ensemble et implantations

Option `settlementStyle:'cartographic'` isolée, sans activation par défaut. Glyphes procéduraux partagés : une petite maison pour un burg, groupe plus grand avec petit donjon pour une capitale source. Pas de modèle urbain tiers ni de hiérarchie inventée. Les marqueurs non-burg restent dans les données, sans être transformés en villages. Les maisons dont le point de pose déborde du terrain terrestre exact ou tombe sous l’eau ne sont pas dessinées ; aucun lieu n’est supprimé des données.

Après choix G4 explicite : `npx tsx art-comparisons/G5/capture.ts A` ou `B`, lecteur sur5175 (READER_URL pour un autre port). Le script refuse un choix absent. Il conserve le bundle choisi, ajoute uniquement le style de glyphes, contrôle les données canoniques, le round-trip et les instances réelles, puis capture global/detail/montagne/implantation et teste le clic d’une capitale. G5 devra être présenté face à la référence, sans annoncer de validation automatique.

Contrôle technique indépendant pendant G4 : argument `symbols`. Il part uniquement de l’exemple G3 déjà intégré, sans eau G4, et écrit sous `symbols-check/`. Ce mode vérifie glyphes et picking ; il ne choisit ni G4 ni G5.

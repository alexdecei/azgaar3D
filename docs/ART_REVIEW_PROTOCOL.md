# Protocole de validation artistique — Azgaar Diorama

Statut : procédure durable de collaboration avec l'auteur. Elle complète `docs/ART_DIRECTION.md` et `AGENTS.md` ; elle ne modifie pas les invariants techniques, Azgaar ou SceneBundle.

## 1. Principe

L'agent **propose et teste** des solutions. L'auteur **choisit l'intention visuelle**. Les choix d'implémentation internes restent à Codex.

**Ne pas interroger l'auteur pour chaque valeur numérique.** Il faut poser une question quand plusieurs options plausibles conduisent à une différence visible importante ou quand le prochain travail coûteux dépend du choix.

### Autonomie

Codex peut décider sans sollicitation : refactors localisés, corrections de géométrie évidentes, color management correct, normalisation d'assets, performance/instancing, bugfix, test, shadow acne, placement non canonique réversible, calibration interne pour implémenter un style déjà approuvé.

### Consultation requise

Deux styles visuels légitimes et nettement distincts, forte modification de proportions, silhouette des massifs, choix définitif de famille d'arbres, traitement de neige, palette globale, style de l'eau, niveau de stylisation du littoral, implantation graphique des villes. Également achat/licence d'assets et dérive majeure par rapport à la dernière référence.

**Ne jamais confondre la validation d'une capture avec une validation du code** : tests techniques indépendants obligatoires.

## 2. Checkpoints maximum de la passe artistique

Il s'agit de **gates de décision**, non de tâches imposant l'arrêt à chaque modification. En absence de véritable alternative ou si une décision antérieure règle déjà le point, l'agent peut avancer en documentant pourquoi.

| Gate | Comparaison utile | Déclencheur | Bloque |
|---|---|---|---|
| G1 — Géométrie | crêtes anguleuses A / montagnes stylisées à facettes plus larges B ; nord enneigé correct dans les deux | après prototype de relief réel | choix de la morphologie finale |
| G2 — Forêts et échelle | groupes compacts A / blocs plus continus B ; arbres plus petits que l'actuel | après import KayKit et clustering | preset final végétation |
| G3 — Sol et neige | palette sauge/olive A / palette un peu plus lumineuse B ; neige du nord dans les deux | après matériaux comparables | palette globale définitive |
| G4 — Eau + lumière | eau mate avec variations A / légèrement satinée B, éclairage cohérent | après tests de rendu | traitement final eau/éclairage |
| G5 — Intégration | rendu combiné contre référence, éventuellement une correction A/B d'ensemble | avant clôture artistique/export de référence | acceptation du jalon artistique |

Les petits villages/villes sont à traiter lors de G5 ou dans un gate supplémentaire **uniquement si** leurs silhouettes/tailles génèrent un véritable arbitrage artistique. Les données de lieux Azgaar restent canoniques.

## 3. Comment fabriquer une comparaison A/B fiable

1. Partir du **même Azgaar**, de la **même seed**, de la **même version du moteur** et des mêmes assets KayKit.
2. Verrouiller caméra, orientation, zoom, résolution, heure et exposition, sauf si le sujet comparé est précisément la caméra/lumière.
3. Ne varier que **la famille de paramètres pertinente** au choix (ex. morphologie OU densité d'arbres). Si plusieurs changements sont corrélés, dire exactement lesquels.
4. Conserver des presets reproductibles : `art-comparisons/<gate>/variant-a.json` et `variant-b.json` ou équivalent, ainsi que la commande/script de capture.
5. Capturer la vue générale et, si nécessaire, un crop de détail. Fournir **les vrais screenshots du viewer** et une planche A/B lisible.
6. Mesurer les éventuels surcoûts flagrants (draw calls, FPS, poids assets) lorsque cela oriente le choix. Ne pas inventer des chiffres.
7. Laisser à l'auteur la possibilité de demander un **hybride** (ex. montagnes A + éclairage B), puis produire une vérification de l'hybride avant de le considérer validé.

### Format de présentation à l'auteur

**Décision D-XX : [une question artistique précise]**

- **A — [nom court]** : capture, bénéfice visuel, limite notable.
- **B — [nom court]** : capture, bénéfice visuel, limite notable.
- **Mon conseil** : A ou B et pourquoi, au regard de l'image cible ; coût/performance si significatif.
- **Question** : « Tu choisis A, B, un mélange ou tu veux ajuster ? »

Préférence explicite de l’auteur : afficher les captures dans le fil, puis soumettre la décision via une **question Codex intégrée** (`request_user_input_async` en priorité ; sinon `request_user_input` si autorisé par le mode). Une question courte, 2–3 choix lisibles, recommandation en premier ; l’auteur peut répondre librement pour demander un mélange ou un ajustement. Poursuivre les tâches indépendantes pendant l’attente, sans intégrer le choix en attente ni interpréter le silence comme un accord. Si ces outils ne sont pas disponibles, terminer par une seule question concise. Ne pas transformer les tests techniques en demandes d’approbation et ne pas redemander les choix acquis.

Éviter une longue liste de questions. Une revue visuelle = **une décision principale** ; plusieurs points mineurs peuvent être groupés si indépendants et lisibles.

## 4. Statuts et persistance

Suivre les revues dans `docs/ART_DECISIONS.md` (créer si absent) :

| ID | Sujet | A/B screenshots | Choix auteur | Statut | Preset/version |
|---|---|---|---|---|---|

Statuts : `À comparer`, `En attente de validation`, `Validé`, `À retravailler`.

Lorsque l'auteur choisit : conserver le lien vers ses captures, la réponse résumée fidèlement, le preset adopté et un lien vers la décision technique si nécessaire. Ne pas écraser une décision précédente sans justification.

Mettre `docs/ART_DIRECTION.md` en cohérence avec les **retours les plus récents**. Pour cette itération, les anciennes directives « quelques gros arbres isolés » ne doivent pas l'emporter sur la référence récente : **arbres plus petits, groupes contigus, masses forestières denses et nord enneigé**, sans végétation réaliste exhaustive ni palette flashy. La référence graphique reste une image d'intention ; seule la 3D réelle prouve la faisabilité.

## 5. Cas particuliers

- **Choix évident d'après les retours** : ne pas bloquer artificiellement. Exemple : le nord est enneigé, pas désertique ; corriger sans demander « neige ou sable ? ».
- **Bug au lieu de choix artistique** : corriger. Exemple : atlas sRGB mal interprété, rivière traversant une montagne par erreur.
- **Choix non représentable actuellement** : proposer un petit spike isolé pour produire un visuel, ou décrire précisément le blocage. Ne demander un arbitrage purement théorique qu'en dernier recours.
- **Pas de réponse utilisateur en exécution non interactive** : sauvegarder les variantes, documenter le blocage, poursuivre seulement les travaux techniques sans impact sur l'arbitrage.
- **Impossible de prendre des captures** : indiquer les moyens manquants ; ne pas remplacer les vrais rendus par une image générée.

## 6. Clôture

Ne pas annoncer « direction artistique validée » tant que l'auteur n'a pas confirmé la comparaison finale G5. Un build peut être techniquement terminé mais artistiquement en attente de validation.

Dernier retour après G5 : l’auteur accepte uniquement la base pour accélérer, critique explicitement le rendu et autorise la passe textures/shading/outils. **G5 ne clôt pas la qualité artistique.** Ne pas remettre un checkpoint à chaque amélioration technique visible ; livrer une passe cohérente et un avant/après réel. Solliciter à nouveau seulement un vrai changement d’identité, coût/licence ou contrat, conformément à la demande récente.

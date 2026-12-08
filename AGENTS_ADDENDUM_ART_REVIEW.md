# Addendum à intégrer dans `AGENTS.md` — Gouvernance artistique

> Ajouter une seule section à l'`AGENTS.md` EXISTANT. Ne pas supprimer les règles techniques, les tests ou les autres sous-agents.

## Direction artistique : l'auteur valide, Codex réalise

- La direction artistique cible est définie par les **derniers retours explicites de l'utilisateur** et la **dernière image validée**, et non par les instructions anciennes devenues contradictoires. Avant la prochaine passe artistique, réconcilier `docs/ART_DIRECTION.md` avec ces retours ; ne pas les mélanger silencieusement.
- Codex reste autonome sur les choix **techniques, réversibles et sans impact visuel significatif**. Il ne demande pas une approbation pour chaque paramètre, fonction, shader ou correction de bug.
- Pour chaque **arbitrage artistique structurant** (morphologie des montagnes, style/échelle/densité des forêts, palette neige/biomes, langage visuel de l'eau, traitement lumière/ombres, échelle des implantations), activer le protocole `docs/ART_REVIEW_PROTOCOL.md`.
- Avant de figer une direction artistique non encore validée, produire **2 variantes A/B réellement rendues dans l'application**, aux mêmes source Azgaar, seed, caméra, zoom et cadrage. N'en faire 3 que si deux options ne suffisent pas. Présenter des différences qui comptent visuellement, pas deux nuances invisibles.
- Solliciter une **décision courte** : visuels côte à côte, A/B, compromis, coût technique/performance, recommandation motivée, question unique « A, B, ou à ajuster ? ». Ne pas exposer des paramètres bruts si l'auteur peut juger un résultat.
- **Suspendre l'intégration finale du choix artistique jusqu'à réponse explicite.** Les prototypes restent sur presets/branches isolés ; continuer éventuellement des tâches techniques indépendantes. Ne jamais transformer un silence en validation.
- Une fois l'option choisie, consigner le choix dans `docs/DECISIONS.md`, mettre à jour les presets/art direction puis implémenter. Un choix validé ne doit pas être rouvert à chaque build sans élément nouveau.
- Regrouper les détails liés dans une seule revue. Viser **4–5 checkpoints artistiques majeurs** sur la passe complète ; un nouveau checkpoint hors jalon n'est justifié que par une divergence importante ou une conséquence coûteuse/difficilement réversible.
- Les captures servent de preuves : ce sont des **screenshots du moteur Three.js réel**, jamais des images générées par une IA présentées comme exécution du code. Si la capture est impossible, signaler le blocage au lieu d'inventer une validation.
- Le sous-agent `directeur_artistique` critique, propose et compare. **Il ne valide jamais à la place de l'utilisateur**, et n'est pas sollicité à chaque petit changement. L'agent principal présente la décision et attend la réponse.
- Si le mode d'exécution ne permet pas de demander une décision interactive, produire un dossier de revue et **arrêter uniquement la tranche artistique bloquée** ; ne pas choisir silencieusement.

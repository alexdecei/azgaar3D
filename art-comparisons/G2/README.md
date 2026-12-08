# G2 — Forêts et échelle

L’auteur a choisi B via la question Codex. Les captures et ZIP restent les témoins de la comparaison ; B est intégré dans le générateur et les pinceaux, avec un contrôle terrestre exact supplémentaire. Ouvrir `comparison.html` pour les captures réelles, ou les ZIP dans le lecteur autonome.

- A : bosquets compacts, 2782 arbres.
- B : masses continues, 4526 arbres, recommandation au regard de la référence.
- Échelle nominale .32, mêmes candidats/seed/assets/caméras/terrain G1 validé. B conserve tous les arbres A à position/échelle identiques et étend les groupes.
- Aucun changement de terrain, régions, lieux ou tracés. Exclusions neige, pentes, rivages et couloirs des lieux/rivières/routes. Ni palette finale ni eau finale.

Reproduction : lancer `npm run dev:reader` puis `$env:READER_URL='http://127.0.0.1:5174'; npx tsx art-comparisons/G2/capture.ts`. Sans variable, le script utilise le port 5175 de cette session. Les paramètres exacts sont dans les deux JSON ; les caméras dans `cameras.json`.

Le script vérifie les invariants, le déterminisme et le round-trip ZIP, puis capture global/detail/montagne dans le vrai viewer. `metrics.json` conserve draw calls et triangles. Pas de mesure FPS matériel.

Navigation complémentaire : avec le studio sur 5173, `npx tsx art-comparisons/G2/check-navigation.ts` importe B, appelle la vue rapprochée, zoome et revient à la vue globale. Captures `b-studio-{detail,global}.png`, résultat `navigation-check.json`. Le bookmark du viewer utilise désormais un voisinage indexé ; test unitaire d’équivalence avec le calcul historique, sans changement de cadrage intentionnel.

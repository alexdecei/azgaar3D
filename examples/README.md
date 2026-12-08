# Exemples ouvrables

`mundokai3.scene.zip` : scène autonome de la carte fournie, sans retouches. Ouvrir dans le studio en lecture seule ou dans le lecteur indépendant (`npm run dev:reader`, port5174).

`mundokai3.azd` : projet éditable autonome de départ, source originale+SHA, paramètres, 14 modèles/notices, historique vide. Présent après `npm run example:project`, volumineux (~40Mo) et ignoré par Git car dérivé de la référence. Ouvrir dans le studio pour peindre.

Génération reproductible : `scripts/build-example.ts`. La scène inclut seulement les modèles utilisés ; le projet conserve le casting complet. Mesures CPU du dernier run : `docs/PERFORMANCE.json`. Aucune mesure GPU matériel n'est prétendue.

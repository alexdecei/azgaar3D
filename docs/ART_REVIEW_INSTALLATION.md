# Installation du protocole artistique

- Addendum fusionné dans AGENTS.md, règles techniques conservées ; consignes anciennes contradictoires arbres/montagnes explicitement remplacées.
- ART_DIRECTION.md réconcilié avec les derniers retours et style_target_review.png. Le nord beige de cette image reste une erreur, la neige est demandée.
- ART_REVIEW_PROTOCOL.md existant conservé ; journal ART_DECISIONS.md créé ; roadmap G1–G5 ajoutée.
- Profil .codex/agents/directeur_artistique.toml et .codex/config.toml analysés avec Python tomllib : syntaxe valide, champs requis présents, agents activés et maximum3.
- Format conforme à la [documentation officielle Codex sur les profils autonomes](https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents) : name, description, developer_instructions. Aucun modèle, sandbox ou permission modifié.
- La session courante n'expose pas le nouveau nom dans son enum d'agent_type. La critique a donc réellement tourné via un sous-agent default instruit de lire et suivre ce profil. L'autodécouverte native lors d'une prochaine session n'est pas prétendue testée ici. Aucun besoin de réécrire les quatre profils existants.
- Aucun nouveau preset de production adopté : prototypes G1 isolés, décision auteur attendue. Tests de comparaison/captures exécutés par le script, pas de nouvelle validation globale artistique.

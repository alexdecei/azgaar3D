# Installation rapide — Harnais Codex Azgaar Diorama

Ce dossier contient le **cadre de travail**, la **spécification de l'éditeur**, les **contrats d'intégration** et le **prompt de lancement**. Il ne contient PAS encore une application 3D implémentée.

## Préparer le projet

1. Créer un dossier/dépôt Git autonome `azgaar-diorama-poc`.
2. Copier **le contenu de cette archive** à la racine du dépôt, **y compris `.codex/`** (dossier caché).
3. Ajouter ensuite ton export Azgaar **JSON Full** dans un emplacement local convenu avec Codex. Ne publier le fichier que si tu souhaites le redistribuer ; sinon l'ignorer dans Git et prévoir une petite fixture publique.
4. `reference/style_reference.png` est déjà incluse : ce visuel sert de référence artistique, ne pas l'écraser.
5. Ouvrir ce dépôt dans Codex et marquer le projet comme **trusted** si Codex le demande. Les fichiers `.codex/config.toml` du projet sont ignorés dans un projet non approuvé.
6. Vérifier l'activation via `/debug-config` et `/status` dans Codex lorsque ces commandes sont disponibles. Les TOML personnalisés ont été validés syntaxiquement, mais leur activation doit être contrôlée dans ton client Codex.
7. Fournir le contenu de `PROMPT_CODEX_DEMARRAGE_V2.md` comme premier message de Build.

Les rôles personnalisés sont : `explorateur`, `architecte`, `developpeur`, `testeur`. La configuration limite à **trois sous-agents parallèles**. Le modèle, les permissions et la sandbox restent ceux de **ta session Codex**. Les directives « read-only » dans les fiches d'agent ne constituent pas une sandbox de sécurité ; c'est le coordinateur qui doit attribuer les zones de modification.

## Organisation des fichiers

```text
AGENTS.md                              Instructions permanentes Codex
.codex/config.toml                     Limite de concurrence
.codex/agents/*.toml                   Quatre spécialistes
PROMPT_CODEX_DEMARRAGE_V2.md           Prompt de lancement Build
docs/EDITOR_SPEC.md                    Mini-éditeur artistique V2
docs/ART_DIRECTION.md                  Contraintes et audit visuel
docs/SCENEBUNDLE_CONTRACT.md           Portabilité Multitude
docs/ROADMAP.md                        Jalon et preuves
docs/DECISIONS.md                      Décisions durables
docs/RESEARCH_SOURCES.md               Recherche vérifiée
docs/ETUDE_RND_V1.md                   Étude précédente
docs/BRIEF_BUILD_V1.md                 Prompt précédent
reference/style_reference.png          Référence artistique fournie
```

## Point important
Le POC prévoit de livrer **l'éditeur dans l'application autonome**, pas de l'installer dans Multitude maintenant. L'intégration Multitude concernera uniquement le visualiseur 3D, les assets exportés et les callbacks région/POI. Le studio reste séparé.

## Modes Codex et dépenses
Éviter de lancer quatre sous-agents pour un bouton ou un correctif de style. Le coût et la durée peuvent augmenter avec les sous-agents. Utiliser la revue multi-agent surtout lors des jalons de format, import réel, pinceaux et export final.

## Sources du harnais
Voir `docs/RESEARCH_SOURCES.md`. Le dispositif s'appuie sur les capacités réellement documentées de Codex (AGENTS.md, `.codex/agents/`, config projet trusted et délégation), pas sur une imitation de rôles uniquement écrits dans un prompt.

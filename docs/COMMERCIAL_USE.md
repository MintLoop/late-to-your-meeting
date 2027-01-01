# Browser game dependency review · 31 December 2026

Scope is the current v2 game and the files it loads. Run `node --test tools/test_*.js` before release. The license test pins reviewed files. Recheck the source, changes and notices before updating a digest.

| Component | Evidence and distribution conditions |
| --- | --- |
| Hemibrain v1.2 | [Janelia FlyEM](https://www.janelia.org/project-team/flyem/hemibrain) links its v1.2 compact connection table and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Commercial adaptation is allowed. Retain attribution, link and description of changes. [Training details](../tools/fly/README.md). |
| Three.js r128 | The bundled file matched the [upstream build](https://github.com/mrdoob/three.js/blob/r128/build/three.min.js) byte for byte. Keep its [MIT notice](https://github.com/mrdoob/three.js/blob/r128/LICENSE). |
| Press Start 2P and DotGothic16 | Google Fonts serves these unmodified. Both use SIL OFL 1.1. [Press Start 2P](https://github.com/google/fonts/blob/main/ofl/pressstart2p/OFL.txt) and [DotGothic16](https://github.com/google/fonts/blob/main/ofl/dotgothic16/OFL.txt). Retain the copyright and license text if bundling. |
| Graphics and sound | Game code builds the scenery, wardrobe, models and sound effects. No separate sampled audio, music, image or character files were identified in the regular browser game. |
| Menta | All 123 local run receipts name qwen4:35b-a3b. The installed Ollama manifest includes Apache 2.0 notices for base and draft models. Neither model ships. Model licensing alone cannot certify originality of generated content. |

Ship [NOTICES.txt](../NOTICES.txt) alongside index.html and keep the in-game link working. The Node server in this revision serves that path. A prior server process must be restarted to pick up new routes. Distribute the reviewed game files only. Exclude legacy builds, Git history, the hidden training cache, development worktrees, concept art, test fixtures, logs and local player data.

The review found no noncommercial dependency in the current game. It does not establish chain of title for every contributor or clear the title, visual likenesses, brands or generated designs against third-party claims. Review those separately before a paid public launch.

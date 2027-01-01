# The Hemibrain opponent

The player races recorded controls. The offline driver uses a graph filter built from the [Janelia FlyEM Hemibrain v1.2 export](https://www.janelia.org/project-team/flyem/hemibrain) and a trained classifier. This is a game adaptation, not a physiological simulation. See [attribution and changes](../../NOTICES.txt).

## Reproduce the training

Run from the repository root with Node 22 and Python 3 with NumPy (tested with 2.3.5). Set PYTHON to the interpreter path if necessary.

    mkdir -p .fly/hemibrain
    curl -fLsS https://storage.googleapis.com/hemibrain/v1.2/exported-traced-adjacencies-v1.2.tar.gz -o .fly/hemibrain/source.tar.gz
    python3 tools/fly/export.py
    node tools/fly/train.js real 6
    node tools/fly/train.js scrambled 6
    node tools/fly/train.js none 6
    node tools/fly/publish.js
    node --test tools/test_replay.js

The exporter checks SHA-256 against the pinned archive. The traced table contains 21,739 nodes, 3,550,403 directed rows and 14,329,229 synapses. Each sender's weights sum to one. A seeded mapping assigns 32 distinct nodes per game channel. The twelve channels represent visible conditions such as ice, speed and turns. This assignment is artificial.

The exporter computes responses over one, two and three connections with weights 1, 0.7 and 0.49. It excludes input nodes and selects 144 downstream outputs. The driver applies the resulting projection and a tanh activation every tick. No synapse signs, spike model or other dataset are used. The teacher labels actions on six practice courses and the race course per round. The first round uses teacher controls. Subsequent rounds use the fitted classifier for driving and aggregate labels for the next fit. Waiting during unavailable moves is handled by the game.

| Input to classifier | Race finishes | Best | New practice courses finished |
|---|---:|---:|---:|
| Hemibrain | 6/6 | 25.32 s | 26/36 |
| Shuffled destinations | 6/6 | 25.25 s | 22/36 |
| Direct signals | 5/6 | 25.43 s | 24/36 |

One deterministic training series per condition. The race itself is in training. These measurements do not establish a performance advantage. The game offers the slowest, middle and fastest distinct winning times from the real graph. The chart preserves training order. The exporter and trainer use only the isolated .fly/hemibrain directory. Distribute fly.js and NOTICES.txt with the game, never the training directory.

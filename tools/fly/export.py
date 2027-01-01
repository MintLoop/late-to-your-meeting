"""Build fixed game features from Janelia FlyEM Hemibrain v1.2 (CC BY 4.0)."""
import csv, hashlib, io, json, tarfile
from pathlib import Path
import numpy as np

out = Path(__file__).resolve().parents[2] / '.fly' / 'hemibrain'
source = out / 'source.tar.gz'
digest = hashlib.sha256(source.read_bytes()).hexdigest()
if digest != '07d8946eb0c4e3a5cb23d5769c9817847494f9fcadbc0ca239eed7bbd5555cf7':
    raise ValueError('Expected the Janelia v1.2 traced adjacency archive')
with tarfile.open(source) as archive:
    def rows(name):
        f = archive.extractfile('exported-traced-adjacencies-v1.2/traced-' + name + '.csv')
        data = csv.reader(io.TextIOWrapper(f))
        next(data)
        return data
    ids = {r[0]: i for i, r in enumerate(rows('neurons'))}
    edges = rows('total-connections')
    flat = np.fromiter((v for a,b,w in edges for v in (ids[a],ids[b],int(w))), dtype=np.int32)
pre, post, weight = flat.reshape(-1,3).T
n = len(ids)
print(n, len(weight), int(weight.sum()))
# Encode each game signal on 32 distinct, well-connected nodes. This is a game
# mapping, not a claim about these cells' actual sensory roles or transmitters.
rng = np.random.default_rng(128)
degree = np.bincount(pre, weights=weight, minlength=n)
ports = rng.choice(np.flatnonzero(degree >= 100), (12,32), replace=False)
gain = weight / degree[pre]
for mode, dest in [('real',post), ('scrambled',rng.permutation(post))]:
    # A linear graph filter. Precompute each channel's impulse response once.
    response = np.zeros((n,12))
    for c, group in enumerate(ports):
        x = np.zeros(n)
        x[group] = 1
        for scale in (1, .7, .49):
            x = np.bincount(dest, weights=x[pre]*gain, minlength=n)
            response[:,c] += scale*x
    response[ports.ravel()] = 0
    # Balance representation across channels without reading the input nodes.
    selected = []
    for c in range(12):
        for i in np.argsort(-response[:,c],kind='stable'):
            if i not in selected:
                selected.append(int(i))
                if len(selected)%12 == 0:
                    break
    features = response[selected]
    features /= features.max(axis=1,keepdims=True)
    if np.linalg.matrix_rank(features) != 12:
        raise ValueError('Missing sensory channel')
    model = dict(source=digest, mode=mode, neurons=n, edges=len(weight), ports=ports.tolist(),
                 readout=selected, features=features.tolist())
    (out / (mode+'.json')).write_text(json.dumps(model))

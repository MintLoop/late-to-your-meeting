"""Turns the FlyWire wiring map into plain arrays for brain.c.  Run with the fly-brain project's Python:
   ../fly-brain/external/venv-pilot/bin/python -B tools/fly/export.py ../fly-brain .fly
Reads only. `.fly/` stays off GitHub: the map has its own terms."""
import json, sys, numpy as np, pandas as pd
src, out = sys.argv[1:3]; rng = np.random.default_rng(1)
base = src + '/external/Drosophila_brain_model/2023_03_23_'
con = pd.read_parquet(base + 'connectivity_630_final.parquet'); ids = pd.read_csv(base + 'completeness_630_final.csv').iloc[:, 0].astype('int64').to_numpy()
where = {int(v): i for i, v in enumerate(ids)}; n = len(ids)
pre, post = con['Presynaptic_Index'].to_numpy(), con['Postsynaptic_Index'].to_numpy(); w = con['Excitatory x Connectivity'].to_numpy('float32')
order = np.argsort(pre, kind='stable'); pre, post, w = pre[order], post[order], w[order]
start = np.zeros(n + 1, 'int64'); np.add.at(start, pre + 1, 1); start = np.cumsum(start)
def save(name, post): start.tofile(f'{out}/{name}.start'); post.astype('int32').tofile(f'{out}/{name}.post'); w.tofile(f'{out}/{name}.w')
save('real', post)
save('scrambled', rng.permutation(post))          # same neurons, same strengths and signs, same number of links in and out. Only who talks to whom is shuffled
cat = json.load(open(src + '/calibration/neuron_catalog.json')); g = {k: [where[int(i)] for i in v] for k, v in cat.items() if isinstance(v, list)}
half = lambda k, parts: [g[k][i::parts] for i in range(parts)]
# What the game tells the map, and which sensory neurons carry it. The pairing is ours: a fly has no sidewalk.
ch = dict(zip(['turn_left', 'turn_right'], half('sugarR', 2))) | dict(zip(['ice_ahead', 'on_ice'], half('bitter', 2))) | {'clear_road': g['water'], 'speed': g['ir94e']}
ch |= dict(zip(['block_left', 'block_middle', 'block_right'], half('jon_ce', 3))) | dict(zip(['lane_left', 'lane_right'], half('jon_f', 2))) | {'tap_now': g['jon_d_m']}
json.dump({'neurons': n, 'links': len(w), 'channels': ch, 'mn9': where[int(cat['mn9'])], 'sugarR': g['sugarR']}, open(out + '/map.json', 'w')); print(n, 'neurons,', len(w), 'links,', {k: len(v) for k, v in ch.items()})

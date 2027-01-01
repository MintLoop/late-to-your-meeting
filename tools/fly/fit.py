"""Fits the small trained layer: one linear map from neuron activity to five moves (ridge regression). Standard numpy, a second or two.
usage: fit.py DATA_PREFIX... -- FEATURES OUT     each prefix has .x (float32 activity) and .y (uint8, the teacher's move)"""
import sys, numpy as np
cut = sys.argv.index('--'); files = sys.argv[1:cut]; k = int(sys.argv[cut + 1]); out = sys.argv[cut + 2]
X = np.concatenate([np.fromfile(f + '.x', 'float32').reshape(-1, k) for f in files]); y = np.concatenate([np.fromfile(f + '.y', 'uint8') for f in files])
keep = y != 5; X, y = X[keep], y[keep]                      # "wait" needs no choice: the thumb is not free then
mu, sd = X.mean(0), X.std(0) + 0.05; Z = np.c_[(X - mu) / sd, np.ones(len(X))].astype('float64')
Y = np.eye(5)[y] * 2 - 1; w = 1 / np.sqrt(np.bincount(y, minlength=5)[y]); w /= w.mean(); A = Z * w[:, None]
W = np.linalg.solve(A.T @ Z + np.diag([len(X) * 0.03] * k + [1e-6]), A.T @ Y)
np.concatenate([mu, sd, W.T.ravel()]).astype('float32').tofile(out); print(f'{len(X)} moments, agrees with the teacher {100 * ((Z @ W).argmax(1) == y).mean():.1f}%')

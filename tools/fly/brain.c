// The leaky integrate-and-fire model of Shiu et al. (philshiu/Drosophila_brain_model, MIT), written to keep pace with a game.
// Same equations and constants as model.py, 0.1 ms steps. Build: clang -O3 -ffast-math -march=native tools/fly/brain.c -o .fly/brain
// Usage: brain PREFIX SEED READOUT_FILE INPUT_FILE   (READOUT_FILE '-' reports every neuron)
//   INPUT_FILE: int32 lines, one per input neuron: neuron, channel.   stdin: per game tick, NCH float32 rates in Hz.
//   stdout: per game tick, float32 activity of each readout neuron (spikes, smoothed over 60 ms).
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <sys/stat.h>
#define NCH 12
#define DELAY 18
#define REFR 22
static void *load(const char *a, const char *b, size_t *bytes) { char p[1024]; snprintf(p, sizeof p, "%s%s", a, b); struct stat s; if (stat(p, &s)) { perror(p); exit(1); } void *m = malloc(s.st_size + 64); FILE *f = fopen(p, "rb"); if (fread(m, 1, s.st_size, f) != (size_t)s.st_size) exit(1); fclose(f); *bytes = s.st_size; return m; }
static uint64_t S[2]; static inline uint64_t rot(uint64_t x, int k) { return (x << k) | (x >> (64 - k)); }
static inline double rnd(void) { uint64_t a = S[0], b = S[1], r = a + b; b ^= a; S[0] = rot(a, 24) ^ b ^ (b << 16); S[1] = rot(b, 37); return (r >> 11) * 0x1.0p-53; }
int main(int argc, char **argv) {
  size_t z; int64_t *start = load(argv[1], ".start", &z); int n = (int)(z / 8) - 1; int32_t *post = load(argv[1], ".post", &z); float *w = load(argv[1], ".w", &z);
  S[0] = 0x9E3779B97F4A7C15ull * (strtoull(argv[2], 0, 10) + 1); S[1] = S[0] ^ 0xD1B54A32D192ED03ull; for (int i = 0; i < 20; i++) rnd();
  int nr; int32_t *ro = NULL; if (strcmp(argv[3], "-")) { ro = load(argv[3], "", &z); nr = (int)(z / 4); } else nr = n;
  int32_t *in = load(argv[4], "", &z); int ni = (int)(z / 8);
  float *v = calloc(n, 4), *g = calloc(n, 4), *act = calloc(n, 4), *out = malloc(nr * 4); int32_t *ref = calloc(n, 4), *refr = malloc(n * 4), *fire = malloc(n * 4);   // v is measured from rest
  for (int i = 0; i < n; i++) refr[i] = REFR; for (int i = 0; i < ni; i++) refr[in[2 * i]] = 0;
  int32_t *queue[DELAY]; int count[DELAY] = {0}; for (int i = 0; i < DELAY; i++) queue[i] = malloc(n * 4);
  const float dt = 0.1f, tm = 20, ts = 5, th = 7, wsyn = 0.275f, a = expf(-dt / tm), b = expf(-dt / ts), c = ts / (ts - tm) * (b - a), fade = expf(-1000.0f / 60 / 60), poi = wsyn * 250;
  float rate[NCH]; long step = 0, due = 0;
  for (long tick = 1; fread(rate, 4, NCH, stdin) == NCH; tick++) {
    for (int i = 0; i < n; i++) act[i] *= fade;
    due = (long)(tick * 1000.0 / 60 / dt);
    for (; step < due; step++) {
      int slot = step % DELAY;
      for (int q = 0; q < count[slot]; q++) { int i = queue[slot][q]; for (int64_t k = start[i]; k < start[i + 1]; k++) if (ref[post[k]] <= 0) g[post[k]] += w[k] * wsyn; }          // Brian ignores input to a resting neuron
      #pragma clang loop vectorize(enable)
      for (int i = 0; i < n; i++) { int on = ref[i] <= 0; float nv = v[i] * a + g[i] * c, ng = g[i] * b; v[i] = on ? nv : v[i]; g[i] = on ? ng : g[i]; ref[i] -= !on; }
      for (int q = 0; q < ni; q++) if (rnd() < rate[in[2 * q + 1]] * dt * 0.001) v[in[2 * q]] += poi;
      int f = 0; for (int i = 0; i < n; i++) { fire[f] = i; f += v[i] > th && ref[i] <= 0; }
      for (int q = 0; q < f; q++) { int i = fire[q]; v[i] = 0; g[i] = 0; ref[i] = refr[i]; act[i] += 1; queue[slot][q] = i; } count[slot] = f;
    }
    if (ro) { for (int i = 0; i < nr; i++) out[i] = act[ro[i]]; fwrite(out, 4, nr, stdout); } else fwrite(act, 4, n, stdout);
    fflush(stdout);
  }
}

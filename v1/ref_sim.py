#!/usr/bin/env python3
"""TUNING ORACLE - workers must not edit.
Reference simulation for YOU ARE LATE. Stdlib only. The GDScript sim must match it.

  python3 ref_sim.py            bot report + tuning-rule gate (exit 0 = pass)
  python3 ref_sim.py --golden   write golden.json (input scripts + expected traces)

x = lateral metres (+ right), s = metres along the block, heading 0 = forward, + = right.
One input per tick: (down: bool, steer: -1..1). 60 ticks/s. No RNG inside the sim.
"""
import json, math, random, sys

T = dict(
    hz=60, clock_ticks=1800, half_width=1.5, block_end=80.0,
    ice_s0=62.0, ice_s1=70.0, ice_x0=-1.5, ice_x1=0.6,
    slush_x0=0.6, slush_speed=1.6,            # slow cleared strip beside the ice
    door_s0=66.0, door_s1=68.0,
    hold_ticks=11, step_ticks=25, step_speed=1.15, step_accel=8.0,
    walk_start=1.0, walk_accel=0.9, hurry_speed=3.0, brisk_speed=1.9,
    stop_dry=4.0, stop_ice=1.0,
    turn_slow=200.0, turn_fast=70.0,            # deg/s at rest / at hurry_speed
    sp_max=100.0, sp_drain=4.5, sp_regen=10.0,
    slip_speed=1.5, skid_ignore=9, skid_open=27, skid_close=51,
    skid_decel=0.4, skid_steer=0.5,
    recover_keep=0.65, stumble_ticks=12, grip_ticks=36,
    fall_ticks=190, fall_decel_ice=0.5, fall_decel_dry=3.0,
    hp_max=100, fall_hp=30, bank_keep=0.5,
)
# Same ice, same door, 34 m less run-up. Overrides on top of T.
PRESETS = {"long": {}, "short": dict(clock_ticks=1120, block_end=46.0, ice_s0=28.0, ice_s1=36.0, door_s0=32.0, door_s1=34.0)}
MOVE, SKID, STUMBLE, FALL, WIN, LATE, SICK = "MOVE SKID STUMBLE FALL WIN LATE SICK".split()

def toward(v, target, d):
    return min(v + d, target) if v < target else max(v - d, target)

class Sim:
    def __init__(self, t=None):
        self.t = dict(T, **(t or {})); t = self.t
        self.x = self.s = self.vx = self.vs = self.heading = 0.0
        self.state, self.st, self.tick = MOVE, 0, 0
        self.hold = self.step_left = self.grip = self.falls = self.skids = self.recovers = 0
        self.prev = False; self.sp = t["sp_max"]; self.hp = t["hp_max"]; self.max_s = 0.0

    def on_ice(self):
        t = self.t
        return t["ice_s0"] <= self.s <= t["ice_s1"] and t["ice_x0"] <= self.x <= t["ice_x1"]
    def on_slush(self):
        t = self.t
        return t["ice_s0"] <= self.s <= t["ice_s1"] and self.x > t["slush_x0"]
    def speed(self): return math.hypot(self.vx, self.vs)
    def done(self): return self.state in (WIN, LATE, SICK)
    def go(self, st): self.state, self.st = st, 0
    def scale_to(self, v):
        c = self.speed(); k = v / c if c > 1e-9 else 0.0
        self.vx *= k; self.vs *= k

    def update(self, down, steer=0.0):
        if self.done(): return
        t, dt = self.t, 1.0 / self.t["hz"]
        pressed = down and not self.prev
        self.prev = down; self.tick += 1; self.st += 1
        self.hold = self.hold + 1 if down else 0
        v, ice, hurried = self.speed(), self.on_ice(), False
        if self.state == MOVE:
            if pressed and self.step_left == 0: self.step_left = t["step_ticks"]
            walking = down and self.hold > t["hold_ticks"]
            if down:
                k = min(v / t["hurry_speed"], 1.0)
                rate = t["turn_slow"] + (t["turn_fast"] - t["turn_slow"]) * k
                self.heading += math.radians(rate) * steer * dt
            if walking:
                self.step_left = 0
                cap = t["hurry_speed"] if self.sp > 0 else t["brisk_speed"]
                if self.on_slush(): cap = t["slush_speed"]
                v = toward(max(v, t["walk_start"]), cap, (t["walk_accel"] if v < cap else t["stop_dry"]) * dt)
                hurried = v > t["brisk_speed"]
            elif self.step_left > 0:
                self.step_left -= 1
                a = t["step_accel"] if v < t["step_speed"] else (t["stop_ice"] if ice else t["stop_dry"])
                v = toward(v, t["step_speed"], a * dt)
            else:
                v = toward(v, 0.0, (t["stop_ice"] if ice else t["stop_dry"]) * dt)
            self.vx, self.vs = v * math.sin(self.heading), v * math.cos(self.heading)
            self.grip = max(self.grip - 1, 0)
            if ice and v > t["slip_speed"] and self.grip == 0:
                self.skids += 1; self.step_left = 0; self.go(SKID)
        elif self.state == SKID:
            self.scale_to(max(v - t["skid_decel"] * dt, 0.0))
            if down: self.vx += t["skid_steer"] * steer * dt
            if pressed and self.st > t["skid_ignore"]:
                if t["skid_open"] <= self.st <= t["skid_close"]:
                    self.scale_to(self.speed() * t["recover_keep"])
                    self.recovers += 1; self.grip = t["grip_ticks"]; self.go(STUMBLE)
                else: self.fall()
            elif self.st > t["skid_close"]: self.fall()
        elif self.state == STUMBLE:
            if self.st >= t["stumble_ticks"]: self.hold = 0; self.go(MOVE)
        elif self.state == FALL:
            self.scale_to(max(v - (t["fall_decel_ice"] if ice else t["fall_decel_dry"]) * dt, 0.0))
            if self.st >= t["fall_ticks"]:
                self.vx = self.vs = 0.0; self.hold = 0; self.go(MOVE)
        if self.state != SICK:
            self.sp = max(self.sp - t["sp_drain"] * dt, 0.0) if hurried else \
                      min(self.sp + t["sp_regen"] * dt, t["sp_max"]) if self.speed() <= t["brisk_speed"] and not (down and self.state == MOVE) else self.sp
        self.x += self.vx * dt; self.s += self.vs * dt; self.max_s = max(self.max_s, self.s)
        w = t["half_width"]
        if self.x < -w and t["door_s0"] <= self.s <= t["door_s1"]:
            self.go(WIN); return
        if abs(self.x) > w:
            self.x = math.copysign(w, self.x); self.vx = 0.0
            if self.state == SKID: self.scale_to(self.speed() * t["bank_keep"]); self.go(STUMBLE)
        if self.s < 0 or self.s > t["block_end"]:
            self.s = min(max(self.s, 0.0), t["block_end"]); self.vs = 0.0
        if self.state != SICK and self.tick >= t["clock_ticks"]: self.go(LATE)

    def fall(self):
        self.falls += 1; self.hp = max(self.hp - self.t["fall_hp"], 0)
        self.go(SICK if self.hp == 0 else FALL)

# ---------------------------------------------------------------- bots
KINDS = ("careful", "reckless", "masher", "overshooter", "learned", "gambler", "detour")
class Bot:
    """See KINDS. overshooter = hurries in, falls once, taps back to the door."""
    def __init__(self, kind, rng=None, skill=0.0):
        self.kind, self.rng, self.skill = kind, rng, skill
        self.brake = 1.2 + (rng.uniform(-.7, .7) if rng else 0)
        self.turn_err = rng.gauss(0, .35) if rng else 0
        self.tap_at = 39; self.phase = 0
    def aim(self, m, tx, ts):
        want = math.atan2(tx - m.x, ts - m.s)
        d = (want - m.heading + math.pi) % (2 * math.pi) - math.pi
        return max(-1.0, min(1.0, d * 5))
    def act(self, m):
        t, k = m.t, self.kind; self.phase += 1
        tap = self.phase % 27 < 5
        if m.state == SKID:
            if m.st == 1: self.tap_at = 39 if not self.rng else round(self.rng.gauss(39, self.skill * 60))
            if k == "reckless" or (k == "overshooter" and not m.falls): return True, 0.0
            if k == "masher": return self.phase % 10 < 5, 0.0
            return m.st >= self.tap_at, 0.0          # tap and keep holding
        if m.state in (STUMBLE, FALL): return k in ("reckless", "gambler"), 0.0
        mid = (t["door_s0"] + t["door_s1"]) / 2
        if k == "detour":
            if m.s < t["ice_s0"] - 9: return True, self.aim(m, -0.3, m.s + 6)
            if m.s < t["door_s0"] and m.x > t["ice_x1"] or m.s < t["ice_s0"]: return True, self.aim(m, 1.05, max(t["ice_s0"], m.s + 2))
            return tap, self.aim(m, -2.2, mid) if tap else 0.0
        if m.falls and k == "overshooter":
            if not hasattr(self, "up"): self.up = self.phase
            if self.phase - self.up < 24: return False, 0.0      # "wait, where's the door"
            return (True if abs(math.atan2(-2.2 - m.x, mid - m.s) - m.heading) % (2 * math.pi) > .3 and m.hold < 24 else tap), self.aim(m, -2.2, mid)
        st = self.aim(m, -2.2, mid + self.turn_err) if m.s > t["door_s0"] - 2.5 else self.aim(m, -0.3, m.s + 6)
        near = m.s > t["ice_s0"] - self.brake
        if k == "careful" or (k == "learned" and near): return tap, st if tap else 0.0
        return True, st

def run(kind, rng=None, skill=0.0, tun=None):
    m, b, inputs = Sim(tun), Bot(kind, rng, skill), []
    while not m.done():
        i = b.act(m); inputs.append(i); m.update(*i)
    return m, inputs

def report(tun=None, n=400, quiet=False):
    res = {}
    for k in KINDS:
        m, _ = run(k, tun=dict(tun or {}, clock_ticks=6000))     # uncapped: true arrival time
        rng = random.Random(7)
        runs = [run(k, rng, .12, tun)[0] for _ in range(n)]
        wins = sum(q.state == WIN for q in runs) / n
        late = sorted(run(k, random.Random(i), .12, dict(tun or {}, clock_ticks=6000))[0].tick / 60 for i in range(n))
        over = sum(q.max_s > q.t["door_s1"] for q in runs) / n
        res[k] = dict(arrive=round(m.tick / 60, 2), end=m.state, falls=m.falls, falls_mean=sum(q.falls for q in runs) / n, overshoot=over, win=wins, p50=late[n // 2], p95=late[int(n * .95)])
        if not quiet: print(f"{k:9s} arrive={res[k]['arrive']:6.2f}s end={m.state:4s} falls={m.falls} skids={m.skids} | noisy x{n}: win={wins:.0%} p50={res[k]['p50']:.1f}s p95={res[k]['p95']:.1f}s past door={over:.0%}")
    c = Sim(tun).t["clock_ticks"] / 60; r = res
    checks = {
        "careful whole block is late": r["careful"]["arrive"] > c,
        "reckless leaves < 2 s even with a perfect return": c - r["reckless"]["arrive"] < 2,
        "masher is late or out": r["masher"]["win"] <= .1,
        "learned wins with 1.5-6 s left": 1.5 <= c - r["learned"]["arrive"] <= 6,
        "one wipeout slides past the door": r["overshooter"]["overshoot"] >= .8,
        "racing back wins with < 2 s left": 0 < c - r["overshooter"]["arrive"] < 2,
        "detour not faster than learned": r["detour"]["arrive"] >= r["learned"]["arrive"],
        "detour wins": r["detour"]["end"] == WIN and r["detour"]["arrive"] < c,
        "gambler beats learned": r["gambler"]["arrive"] < r["learned"]["arrive"],
        "gambler's bad runs lose to learned's": r["gambler"]["p95"] > r["learned"]["p95"],
    }
    if not quiet:
        for a, b in checks.items(): print("PASS" if b else "FAIL", a)
    return all(checks.values()), res

def golden():
    out = []
    for preset, k in [(p, k) for p in PRESETS for k in KINDS]:
        m, inp = run(k, tun=PRESETS[preset]); rle = []
        for d, st in inp:
            st = round(st, 4)
            if rle and rle[-1][1:] == [d, st]: rle[-1][0] += 1
            else: rle.append([1, d, st])
        m = Sim(PRESETS[preset]); trace = []
        for n, d, st in rle:
            for _ in range(n):
                m.update(d, st)
                if m.tick % 30 == 0 or m.done(): trace.append([m.tick, m.state, round(m.x, 6), round(m.s, 6), round(m.speed(), 6), round(m.sp, 4), m.hp])
                if m.done(): break
            if m.done(): break
        out.append(dict(name=preset + "/" + k, preset=preset, inputs=rle, trace=trace, final=m.state))
    json.dump(dict(tuning=T, presets=PRESETS, cases=out), open("golden.json", "w"), separators=(",", ":"))
    print("golden.json:", [(c["name"], c["final"]) for c in out])

if __name__ == "__main__":
    if "--golden" in sys.argv: golden(); sys.exit(0)
    ok = True
    for name, tun in PRESETS.items():
        print(f"\n== {name}: {dict(T, **tun)['clock_ticks'] / 60:.1f} s clock, ice at {dict(T, **tun)['ice_s0']:.0f} m")
        ok = report(tun)[0] and ok
    print("RESULT:", "PASS" if ok else "FAIL"); sys.exit(0 if ok else 1)

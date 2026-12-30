# You Are Late to Your Meeting! Build spec, block 1

One snowy Sapporo block, first person, in dress shoes. Reach the office door before 9:00.
This file covers the first playable build only. Everything later is parked in section 11.

**Authority order:** `oracle/ref_sim.py` (movement and numbers) > this file > `docs/ref/concept.png` (look only).
If two disagree, the worker stops and reports. It does not pick one.

## 1. Definition of done

- Runs on a physical iPhone, portrait, from launch to playable in one tap.
- One block, one ice patch, one door, win and lose states, one-tap retry.
- The GDScript sim reproduces every trace in `oracle/golden.json`.
- `AUD-001` (section 10) has been run by a human. No agent can close it.

## 2. Decisions that resolve the original draft

| Gap or conflict | Decision |
|---|---|
| Mockup puts the door straight ahead, but the design needs you to slide *past* it | Door is on the **left wall**, flush with the sidewalk. The sidewalk continues 12 m beyond it. A lit canopy sticks out so the office reads from spawn. |
| Mockup sidewalk is glossy everywhere, so ice is invisible | Dry pavement is **matte**. Only black ice reflects. |
| "Race back" had no control for turning around | Drag turns your **heading** (you and the camera), not a sideways strafe. |
| Tap means both "step" and "recover" | Meaning depends on state (section 4). The finger already down when a skid starts never counts as the recovery tap. |
| Mashing could beat the timing window | One recovery attempt per skid. Early or late means a fall. |
| Walking around the ice was the best move | The cleared strip beside the ice is slush, which caps speed. Safe, but slower than careful steps. |
| Clock shows 00:07 but the joke needs 8:59:59 | One source: ticks remaining. HUD shows `ceil(seconds left)`. Story time is 9:00:00 minus that. 00:01 left is 8:59:59. |
| HP 0 and SP 0 undefined | HP 0 ends the run ("called in sick"). SP 0 caps you at a brisk walk. |
| Snowbanks undefined | Soft wall. Kills sideways speed. Ends a skid at half speed, no HP loss. |
| Tourist appears in the mockup | Not in this build. |
| Mockup is 9:16 with the timer at the very top | Current iPhones are about 9:19.5 with a Dynamic Island. Lay HUD out from the safe area. |
| "Clear winter morning" vs. a snowy dusk mockup | Overcast blue morning, light snowfall, warm interiors. Matches the mockup palette and is believable at 8:59. |

## 3. Run length: two presets

Both have identical ice, door, and pressure. The only difference is the run-up.

| Preset | Clock | Ice starts | Holding from spawn, first skid at | Clock left at that skid |
|---|---|---|---|---|
| `long` | 30.0 s | 62 m | 21.5 s | 8.6 s |
| `short` | 18.7 s | 28 m | 10.1 s | 8.6 s |

`long` is the default because the brief says 30 seconds. `short` exists because `long` replays
21 seconds of plain walking before each punchline. `AUD-001` compares them on the phone.

## 4. Controls and states

Input per tick is only `(down: bool, steer: -1..1)`. First finger only; ignore other touches.

- `steer` = horizontal drag from touch-down point / 70 pt, clamped, with an 8 pt dead zone.
- Touch-down starts a step on that same tick. Still down after 11 ticks (0.18 s) becomes a walk.

| State | Touch-down | Hold | Release | Leaves when |
|---|---|---|---|---|
| MOVE | Start one step | Walk, building to a hurry | Coast to a stop | On ice above 1.5 m/s and not in grip time → SKID |
| SKID | The one recovery attempt | Slight nudge only | Nothing | Tap in window → STUMBLE. Tap early, or window closes → FALL |
| STUMBLE | Ignored | Ignored | Nothing | 12 ticks → MOVE, with 36 ticks of grip |
| FALL | Ignored | Ignored | Nothing | 190 ticks → MOVE, standing still |
| WIN / LATE / SICK | Retry after 24-tick lockout | n/a | n/a | Retry |

Skid timing, in ticks from skid start:

- 1–9: taps ignored (grace for a finger already in motion)
- 10–26: too early, fall
- **27–51: recover**, keeping 65% of speed
- 52+: too late, fall

Precedence within a tick: door crossing beats the clock. Crossing on the final tick is a win. Crossing on your back is a win.

## 5. World (metres; `x` right, `s` forward; `long` preset)

| Thing | s | x |
|---|---|---|
| Spawn, heading 0 | 0 | 0 |
| Sidewalk | 0 to 80 | -1.5 to 1.5 |
| Konbini frontage | 44 to 60 | left |
| Black ice | 62 to 70 | -1.5 to 0.6 |
| Slush strip | 62 to 70 | 0.6 to 1.5 |
| Office door opening | 66 to 68 | left edge |
| Barrier and snow pile | 80 | full width |

`short` subtracts 34 m from all of these and cuts the scenery before the konbini.
Godot mapping: `world = Vector3(x, 0, -s)`, yaw = `-heading`.

## 6. Numbers

All tuning lives in `T` in `ref_sim.py`, exported to `data/tuning.json`. No gameplay number may appear in a `.gd` file.

Simulated arrival times (scripted bots, not people):

| Play style | `long` arrives | `short` arrives | Meaning |
|---|---|---|---|
| Careful steps all the way | 58.1 s | 28.4 s | Always late |
| Mashing during skids | 30.9 s | 19.6 s | Late |
| Hurry in, fall, slide past, tap back | 29.3 s | 18.0 s | Wins at 8:59:59 |
| Hurry, take the slush | 27.1 s | 17.4 s | Safe win |
| **Hurry, then small steps on ice** | **25.6 s** | **14.1 s** | The lesson |
| Hurry over ice, time every tap | 23.6 s | 12.2 s | Fastest, but 5% of noisy runs take 5 s longer |

`python3 oracle/ref_sim.py` must print `RESULT: PASS` after any tuning change. Tune **one knob at a time**, in this order:
clock, `skid_open`/`skid_close`, `fall_ticks`, `hurry_speed`. Regenerate `golden.json` after each accepted change.

## 7. Feel (presentation only, never changes the sim)

| Moment | Eyes | Ears | Haptic |
|---|---|---|---|
| Near ice | Sheen, sky reflection, darker tone | Footstep gets glassier | none |
| Skid starts | Shoe kicks up into frame, camera rolls up to 12° in 0.15 s, briefcase swings in | Shoe scrape | Light |
| Recovery window opens | `TAP TO RECOVER` pops, foot hovers | Short rising squeak | Medium |
| Recover | Camera snaps level in 0.2 s | Heel plant | Medium |
| Fall | View drops to about 0.4 m, both shoes in frame, slide continues | Thud, then silence but for the slide | Heavy |
| Pass the door | Door leaves frame. Nothing comments on it. | Automatic door chime behind you | none |

- Every cue needs a visual version. Many people play muted.
- HUD is a separate `CanvasLayer` at native resolution. It never tilts, shakes, or pixelates.
- Settings: reduced motion (roll max 3°, no bob), haptics off, sound off.
- After 1.0 s past the door, show a small edge arrow pointing to it. Put it behind a flag; `AUD-001` decides if it stays.

## 8. Look

- Render 3D in a `SubViewport` 270 px wide, nearest-neighbour upscale. Expose 180 / 270 / 360 as a debug toggle.
- Build all geometry in code from boxes, prisms, and planes. No imported models. Flat colours or tiny generated textures, nearest filter.
- Camera at 1.6 m, vertical FOV 75. At that FOV the door leaves the frame about 4 m before you reach it, so the canopy light must spill onto the sidewalk.
- Must have: konbini with warm windows, utility poles and wires, blue snowbanks, road and guard rail on the right, lit canopy, distant tower.
- Tower: the mockup looks like Tokyo Tower. Sapporo's TV tower has a digital clock on it, so ours shows the story time.
- Use invented names and colours for the shop, the tower, and the later power-ups. "Famichiki" and "Don Quijote" are real brands; change the mockup's convenience-store stripes too. Get proper legal advice if you want the real names.

## 9. Text

| Result | Line |
|---|---|
| Win, 1 s left | "Morning. We're waiting for Tanaka." |
| Win, 2–4 s left | "You're on time. Sit anywhere." |
| Win, 5+ s left | "Oh. You're early. The room's still booked." |
| Late | "We started. Tanaka's presenting your slides." |
| HP 0 | "He called in sick. From outside." |

Retry button: `AGAIN`. The whole screen is the hit area. All strings go in `data/strings.json`. Only the first line is from the brief; the rest are drafts.

## 10. Build plan

### Environment

- Godot **4.7.2** standard build, or a later 4.7.x patch. 4.8 came out on 10 Dec 2026; skip it until after `AUD-001`.
- Typed GDScript, Mobile renderer, 60 physics ticks/s, macOS with Xcode for device builds.
- Export needs a 10-character Apple Team ID and a bundle ID. Ben supplies both; workers never touch signing.

### Rules (`RULES.md`)

```
INV-sim-pure     sim/ extends RefCounted. No Node, Input, Time, randomness, physics bodies, or delta.
INV-one-way      view/ reads sim state. sim/ never reads view/.
INV-tick         One sim.update() per _physics_process. The clock is integer ticks.
INV-oracle       oracle/ and tools/gate.sh are read-only to workers. Gate checks their hashes.
INV-numbers      Gameplay numbers come from data/tuning.json.
INV-code-scenes  One main.tscn with one root node. Everything else is built in code.
INV-godot4       Reject: yield, onready var, export var, KinematicBody, setget, .instance(), connect("x", self, "y")
INV-scope        Nothing from section 11.
```

### Layout

```
project.godot  main.tscn  RULES.md  SPEC.md
oracle/   ref_sim.py  golden.json
data/     tuning.json  strings.json
sim/      commute_sim.gd
input/    touch_input.gd
view/     world_builder.gd  player_rig.gd  hud.gd  audio_cues.gd  results.gd
game/     main.gd  run_log.gd
tests/    run.gd
tools/    gate.sh  shot.gd
platform/ ledger.jsonl
```

### Gate contract

`tools/gate.sh <ticket>` writes full output to `out/<ticket>.log` and returns only `{"pass": bool, "needs_user": bool, "log": path}`.

```
godot --headless --path . --import
godot --headless --path . -s res://tests/run.gd -- <ticket>
```

- Pass needs exit code 0 **and** a final `RESULT: PASS` line **and** no `SCRIPT ERROR` or `Parse Error` in the log. Do not trust the exit code alone.
- `tests/run.gd` extends `SceneTree` and uses `preload`, not `class_name` lookups.
- Headless Godot draws nothing. Screenshots come from a windowed run of `tools/shot.gd` on the Mac.
- Retry limit 3 per ticket, feeding back the last 40 log lines. Then `needs_user: true`.

### Tickets

| ID | Work | May edit | Passes when |
|---|---|---|---|
| T-001 | Project, folders, gate, test runner, export tuning to JSON | all but `oracle/` | Gate passes a trivial test and **fails** a deliberately broken one |
| T-002 | Port `Sim` line for line | `sim/`, `tests/` | All 14 golden cases: state and tick exact, positions and speed within 1e-4 |
| T-003 | Touch to `(down, steer)` | `input/`, `tests/` | Scripted touches give expected tuples: tap, hold, drag, second finger, cancelled touch |
| T-004 | Greybox world, camera, HUD, results, retry | `view/`, `game/` | Replaying `short/learned` through the real scene ends in WIN; retry resets every field; retry to control in under 0.5 s |
| T-005 | Device build | `export_presets.cfg` | **Ben:** runs on iPhone, taps feel immediate, nothing under the Dynamic Island |
| T-006 | Skid rig: shoe, briefcase, roll, fall view, scrape, haptics | `view/` | Replays match golden traces with the view attached; five screenshots in `out/shots/` |
| T-007 | Preset toggle, debug sliders, run log | `game/`, `view/` | Log line per run matches the format below |
| **AUD-001** | Playtest | none | **Human only** |
| T-008 | Art pass to match `concept.png` | `view/` | Only after `AUD-001` passes. Ben approves the screenshots |

T-002 and T-003 can run in parallel. Everything else is in order. T-006 comes before the playtest because the joke *is* the skid.

Suggested models: `devstral-small-tuned` for T-001, T-003, T-007. `qwen3-coder-next` for T-002, T-004, T-006. For Ollama, read `message.tool_calls`, not `content`.

Give each worker only: `RULES.md`, its ticket row, the sections that row needs, and the files it may edit.

| Ticket | Sections |
|---|---|
| T-001 | 6, 10 |
| T-002 | 4, 5, 6 + `ref_sim.py` |
| T-003 | 4 |
| T-004 | 2, 4, 5, 8, 9 |
| T-006 | 7 |
| T-007 | 3, AUD-001 below |
| T-008 | 5, 7, 8 + image |

### iPhone details that get missed

- Pause when the app loses focus, and resume on a tap. That tap must not count as a step.
- A cancelled touch counts as a release.
- Hide the home indicator and suppress edge gestures, or drags near the bottom will leave the app.
- Fit HUD to `DisplayServer.get_display_safe_area()`.
- Target: steady 60 fps on Ben's phone for a 10-minute session.

### AUD-001: is it funny on the tenth try?

Five people who have not seen it. Hand over the phone, say only "get to the office," and stay quiet. Alternate which preset goes first.

Log per run to `user://runs.jsonl`:

```json
{"run":4,"preset":"short","result":"LATE","ticks":1120,"skids":2,"recovers":1,"falls":1,"passed_door":true,"max_s":36.2,"retry_ms":840}
```

After each player's first overshoot, ask: "What will you do differently?"

| Question | Pass |
|---|---|
| Do they name a real change (slow down, small steps, go around, tap later)? | 4 of 5 |
| Do they retry unprompted, median under 2 s? | 4 of 5 |
| Do they notice the ice before touching it by run 3? | 4 of 5 |
| Does Ben still laugh at run 10? | Yes |

- **All pass:** lock the preset, start T-008.
- **Learning fails:** fix sheen, scrape, and window cue first. Then retest.
- **Retry or laugh fails twice:** stop. Rework the skid before adding any content.

These thresholds are starting proposals, not research.

## 11. Parked

In build order. Do not leave hooks or empty classes for these.

| Feature | Decide before building |
|---|---|
| 1. Tourist wipeout | Fixed or varied timing? If varied, seed it and store the seed in the run log. |
| 2. Konbini | The stop must cost less than it saves on at least one block. In block 1, HP rarely matters, so chicken would be a trap. |
| 3. Construction detour | Which route is faster, and how does the player tell? |
| 4. Shoe shop | What currency? Nothing earns money yet. Can block 1 stay winnable but not trivial with upgrades? |
| 5. Train | A late train must be a readable bet, not a coin flip. |
| 6. Whiteout, frozen doors | How does it stay fair when landmarks are hidden? |

## 12. Kickoff prompt

```
Read RULES.md and SPEC.md sections 1, 2 and 10. Run `python3 oracle/ref_sim.py`; stop if it does not
print RESULT: PASS. Record hashes of oracle/ in platform/ledger.jsonl. Execute T-001 only. Edit only
the paths its row allows. Finish by running tools/gate.sh T-001 and returning its JSON. If the spec
contradicts itself or the oracle, return needs_user: true and quote both lines. Do not guess.
```

# v2 decisions

Read with `V2_BRIEF.md` (Ben's brief). Where the two differ, this file wins, except that anything
marked PROPOSED is Claude's suggestion and Ben can overrule it at any time.

## Status

| Topic | Status |
|---|---|
| Swipe to sprint, stability, HP limp, SP winded, one recovery attempt per skid | Ben's brief |
| Players should PANIC, Flappy Bird / Temple Run style. Easy basics, "impossible" to master, hilarious, shareable | Ben, stated |
| Shop and food are FriendlyMart and FriendlyChiki. No FamilyMart name or its green/white/blue stripes; keep the orange and blue | Ben's names, Claude's colour note |
| Upgrades bought between runs | Ben, for v3 or v4. Not in v2 |
| Work week plus Overtime structure | PROPOSED. Ben was undecided between winnable and endless |
| Every number below | PROPOSED and untested |

## Structure (PROPOSED)

- One run = Monday to Friday, one block per day, about a minute in total. Fail and it is Monday again.
- The office door is a checkpoint. One deadpan line, then straight onto the next block. No menu in between.
- HP, SP and leftover seconds carry over.
- Surviving Friday is a real, rare win. Boss: "Great week. Can you come in tomorrow?"
- Winning unlocks Overtime: endless blocks, score = meetings made in a row.
- Put the ending behind one config value. "Week" and "endless" must both work, because Ben has not chosen.
- Block layouts are fixed per day. Overtime layouts come from a seed. Physics never change between days.

| Day | New pressure |
|---|---|
| Mon | One small ice seam, generous clock |
| Tue | Ice just before the door |
| Wed | Two patches, vending machine placed after the first |
| Thu | Door on the right, tighter clock |
| Fri | All of it, tightest clock |

## Gesture rules

1. Touch-down starts a step at once. It upgrades to a walk (held 0.18 s) or a sprint kick (swipe up).
2. Swipe up = at least 30 px up within 0.2 s, and more vertical than horizontal. Fires once per touch.
3. After a swipe fires, reset the steering origin to the thumb's current position. Otherwise every sprint also turns you.
4. Chained swipes need the thumb to lift, and lifting brakes. So hold speed for 0.25 s after release before braking.
5. When a skid starts, the current touch is dead. The next fresh touch-down is the one recovery attempt, even if it
   was meant as a swipe. Keep a 0.15 s grace at skid start. A panic swipe is therefore usually an early tap and a fall.
   That is the joke, not a bug.
6. Taps on item prompts never count as steps or recovery attempts.
7. A good recovery plants you upright at walking speed or less, wherever you are, even past the door.

## Starting numbers

| Thing | Value |
|---|---|
| Walk | 1.7 m/s |
| Run after 1 / 2 / 3 swipes | 3.2 / 4.2 / 5.0 m/s |
| First ice | about 9 m, roughly 3 s in |
| Door | about 28 to 30 m |
| Block clock | 8 to 12 s |
| Recovery window | keep v1: 0.45 to 0.85 s after skid start |
| Fall damage | scales with speed, 25 to 50 HP. Two full-panic falls end the run |
| Limp | below 50 HP, lower top run speed |
| Vending coffee | under 1 s to buy, +25% SP |

Stability: 0 to 100, no randomness. Swipes and hard turns at speed drain it. Planted steps and steady walking on solid
ground restore it. Skid when it drops below a threshold, and the threshold is much harsher on black ice.

## The wipeout has to explain itself

- Each swipe in a chain looks and sounds worse: clean step, then shoe scrape, then briefcase flying.
- Record which swipe or turn drained the most stability before a skid. After the fall, name it: "Swipe 3. On ice."
- End screen is the shareable joke: "Made it to Thursday. Swipe 4. On ice. 2 metres from the door."
- HP zero: "Please join remotely."
- Retry is one tap, with control back in under 0.5 s.

## Balance gate (bots, run in Node)

- Walking the whole block is late on every day.
- Sprinting on dry ground and stepping on ice makes it, with a little time left.
- Endless swiping wipes out at the first ice.
- One wipeout is survivable on Monday to Wednesday.
- Going into the final turn at full speed slides past the door, and turning back is sometimes still a win.
- A bot with human-like timing error (sd 0.12 s) finishes the whole week rarely. Aim for 2 to 10%, then trust real people over the bot.

## Later, not in v2

- v3: yen per meeting, FriendlyMart (FriendlyChiki, slip-on chains, WHOO HOO! magazine), shoe upgrades with trade-offs,
  Today's Commute (same street for everyone each day, standard dress shoes only), tourists.
- v4: real-money cosmetics.
- Magazine note: it slows the world and the meeting clock together, so it does not buy time. It only makes recovery and
  turning easier. Balance it on that basis.

## Known limits of the web build

- Safari has no vibration. Play audio only after a completed tap.
- v1 touch was tested in a simulated phone browser only, never confirmed on a real iPhone by Claude.
- Godot comes after v2 feels right. `v1/SPEC.md` still has useful Godot notes (environment, gate contract, iPhone details),
  but its controls, numbers and golden traces are for v1.

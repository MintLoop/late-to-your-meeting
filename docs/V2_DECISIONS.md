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

---

# Addendum: three game modes (Ben)

Current mode direction. It replaces "Structure" above where the two differ. Values marked PROPOSED are playtest defaults.

## Build gate

Steps 1 to 5 of the handoff still apply. Stop after one playable block on Ben's iPhone. The first test is whether he
swipes once too many, understands why he fell, and immediately wants to retry. After he approves the movement, use the
sequence below for step 6. "Overtime" now has two homes: Classic is the endless streak mode, and Double Overtime is the
Friday wager inside Weekend. The browser stays the target throughout. Godot comes later.

## 1. Weekend: survive the work week

Build this first after approval. One run starts Monday and has five short commutes, each ending at an office door.
Crossing the threshold counts as making the meeting. Carry HP and SP through the week. Each day has a fresh timer plus
up to 3 unused seconds from the prior day (PROPOSED). Timeout or zero HP ends the run. Retry returns to Monday in one tap.

Monday gets to the first meaningful decision fast, even on attempt twenty. Put a vending machine on a route where
grabbing coffee is a real choice. Friday is harder through tighter routes, ice placement and harder turns, with the same
movement rules.

Clearing Friday is a win. Give it a short beat, then show: "Great week. Can you come in tomorrow?"
On that screen, show the current payout and the amount at risk before the player picks one of three choices:

- **TAKE PTO / QUIT.** Submit the current run score and end the run.
- **DOUBLE OVERTIME.** Stake the entire current run score on another, harder Monday to Friday. Clear Friday: the new
  total is twice the staked score plus points earned that week. Fail: the run pays zero. An already-posted personal best
  is unaffected.
- **WEEKEND WARRIOR.** Lock the current run score. Bonus route to a restaurant or karaoke, then a harder workweek.
  Clearing that week adds its points and any earned weekend bonus to the locked score. Failing the bonus route skips its
  reward and still starts Monday. Failing the workweek submits half of the locked score (Ben, 30 Dec 2026). The next Friday offers all three again.

PROPOSED scoring for the first test: 100 points per meeting. One restaurant route and one harder karaoke route, with
karaoke offering the larger bonus. Keep bonus values in config. Gear and health carry by the existing run rules. Any
weekend reward is pending until the following Friday.

Example: at 500 points, PTO submits 500. Double Overtime pays 1,500 on a clear, zero on a fail. Weekend Warrior with a
100-point bonus pays 1,100 on a clear, 250 on a failed workweek.

## 2. Classic: endless meeting streak

Reuse the short office routes and checkpoint transitions. Each meeting adds one to the streak. Clearing a door starts the
next, harder commute. Carry HP, SP and capped spare time as in Weekend. Timeout or zero HP submits the streak
automatically. Classic has its own local best. Raise difficulty through route and timer data so the same swipe and
recovery rules stay learnable.

## 3. Sleep Deprivation: endless combo run

PROPOSED unlock: clear Friday once and land three perfect recoveries across any number of runs. Save unlock progress
locally and show it on the mode card.

Each attempt starts with fresh HP, SP and combo. Longer segments in one continuous route, more varied seeded layouts and
less forgiving surfaces. The seed belongs to the run setup. The simulation stays deterministic given a route and inputs.

Score clean ice crossings, perfect recoveries, and skids through marked checkpoints. Each hazard scores once per
encounter. A fall breaks the combo and costs HP. If the player gets back up before the deadline, they can start another
chain. A missed checkpoint deadline or zero HP ends the run and submits its highest combo to a separate local best.

## Playtest checks

- After the one-block approval, build the five-day week and Friday screen. Use one harder follow-up week to verify all
  three choices end to end.
- Check both outcomes of Double Overtime and Weekend Warrior, including a failed bonus route. A wager cannot erase a
  posted best, and a Friday transition cannot pay out twice.
- Test on iPhone-sized touch input. Watch whether an impatient player understands the wager, starts another week, and
  still wants to retry after losing it.
- Build Classic next, then Sleep Deprivation. Save each mode's best separately. Keep the handoff's dependency and
  testing rules.

## As built (30 Dec 2026), replaces the numbers above where they differ

- **Clocks count on saved time.** Monday 10 s, Tuesday 9.9, Wednesday 11.1, Thursday 10.1, Friday 11.8. From Tuesday on you
  need some of what you saved earlier.
- **Panic steps slip.** On ice, steps closer than 0.23 s apart cost stability. Calm steps are free.
- **SP comes back slowly** (8 per second), so coffee costs 0.8 s and only pays off if you have been wasteful.
- **New weeks:** SP refills, HP does not, and every week starts with 2 s saved. Later weeks have longer ice, same clocks.
- **Classic (off the menu since Arcade; its 16 routes are meant for Errands):** each meeting gives back 32 SP. Spare time per route shrinks until you live off what you saved.
- **Sleep Deprivation:** a time check every 30 m resets the clock and keeps up to 1 s. Clean crossing 1, perfect save 2,
  skidding through a time check 3.
- **Weekend Warrior penalty (Ben's decision):** a failed workweek costs 50% of the locked score, so TAKE PTO is a real choice.
  Losing any wager week, Double Overtime included, is titled "Unpaid overtime".
  A failed bonus route on its own costs nothing.

### After Ben's playtest (30 Dec 2026)

- **A swipe keeps you running** with the thumb off the screen. A tap plants a step and slows you; a hold walks. This replaces
  gesture rule 4.
- **A sideways flick turns for you.** Mid-street it moves you over one lane. From 4 m before the door, or past it, it turns you
  in and walks you there. At a jog a flick 1 to 3 m early sweeps straight in. At full speed you still slide past. Dragging still
  steers by hand.
- **Early is worth something.** Saved time carries over as before (up to 3 s) and is now shown. You also rest in the meeting:
  12 SP, plus 10 per second saved, so you no longer start a day winded.
- **Weekend scoring.** Each meeting pays 100, plus 20 per second left, 15 per clean ice crossing, 10 per save, 50 per perfect
  save and 25 for a day without a fall. Meetings in a row without a fall multiply those extras: 1, 1.25, 1.5, 1.75, 2.
  The 500, 1,100 and 1,500 examples above are the minimums.
- **A perfect save gives back 20 SP.**
- **The week is a bell curve (Ben's decision).** For the human-like bot (sd 0.12 s), few runs end on Monday, most on Wednesday,
  fewer again after that, and 5 to 10% clear Friday. Check 6 in tools/gate.js tests the shape. The clocks are too tight for a
  cautious walk through every door from Friday on, so checks 2 and 4 now use a skilled bot that brakes a little later and flicks into
  dry doorways. It has to clear every day with 0.3 s or more to spare.
- **Outfit and bag are separate choices.** Bags have their own shapes and are picked apart from the outfit.
- **Places** (places/README.md) change how a street looks, never how it plays.

### Arcade, and new names (Ben, 30 Dec 2026)

- **Weekend is now called Work Week.** The code still says `weekend`, and saved bests carry over.
- **Arcade replaces Classic on the menu.** Endless streets joined by corners. A corner is a doorway as wide as the sidewalk: flick
  towards it and you are on the next street, with new time and 25 SP. Miss it and you run into the snowbank.
- Streets are shuffled from 10 m pieces (`pieces.js`), rated by how much time the bots lose on them. Harder pieces and less time
  until corner 24. Never three turns the same way. The scenery changes every 3 corners.
- **Arcade scoring:** a point per metre, 50 per corner, 25 for taking it at a run, 15 per clean crossing, 10 per save, 50 per perfect
  save. All but the metres are multiplied: 0.25 more per corner, up to 3, back to 1 after a fall.
- Next: Errands with medals, then a real iPhone.

### Obstacles, wardrobe and scenery (Ben, 30 and 31 Dec 2026)

- **Obstacles have five kinds.** Still; crossing (walks over once you are 8 m away); sliding (comes at you); stopping (a tourist who
  walks ahead of you, then stops for a photo); works (closes two of three lanes). Hit one at a run and it is a skid you can save with
  the usual tap. At a walk you only stop. There is always room to pass. Passing within 0.4 m at a run is a close call: 20 points in Arcade.
- **They turn up as you get deeper.** Arcade: streets 3, 6, 9, 12 and 16, one kind each. Work Week: from week 3, one more kind
  every week. The first two weeks never have any, so the bell curve is untouched.
- **Wardrobe.** Standard issue is always there. Everything else is earned over all runs together: Unsuitable Footwear by corners,
  the colour sets by meetings, the two-offices set by perfect saves, bags by close calls. Clothes never change how you walk.
- **Scenery** (scenery.js): kept streets mix into Arcade, and into Work Week from week 2. Seasons are a secret for skilled players: from
  corner 24 in Arcade, and from week 4 in Work Week.
- `node tools/adopt.js` puts whatever Ben kept in the gallery into the game.

### Yen (Ben, 31 Dec 2026)

- **Runs pay yen, and yen buys clothes.** Work Week is counted in yen from start to end: 10 per point. Arcade pays 3 per point and
  Sleep Deprivation 100 per combo point, when the run ends. A run you leave pays nothing. New players start with 3,000.
- **Harder weeks pay more:** 1x, 1.5x, 2x, 2.5x, then 3x for every week after that. So from a 500 point Friday, Double Overtime now brings
  1,750 points or more, and Weekend Warrior with the restaurant 1,350 (these replace the 1,500 and 1,100 above).
- **The wager is about real shopping money.** The Friday screen names the best thing the money would buy, and a lost wager names it
  again. Money already in the wallet is never at stake.
- **Two ways to get dressed (Ben, 31 Dec 2026).** 22 ordinary outfits cost 2,980 to 14,980. Ten hand-picked signature outfits each have a
  skill check, passed within one run, that makes them free. Or pay 34,980 to 69,980, 5 to 10 times the usual price. The tag says EARNED
  or BOUGHT, and a bought one can still be earned. The list is in wardrobe.js, and `node tools/gate_feats.js` measures each check.
- Yen can only be earned by playing. Real money stays out, as decided above (v4 at the earliest).

### Errands, votes and builds (Ben, 31 Dec 2026)

- **Errands:** short trips from somewhere to somewhere, one clock for the whole way. Gold is a skilled run, silver a careful run without a
  mistake, bronze has room for a fall. `node tools/medals.js write` measures the times. Three are open at first, and every medal opens
  one more. First medals pay 500, 1,500 and 4,000 yen; a better one pays the difference; doing it again pays 200.
- **A and B:** some errands exist as a straight dash and as a winding route. A player is given one at random and keeps it. Add `?ab=A` or
  `?ab=B` to the address to choose. `node tools/feedback.js` compares the votes, and says so when there are too few to decide.
- **Like or not:** asked at the end of a run. Only a tap sends anything: what was played, A or B, the result and the vote. No name, no
  device, no tracking. The test server keeps votes in feedback/, which stays off GitHub. A public version needs its own place to send them.
- **EARNED + BOUGHT:** a signature outfit you earned can also be bought, for the double badge.
- **Two addresses:** port 8642 plays the last finished build, port 8643 the work in progress. `node tools/release.js` moves 8642 on.
  The menu shows which build it is.

### The fly and the scoreboards (Ben, 31 Dec 2026)

- **"Are you smarter than a fly?"** A race against recorded training runs, shown with every run, the current one and the best. The only
  claim made: "Steered by a simulation of a fruit fly's wiring map, plus a small trained layer." Details and open questions: tools/fly/README.md.
- **Scoreboards:** Arcade, best payday, top earners (all checked runs of a player together) and errands. Three letters, sent only when
  the player asks. The run is sent as its input and played again (replay.js), so a made up number does not count.


### On the list for later (Ben)

- **Retrain the fly on Janelia's male fly map**, after the iPhone testing and before the game charges for anything. FlyWire's map is
  CC BY-NC (non-commercial). Janelia's download page, male-cns.janelia.org/download, says CC-BY, which allows commercial use with credit.
  To do: confirm the exact license version, match up the sensory neurons, check the simulation against something known (the 84 Hz check
  is FlyWire's and does not carry over), train again, compare with a scrambled map, and change the credits. Until then `fly.js` stays
  out of any version that makes money.

### Mix and match, packs and raises (Ben, 31 Dec 2026)

- **Shoes, suit, gloves and bag are worn separately.** Buying an outfit gives all of its pieces. The step sound goes with the shoes, the
  charm with the suit, unless the bag has its own.
- **Tiers:** low 1,980 to 3,980 (colour swaps), medium 5,980 to 9,980 (a pattern or another shoe), high 14,980 to 24,980 (its own sound), extra
  39,980 to 64,980 (a charm). They apply to everything Qwen makes from set 010 on.
- **Packs:** whatever is missing from a set, 25% off, from three pieces up. Never signature pieces.
- **Raises:** cleared Fridays over all runs move you from Trainee to a Seat by the Window. Each raise adds 10% to Work Week pay. The scoreboard
  counts pay without raises, so that everyone is compared fairly.
- **Absurd luxury:** five pieces from 1,000,000 to 3,776,000,000 yen, the deed to Mount Fuji at a million a metre. In reach only by doubling again
  and again. Ben wants a shop where people can spend billions.

## Everything Menta made is in

Ben kept all of it: every candidate is in the game. Arcade shows a winter look, then two kept streets, in an order that belongs to
the run, until every street has had a turn. The shop lists set by set, with a button that jumps to the next set.

## Who gets credit

Ben directs and is the author. Commits name whoever did the work: Menta (`Menta (Qwen4 35B) <menta@localhost>`) on anything Menta
made, Claude on anything Claude wrote. A commit with Menta's work in it always names Menta. ChatGPT helped with the spec.

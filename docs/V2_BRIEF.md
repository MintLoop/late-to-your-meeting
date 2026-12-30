You Are Late to Your Meeting! — Prototype v2 Spec

Portrait iPhone · First-person low-res 3D · Sapporo in winter

Playtest goal: Make the player panic and swipe one too many times. When they wipe out, they should know exactly which swipe did it.

1. Controls

Gesture	Action
Tap	Take one short, planted step. During a skid, tap to attempt a recovery.
Hold	Walk forward at a steady pace. Release to brake. On ice, momentum carries you after release.
Swipe up	Break into a run. Keep your thumb down after the swipe to maintain the run while you have SP. Each new upward swipe kicks you into a faster stride, drains extra SP, and leaves you less stable.
Drag sideways	Turn your body and camera. At a run, your view turns immediately while your momentum takes longer to follow. A hard turn costs stability.

Gesture priority: An upward swipe can trigger once per touch. A sideways drag steers without firing a sprint. As soon as a skid starts, discard the movement gesture and prompt the player to release. The next fresh tap counts as the recovery attempt. That way the swipe that caused the skid can’t also save it.

2. Running, slipping, and injury

Stability is how close you are to losing your footing. Running swipes and sharp turns lower it. Planted steps and steady walking restore it on solid ground. Black ice lowers the threshold for a skid. You can cross it carefully, but if you hit it at speed after a hard turn, you’re probably going sideways. Use the briefcase swing, a shoe scrape, and a small camera tilt as warnings.

During a skid, a closing ring shows when to plant your foot. A good tap gets you upright at your current position, so you can recover and still be past the entrance. An early or late tap means a fall, lost HP, and time spent getting up. One attempt per skid gives the player a reason to fight the urge to mash.

Meter	What happens when it runs low
SP — stamina	Running drains it. At zero, you’re winded and drop to a walk. It refills while walking or standing, and running becomes available again after a small refill. You can still steer and recover from a skid.
HP — injury	Falls take HP. Below half, you limp and your top run speed drops. At zero, the run ends with “Please join remotely.”

3. Stops and single-use boosts

The meeting clock keeps ticking while you shop. Use a single tap on a visible item prompt when you’re close enough.

Stop	Item	Effect
Vending machine	Hot canned coffee	Quick purchase. Immediately restores about a quarter of your SP.
Konbini	Famichiki	Restores HP. Clears the limp if it brings you back above the injury threshold.
Konbini	Slip-on chains	Improves grip for one icy stretch. You can still skid if you push it.
Konbini	WHOO HOO! magazine	Pocket it and tap its icon when you want to use it. For two real seconds, the world and meeting clock run at half speed while touch input stays responsive. The recovery window gives you twice as much real time. You can still wipe out in slow motion.

I’d pick slow motion for the magazine because it lets the player pull off a save. The joke is flipping open a ridiculous magazine and suddenly having the composure to execute a perfect office-door turn.

4. The playable block

Use the 19-second route for the first pass. Put the first hazard about four seconds into a run so retries get interesting fast.

1. Dry sidewalk. Enough room to swipe into a run and feel the speed immediately.
2. First ice seam. A small patch you can cross with planted steps or steer around. It teaches you what happens if you swipe again at the wrong moment.
3. Vending machine and konbini. Put them after the first hazard so you’re making the stop decision with the SP and HP you actually have left.
4. Office on the left. Put a short black-ice patch just before the turn and let the sidewalk continue beyond the door. Cross the threshold before time runs out to win. Overshoot and you can still turn around for a last-second save.

5. What has to work in the next playtest

* Holding the whole way makes you late. A couple of well-placed runs and careful steps can get you in on time.
* Repeated swipes feel fast on dry pavement. The same behavior going into the final turn is likely to send you past the door.
* A bad run is still salvageable. You can get winded, grab a can, and make it. You can also recover from a skid too late to make the turn and still scramble back.
* The panic comes from the player’s decisions. After a wipeout, they should be saying “Fuck, I swiped again” while already hitting retry.

Treat 19 seconds, four seconds to first ice, and the 25% refill as starting values. The first thing I’d tune on your iPhone is how quickly a second swipe makes you feel like you’re getting away with something.
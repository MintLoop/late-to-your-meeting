# You Are Late to Your Meeting!

Created and directed by **Benjamin Diaz (MintLoop)**.

A first-person browser game about hurrying over icy Sapporo sidewalks in dress shoes. Made for a phone held upright.

Run it with `node tools/serve.js`, then open one of the addresses it prints. There is nothing to install.

## Credits

- **Benjamin Diaz (MintLoop)**: original concept, game design, creative direction, playtesting and final approval.
- **Menta, Ben's own agent (Qwen 4 35B, running locally through Hermes)**: apartment designs and upgrades, the 80 winter collection designs, nine AI Slop Arcade maps, briefcases, skins, street themes, small builds, office lines, Classic routes, scoring and Arcade tests, and the
  level, outfit, bag, street, obstacle and errand candidates.
- **ChatGPT**: specification engineering with Ben, translating his design into game rules and acceptance criteria.
- **Codex**: daily races, rival ghosts, wardrobe goals, collection rewards, the Hemibrain migration, apartment and shop systems, secret outfits, and AI Slop Arcade implementation.
- **Claude**: game logic and integration, checks and balancing, and review of Menta's work.

The fly races are replays from a game controller trained using the HHMI Janelia FlyEM Hemibrain v1.2 graph (CC BY 4.0). See [training and comparisons](tools/fly/README.md) and [credits and licenses](NOTICES.txt). Include the notices with every distribution. See the [commercial use review](docs/COMMERCIAL_USE.md).

Menta's work is made one ticket at a time and checked by a script. Where tickets and notes say "Qwen", that is the model Menta
runs on. What it was asked for is in `tickets/backlog/`, and records
of later runs are in `dogfood/runs/`.

## Daily commute and collections

Daily commute rotates through errand routes at midnight UTC. Everyone gets the same route and the first finish of the day pays ¥1,000 in game currency. Your fastest run stays on this device. Tap **Post time & share ghost** to share your initials, time and replay inputs with players on the same server. The server replays submissions and lists the fastest 20. Tap a time to race that ghost, or race your own best. Ghosts cannot collide with you.

In Wardrobe, pin an item to track its price after each run. Collect every piece in an outfit or bag set to unlock optional gold trim for that set. Pieces earned through skill checks count too. Standard issue and luxury items are outside the collection system.

## Life in Sapporo

Your apartment appears on the title screen. Tap **Apartment** to preview all six homes, buy the next upgrade or move back to an unlocked home for free. **Briefcases** opens Menta's Sapporo Briefcase Dozen. **Lost & Found** offers up to six unowned items at 15–50% off each UTC day. Buying an item removes it from the rack until the next rotation. The same discount applies in Wardrobe.

Tap the title below the menu to see lifetime earnings, the next title, the last run's bonuses and pay rates. Spending never reduces your lifetime total. Older saves start from the wallet balance above the initial grant because earlier purchases weren't recorded at their actual prices. Bonuses settle at the results screen. All purchases are cosmetic and the ranked score excludes bonuses.

## Winter collection and secret outfits

In Wardrobe, tap **New sets** repeatedly to visit Hostile Takeover, Airport Security, Midnight Jazz, Cabin Baggage and Boardroom to Bebop. **Secrets** shows seven earn-only challenges. The game checks existing totals too. Missed meetings and photo finishes count from this update onward. Still Late uses the remaining distance inside the doorway divided by the speed toward the door at expiry, rounded to hundredths. The game clock still runs at 60 Hz.

The Apartment interior selector applies six free themes to every home. Cat Landlord and Corporate Nightmare grow with the apartment tier. Menta's original design sheets are archived in `tickets/winter/`. Run `node tools/winter.js` to compile them and validate the candidates before running `node tools/adopt.js`.

AI Slop Arcade opens from the main menu or `/?tiny`. Three unranked sprints rotate at midnight UTC, covering twelve maps every four days. Each map pays ¥300 for finishing and ¥200 for meeting its target. Clearing all three adds ¥600. Replays can improve local times and collect outstanding bonuses. An expired lineup cannot pay out. The schedule and wallet use local device time and storage.

Menta designed the nine new maps in `tickets/arcade/SLP-001.txt`. Codex adapted the captions and implemented the voxel landmarks, course integration, timing, rotation and rewards.

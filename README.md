# You Are Late to Your Meeting!

Created and directed by **Benjamin Diaz (MintLoop)**.

A first-person browser game about hurrying over icy Sapporo sidewalks in dress shoes. Made for a phone held upright.

Run it with `node tools/serve.js`, then open one of the addresses it prints. There is nothing to install.

## Credits

- **Benjamin Diaz (MintLoop)**: original concept, game design, creative direction, playtesting and final approval.
- **Menta, Ben's own agent (Qwen 4 35B, running locally through Hermes)**: skins, street themes, small builds, office lines, Classic routes, scoring and Arcade tests, and the
  level, outfit, bag, street, obstacle and errand candidates.
- **ChatGPT**: specification engineering with Ben, translating his design into game rules and acceptance criteria.
- **Codex**: daily races, rival ghosts, wardrobe goals, collection rewards and the Hemibrain migration.
- **Claude**: game logic and integration, checks and balancing, and review of Menta's work.

The fly races are replays from a game controller trained using the HHMI Janelia FlyEM Hemibrain v1.2 graph (CC BY 4.0). See [training and comparisons](tools/fly/README.md) and [credits and licenses](NOTICES.txt). Include the notices with every distribution. See the [commercial use review](docs/COMMERCIAL_USE.md).

Menta's work is made one ticket at a time and checked by a script. Where tickets and notes say "Qwen", that is the model Menta
runs on. What it was asked for is in `tickets/backlog/`, and records
of later runs are in `dogfood/runs/`.

## Daily commute and collections

Daily commute rotates through errand routes at midnight UTC. Everyone gets the same route and the first finish of the day pays ¥1,000 in game currency. Your fastest run stays on this device. Tap **Post time & share ghost** to share your initials, time and replay inputs with players on the same server. The server replays submissions and lists the fastest 20. Tap a time to race that ghost, or race your own best. Ghosts cannot collide with you.

In Wardrobe, pin an item to track its price after each run. Collect every piece in an outfit or bag set to unlock optional gold trim for that set. Pieces earned through skill checks count too. Standard issue and luxury items are outside the collection system.

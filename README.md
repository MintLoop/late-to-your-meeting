# You Are Late to Your Meeting!

A first-person browser game about hurrying over icy Sapporo sidewalks in dress shoes. Made for a phone held upright.

Run it with `node tools/serve.js`, then open one of the addresses it prints. There is nothing to install.

## Credits

- **Benjamin Diaz (MintLoop)**: creator and director. The idea, the design decisions, playtesting and final approval.
- **Menta, Ben's own agent (Qwen 4 35B, running locally through Hermes)**: street themes, office lines, Classic routes, scoring and Arcade tests, and the
  level, outfit, bag, street, obstacle and errand candidates.
- **ChatGPT**: helped Ben with the spec.
- **Claude**: game code, checks and balancing, and review of Menta's work.

The fly you can race is steered by a simulation of a fruit fly's wiring map, plus a small trained layer. Wiring map: FlyWire (CC BY-NC 4.0).
Model: Shiu et al. See `tools/fly/README.md`.

Menta's work is made one ticket at a time and checked by a script. Where tickets and notes say "Qwen", that is the model Menta
runs on. What it was asked for is in `tickets/backlog/`, and records
of later runs are in `dogfood/runs/`.

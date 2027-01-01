# OBS-002: Tourists and road works

Obstacles for the deeper parts of the game, on an icy sidewalk in Sapporo. You decide what they are and build them from boxes.
Four of each `kind`:

- `stopping`: somebody who strolls ahead of the player in the same direction, then stops without warning for a photo, a map or a
  steamed bun. The player sees their back, so give the back something to look at: a backpack, a big hood, a rolling suitcase.
  They face away: the front is at negative z.
- `works`: road works or something else that closes most of the sidewalk, 1.5 to 1.9 m wide: barriers, a dug hole with one worker
  and three watching, a truck being unloaded, a snow clearing machine. Stripes and a small warning light help.

Do not use a tourist in a yellow coat or a plain striped barrier, the game has those. Tourists are happy and in the way, never
stupid, and never a stereotype of a country. Nobody gets hurt.

Write one JSON file:

```
{ "name": "Set title", "obstacles": [
  { "name": "Map Reader", "line": "The map is upside down. So is the day.", "kind": "stopping", "boxes": [
    { "size": [0.5, 0.08, 0.5], "at": [0, 0.5, 0], "color": "#2f5f8a", "glow": false } ] }
] }
```

- `size` is [width, height, length] and `at` is the centre [x, y, z] in metres. y 0 is the ground, z points at the player.
  Centre the model on x 0 and z 0, and let it touch the ground.
- 5 to 24 boxes each, 0.35 to 1.1 m wide (road works 1.5 to 1.9 m), 0.3 to 2.1 m high, at most 2 m long. Build it like toy bricks. A person is about 1.7 m
  high: shoes, legs, coat, arms, head, hair or hat, and the thing they carry. It is seen from the front, small and pixelated, so use
  big clear shapes, at least 3 colours, and one colour that stands out from grey pavement.
- `line` is shown when you run into it: one dry sentence, up to 58 characters. No exclamation marks, no real brands.

```json
{"output": "obstacles/candidates/OBS-002.json", "check": "node tools/check_obstacles.js obstacles/candidates/OBS-002.json deep", "type": "PRODUCT", "capability": "prop designer"}
```

# OBS-013: Obstacles City wildlife

Nine things in the way on an icy sidewalk: crows, cats, pigeons, foxes and other locals with somewhere to be. You decide what they are and build them from boxes.
**Japan comes first.** Start from Japan's cities, shops, seasons, food, crafts, folklore and landscapes, and name real kinds of places and things
(Mount Fuji, Hokkaido snow, Kyoto alleys, Osaka signs, a shrine cat, taiyaki). At least two thirds of the set should come from there.

**Then remix popular culture, so you never run out.** A nod is a wink that works even for people who miss it: twist the name into an office or
Japan joke, borrow a mood or one colour idea, and add something of your own. Good nods: "Yasashii Neighbour" (a friendly helper who sticks to
walls of paperwork), "Vegetal Boots" (proud, spiky, leek green), "Bat Hours" (black coat, only commutes at night in a gothic city), "Dragon It Out"
(a meeting that will not end). Mix two sources in one idea when you can. Never use the real name of a character, film, game, show, band, city or
company from fiction, never a logo or catchphrase, and never rebuild an exact costume: one hint is a nod, five are a copy. The checker refuses names.

Read `tickets/IDEAS.md` for a recipe and lists to mix from. Its examples are taken, so make new ones. Go as far as you like with colour and ideas.
Animals are never hurt, they look offended.
Three of each `kind`:

- `still`: stands on the sidewalk. For example a snow shovel left in a bucket.
- `crossing`: walks or rolls across in front of you, from one side to the other. For example a delivery worker with a tower of parcels.
- `sliding`: slides towards you down the street on the ice. For example a runaway office chair.

Do not use those three examples. Everyday office and winter street comedy. Nobody gets hurt, people look dignified and unlucky.

Write one JSON file:

```
{ "name": "Set title", "obstacles": [
  { "name": "Runaway Chair", "line": "It left the meeting early.", "kind": "sliding", "boxes": [
    { "size": [0.5, 0.08, 0.5], "at": [0, 0.5, 0], "color": "#2f5f8a", "glow": false } ] }
] }
```

- `size` is [width, height, length] and `at` is the centre [x, y, z] in metres. y 0 is the ground, z points at the player.
  Centre the model on x 0 and z 0, and let it touch the ground.
- 5 to 24 boxes each, 0.35 to 1.1 m wide, 0.3 to 2.1 m high, at most 2 m long. Build it like toy bricks. A person is about 1.7 m
  high: shoes, legs, coat, arms, head, hair or hat, and the thing they carry. It is seen from the front, small and pixelated, so use
  big clear shapes, at least 3 colours, and one colour that stands out from grey pavement.
- `line` is shown when you run into it: one dry sentence, up to 58 characters. No exclamation marks, no real brands.

```json
{"output": "obstacles/candidates/OBS-013.json", "check": "node tools/check_obstacles.js obstacles/candidates/OBS-013.json", "type": "PRODUCT", "capability": "prop designer"}
```

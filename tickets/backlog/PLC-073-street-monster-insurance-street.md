# PLC-073: Street Monster insurance street

Monster insurance street: a Tokyo business street that has got used to giant monsters: taped up towers, a footprint, insurance offices, evacuation signs.

**Japan comes first.** Start from Japan's cities, shops, seasons, food, crafts, folklore and landscapes, and name real kinds of places and things
(Mount Fuji, Hokkaido snow, Kyoto alleys, Osaka signs, a shrine cat, taiyaki). At least two thirds of the set should come from there.

**Then remix popular culture, so you never run out.** A nod is a wink that works even for people who miss it: twist the name into an office or
Japan joke, borrow a mood or one colour idea, and add something of your own. Good nods: "Yasashii Neighbour" (a friendly helper who sticks to
walls of paperwork), "Vegetal Boots" (proud, spiky, leek green), "Bat Hours" (black coat, only commutes at night in a gothic city), "Dragon It Out"
(a meeting that will not end). Mix two sources in one idea when you can. Never use the real name of a character, film, game, show, band, city or
company from fiction, never a logo or catchphrase, and never rebuild an exact costume: one hint is a nod, five are a copy. The checker refuses names.

Read `tickets/IDEAS.md` for a recipe and lists to mix from. Its examples are taken, so make new ones. Go as far as you like with colour and ideas.

For a street the shop signs, props and landmark carry the nods. One or two are enough, the place itself must be recognisable first.

Write `places/candidates/PLC-073.json`. Read `places/README.md` for the fields and the coordinates, and copy the shape of
`places/example.json`. Do not reuse its shops, props or colours.

- This place will also be a district in Arcade, where the street is narrower: keep every prop between x -2.6 and 6.6. Wider ones
  are left out there.
- The player runs through this in ten seconds on a phone, in chunky low-resolution 3D. A few big, clear, recognisable shapes
  beat many small ones. Build each prop from boxes the way you would build it from toy bricks: a base, a body, a top, a detail.
- Give it one clear idea and two or three main colours, with one bright accent in the shop signs and glowing boxes.
- There is snow or something else pale in heaps along the kerb. `name` up to 24 characters. `line` is one dry office-worker sentence, up to 58
  characters. No exclamation marks, no real brands.
- Ice must stand out from the pavement. The checker measures it.

```json
{"output": "places/candidates/PLC-073.json", "check": "node tools/check_places.js places/candidates/PLC-073.json", "type": "PRODUCT", "capability": "set designer"}
```

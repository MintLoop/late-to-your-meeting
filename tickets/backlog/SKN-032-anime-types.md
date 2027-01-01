# SKN-032: Anime types

Ten outfits. The types everybody knows from animated series, never a real one: the transfer student with toast, delinquent with a kind heart, class president, sleepy genius, magical office worker, ninja trainee, rival with glasses, hot blooded cook.

**Japan comes first.** Start from Japan's cities, shops, seasons, food, crafts, folklore and landscapes, and name real kinds of places and things
(Mount Fuji, Hokkaido snow, Kyoto alleys, Osaka signs, a shrine cat, taiyaki). At least two thirds of the set should come from there.

**Then remix popular culture, so you never run out.** A nod is a wink that works even for people who miss it: twist the name into an office or
Japan joke, borrow a mood or one colour idea, and add something of your own. Good nods: "Yasashii Neighbour" (a friendly helper who sticks to
walls of paperwork), "Vegetal Boots" (proud, spiky, leek green), "Bat Hours" (black coat, only commutes at night in a gothic city), "Dragon It Out"
(a meeting that will not end). Mix two sources in one idea when you can. Never use the real name of a character, film, game, show, band, city or
company from fiction, never a logo or catchphrase, and never rebuild an exact costume: one hint is a nod, five are a copy. The checker refuses names.

Read `tickets/IDEAS.md` for a recipe and lists to mix from. Its examples are taken, so make new ones. Go as far as you like with colour and ideas.

Each needs its own look and its own footstep sound, and the joke is that this person is late for a meeting.

Write one JSON file in this exact shape. `skins` holds 10 of these objects, each with every field:

```
{ "name": "Set title", "kind": "variety", "skins": [
  { "name": "Standard Issue", "line": "Regulation shoes. No grip whatsoever.", "shape": "oxford", "shine": 90,
    "colors": { "shoe": "#17151c", "sole": "#8a5f38", "accent": "#17151c", "trousers": "#2d3060", "stripe": "#2d3060",
      "glove": "#2b2a33", "cuff": "#eff1ff", "bag": "#3a2f31", "trim": "#282123", "buckle": "#d6a748" },
    "pattern": "plain",
    "sound": { "step": { "pitch": 900, "ring": 0.9, "volume": 0.4, "length": 0.07 },
      "ice": { "pitch": 3400, "ring": 5, "volume": 0.5, "length": 0.06 }, "extra": null }, "tier": "low", "charm": null }
] }
```

That example is what the player wears now. Do not include it. The player looks down and sees their own shoes and trouser
legs, a sleeve with a cuff and glove, and a briefcase.

- `name`: 3 to 20 characters. `line`: one dry sentence or two short ones, at most 58 characters. The humour is deadpan:
  nobody is cruel, everyone is tired. No exclamation marks, emoji, long dashes, swearing or real brands.
- `shape`: oxford, loafer, sneaker, boot, geta or slipper. `accent` is the strap, laces, boot collar or slipper trim. In
  geta and slippers the sock shows, and it uses the `cuff` colour. In geta, `shoe` is the wooden board.
- `pattern` is drawn on trousers and sleeve in the `stripe` colour: plain, pinstripe, check, dots, camo, waves (sea waves), hemp (star shaped
  hemp leaf), arrows (feathered arrows), flames or stars.
- **`tier` and `charm`: add these two fields to every skin.** The tier sets the price in the shop, so what you get must match it.
  Exactly 2 `low` (a good looking colour swap: no charm), 3 `medium` (a pattern or an unusual shoe, no charm), 3 `high` (a pattern
  and an extra sound, charm if you like) and 2 `extra` (the stars of the set: pattern, extra sound and a charm that belongs to the idea).
  `charm` is null, or a little thing that swings from the bag: cat, fuji, daruma, bell, fox, star, fish, leaf, moon, bolt, lantern or bear.
- `shine`: 0 cloth, 100 polished.
- `sound` is made from filtered noise. Low `pitch` is a heavy thud, high is a light click. High `ring` sounds hollow or
  metallic, low sounds dull. `extra` is null or a short second note that slides, such as a rubber squeak, a wooden clack
  or a tiny bell: `{ "from": 700, "to": 1300, "volume": 0.05, "length": 0.08, "every": 2, "wave": "sine" }`. `every` 2
  means every second step. `wave`: sine, triangle, square or sawtooth. Players hear it hundreds of times, so keep it subtle.
  The sound must suit the shoe: geta clack, slippers shuffle, boots thud.
- The number limits are in `RANGES` in skins.js. The checker also rejects skins that look or sound alike.

```json
{"output": "skins/candidates/SKN-032.json", "check": "node tools/check_skins.js skins/candidates/SKN-032.json", "type": "PRODUCT", "capability": "skin designer"}
```

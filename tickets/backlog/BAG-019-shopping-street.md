# BAG-019: Shopping street

Twelve bags around one idea: shopping bags from every kind of Japanese shop: department store basement, hundred yen shop, bookshop, fishmonger, wagashi maker, drugstore, vinyl shop. The player sees the bag swinging in one hand all the time.

**Japan comes first.** Start from Japan's cities, shops, seasons, food, crafts, folklore and landscapes, and name real kinds of places and things
(Mount Fuji, Hokkaido snow, Kyoto alleys, Osaka signs, a shrine cat, taiyaki). At least two thirds of the set should come from there.

**Then remix popular culture, so you never run out.** A nod is a wink that works even for people who miss it: twist the name into an office or
Japan joke, borrow a mood or one colour idea, and add something of your own. Good nods: "Yasashii Neighbour" (a friendly helper who sticks to
walls of paperwork), "Vegetal Boots" (proud, spiky, leek green), "Bat Hours" (black coat, only commutes at night in a gothic city), "Dragon It Out"
(a meeting that will not end). Mix two sources in one idea when you can. Never use the real name of a character, film, game, show, band, city or
company from fiction, never a logo or catchphrase, and never rebuild an exact costume: one hint is a nod, five are a copy. The checker refuses names.

Read `tickets/IDEAS.md` for a recipe and lists to mix from. Its examples are taken, so make new ones. Go as far as you like with colour and ideas.

Write one JSON file in this exact shape, with exactly 12 bags:

```
{ "name": "Set title", "kind": "bags", "bags": [
  { "name": "Standard Issue", "line": "Holds one laptop and no hope.", "shape": "briefcase",
    "colors": { "bag": "#3a2f31", "trim": "#282123", "buckle": "#d6a748" }, "tier": "low", "charm": null }
] }
```

That example is the standard bag. Do not include it.

- `shape` is one of these. Use every shape at least once and none more than 3 times:
  briefcase; suitcase (a cabin case with wheels, `buckle` is the zip line); tote (cloth, `buckle` is the print on its side);
  paper (a gift shop carrier bag, `buckle` is the label); duffel; bundle (a lunch box wrapped in cloth, `trim` is the band);
  box (a cardboard box with your desk in it, `trim` is the tape, `buckle` is the plant pot).
- **`tier` and `charm`: add these two fields to every bag.** Exactly 3 of each tier. The tier sets the price in the shop: `low` (plain and good),
  `medium` (more special colours or shape), `high` and `extra` (the stars, each with a charm). `charm` is null for low and medium, and for the
  others a little thing that swings from the bag: cat, fuji, daruma, bell, fox, star, fish, leaf, moon, bolt, lantern or bear.
- The colours must suit the thing: cardboard is brown, a gift bag may be loud. `trim` and `buckle` must stand out from `bag`.
- `name`: 3 to 20 characters. `line`: one dry sentence or two short ones, at most 58 characters, a different joke each time.
  Deadpan: nobody is cruel, everyone is tired. No exclamation marks, emoji, long dashes, swearing or real brands.

```json
{"output": "skins/candidates/BAG-019.json", "check": "node tools/check_bags.js skins/candidates/BAG-019.json", "type": "PRODUCT", "capability": "skin designer"}
```

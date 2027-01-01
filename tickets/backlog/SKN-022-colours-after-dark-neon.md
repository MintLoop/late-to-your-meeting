# SKN-022: Colours After dark neon

Twelve plain, good looking colour schemes for the standard shoes and suit, around one idea: black and deep tones, each with one electric colour. These are the affordable everyday
choices, so make them wearable and clearly different from each other.

Write one JSON file in this exact shape. `skins` holds exactly 12 of these objects, each with every field:

```
{ "name": "Set title", "kind": "colours", "skins": [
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
  Colour sets are the affordable shelf: mostly `low`, and up to 4 `medium` ones with a pattern. No charms, so `charm` is null.
  `charm` is null, or a little thing that swings from the bag: cat, fuji, daruma, bell, fox, star, fish, leaf, moon, bolt, lantern or bear.
- `shine`: 0 cloth, 100 polished.
- Colour sets keep `shape` "oxford" and copy the whole `sound` object from the example exactly. Only colours, pattern,
  shine, name and line change. The checker rejects schemes that look alike.

```json
{"output": "skins/candidates/SKN-022.json", "check": "node tools/check_skins.js skins/candidates/SKN-022.json", "type": "PRODUCT", "capability": "skin designer"}
```

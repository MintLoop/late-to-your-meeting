# BAG-001: Twelve bags

Twelve things a tired office worker could be carrying to a meeting they are late for, from sensible to a cry for help. The player
sees the bag swinging in one hand all the time, and it flies up when they panic. The player picks a bag apart from the outfit.

Write one JSON file in this exact shape, with exactly 12 bags:

```
{ "name": "Set title", "kind": "bags", "bags": [
  { "name": "Standard Issue", "line": "Holds one laptop and no hope.", "shape": "briefcase",
    "colors": { "bag": "#3a2f31", "trim": "#282123", "buckle": "#d6a748" } }
] }
```

That example is the standard bag. Do not include it.

- `shape` is one of these. Use every shape at least once and none more than 3 times:
  briefcase; suitcase (a cabin case with wheels, `buckle` is the zip line); tote (cloth, `buckle` is the print on its side);
  paper (a gift shop carrier bag, `buckle` is the label); duffel; bundle (a lunch box wrapped in cloth, `trim` is the band);
  box (a cardboard box with your desk in it, `trim` is the tape, `buckle` is the plant pot).
- The colours must suit the thing: cardboard is brown, a gift bag may be loud. `trim` and `buckle` must stand out from `bag`.
- `name`: 3 to 20 characters. `line`: one dry sentence or two short ones, at most 58 characters, a different joke each time.
  Deadpan: nobody is cruel, everyone is tired. No exclamation marks, emoji, long dashes, swearing or real brands.

```json
{"output": "skins/candidates/BAG-001.json", "check": "node tools/check_bags.js skins/candidates/BAG-001.json", "type": "PRODUCT", "capability": "skin designer"}
```

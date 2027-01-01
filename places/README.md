# Places

A place turns the same 80 metres into a different part of Japan. The route, the ice and the door never change, so every place
plays the same. `example.json` is a complete one. `candidates/` holds places made by the set designer (Qwen 4, through Hermes),
which are **not in the game** yet. Look at them at `/?gallery`.

Make one: `node tools/hermes_run.js PLC-001`. Check one: `node tools/check_places.js places/candidates/PLC-001.json`.

## Where things are, in metres

`x` is across: the sidewalk runs from -1.5 to 1.5, buildings start at -1.95 on the left, a snowbank covers 1.6 to 2.8 on the
right (up to 0.9 high), then the road. A taxi drives between 4 and 6.4. The buildings across the road start at 14.
`y` is up, and 0 is the ground. `z` is along the street, and 0 is the middle of the prop.
The player's eyes are at x 0, y 1.6, looking down the street. Things at x 2 to 3.5, or hanging overhead, are seen best.

## Fields

- `theme`: the same colours as in themes.js. `keep`: whether to keep the bare trees, the power poles and the green fence.
- `near` and `across`: height and width ranges of ordinary buildings on your side and across the road.
- `shops`: 2 to 4 shopfronts, repeated along your side. `sign` is up to 10 characters on a `board` colour in `text` colour.
  `goods` are the colours of things in the window.
- `props`: 4 to 8 models made of boxes, repeated `every` so many metres, starting at `first`. A box has `size` [width, height,
  length], `at` [x, y, z] for its centre, a `color`, and `glow` true if it gives light. Nothing may stand on the sidewalk below 2.7 m.
- `landmark`: 3 to 30 boxes at the end of the street, seen from far away. `at` is measured from the end of the street. The
  clock tower stands at x 8.5, so put the landmark to the left of it, around x -6 to -14, 15 to 40 m high.

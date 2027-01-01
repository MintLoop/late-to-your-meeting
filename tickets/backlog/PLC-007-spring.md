# PLC-007: Secret season: spring

Only skilled players ever get this far into a run. After all that winter the street is suddenly spring: heaps of pink petals along the
kerb, petals drifting, cherry trees in bloom built from boxes, picnic sheets, lanterns, and a wet polished pavement to slip on.
Switch the bare trees off and build blossoming ones as a prop.

Write `places/candidates/PLC-007.json`. Read `places/README.md` for the fields and the coordinates, and copy the shape of
`places/example.json`. Do not reuse its shops, props or colours.

- This place will also be a district in Arcade, where the street is narrower: keep every prop between x -2.6 and 6.6. Wider ones
  are left out there.
- The player runs through this in ten seconds on a phone, in chunky low-resolution 3D. A few big, clear, recognisable shapes
  beat many small ones. Build each prop from boxes the way you would build it from toy bricks: a base, a body, a top, a detail.
- Give it one clear idea and two or three main colours, with one bright accent in the shop signs and glowing boxes.
- It is **not** winter here, so make that plain at first glance. The field called `snow` is whatever lies in heaps along the kerb and on
  the roofs in this season; it must still be lighter than the pavement. `ice` is whatever is slippery. `snowfall` makes light specks
  drift through the air. `name` up to 24 characters. `line` is one dry office-worker sentence, up to 58
  characters. No exclamation marks, no real brands.
- Ice must stand out from the pavement. The checker measures it.

```json
{"output": "places/candidates/PLC-007.json", "check": "node tools/check_places.js places/candidates/PLC-007.json", "type": "PRODUCT", "capability": "set designer"}
```

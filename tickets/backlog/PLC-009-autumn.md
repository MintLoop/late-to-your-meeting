# PLC-009: Secret season: autumn

Only skilled players ever get this far into a run. Late autumn in low gold light: red maple and yellow ginkgo trees built from boxes,
heaps of pale yellow leaves along the kerb, a roasted sweet potato truck, warm windows, and wet dark leaves to slip on. Switch the
bare trees off and build coloured ones as a prop.

Write `places/candidates/PLC-009.json`. Read `places/README.md` for the fields and the coordinates, and copy the shape of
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
{"output": "places/candidates/PLC-009.json", "check": "node tools/check_places.js places/candidates/PLC-009.json", "type": "PRODUCT", "capability": "set designer"}
```

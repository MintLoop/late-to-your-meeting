# The fly

> Steered by a simulation of a fruit fly's wiring map, plus a small trained layer.

That sentence is exact, and it is all we claim. This is not a fly's brain and nothing here learned to be late for a meeting on its own.

- **The wiring map** is the FlyWire connectome, version 630: 127,400 neurons and 14.7 million links, with their strengths and signs.
- **The simulation** is the leaky integrate-and-fire model of Shiu et al., rewritten in C (`brain.c`) so that it keeps up with the game.
  Check: driving the 21 sugar neurons at 150 Hz makes the feeding neuron MN9 fire at 83.2 Hz (sd 4.3, 30 trials). The original code gave
  84.0 Hz (sd 4.9) on the same machine. The map itself never changes.
- **What it is told** (`body.js`): twelve signals a player could see, such as ice ahead or a corner on the left, each sent to a group of
  sensory neurons. Which signal goes to which group is our choice. A fly has no sidewalk.
- **The small trained layer** (`fit.py`): one linear map from the activity of 600 other neurons to six moves. It is taught by a plain
  rule-based player that marks what it would have done. During a race the fly drives alone.

## Does the wiring matter?

Not in this test. A scrambled map (the same neurons and strengths, linked at random) was trained in exactly the same way, on the same
streets, for the same six runs, and did at least as well:

| 6 runs each | Race finished | Best race | Falls in the race | New streets finished |
|---|---|---|---|---|
| Real wiring | 4 of 6 | 31.22 s | 1 | 11 of 36 |
| Scrambled wiring | 4 of 6 | 26.67 s | 11 | 23 of 36 |
| No map, layer alone | 5 of 6 | 25.45 s | 5 | 24 of 36 |

So the skill is in the small trained layer, and the wiring map is something it has to see through. The real map spreads each signal much
further (9,209 neurons answer, against 490 in the scrambled one), which may be why it is harder to read. It did fall least often, but it
also ran slowest. One training session of six runs each is far too little to call any of these differences solid.

## Run it

Needs the fly-brain project next to this one, and clang. Everything it makes goes to `.fly/`, which stays off GitHub.

    ../fly-brain/external/venv-pilot/bin/python -B tools/fly/export.py ../fly-brain .fly
    clang -O3 -ffast-math -march=native tools/fly/brain.c -o .fly/brain
    node tools/fly/train.js real 6         # or scrambled, or none
    node tools/fly/publish.js              # puts the runs into the game as fly.js

## Credits and terms

- FlyWire connectome: Dorkenwald et al. and the FlyWire community, flywire.ai, CC BY-NC 4.0. EM data: Zheng et al. 2018.
- Model: Shiu et al., github.com/philshiu/Drosophila_brain_model, MIT license.
- The map is **non-commercial**. It is not in this repository, but the recorded runs in `fly.js` come from it. Leave that file out of any
  version that makes money unless FlyWire agrees.

# Skins

What you see when you look down, and what your steps sound like. Skins never change how you walk.
`candidates/` holds sets made by the skin designer (Qwen 4, through Hermes). They are **not in the game** yet.

1. Make a set: `node tools/hermes_run.js SKN-001`
2. Check it: `node tools/check_skins.js skins/candidates/SKN-001.json`. Give several files to compare the sets as well.
3. Try them on: run `node tools/serve.js`, open `/?gallery`, then keep or toss. Picks are written to `skins/picks.json`.

Bags work the same way: `SKN-` files hold outfits, `BAG-` files hold bags, and `tools/check_bags.js` checks them.

The fields and limits are in [skins.js](../skins.js).

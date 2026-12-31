# LVL-005: Ice at the door

- Role: level designer (Qwen 4 through Hermes)
- Type: PRODUCT
- Output: exactly one file, `levels/candidates/LVL-005.json`
- Verified by: `node tools/check_level.js levels/candidates/LVL-005.json`
- Approved by: Ben, after playing it. Nothing here enters the game before that.

## Brief

A huge dry stretch where three swipes feel great, and then ice right in the doorway.

```json
{"tier": "hard", "requires": {"patches": [2, 2], "longest_gap": [14, 20], "last_ice_to_door": [-1, 1]}}
```

## Done when

- The checker prints `RESULT: PASS`.
- No other file is changed. Movement rules, bots, checker and tickets are off limits.
- The name is short and dry, like an office worker's inner voice. No real brand names.

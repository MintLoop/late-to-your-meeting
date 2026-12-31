# LVL-002: Two small warnings

- Role: level designer (Qwen 4 through Hermes)
- Type: PRODUCT
- Output: exactly one file, `levels/candidates/LVL-002.json`
- Verified by: `node tools/check_level.js levels/candidates/LVL-002.json`
- Approved by: Ben, after playing it. Nothing here enters the game before that.

## Brief

Two short patches. The second one catches a player who relaxed after crossing the first.

```json
{"tier": "easy", "requires": {"patches": [2, 2], "longest": [1, 2]}}
```

## Done when

- The checker prints `RESULT: PASS`.
- No other file is changed. Movement rules, bots, checker and tickets are off limits.
- The name is short and dry, like an office worker's inner voice. No real brand names.

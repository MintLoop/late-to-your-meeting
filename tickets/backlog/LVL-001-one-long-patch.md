# LVL-001: One long patch

- Role: level designer (Qwen 4 through Hermes)
- Type: PRODUCT
- Output: exactly one file, `levels/candidates/LVL-001.json`
- Verified by: `node tools/check_level.js levels/candidates/LVL-001.json`
- Approved by: Ben, after playing it. Nothing here enters the game before that.

## Brief

A single, long sheet of ice and then nothing. The player learns that small steps feel slow but work.

```json
{"tier": "easy", "requires": {"patches": [1, 1], "longest": [3, 4]}}
```

## Done when

- The checker prints `RESULT: PASS`.
- No other file is changed. Movement rules, bots, checker and tickets are off limits.
- The name is short and dry, like an office worker's inner voice. No real brand names.

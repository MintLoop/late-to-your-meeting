# LVL-006: Three in a row

- Role: level designer (Qwen 4 through Hermes)
- Type: PRODUCT
- Output: exactly one file, `levels/candidates/LVL-006.json`
- Verified by: `node tools/check_level.js levels/candidates/LVL-006.json`
- Approved by: Ben, after playing it. Nothing here enters the game before that.

## Brief

Three patches. The player has to judge how many swipes fit in each dry stretch.

```json
{"tier": "hard", "requires": {"patches": [3, 3]}}
```

## Done when

- The checker prints `RESULT: PASS`.
- No other file is changed. Movement rules, bots, checker and tickets are off limits.
- The name is short and dry, like an office worker's inner voice. No real brand names.

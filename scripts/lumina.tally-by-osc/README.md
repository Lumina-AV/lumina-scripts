Sends an OSC message each time the lamp of an input changes: on air, on Preview, or neither.

```
/tally/3 2     input 3 is on air
/tally/3 1     input 3 is on Preview
/tally/3 0     neither
```

## Settings

- **Address**: where the messages go, as `10.0.0.31:9000`.
- **Message**: what they begin with.
- **Preview too**: without it, an input on Preview counts as neither.

## Commands

**Send every tally** sends them all again, for a desk that was turned on late.

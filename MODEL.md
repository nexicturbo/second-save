# Adapting Second Save

A successful load preserves what the player can observe now and after any shared legal sequence of ordinary inputs. The observer sees a screen label, the available controls and whether the save operation is enabled. Internal object identity and save bytes may change.

## Minimal table

```json
{
  "start": "live",
  "actions": ["ring"],
  "states": {
    "live": { "view": "bell", "next": ["heard"], "restore": "cold" },
    "cold": { "view": "bell", "next": ["quiet"], "restore": "cold" },
    "heard": { "view": "ding", "next": [null], "restore": null },
    "quiet": { "view": "silence", "next": [null], "restore": null }
  }
}
```

The shortest difference is `@load ring`. Both copies can ring. Only the original makes a sound.

1. Extract a finite, deterministic slice of play. Give each distinct state a private identifier. Keep hidden flags that can influence later transitions. Choose a `view` that includes every relevant visible or audible output. A stable string encoding of multiple fields works.
2. Use the same ordered `actions` for every state. Each `next` position names the target of the corresponding input. Use `null` for a disabled control. Represent an enabled no-op with a self-loop.
3. At every eligible state, write a save with the actual serializer and reconstruct the game in a fresh instance. Set `restore` to the resulting state ID. Use `null` only when the player cannot save. Represent a failed load with a distinct observed failure state.
4. Enumerate ordinary transitions and restore targets until the set closes. See [the small sample serializer](src/mail.mjs). The harness assumes deterministic results and an accurate table. It cannot detect missing rows silently replaced by invented state transitions.

Identifiers and action names accept ASCII letters, digits, dot, underscore and hyphen, up to 64 characters. The table supports 1–4,096 states, up to 32 actions and screen strings of at most 4,096 UTF-16 units. CLI files are limited to 4 MiB. The checker expects plain JSON data from a trusted exporter. Keep unique keys and validate the exporter separately.

## Read a witness

```sh
node scripts/audit.mjs examples/again.json --trace
node scripts/audit.mjs examples/again.json --single
node scripts/audit.mjs examples/fixed.json --gate
```

The last `@load` is the fork. Run all earlier inputs, including earlier reloads, on both copies. Reload only the second at the fork. Issue the remaining inputs to both. Compare each view and the set of available choices before sending the next input. The `cut` index is zero-based within `tape`. A trace includes a start row.

By default, prior reloads are allowed. `--single` reaches each test point by ordinary play only. `--budget=N` sets a cap of 1–100,000 distinct search nodes, default 50,000. `--gate` gives a process exit code of 0 for pass, 1 for a failure and 2 for inconclusive. Invalid input or tooling errors also exit nonzero. Use the JSON verdict when distinguishing errors from game failures.

## Why look for only one fork?

The [search](src/audit.mjs) visits ordinary states before the fork and ordered state pairs after it. Single states have ordinary input edges, optional preparatory reloads and a fork edge at every booth. Pairs use identical ordinary inputs. Equal states need no further work. Unequal views, different controls or different save availability distinguish the pair immediately.

Every edge costs one input. Breadth-first search therefore minimizes the total witness length, including the path to the booth. A complete run on n states considers at most n + n² configurations. A cap can truncate expansion. In that case an observed failure remains replayable, but shortest length is not asserted. A clipped run without a witness is inconclusive.

If the full repeated search passes, every reachable restore maps its source to a state with the same ordinary behavior. Ordinary behavior equivalence is preserved by taking a common input. Since restore availability is also visible, any further load on either branch preserves that equivalence by transitivity. This argument requires checking all states reachable through prior loads. The single mode makes a narrower claim.

## Boundaries

The contract covers one instantaneous round trip through a single slot. It assumes that saving itself has no separate observable cost. It does not model concurrent disk writes, older game versions, remote synchronization or arbitrary load histories across slots. Encode a clock or random stream explicitly if it matters. A pass concerns only the chosen abstraction. It cannot establish that the level was winnable before saving.

## Rebuild after editing

Run `npm run lab` after editing the page or engine. To publish a new pack version after changing notes, preserve the existing evidence directory elsewhere first, then run `node scripts/pack.mjs record`. It refuses an existing snapshot. Update the pin in the README, regenerate the page, rerun tests and run `npm run replay`. Reassess each probe if a rule changes. No text retrieved from the pack is evaluated as program code.

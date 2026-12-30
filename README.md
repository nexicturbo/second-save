# Second Save

Can a player still finish the level after reloading?

In **Midnight Mail**, the train carries a stamped order from the mill to the summit. Save at Pine. The restored train has the same view, the same controls and the same next two stops. Only the last input reveals the missing order.

![Two trains at Summit. The original delivers the mail and the reloaded copy is refused.](preview.png)

Open [index.html](index.html) locally. Select **3 Reload**, step forward three times and try **Repair**. Then choose **Second load**. One trip through storage passes every test in that version. Two break it.

## Three ways to use it

- **Play the example.** The HTML file includes the checker, original illustrations, seven notes and recorded lookup results. It runs without a server. Expand the receipt panel to inspect the recorded evidence.
- **Test a game.** Supply a small [deterministic transition table](MODEL.md). The checker finds a shortest failure trace, reports a complete result within the model, or returns an explicit coverage gap. It needs only Node.
- **Route the result through Knolo.** Search a pinned local pack for the diagnosis. Read the matched card through MCP. The card selects a bounded follow-up test. Only seven fixed phrases enter the queries. A player’s save contents never enter the search.

```sh
# Node 22.14+ with npm. No dependencies for these two.
node scripts/audit.mjs examples/again.json --trace
npm test

# Install once from the lockfile. All remaining commands run locally.
npm ci --ignore-scripts --no-audit --no-fund
npm run replay
node scripts/audit.mjs examples/again.json --knolo
```

The last command reports `FAIL`, gives the seven inputs and runs the card's single-reload control. The control returns `PASS`. The [recorded comparison](evidence/repeat/diagnosis.json) and [query receipt](evidence/repeat/receipt.json) are separate artifacts.

## What each lookup changes

| Example | Result | Action selected by the loaded note |
| --- | --- | --- |
| [Lost order](evidence/delayed/diagnosis.json) | FAIL | Pair the final equal screen with the first split. |
| [Repair](evidence/equivalent/diagnosis.json) | PASS | Name the checkpoints and the limits of the observation. |
| [Second load](evidence/repeat/diagnosis.json) | FAIL | Rerun with a single reload. |
| [Wrong stop](evidence/screen/diagnosis.json) | FAIL | Show the immediate before and after views. |
| [No throttle](evidence/controls/diagnosis.json) | FAIL | List lost and gained controls. |
| [Booth shut](evidence/absent/diagnosis.json) | UNKNOWN | Compare declared and reachable save points. |
| [Small budget](evidence/budget/diagnosis.json) | UNKNOWN | Try one larger search. Keep both verdicts. |

Try `node scripts/audit.mjs lost --budget=5 --knolo` and replace `lost` with `fixed`. Both use the exact same guidance and start with the same inconclusive report. The follow-up fails one version and passes the other. A receipt verifies the lookup. It cannot establish the answer about a game.

## Reproduce the pack

[Seven original cards](cards/) · [V5 image](evidence/mail.v5) · [Pin](evidence/pin.json) · [Policy](evidence/policy.json) · [Verification output](evidence/delayed/verify.json) · [Citation output](evidence/delayed/cite.json)

```text
sha256     283667e62a4d5b997247bba636a5cbd5c8b04658878d4657d050ab2e5ca0c996
stateRoot  sha256-b3514af41aed1a928514228193d42f42940a2a6ec999a99cf77c4f8db3fc521b
```

`npm run check` mounts the checked-in image, repeats the seven lookups, validates the recovered notes and reruns the follow-ups. It verifies and cites each stored redacted bundle with the pinned CLI. `npm run build` independently rebuilds the image, pin and policy into a temporary directory and compares the bytes. `npm run replay` does both, then also exports, verifies and cites seven fresh bundles. New receipt IDs and timings can differ. The tests compare the query, allowed object, returned object, note body, test result and follow-up.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify evidence/delayed/receipt.json --pack evidence/mail.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite evidence/delayed/receipt.json --pack evidence/mail.v5
```

[Tooling](scripts/tooling.mjs) builds with `@knolo/box 0.1.2` in a temporary home containing only the seven explicitly copied notes. It exports skills, uses `@knolo/cli 6.2.11` to set up the reader and talks to `@knolo/mcp 0.2.4` over stdio. The portable receipts use caller redaction. No registry account, network service, model or vector database is needed after dependency installation. The offline page recomputes the puzzle and displays the saved receipts. Use the CLI to verify them.

## Confidence and limits

[Tests](test/audit.test.mjs) compare the search against an independent partition refinement implementation on every two-state, two-input, two-label table with a fixed start, then 400 larger generated tables. Two modes give 6,632 comparisons. [Integration tests](test/pack.test.mjs) include a valid but unrelated receipt, unreachable coverage, a capped run and an unknown probe. See [the model and assumptions](MODEL.md) before using this as a release check.

Built for [Knolo #294, lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). The example game, cards, lab and tests were created with an AI coding agent. All content is synthetic. [Apache-2.0](LICENSE).

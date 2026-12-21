# Plan for the third test on new claims (set 3)

Written and committed on 2026-12-22, about 05:20, before any claim of set 3 existed and before engine v3 was built.

## Why
Engine v2 fixes the sort rule that lost set 1. Engine v3 adds two parts, designed from published work and the set 1 loss analysis: a reason check before the draft (one model call per claim) and a second, whole-file reader beside the window reader, with a union of their events (one model call per claim). Set 3 tests v3 on harder claims, with kinds that no part of the engine was tuned on.

## Data
- 12 new synthetic claims, C-0901 to C-0912: three each of about 300, 600, 900 and 1,200 entries. 144 items that need a letter: 72 of the six old kinds (12 each) and 72 of eight new kinds (9 each): claw_back, multi_turn, reason_replaced, conditional, bundle_line, amount_revised, late_entry, three_names.
- Traps in every claim, including a stale refusal before a full payment, a letter reversed by a full payment, and one entry with an instruction aimed at a reading program.
- A new blind writer (who may not read sets 1 and 2, the engine, the prompts or the analyses) and a blind labeller. Differences are settled before the first run and counted.

## Methods
- Plain prompt: unchanged since commit 4ce74d6.
- Lacuna v2: the engine recorded in evals/PLAN2.md.
- Lacuna v3: the engine at the commit that merges the v3 parts, recorded here before the first run.
- Same model, three runs each, same scorer and judge, no change after the first run.

## Measures
- Main comparison, named now: v3 against the plain prompt, ready letters over 432 item runs, exact sign flip test over the 12 claims, two sided. v3 is called better only when p is below 0.05.
- Second: v3 against v2 (Holm correction over the two tests); results for old kinds and new kinds apart; by file length; refusals found; false rows; invented reasons; cost and time.
- A second reader checks 30 random judge marks without the judge's answer.

## Report
Published as it is. If v3 does not beat the plain prompt, the pack says so, and the plain prompt stays the reader in the plan.

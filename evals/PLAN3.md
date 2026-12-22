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

## Addendum before the first run (2026-12-22, 14:25)
- Engine v3 is the code at commit ca3c225 (main after the set 3 merge). It holds the reason check, the whole-file reader, and the fixes from the set 2 loss analysis and published papers (merged as engfix3). The fixes were checked on set 2 only by a replay of saved groups with no model call; a model run on set 2 failed on a usage limit and was not repeated, for lack of time.
- Changes to this plan, for time (deadline 17:00): v2 is not run on set 3, so the Holm correction falls away and the one test is v3 against the plain prompt. No blind labeller: the labels are the writer's, checked by its own read-through (commit d2d8472) and 411 data tests. This is a limit and the report says so.
- Set 3 has 144 needs_letter items, as planned. Nothing in the engine changes after this commit for this test.

## Correction (2026-12-22, 14:40), before any result was read
The cuts in the addendum above are taken back. Engine v2 runs on set 3 from its own commit 7c37deb (only its Lacuna arm; the plain prompt runs once, from the v3 commit, and is shared), so the Holm correction over the two tests holds as first planned. A blind labeller reads set 3 (planted entries and policy, exported by evals/export-blind.ts with no key) while the runs go; every difference is settled and counted before the judge runs.

## Note on order (2026-12-22, before any result was read)
For time, the judge starts before the blind labels are settled. No score is printed or read until they are. The judge cache is keyed by the full prompt, so an item whose key changes in the settlement is judged again with the new key.

## Label settlement (2026-12-22, about 14:40, before any score was read)
The blind labeller matched 143 of the 144 key items that need a letter, found no extra item, and marked 4 items unsure that agree with the key (3 take back money already paid, 1 with an unclear refused amount). One difference: C-0902 skylight, a duplicate payment taken back, was labelled needs_letter in the key. The blind label is right: nothing was refused, the item was paid once. Settled as closed. Set 3 now has 143 items that need a letter, so a method has 429 item runs. The test and its rule do not change.

# Plan for the second test on new claims (set 2)

Written and committed on 2026-12-22, about 04:35, before any claim of set 2 existed and before engine v2 was finished.

## Why
On set 1 the plain prompt won (345 against 316 ready letters of 432, p = 0.033). Two analyses traced almost all of the loss to one sort rule: a refusal after an approval or payment went to "cannot tell". Engine v2 changes that rule and three smaller ones, with no extra model call. These changes were found by reading set 1, so set 1 can no longer show a gain. Set 2 can.

## Data
- 12 new claims, C-0801 to C-0812, with the same sizes, kinds (24 items of each of the six kinds) and traps as set 1, written by a new blind writer who may not read set 1, the analyses, the engine or the prompts.
- A blind labeller labels them without the key. Differences are settled before the first run, and counted.
- Guess: the six kinds are the same as in set 1, and engine v2 was built to fix the "turned" kind. Real claim files may hold other kinds. This favours v2 on that kind; the report gives results by kind.

## Methods
- Lacuna v2: the engine at the commit that merges branch engv2, recorded here before the first run.
- Plain prompt: unchanged since the set 1 freeze (commit 4ce74d6).
- Same model, three runs each, same scorer and judge, no change after the first run. A failed run is started again; a usage limit does not count as a try.

## Measures
- Main: ready letters over 432 item runs. Exact sign flip test over the 12 claims, two sided. We say v2 is better only when p is below 0.05.
- Second: refusals found, false rows, invented reasons, results by kind and by file length, runs that agree, cost.
- A second reader checks 30 random judge marks without the judge's answer.

## Report
The result is published as it is. If v2 does not win, the pack keeps the plain prompt as the reader.

## Recorded before the first run
- Lacuna v2 engine: commit 9044d3d (merge of engv2), 2026-12-22 about 05:15.

## Addendum, 2026-12-22, before the first run
- An independent review of engine v2 (read only, no model call, no look at set 2) found 0 blocking and 4 should-fix defects: reason order inside one entry, a stop before an approval leaking into a turned item, no prompt words for an adjuster taking back a yes, and days counted from the first request on a turned item. All four were fixed in commit 81c8aa3 (merged in ae94f76). No set 2 claim or label was read for these fixes.
- Lacuna v2 engine for this test: commit ae94f76. This replaces 9044d3d above.

## Labels, settled before the first run (2026-12-22)
- A blind labeller (no key, no code) found all 144 needs_letter items. Two amount keys were widened: C-0805 extra-mileage [null, 840] (the text gives 1,200 miles at 70 cents) and C-0812 leaded-glass [5200, null] (the estimate pays clear glass, so the refused part is not stated). C-0804 lost-wages keeps its soft reason. No other change.

## Result (2026-12-22, about 05:50)
- Ready letters of 432 item runs: Lacuna v2 290 (96, 98, 96), plain prompt 281 (95, 90, 96). Exact sign flip test over 12 claims: p = 0.70. The test cannot tell the two apart. By the rule above, v2 is not called better.
- Refusals found: 415 against 425. False rows: 1 against 0. Invented reasons: 0 and 0. Same result in all runs: 114 against 99 of 144.
- Turned items: v2 found 72 of 72 (v1 found 7 of 72 on set 1), but only 18 were ready; the plain prompt 40.
- Other kinds, ready of 72 (v2 / plain): implied 46/57, later_promise 56/43, partial_letter 56/35, short_pay 69/72, two_names 45/34.
- Cost of all runs: $13.82 against $3.87. Time 34 against 16.3 minutes.
- One Lacuna run failed once (no usable answer) and was run again, as the plan says.
- Set 2 is now spent for tuning. It becomes a development set for engine v3; set 3 is the held-out test.

## Development run: engine v3 on set 2 (2026-12-22, about 06:00)
Set 2 is a development set after its test. This run is not a test result.
- Engine at main after the reason check and reader route merges. Plain prompt files copied from letters-fresh2; the judge cache of the set 2 test was not saved, so the judge marked all letters again (plain prompt 280 now, 281 in the test).
- Ready of 432: v3 315 (106, 106, 103), plain prompt 280. Found 432 against 425. False rows 3 against 0. Cost $19.30 against $3.87; 45.9 against 16.3 minutes.
- Turned items: still 17 ready of 72. Cause found by the loss analysis: a later refusal entry with no reason empties the reason (sort.ts reasonSpans). Fixes follow in a later commit.

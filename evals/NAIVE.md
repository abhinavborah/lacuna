# Naive prompt test, 2026-12-22

Why: the earlier baseline ("plain prompt") held the same decision rules as Lacuna, so it was Lacuna's rules in one call, not a plain prompt. This test adds what a person would type.

Prompt: evals/letters.ts, naivePrompt (PLAIN=naive). One instruction, the file and the policy. No decision rules, no review-notice contact.

Method: the saved Lacuna runs of sets 1, 2 and 3 were reused unchanged (no Lacuna change). The naive prompt ran 3 times on each claim. Same judge and scorer. Folders: evals/letters-{fresh,fresh2,fresh3}-naive.

Fair score: the naive prompt had no department contact, so the notice and limit checks fail by design. The fair score leaves those two checks out for every method (NO_NOTICE=1 in evals/letter-score.ts). Folders: evals/letters-*-naive-fair and evals/letters-*-fair.

| Set | Lacuna one call | Lacuna multi-step | Naive | Runs | p, one call against naive |
|---|---|---|---|---|---|
| 1 | 345 | 316 | 33 | 432 | 0.0005 |
| 2 | 281 | 302 | 20 | 432 | 0.0005 |
| 3 | 319 | 271 | 17 | 429 | 0.0005 |

p: exact sign flip test over 12 claims. 0.0005 is the smallest value 12 claims allow. Multi-step against naive: p 0.0005, 0.0005, 0.001.

Refusals found, naive: 412, 404, 417. Invented reasons, naive: 131, 132, 93. Lacuna one call: 0, 0, 0. Multi-step: 3, 0, 1.

Note: the set 2 multi-step letters were judged again in this run because that judge cache was lost earlier. They score 302 here and 290 in letters-fresh2. Judge noise, about 3%. The three judges ran at once and share judge-cache.json, so the cache may miss some naive verdicts; the verdict files in each folder are complete.

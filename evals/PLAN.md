# Plan for the letter test on new claims

Written and committed on 2026-12-22, before any of the new claims existed.

## Question
On claim files that neither method has seen, does Lacuna give more letters that are ready to approve than one strong prompt with the same rubric and the same model?

## Data
- 12 new claims: 4 of about 300 entries, 4 of about 600, 4 of about 900. 144 items need a letter, 12 in each claim.
- 24 items of each kind: implied (a no in other words), partial_letter (a letter that covers only some of the items), later_promise (a letter promises an answer, then the no comes by phone), two_names (one item under two names), short_pay (paid in part with no reason), turned (approved or paid at first, then refused).
- Traps in each claim: refused then paid in full, refused by a letter with the reason, withdrawn, still pending, a plain question.
- The writer does not read the prompts, the engine, the scorer or earlier results. A second worker labels the claims without the key. The two keys are compared and each difference is settled before the first run. The number of differences is reported.

## Methods
- Lacuna: `evals/letters.ts`, the engine at this commit.
- Plain prompt: `letterPrompt` in the same file, at this commit. It holds the full rubric.
- Both use `claude-sonnet-5-5`. Three runs for each claim and method. No change to a prompt, a rule, the scorer or the judge after this commit.
- A run that fails is started again, at most twice. After that it counts as a run that found nothing.

## Measures
- **Main:** ready letters, all nine checks passed, over 432 item runs for each method.
- Test: exact sign flip test on the difference for each claim, two sided, 12 pairs. We say that one method is better only when p is below 0.05. Otherwise we say that this test does not show a difference.
- Second: refusals found, false rows, letters with a reason that the file does not hold, items ready in all three runs, results by kind and by file length, cost and time.
- The judge reads one letter in each call and sees no method name. A sample of 30 of its marks is checked by hand, and the agreement is reported.

## Report
The result is published as it is, also when it is a tie or a loss.

## Labels, settled on 2026-12-22 before the first run
- A second worker labelled the 12 claims without the key. Both found the same 144 items and no other.
- Five items with a vague reason ("we do not pay for fences"): the second worker read this as no reason. The key already accepts an open reason there.
- Six items where the file gives only a rate: the key now accepts the rate or an open amount, for both methods.

## Stop on 2026-12-22, about 00:40
The account reached its usage limit during the runs. The limit resets at 04:10. The saved runs stay. A run that failed only because of the limit is started again and does not count as one of its tries, for both methods. No result was scored before this note.

## Result, 2026-12-22
- Ready letters of 432 item runs: plain prompt 345 (118, 115, 112 per run), Lacuna 316 (104, 104, 108).
- Sign flip test over 12 claims: p = 0.033. The plain prompt was better on this test.
- Refusals found: plain 429 of 432, Lacuna 366. Lacuna found only 7 of 72 items that were approved first and refused later.
- Lacuna was more stable: the same result in all three runs for 124 of 144 items, the plain prompt for 101.
- False rows: Lacuna 3, plain 0. Letters with a reason that the file does not hold: Lacuna 3, plain 0.
- Cost of three runs: Lacuna $14.09, plain $3.77.
- Judge check: a second model, without the judge's answers and the method names, read 30 random marks. It agreed on 28. Both differences were plain letters that the judge failed. No person checked the marks.

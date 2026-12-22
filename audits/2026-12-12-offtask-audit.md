# OffTask audit · December 12, 2026

Reviewed the public build and tested changes against local data. No live scores were entered or edited.

## Ranking and scoring decisions

- Count each of the four permanent nine-hole courses once per difficulty in the golfer and world ratings. Use the lowest completed score for each player on each current-edition board. Compare against that board’s leader and take the higher relative rating across Touch and Motion. Practice stays unranked.
- Golf now has 15 events per difficulty. Golf, Basketball, Arcade and Brainiac still each contribute 25% to the world rating. Existing aggregate standings can move. The underlying scores stay intact.
- A penalty on the last allowed stroke now stops at the stated pickup limit of 8 in Up & Down or 12 in standard play. The original water drop and penalty still apply on earlier strokes.
- Retain the current Normal, Pro and Tour settings. Motion still requires a slower, more centered roll to hole out, and a swing without contact consumes no shot. A real mishit still counts. There was no evidence from the simulated checks to support a broad change in difficulty.

## Verification

All 63 test files passed with zero skips. Run with `node --test --test-concurrency=5 *.test.cjs *.test.mjs`.

- Verified server scoring, ownership, duplicate submissions, saved rounds, practice isolation, guest play, friend groups, tied ranks across pages and 24 separate nine-hole leaderboards.
- All 36 permanent holes and 48 rotating designs were reachable with simulated shots. 324 of 324 permanent and 429 of 432 rotating opening variations stayed dry. Those figures measure small deviations from planned shots, not expected player success rates. The 48-design rotation starts December 13 Eastern, keeping the current day’s rounds consistent.
- Basketball tests covered rim and backboard contact, timed rounds and buzzer shots. All 21 Arcade targets were reachable at 30, 60 and 120 Hz.
- Brainiac tests covered generated puzzle solutions, all 1,296 Codebreaker combinations, timed rounds, answer privacy, recovery and ranking eligibility.
- Used Chrome phone previews at 320 × 568 and 390 × 844, including simulated safe areas. Spot checks included home navigation, basketball, Cup Toss, choosing a golfer, switching controls on the Daily tab, the nine-hole scorecard and rankings, Make 24, Memory Grid and the Codebreaker result review.

## Limits

Simulated sensors and viewport sizes do not verify physical swing feel, Safari rotation, phone audio or real device performance. Account and score writes were exercised against test data. Human difficulty and long-run score distributions need player feedback.

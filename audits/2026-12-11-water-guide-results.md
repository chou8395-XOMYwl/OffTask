# Water recovery, backswing guidance and round results

## Reproduction

The user's recording shows the December 11 practice Golden Creek hole: 149 yards, 7-iron, a displayed 79-degree recommendation, repeated clean shots carrying about 125.5 yards into water. The previous solver selected 79.25 degrees, barely clearing the hazard, and the UI rounded it down to 79. Its 18.65-yard finishing error was also incorrectly described as matching the target.

## Changes

- Water penalties now drop on a dry spot along the actual shot path before the last water boundary crossed. A clearance check keeps the next ball off the edge. Flight and carry statistics still finish at the actual splash. The stroke and one penalty are counted once. Out-of-bounds replays and Risk & Reward's zero-point misses retain their existing behavior.
- Airborne course recommendations use whole-degree backswing marks. Where water is present, candidates are checked against modest length errors, slower iron/wedge delivery and slight off-center contact. The club suggestion compares nearby clubs by simulated stopping position. It now selects a 9-iron and 122 degrees for the recorded hole; it clears safely but is expected to finish about 15 yards from the pin, which the UI states rather than promising an exact landing.
- A guide error under five yards is required for the matching-distance message. Tight water carries explicitly ask for a different club or aim. Existing stock yardages, strike power, shaping, difficulty and flight physics remain unchanged.
- Round-complete cards now have a clear numeric score, par badge, evenly sized hole cards, separate tap-in notes, shorter saved-result text and one primary replay action. Static heading focus no longer draws the blue browser outline; keyboard focus on controls remains visible.

## Validation

- Full `npm test` passed, including server replay/idempotency, controls, difficulty, geometry, scoring, other sports and Brainiac.
- New water/guide regression tests cover the exact recorded hole, near-bank clearance, next-shot state, one penalty, last crossed bank, unchanged OB and island rules, matching displayed degrees, and 27 length/tempo/contact variations clearing the creek.
- The world-course check still finishes all nine designs within three ideal shots; 81/81 slightly varied opening shots stayed dry.
- Browser replay of the old 79-degree shot showed a 125.6-yard splash, two strokes counted and the next shot at 41 yards on the fairway near the bank, rather than back at 149 yards.
- Round summary fits the 390 × 751 and 320 × 475 safe-area-adjusted phone viewports without dialog scrolling. The focused heading has no outline. Physical iPhone sensors were not tested.

These recovery and guide fixes apply to subsequent play immediately. Completed scores are not recalculated; course geometry and the December 12 world-course ranked rollout remain unchanged.

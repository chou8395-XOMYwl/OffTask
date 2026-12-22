# Arc Rush audit — December 10, 2026

## Result

Simplified discovery, unified golf presentation, and adjusted Brainiac's difficulty progression. The production build and full regression suite pass. Browser checks cover compact phone layouts and the main discovery, course-entry, shot-review, and arithmetic-answer flows.

## Discovery and golf UI

- Home presents four destinations, with one Golf destination instead of separate Touch and Motion entries. Player details, records, and scoring explanations sit in expandable sections.
- Golf opens on four course cards. Courses, Challenges, and Practice have separate tabs. Controls, forgiveness, and golfer choices are available under Change setup; existing settings and control-specific links remain supported.
- Course links focus the daily lobby on the selected event, with a visible route back to all daily events.
- Golf rounds, daily events, Motion, and the standalone practice export share forest-colored panels, gold actions, clearer score and shot-review hierarchy, and compact setup controls.
- Active games retain the upright, viewport-fitting behavior from the previous release. Hubs and expanded collections can scroll to expose their full catalogs.

## Brainiac findings and changes

| Mode | Audit result / adjustment |
| --- | --- |
| Rule Breaker | Existing generation and answer validation retained; clear category placement. |
| Codebreaker | Exhaustively checked all 1,296 codes using deduction from positional feedback: maximum six guesses, average 3.72. This proves solver feasibility, not a guaranteed human completion rate. |
| Make 24 | Every generated puzzle remains solvable. First two rounds use numbers at most nine; first three have solutions with nonnegative whole-number intermediate steps. Wrong expressions can be corrected without ending the round or resetting its deadline. |
| Pathfinder | Existing reachable-path and move-budget checks pass. First two rounds now allow 150 seconds; later rounds retain 120. |
| Memory Grid | Later, larger grids receive five seconds of preview; early grids retain four. |
| Sequence | Existing progression and validation retained. |
| Rotation | Existing matching/solvability checks retained and passed. |
| Word Scramble | Selected five-word packs progress from shorter to longer words. Long tile rows wrap on small screens. |
| Word Ladder | Selected five-word packs progress from shorter to longer words. |
| Color Clash | Existing timing, input, and scoring behavior retained. |
| Number Logic | Alternating-step generation avoids collapsing into the same repeated increment. |
| Trivia | New rounds allow 15 seconds. Existing persisted daily packs remain unchanged. |

Brainiac discovery groups all twelve games into Think, Remember, Words, and Quick. Instructions, practice, and rankings remain available through disclosures.

## Verification

- Full `npm test` suite passed, including authentication, ranked attempts, replay protection, scoring, puzzle generation, golf physics, normal-mode forgiveness, touch/motion separation, portrait framing, course cameras, and static export checks.
- New balance tests check 900 generated rounds each for arithmetic, memory, and mazes; word ordering; trivia duration; and real SQLite-backed answer handling, deadlines, answer secrecy, timeout/skip behavior, and persisted daily-pack stability.
- New exhaustive Codebreaker test checks all 1,296 possible secrets.
- Production build passed; JavaScript syntax and whitespace checks passed.
- Browser checks at 390×844 and 320×568 covered simplified discovery, golf settings and control switching, course/challenge/practice navigation, a completed golf shot with expanded analysis, and a wrong Make 24 expression corrected to a scoring answer. The 320×568 shot review and its next-shot actions fit within the viewport.
- Daily event filtering and Browse all daily events were verified through the rendered interface.

## Limits

Difficulty remains partly subjective; completion-rate telemetry and playtesting would be needed to tune human success rates. Physical iPhone motion sensors and native Safari were not available in the desktop browser; synthetic motion, rotation, and Safari-fallback regressions passed. Previously saved daily packs are intentionally immutable so today's competitors receive the same puzzles.

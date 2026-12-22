# Four nine-hole courses

Adds 36 original holes alongside the existing 48-design daily rotation. Heritage Pines, Tidal Archipelago, Orbital Links and Redstone Ruins each contain nine holes, par 35, with distinct geometry and obstacles. Course editions are fixed; weather/physics are deterministic. Space uses familiar swing physics, floating platforms and optional portals.

## Play and scoring

Both Touch and Motion support Normal, Pro and Tour. Each course/control/difficulty has its own all-time leaderboard (24 combinations). Unlimited ranked rounds; lowest completed nine-hole total per player counts, equal scores share rank. Group membership filters remain enforced. Practice never changes rankings.

Nine-hole rounds persist immutable course snapshots and resume without the daily round expiry. Shot updates are server simulated, revision checked, retry safe and owner/control scoped. Migration 0009 adds independent storage without altering existing scores.

## Mechanics and visual audit

- Doglegs, split landing lanes, forced carries, guarded greens, canyon walls, tunnels and island chains use actual collision/surface geometry.
- Planner and perspective views draw the same island footprints as the physics engine. Water/void misses retain normal penalty and trajectory-based drop behavior.
- Island carry recommendations reject a distant, safe shot on the starting island when it defeats the requested landing target. Two orbital walls were moved to preserve a playable sequential route while guarding direct shortcuts.
- Course art continues into the swing meter. Space no longer shows woodland scenery behind the golfer.
- Nine-hole result table shows all holes, par and score in one compact view. At 320 x 475 usable phone pixels, the default result dialog measured 294 x 437 with no overflow. Expanded explanatory details remain scrollable.
- Live flight HUD hides synchronously when shot review appears, protecting the next-shot action.
- Course cards expose course guides, personal best, ranked resume, practice and leaderboard. Daily events remain in a clearly labeled separate tab.

## Validation

- Full preexisting npm test suite passed, including 48-design reachability, difficulty/forgiveness, water drops, motion input paths, portraits, daily scoring, portals, mini golf, review UI and navigation.
- Final golf-nine.test.cjs: all 36 holes reached in at most four physical shots using the real simulator and guide traces; 324/324 tested opening-shot perturbations remained dry. Tests also check exact map inverse transforms, finite rendering and unchanged course data.
- golf-nine-api.test.mjs: all 24 combinations, stored snapshots, nine-hole completion, best-score selection, ties, privacy, retries and stale revisions passed.
- Latest gesture, aim-preview, unified-review and flight-HUD tests passed after visual changes.
- Browser checks: Touch ranked start/resume/shot/hole progression; Motion course selection, Tour board, island planner, inline shape/keyboard target; 390-wide and 320-wide phone frames; compact nine-hole result fixture.
- Physical iPhone motion sensors and Safari orientation behavior were not hardware-tested. Existing portrait behavior remains unchanged.

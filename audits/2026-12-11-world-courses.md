# World-inspired daily golf

Daily Links now selects one par five and two distinct par fours. Daily Par-3 selects three of four short-hole designs. Seeded yardages and pins vary daily. These are original playable adaptations of strategic ideas, not measured replicas or affiliated courses.

| Design | Inspiration | Decision |
| --- | --- | --- |
| Azalea Bend | Augusta National 13 | Safe outside shoulder versus cutting the dogleg; creek before the green |
| Cypress Coast | Pebble Beach 18 | Right lane versus ocean-side line around a fairway tree |
| Winding Burn | Carnoustie 18 | Lay up or carry the first burn; another crossing guards the approach |
| Roadside Green | St Andrews 17 | Play left or shape around the corner; bunker in front, road behind |
| Sandbelt Turn | Royal Melbourne West 6 | Outside fairway versus carrying the corner bunker |
| Island Nerve | TPC Sawgrass 17 | Carry to an island green, with a front bunker and water around it |
| Golden Creek | Augusta National 12 | Carry the diagonal creek without running through the guarded green |
| Postage Green | Royal Troon 8 | Find a smaller green surrounded by five bunkers |
| Ocean Point | Pebble Beach 7 | Control a short downhill shot with ocean long and right |

Water polygons, bunker footprints, tree collisions and the Roadside out-of-bounds strip affect actual simulation. Sand takes precedence at bunker edges, green overrides surrounding island water, and both map and perspective rendering use the same footprints. Trees remove speed on collision. Normal retains its existing contact forgiveness and generous landing areas.

Both Touch and Motion can choose draw, straight or fade in the course map. Route buttons select a landing target and suitable club; the backswing guide recalculates for target distance, aim and shape. Mint previews use that guide power. Motion's separate setup preserves selected shape and resets both target and direction when choosing Aim at pin.

## Rollout

New practice courses are available immediately through “Try world-inspired holes · practice.” Ranked generation changes at midnight America/New_York on December 12, 2026. Earlier daily geometry remains unchanged, including saved rounds and standings. Server validation allows Touch shaping only on the new generation; existing ranked replay rules remain intact.

## Verification

- Full repository regression suite passed before the final map framing and bunker-layer corrections; focused strategy, API, daily, landscape, camera and Motion/aim checks passed after their relevant changes.
- Generated 180 daily rounds / 540 holes across 90 days: deterministic selection, distinct inspirations, dry tees and pins, safe marked landing areas.
- Real simulated club traces found a route to the hole or five-foot tap-in area on all nine designs within three shots. This is an ideal-shot feasibility check, not an expected player score.
- 72 of 81 planned opening shots stayed dry with aim errors up to two degrees and backswing variation of three percent on Normal.
- Same aim and power, different shape: verified tree avoidance changes on Azalea, Cypress and Sandbelt layouts.
- Verified polygon water penalties, all bunker centers playing as sand, historical course hash, date transition, server replay, idempotency and invalid-shape rejection.
- Browser reviewed the phone course map, guarded greens, crossing water and island rendering. A Touch fade completed with 230.7 yards total and no penalty. Motion retained shape across both planning panels. Physical device sensors were not exercised in the cloud browser.

## Design references

- https://www.pebblebeach.com/golf/pebble-beach-golf-links/
- https://www.pebblebeach.com/insidepebblebeach/a-history-of-the-7th-hole-at-pebble-beach-in-photos/
- https://www.carnoustiegolflinks.com/course/championship-course/
- https://www.royalmelbourne.com.au/courses/the-west-course/
- https://www.theopen.com/st-andrews-2027/course-guide
- https://www.theopen.com/latest/postage-stamp-troon
- https://www.theplayers.com/course
- https://pgatourmedia.pgatourhq.com/static-assets/page/files/tours/2026/pgatour/masterstournament/eventMediaGuide/2026%20Media%20Guide.pdf

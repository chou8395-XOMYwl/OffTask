# Pure Strike — Swing Lab and game direction

## Review of supplied material
Reviewed HANDOFF.md, the modular Long Drive engine, the embedded mini-game engines, the V13 reference, and sampled frames from both supplied recordings, including a denser sequence of the user's first full stroke. This is visual/source review, not an instrumented capture of the original finger positions.

The user's recording communicates a simple back-and-through action, but the impact is hard to read before the camera changes. The older source makes contact on a plane crossing rather than on its visible finite face. It also combines error, path and hand angle in a derived face formula. The V13 reference compensates reach by moving the arm, which can undermine finger correspondence. The new lab uses one geometry for visible face and swept collision, a fixed-length shaft, and a short follow-through before flight.

## Design principle
A useful shot should be easy. A maximum-speed centered strike delivered on exactly the intended line should be exceptional, but possible and repeatable. Difficulty should come from observable mistakes, not randomized failure, hidden aim correction or an impossible score ceiling.

The control vocabulary is one continuous gesture: hold near the hands, rotate back, reverse, sweep through. A broad pickup area retains the initial finger offset. The grip follows the gesture; shaft lag is separate. The target stays to the right during the overhead swing. After impact, the camera cuts behind the shot and tracks forward down the fairway. The optional arc is a teaching aid, not a mandatory rail. Ordinary contact uses the whole physical face; effective energy-transfer tolerance gradually narrows with backswing depth. Short centered swings can outperform long mishits. Face and path separately determine launch and curve. Hinge and forearm rotation are deliberately simplified arcade models, not biomechanical measurements.

## Implemented playtest
- Driver / 7 iron / wedge / putter configurations on a shared 240 Hz engine.
- Finite face against ball-circle swept contact, including edges, actual whiffs and one impact per stroke.
- Fixed shaft geometry, visible wrist lag, backswing caps, monotonic downswing and reswing rejection.
- Input timestamp interpolation; limited decaying momentum after a near-impact lift; cancellation on early lift, interrupted touch or blur.
- Contact review, actual gesture replay stored locally, demonstrations through the same engine, carry/bounce/roll and an editable standalone HTML download.
- A separate Swing Lab entry in the existing arcade. Practice only: no score submissions or leaderboard claims.

## Original proposal (superseded by shipped modes below)
| Mode | Beginner success | Expert challenge |
| --- | --- | --- |
| Long Drive | Three chances on a wide fairway | Maximum speed with centered delivery; 100/60/35 yd corridors; official distance freezes at first airborne or grounded exit |
| Shot Shaper | Play a safe route with a medium swing | Shape around obstacles while controlling final proximity; five designed, solvable scenarios |
| Wedge Master | Land on a generous green | Carry vs rollout, lie, loft and check; five distinct short-game situations |
| Putting Streak | Short, nearly straight opening putts | Pace-dependent cup capture, lip-outs and increasingly complex but solvable breaks |

Keep basic club choice and aim separate from the gesture; do not add a timing button or a shot-shape selector. Demote advanced numbers to strike review. Surface one actionable explanation per result (toe contact, open face, too much pace), not a wall of metrics. A rare pure full swing is a moment worth celebrating, not a prerequisite for advancing.

## Verification and remaining work
`node golf.test.cjs` passed: controlled power progression, same-angle tempo, finite-face and fixed-shaft geometry, mirrored shape signs, comparable mirrored power/quality, center/edge/miss behavior, backswing cap, reswing rejection, cancellation, one impact, irregular traces and 30/60/120/240 Hz input. Controlled driver 45/90/120/145/175 degree results: 127/203/242/267/281 arcade yards. Sampled gesture speeds agree within 3%, total distance within 5%; these are tolerances for synthetic gestures, not claims about real hardware.

All existing arcade regression tests passed. Browser checks covered opening the lab, visible geometry, the demo/flight flow, club switching and premature-lift cancellation. Build and Worker artifact validation passed.

Not yet validated: real iPhone Safari input/coalescing, thumb occlusion, comfort of large arcs, handedness preference, repeated full physical strokes, fine draw/fade control, and empirical upper skill ceiling. All four scored golf modes, courses, slopes, obstacles, scoring and golf public leaderboards remain to be integrated after the shared swing feels right. There is intentionally no claim that the four finished games shipped with this lab. Maximum-power tuning and the difficulty curve remain provisional.

Sources: public/golf-engine.js (physics), public/golf-lab.js (input/rendering), public/golf.html and golf.css (UI), golf.test.cjs (regression). `npm run build` generates public/golf-standalone.html, with the exact CSS and JS inlined; open that file directly to play offline. The source export is editable HTML, not a minified binary.

## Flight-view revision
The follow camera is now a presentation-only module (public/golf-view.js). It projects the actual flight, ball shadow, trailing path, first landing and bounces onto an original perspective fairway. Yardage landmarks provide forward-motion cues; putting uses a lower camera. The ending card shows carry, rollout and total. No swing or flight equations changed. golf-view.test.cjs checks 12 club/shape scenarios for visible ball positions, correct landing/apex/rollout data and absence of physics mutations. Browser preview verified the follow view and completed result.

Putting presentation: the follow-up view now uses a close, raised three-quarter green composition with a stationary golfer, flag, subtle ground trace and feet rolled / distance from the 9-foot practice target. Long putts gently widen the framing. This remains a practice target, not scored cup-capture gameplay. Swing and roll physics are unchanged. Updated camera checks and browser demonstration passed.

Putting camera corrected to the reference upper-panel angle: a fixed low three-quarter perspective, larger bent golfer in foreground, world-projected grid/flag/ball, no rescaling on longer putts. Roll status replaces the stale contact prompt. Added stationary-landmark regression.

Stronger strike response: center contact retains full launch speed; graded heel/toe error reduces energy substantially, narrowing further at full backswing. Toe adds draw and heel adds fade to face-to-path delivery, strongest on driver and gentler on wedge. Putting loses pace and gains a small start-line error, without airborne curve. Feedback now separates strike curve from delivery and reports speed lost to contact. Fixed-speed square-delivery tests verify symmetric heel/toe distance loss, opposite curve, and no randomness. Controlled iron example: center approximately 147 yd versus 73 yd halfway toward either edge. Synthetic driver progression now 127/204/244/269/285 yd.

### Launch-monitor readout and club range tuning
Clubhead mph follows swipe-driven impact speed through the existing arcade speed curve; ball mph uses actual launch velocity converted from yards/sec. Smash factor is exactly ball mph / clubhead mph and falls with the same strike efficiency that reduces distance. Clean reference factors: driver 1.50, iron 1.33, wedge 1.10, putter 1.00. These are explicitly arcade estimates. Iron/wedge launch saturation is calibrated to at most 250/150 yards downrange including bounce and rollout, with no artificial stop at the limit. Driver response is unchanged. Readouts reset on a new swing or club change. Strike review includes heel/toe offset as percent of face half-width.
Validation: golf and follow-camera suites pass; added speed progression, equal-motion mishit smash, exact speed ratio, and extreme-speed range-limit checks. Browser demo verified visible speed/smash values during flight.

### Golf After Dark presentation
Night-course palette matches Arc Rush with navy panels, cyan trim, mint/lime controls, and emerald turf. Compact primary stats separate distance/contact from secondary game-speed telemetry. Putter has stroke-arc labels, its own context line and New putt action. Fixed putting camera retained; green collar, mowing stripes, pin ring, and off-path 3-foot markers replace the dense grid. High-density canvas backing (2–3x) sharpens the existing logical 360x430 scene without changing input coordinates or collision geometry. Speeds explicitly labeled GAME MPH; no change to physics or calibration in this visual pass.
Validation: golf physics and camera suites, JS syntax, artifact validation, and browser demo at a 390x780 embedded viewport. Phone-sized preview verifies compact controls and putting result card; actual device testing remains user playtest.

Swing window sizing: removed viewport-height canvas cap so all clubs use full available width at the original aspect ratio. Secondary speed/smash stats moved below play controls. Reduced header/stat spacing and side gutters; desktop width increased to 600px. Verified 390x780 browser preview and putter switching. Physics unchanged.


## Four scored modes — December 9, 2026
The current implementation supersedes the original proposal and practice-only status above. `/golf-games.html` is linked from the arcade and offers ranked rounds, unranked practice, and the original Swing Lab.

- **Long Drive:** three attempts on one 100-yard-wide fairway. Best final resting downrange distance counts only inside the fairway. Faster club delivery continuously narrows the contact tolerance; exceptional centered contact earns **Flushed**, above Pure. Mishit energy loss is gradual and deterministic. No extra driver distance cap.
- **Approach Challenge:** five 7-iron targets at 90/120/150/180/210 yards. Final proximity rings award 1000/600/300/100 points. Later targets have tighter greens and short bunkers.
- **Wedge Master:** five targets at 20/35/50/25/80 yards with fairway, rough and sand lies. Choose a 46-degree runner or 60-degree lofted shot. Hole-outs award 2500; final proximity within 1/3/6/12 feet awards 1500/1000/500/200.
- **Putting Streak:** a miss ends the run. Starts with 3–8 foot straight putts, then progresses to longer, breaking layouts up to 42 feet. Pace-sensitive cup capture and lip-outs use the actual rolling trajectory.

Aim is adjustable in half-degree increments before approach, wedge and putting strokes. Shot setup is collapsed by default to preserve the enlarged swing window. The follow view renders the actual target, terrain, flight, bounces, roll and cup result. Sand, rough and green have distinct bounce and friction responses.

Each mode has an isolated public leaderboard and local personal best. The server verifies round ownership, completion, bounded shot records and scoring, and computes points itself. Pending submissions retry after connection recovery. These are casual leaderboards, not authoritative server-replayed physics or cheat-proof competition. Practice and demonstration shots never submit scores.

Validation: the complete arcade regression suite passed. Golf engine and mode suites passed again after final refinements. Tests cover round progression, scoring boundaries, speed-dependent strike tolerance, cup capture/lip-outs, 14 makeable putting layouts and reachable scoring areas for all 10 approach/wedge scenarios using real swing traces. API tests cover ownership, isolated boards, duplicate submission and invalid scorecards. Browser checks cover menus, practice, completed rounds, local score posting/ranking, and a 390x780 mobile layout. Real iPhone touch feel remains a user playtest; cloud-browser checks do not establish native-device ergonomics.


### Long Drive contact correction
Separated the narrow Flushed/Pure rating window from the broader energy-transfer response. Speed still narrows both, but ordinary off-center contact retains useful power; heel/toe shape remains unchanged. A reproduced fast 52-degree stroke previously returned 23.3 yd and 0.27 smash. Added regression coverage for that actual gesture, gradual monotonic symmetric loss across the face, and exact ball-speed/club-speed/smash agreement. The prior test requiring a 2-unit miss to halve distance encoded the excessive penalty and has been replaced with a useful-power boundary.


Phone viewport fit: golf play uses a dynamic-viewport flex layout with safe-area padding. Canvas preserves its logical aspect ratio and existing letterbox-aware input mapping. Primary controls and score remain visible; secondary telemetry and analysis open in a modal. Shot setup overlays the court. Verified in a 390x680 browser frame including playback and stats. Golf menu keeps normal document scrolling.


Approach/wedge forgiveness: approach green radii now 32/30/28/26/24 yd, scoring rings at 20/50/80/100 percent radius. Wedge proximity thresholds now 3/8/16/30 ft, with 100 points elsewhere on enlarged greens. These two modes retain 55 percent of the speed formerly lost to off-center contact (new efficiency = .55 + .45 * old), leaving centered launch and direction unchanged. Shared server scoring and rendered target geometry use the same course data.


Arc Rush portals: root home now offers matching Basketball (6 courts), Arcade Games (5 precision games), and Golf (4 challenges) entry cards. Basketball/Arcade collection navigation uses URL hashes and preserves existing game/leaderboard elements; return from a game retains its collection. Golf selection uses the shared hub stylesheet, illustrated court cards, brand and All games navigation. Shared nickname and all physics remain intact. Browser checks cover all collection counts, basketball entry/return, and 390x780 home/golf layouts.


## Five-putt challenge and split course view
Putting Challenge supersedes Putting Streak: five fixed attempts at 6/9/12/18/24 ft, with straight opening putts and gentle later breaks. Hole-out 1500; within 1/3/6/10 ft scores 1000/600/300/100. Misses consume one attempt and never end the round early. New `golf-putt-v2` leaderboard and `putt-v2` local keys keep former streak records separate without deleting them. Server accepts only complete five-shot cards and computes proximity totals.

All clubs and modes now have a simultaneous upper course canvas and lower gesture canvas. The upper panel renders actual target positions, fairway limits, sand, scoring rings, putting break direction, ball trajectory and an articulated golfer driven by the swing state. Lower gesture coordinates retain the same world-space mechanic, reframed into a square. After impact the lower panel retains the prior follow camera, while the overview remains above. Both fit within the dynamic phone viewport.

Validation: revised scoring boundaries, five-shot completion and server rankings pass; all five putting layouts remain makeable; existing swing/camera tests pass. Added finite-geometry and no-mutation checks for the course renderer across all layouts. Browser verified 390x740 split view, gesture input, a missed putt progressing to attempt two, and practice playback. Native iPhone feel remains a user playtest.


Separate swing touch pad: gesture events now originate on a dedicated 96px pad below the golfer, with the same normalized radius/angle input and offset handling. Course and golfer canvases are unobstructed. A persistent clubface strip shows heel/center/toe position approaching impact and freezes the measured impact offset for review. Tests replay normalized gestures through phone-sized pad mappings for every club and verify identical velocity/contact. Browser verified pad input and phone fit.

## Direct arc gesture (reference recording update)
All golf modes now use the same front-facing golfer gesture: hold the ball, trace up the left arc, reverse through address and finish right. The clubhead follows the finger directly. Backswing length and downswing velocity affect power; radial return error affects heel/toe contact. Rhythm and backswing percentage are feedback, not hidden random penalties. The upper course preview and existing round scoring/leaderboards remain intact. Old pad gesture recordings use a separate storage key and are not replayed as new gestures.

Validation: deterministic gesture checks cover four clubs, power response, heel/toe symmetry, whiffs, premature releases, sample rates and letterboxed phone input. Approach/wedge target searches use the new gesture. Browser checked at 390 by 740 CSS pixels, including demo contact into ball flight; physical iPhone touch feel still needs user playtesting.

## Long Drive balance adjustment
Widened speed-dependent award tolerance modestly and softened ordinary off-center energy loss. Flushed remains rare and speed still narrows the window. Long Drive alone launches at 18 degrees (previously 15), with fairway bounce 0.20, horizontal retention 0.67, and rolling deceleration 5. Other golf modes retain their existing flight/ground parameters. Representative centered 1200-unit swing: 163.1 carry + 94.3 rollout becomes 186.3 + 59.1 yards; moderate heel/toe strikes retain more speed. Existing leaderboard records remain.

## Target backswing guide
Approach, wedge and putting show a cyan cross-line on the swing arc with a recommended angle. Recommendations simulate centered contact and final resting distance with the actual lie, loft, terrain, bounce and roll physics, at a reference downswing tempo. The guide recomputes per target and wedge loft, and labels smooth versus quick downswing. It does not alter input or force the shot to the target. Practice Watch swing demonstrates the recommended stroke. All 15 targets and both wedge lofts are checked; the 46-degree bunker shot has a roughly 2-yard approximation because bunker contact creates a discontinuity. Aim/break still require player judgement. Phone layout checked at 390 by 740.

## Approach/wedge guide forgiveness
Target modes now apply a deterministic length-led distance assist at impact. The guide's simulated reference head speed is scaled by actual backswing length; tempo contributes a bounded 0.99–1.03 multiplier. Contact energy retention has an 82% floor and heel/toe curvature is reduced 35%, while short backswings, aiming and contact still change outcomes. Raw swipe-derived club speed is retained internally; displayed arcade speed/smash describe assisted launch power and the analysis explains this. Wedge sand impact retains 50% horizontal speed (previously 25%) to soften abrupt bunker losses; sand still slows rolling. Recommendations recalculate with the changed physics. Long Drive and Putting are unchanged.
Regression checks: all approach/wedge targets, both wedge lofts, centered and +/-3 face-offset strikes, and 1x/2x/3x reference downswing durations finish within 15% of target depth; shorter backswings still reduce power. Full scoring, guide, gesture, and reachability checks pass.

## Immersive golf layout
The phone viewport is now a compact 116px HUD plus edge-to-edge course and swing views (35/65 split). Removed the bordered play card, outer padding and permanent action rows. Menu holds sound, leaderboard, shot setup, practice demonstration and detailed stats; clubface detail lives in stats. The next-shot button appears over the bottom of the scene only after a shot. Canvas backing sizes follow the actual display size; swing rendering and pointer input share the same uniform fit transform. Course rendering fills its panel. Desktop landscape uses side-by-side scenes. Browser checked at 390x740: game menu, demonstration, contact, flight, final distance and retry all work without scrolling. Browser chrome remains controlled by the phone browser.

## Golf artwork and visual hierarchy refinement
Rebuilt the swing scene at 360x430 with a wide 280px-diameter guide, articulated golfer in a shaded polo/cap, visible address ball, perspective turf and layered trees. Input converts the new display geometry back into the original radius-100 simulation coordinates, so physics tuning stays intact. The course has warm cloud layers, distant hills, receding tree rows and a larger golfer. A single rounded prompt replaces the scattered instructions. Readouts moved into stats; the main HUD shows shot count, target distance and score. Results reserve a separate 58px action area so Next shot cannot cover carry/roll/total. Browser checked phone-sized address, menu, demonstration, flight and results. Geometry mapping, gesture, guide and camera checks pass.

## Automatic post-shot statistics
After the ball settles, the swing pane becomes a shot summary while the course remains visible. It shows contact rating, off-center percentage and heel/toe marker, contact speed loss, direction, carry/roll/total (or putting distance and feet to pin), game club/ball speeds, smash, backswing and rhythm. Assisted speeds are identified. Misses show a no-contact explanation rather than stale stats. Next shot restores the swing view. Browser verified automatic summary and retry at 390x740; summary unit cases cover center, heel, toe, putts, holes and misses. No new physics or invented spin statistics.

## Reference shot sequence and capped backswing
Rewatched contact-to-result frames: strike verdict now appears over the swing trace for 1.1 seconds, followed by a full-play-area ball-follow view. At rest, the summary overlays that final view as a bottom sheet, with the recorded gold/green swing path, a measured backswing/downswing time bar, contact marker, eight flight metrics (including actual apex and launch loft), and a full-width next-shot action. Spin/attack values are not invented. Backswing angles above each club limit now clamp without cancelling, in both the direct gesture and legacy engine. Tests deliberately overshoot and hold beyond every club cap, then return to strike successfully. Phone browser checked impact banner, full-view flight, and result overlay.

## Small forgiveness reduction and clear round ending
Golf-only tuning: Long Drive contact power width 8→7.8, energy floor .44→.43 and a slightly narrower award tolerance; putter strike tolerance 7→6.8. Approach/wedge assisted contact floor .82→.80, gear-curve multiplier .65→.68, tempo range .99–1.03→.985–1.035. Centered reference power and guide targets stay the same. All guide, overswing, scoring and summary tests pass; the moderate Long Drive contact bound updates to >84% speed retention for the requested adjustment.
At round completion, a prominent final-score label appears above side-by-side Play again and Golf games actions. Controls hide again when restarting. Browser exercised all three practice attempts into completion and verified Play again opens a fresh round setup. No public test scores submitted.

## Individual shot record leaderboards
Long Drive adds clubhead speed, smash factor, and purest strike; Approach and Wedge add purest strike. Each category keeps each player's best individual contact from a completed ranked round, independently of the distance/points board. Practice and missed swings do not qualify. Purity ranks absolute clubface offset, shown as off-center percentage (lower is better), stored at 0.0001% precision; speed uses 0.001 mph and smash 0.0001. Shot telemetry follows the settled flight into the scorecard and is bounded/consistency-checked by the server. Metric records and round results save atomically with existing ownership/replay safeguards. Legacy cards without telemetry still post main scores, but new metric boards start with new shots. Existing player identity and database tables are reused. Integration checks cover cross-player ordering, separate best shots, retries, inferior-record preservation, mode isolation and invalid telemetry. Browser checked category selection and purity guidance.

## Shared neon radio and game audio
Replaced effect-only audio and the separate golf oscillator with one gesture-unlocked Web Audio mixer across the hub, basketball, arcade and golf. Original tracks Neon Motorway (112 BPM), Velvet Circuit (102), and Afterimage (118) each run 144 bars (4:53–5:39), about 15:40 per rotation. Nine chapters develop pads, bass, swing hats, snare fills, arpeggios, hooks, breakdowns and an outro; subsequent rotations shift melodic variations. No external soundtrack samples. Music transport checkpoints across page navigation and suspends in background. Audio controls have independent saved music/effect switches and volume, current track, next-track and retry unlock. Shared cues include basketball rim/backboard/net, cup resonance, net spring, bag impacts, club strike, putter click, hole and results. Nodes disconnect after completion and collision cues are rate limited. Tests cover 15 cues, full track rotation, persistence and suspend/resume; browser confirms running context status, track skip, independent music toggle and golf integration. Physical iPhone audio output still requires user listening feedback.

## iPhone audio startup follow-up
Request Audio Session playback where supported before creating/resuming Web Audio. Retry unlock on touchend/click as well as pointerdown; restart the scheduler after a context state change. Explicit Start music & test sound restores both channels to audible levels and plays a confirmation chime after resume. The intro now includes a lead immediately and drums from bar two. Tests cover playback-session selection, interrupted-state resume and recovery from both saved channels muted/zero volume. Physical iPhone speaker output remains unverified.

## Continuous audio between pages
The outer page now owns a persistent audio mixer and loads game pages in a full-viewport same-origin frame. Frame sound modules proxy the exact parent mixer and forward trusted taps; they never create, suspend or checkpoint a separate audio context during game navigation. The outer page handles background suspension only. Public URLs and titles reflect the active game, and browser Back works across frame navigation. Raw-frame routing prevents nested shells; internal links and programmatic golf returns preserve the frame flag. Verified hub-to-golf-to-hub navigation, shared audio dialog and browser Back. Routing tests cover direct game/leaderboard links, raw frame requests and mixer identity; leaderboard regression tests pass.

## Consistent secondary controls
Added shared ui-controls.css to arcade, golf, the golf portal and persistent player shell, plus inlined export support. All games, Refresh rankings, Restart, golf practice/download/return links, ball collection and audio utilities use matching dark filled buttons, borders, rounded corners, system typography and focus states. Primary game actions keep their accent colors. Collection headings wrap safely; mobile headers hide the nonessential tagline to keep the logo and Audio clear. Browser checked arcade appearance, refresh rankings and return navigation. Build validation passes; gameplay code unchanged.

## Reference-led post-shot scenery enhancement
Reviewed the user's 45.7-second recording, including sequential impact-to-flight, landing and putting frames. Enhanced only golf-view.js: original warm sunset/parkland backdrop, layered hills/clouds, varied shaded deciduous and conifer trees, flower beds in projected world coordinates, brighter mown fairways/greens and pink flags. White recorded-position trail and compact flight state chip leave more scenery visible. Live ribbon reports actual current ball speed, distance, peak height, and target distance/roll; no invented spin. Putting uses the same scenery with a clear green, golfer, cup and rolled/remaining distance. Swing, physics, camera projection, scoring and result review remain unchanged. Browser viewed approach flight and putting roll; rendering tests cover every mode through flight/landing/roll/rest with finite drawing coordinates and no mutation of flight state.

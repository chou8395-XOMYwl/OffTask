# OffTask

A browser arcade with 51 party games, phone controllers, shared TV play and remote rooms. For gameplay work, start with [the Party review guide](REVIEW.md). It maps the Spotlight Ten games to their source files and explains how to test phone input, cameras and multiplayer.

## Run locally

Use Node.js 24. Run `npm run dev` in this directory and open [OffTask Party](http://localhost:5173/party.html). The development server creates a local SQLite database. Guest play works without a production account. See [the review guide](REVIEW.md) for the test commands.

This repository uses local placeholders for hosting and Firebase. To enable Google account linking on your own deployment, supply your own Firebase web settings in `public/account.js` and the matching key, audience and issuer in `worker/server.mjs`. The hosted game's database and deployment settings are excluded.

## Arcade notes

### Arc Rush

Rapid-fire basketball with freely dragged balls, gesture power and spin, rim and backboard collisions/rebounds, synthesized cyberpunk effects, and a shared all-time leaderboard.

Player nicknames are public. Each browser gets a random anonymous identity in an HttpOnly cookie; a different browser is a different player. Completed online rounds automatically update that player's best score in D1. Failed uploads are queued locally for retry. Offline-only rounds retain a local best. Rankings paginate through every player; no seeded/fake scores.

Scores have server-side round ownership, time, replay and plausibility checks. This casual leaderboard does not claim cheat-proof client gameplay.

Source: public/ (game), worker/server.mjs (API), drizzle/ (schema). Build: node scripts/build.mjs. Hosting requires D1 binding DB.

Validation: node physics.test.cjs; node rapid-fire.test.cjs; node rim.test.cjs; node backboard.test.cjs; node leaderboard.test.mjs; node sound.test.cjs; node scripts/validate-artifact.mjs.

Backboards share their rendered and collision geometry. Front and rear impacts reflect and damp velocity; the 2- and 4-point board target squares provide a forgiving bank sweet spot. All free-flight screen-lane behavior remains unchanged.

The court hub offers Neon Classic, Moving Targets, Firewall (three timed barriers), Bank District (side-wall contact required before a basket), and Deep Space. All courts share free drag, release position, bottom reload at the last flick x, spin, rapid fire, backboards, rim contacts, and sounds. Twelve cosmetic skins persist locally. Bank District uses unassisted shot depth to preserve the wall reflection angles.

Each court has its own shared leaderboard. Migration 0001 preserves original players and scores through a Classic view and adds separate court scores and round ownership. Client-supplied court IDs cannot redirect an existing round's score.

Run npm test, npm run build, and node scripts/validate-artifact.mjs. npm run dev serves the game and API using local SQLite (isolated from production).

Five Alive adds five separated 2/3/4/5/7-point targets and its own leaderboard. All 7-point rims are 8% smaller across every layout and Classic stage. Existing scores remain intact.

Cup Toss, Net Bounce, and Disc Golf each use an 11-shot untimed round with an isolated leaderboard. Cup racks refill after six sinks, the net must be contacted before scoring, and disc flight has gesture-controlled lateral curvature with a tree obstacle. The round completes only after all eleven throws resolve. These precision modes use fixed target scores, without basketball streak/decay bonuses.

Precision games: Cup Toss, Net Bounce, Disc Golf, and Skee-Ball each start with 11 shots. All target rims use contact normals and restitution for physical rebounds. Skee-Ball rolls onto a launch ramp and supports rail banks. Cup racks refill only after all six are cleared and airborne balls settle; bonuses are +10, +9, down to zero, added to unused balls. Each game has a separate public leaderboard.

Physics audit: Unified world-to-screen projection is shared with gesture aiming. Straight releases keep their screen lane; diagonal lead is bounded and swipe length chiefly controls range. Each target is tested with nine small length/speed variations (153 total), including direct, unobstructed 9-point Disc Golf shots. Disc chains catch at their visible height; the tree is at the sideline. Net launch is steady and the net is stationary; Skee-Ball ramp applies the same aiming rule. Shadows, distance labels, and directional miss feedback expose depth. Cup bonuses and public score identities remain unchanged.

Pong update: Ten cups arranged 1–2–3–4; rack bonuses now require ten makes per rack on both client and server. Table contacts reflect velocity with restitution and can score on later descent. Diagonal lead increased, including lateral travel before net/ramp contact. Caught discs animate into baskets, persist and stack through the round, and reset on restart. Tests include all 42 left/right diagonal target routes and a real gesture that table-bounces into a cup.

Video-driven control revision: Gesture velocity uses basketball's recent moving samples, release-pause handling, power and dx/up direction. Perspective compensation preserves a straight off-center lane; net bounce changes speed but preserves horizontal heading, without a destination target. Held objects follow the pointer and next balls reload below the exact release. HUD reports actual depth plus first ground landing and final depth. Misses bounce, roll/slide with friction and fade after settling or exiting. Skee-Ball has a shared quadratic ramp profile for physics and drawing, visible lip/rails, a physical slope-derived launch and rolling ball seams. Regression checks include 63 scored directions and continuous screen-direction tests across the net.

Roll-in scoring: Net Bounce and Skee-Ball use swept open scoring pockets from floor height to the rim, accepting rolling balls and rising/descending rebounds. Flyovers and side misses do not score; Net Bounce still requires net contact. Horizontal impact damping applies once per bounce rather than every grounded step, preserving roll momentum. All eight pockets have roll/rebound regression coverage.

Net Bounce balance: 3pt pocket moved to 9m, nearer the central lane and enlarged; 6pt at 11m and 9pt at 14m. Wider depth forgiveness for 3pt preserves horizontal shot direction. Skee-Ball target labels now sit outside rails with transparent backgrounds; ramp text is transparent too.

Cornhole: 11 bags, 1 point for each bag resting on the board and 3 per hole-in. Every three hole-ins adds one bag, including on the final throw. Sloped-board impact damping, friction, persistent resting bags and bag collisions support slide-ins, knock-ins and knock-offs; board points are recalculated after displacement. Cornhole has an isolated public leaderboard with server-side bonus/score validation. Regression tests cover real gestures, static friction, final-shot bonuses, finite perfect rounds and bag collisions.

## Google accounts

A Firebase project (placeholder `demo-offtask`) handles Google sign-in through the official Firebase Web SDK. The existing Sites/D1 backend retains all game scores. The server sends each bearer ID token to Firebase's account-lookup endpoint for verification and checks the expected project, issuer, provider and expiry; it never accepts a browser-supplied UID. No service-account secret is required.

`0002_google_accounts` adds unique case-insensitive usernames and a unique Firebase UID-to-player mapping. First account creation adopts the current unlinked guest player, preserving all existing court and golf records. Later devices resolve the same account. A linked player's former guest cookie cannot access that account. Guests on other devices remain separate records; their scores are not silently merged. Google sign-in and a claimed username are required before play, including practice and direct game links. Signing out locks the game; legacy guest cookies can only be used to adopt old scores during initial account creation. The server rejects guest round creation and score submissions. Public APIs never return email addresses.

Firebase Authentication must enable Google and authorize the exact live game hostname. Use the landing-page Google button, then choose a username. Real OAuth completion requires a user's Google account; automated backend tests mock only the Google verification response, and reject invalid/wrong-project tokens, duplicate usernames, cross-origin writes and guest-cookie account access.


## Daily Golf and friend clubhouses

Open **Golf → Daily Golf · Friends Clubhouse**. Daily Links and Daily After Dark each contain three holes, with a shared deterministic layout that changes at midnight America/New_York (DST aware). Google sign-in and the existing username are required. Ten clubs preserve the existing GolfGesture input/contact model, with club-specific launch and course terrain physics. Map taps set aim; the slider fine-tunes it. Water/out-of-bounds add one stroke and replay from the previous position. Holes are picked up when the stroke count reaches 12 (a penalty on the last shot can make 13).

The first round per player/date/mode is ranked. Later rounds are practice. Ranked shots are simulated on the server, saved with optimistic revisions, and retried with an idempotency key. Unfinished rounds remain resumable for 48 hours after starting, including after midnight. Lower totals rank first; ties share a place. Past days are available from the leaderboard date picker.

Groups use random invite links. Members can see the group board; owners can replace invitations without removing members. Names displayed are the existing Google-linked arcade usernames. Scores remain on the public board as well as every group the player belongs to. D1 migration `0003_daily_golf.sql` adds isolated daily/group tables without altering previous scores.

`daily-core.js` is shared by browser and Worker. Course generation is versioned (`VERSION=1`); preserve old generation/simulation versions before changing ranked rules after launch. Server simulation rejects forged totals, but does not claim to prevent clients synthesizing optimal input traces.

Local-only QA pages `/qa-phone.html` and `/qa-daily.html` use fixture accounts in the preview database. Their handlers and synthetic swing control are confined to `scripts/`, never bundled in production. The production API ignores preview identity headers. Automated coverage includes reset/DST, 48 generated playable holes, collisions, cup capture, full authenticated course completion, retry/concurrency, group privacy and public/group ranking.


### Daily mechanics audit (v63)

Daily input now keeps the original 1.1-second follow-through window after impact. The live face continues tracking the same captured finger until release; only then does the course transition to ball flight. Iron and wedge power uses the original target-game assisted strike response, while woods and putts retain swipe-speed sensitivity. Guide recommendations search the actual course physics at quarter-degree resolution around the best stroke. Reference carry labels are within six yards of centered full reference strokes on flat fairway; putter reference is green roll. These are arcade yardages, not launch-monitor predictions.

Bounce/roll is tracked separately from carry, putts report feet and zero carry, and launch speed/smash include club/lie modifiers. Existing round positions and scores are retained; subsequent shots use the corrected physics. Daily generation remains version 1 so this mechanics correction does not replace today's layouts. `daily-mechanics.test.cjs` checks the actual UI animation loop, follow-through, one submission per shot, early release, club calibration, tempo assistance, speed identity, and guide accuracy.

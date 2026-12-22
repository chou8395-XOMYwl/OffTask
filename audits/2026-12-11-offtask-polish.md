# OffTask game polish and world-course audit

## Shipped behavior

- Ten original world-inspired hole designs. Added Dogwood Reach, inspired by Augusta National's 11th: a long par four with a pond left of the green, a bunker beyond/right, trees guarding the tee shortcut, a wide fairway landing zone and a dry right apron.
- Creekside Corner is the ordered Dogwood Reach / Golden Creek / Azalea Bend sequence (11 / 12 / 13 inspired, par 4 / 3 / 5). Practice is immediately available through a clear featured link on the golf hub and a dedicated event card.
- Starting December 12, 2026, every Saturday's Daily Links uses that three-hole sequence. Other days mix a par five with two distinct par fours. Daily Par-3 keeps its own three-hole rotation. Daily seeded tee lengths, pin positions and slopes vary; all players share the same ranked layout for a date.
- Ranked layouts through December 11 remain byte-for-byte unchanged. Course schema version is 4 for the new rotation; existing physical strategic geometry remains strategy 3.
- Ranked world-course cards show a collapsed hole-by-hole preview: inspiration, par, yardage and the actual tactical choice. The hub names today's holes once its catalog loads. The featured event is explicitly labeled practice.
- Replay retains the featured sequence. New rounds clear shot-guide and trajectory caches, avoiding stale predictions when switching between standard Links and the featured practice round.
- Lobby scoring explanations collapse behind a disclosure; new feature cards use the established forest/cream palette and readable decision labels.
- Fixed a regression from the recent driver difficulty correction: Risk & Reward now applies its island forgiveness after difficulty, so Pro/Tour no longer overwrite the intended assistance. Normal and centered reference power remain unchanged.
- Updated the daily frame-loop test harness to include the inline planner renderer; actual follow-through and shot submission assertions remain intact.

## Validation

- Full `npm test` suite passed (exit 0): basketball, arcade, Brainiac, Touch/Motion golf, all difficulties, daily API replay, shared rankings and account behavior.
- World-course geometry/physics sweep: 180 deterministic daily rounds, 540 holes, all ten designs; dry tees, cups and marked routes; visible hazards match physical surfaces; map coordinates round-trip exactly; shape changes tree collisions. All ten designs completed within three simulated well-planned shots (excluding automatic tap-in stroke); 90/90 small opening-shot variations stayed dry on Normal. This is a feasibility check, not a human difficulty guarantee.
- Featured-course schedule: 365 dates, 53 Saturdays and 312 mixed days; ordered sequence and par verified; independent Par-3 rotation; actual pond penalty and near-bank dry drop verified.
- Risk forgiveness: difficulty ordering, contact/tempo assistance, unchanged centered power, 67/135 varied island shots score; misses into water remain zero. Long Drive separately retains smooth symmetric contact loss and honest Clean/Mishit labels.
- Brainiac balance: 900 arithmetic/memory/maze rounds and immutable daily packs; all 1,296 Codebreaker secrets solvable within six guesses by the test solver.
- Browser QA at 390×844 Touch and 320×568 Motion with simulated safe areas: featured entry opens, course title and controls read correctly, planning targets update distance, range estimate and shape, no horizontal or vertical gameplay overflow. Small Motion content measures 320×475 with 320×475 scroll bounds. Browser is not physical iPhone sensor validation.

## Inspiration reference

The Masters' own description of its 11th identifies the pond left of the green and the strategically placed right-center bunker:
https://shop.masters.com/details.aspx?cat=24&pn=MSTRI093

These are original game adaptations of strategic ideas, not surveyed replicas or affiliated courses. Existing inspiration sources for the other nine holes are recorded in 2026-12-11-world-courses.md.

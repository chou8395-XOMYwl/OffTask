# Club range guidance

Plan shot now shows estimated clean full-swing carry and total distance (roll for putters), with a dotted carry arc and feedback when a target is beyond the selected club’s estimated range. Uses the real shot simulator on level open turf, incorporating the current club, lie, difficulty and shot shape. Actual course hazards, slope and swing execution can change the result; no physics, scoring or saved state changes.

Validation:
- All ten clubs, three difficulties and draw/straight/fade combinations produce finite distances. Rough and sand reduce airborne carry; putting remains straight.
- Existing aim/planner regression checks passed.
- Browser: changed clubs and shot shape; beyond-range feedback switched to within-range for a 232-yard target with driver.
- Checked 390px phone and 320 × 568 safe-area phone layouts. Small layout remains 475px tall with no horizontal or vertical game overflow; range guide uses a compact two-line display to retain map space.

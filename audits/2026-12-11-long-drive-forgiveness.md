# Long Drive Tour contact correction

Reproduced an inconsistent contact label and excessive stacked penalty in Pro/Tour. At a fixed 2200-unit impact speed, Tour called both a 351-yard near-center drive (2% speed loss) and a 3-yard larger miss (94% speed loss) “Mishit.” The precision-award window was being used to rate ordinary contact, while a second exponential penalty erased Long Drive’s forgiving energy floor.

Long Drive now narrows its existing smooth contact response to 75%/50% width for Pro/Tour, retaining its 43% minimum contact energy transfer. Pure/Flushed use the narrow award window; Clean/Off-center/Mishit reflect actual energy transfer. Dispersion still tightens with difficulty. Normal, centered power, course physics and score storage are unchanged. Very slow swings and true whiffs can still finish short.

Regression coverage sweeps six speeds, three difficulties and 129 face offsets, checking gradual symmetric loss, truthful labels, centered power, difficulty ordering and speed/smash telemetry. A controlled fast Tour example now reads 409 yd Clean versus 132 yd Mishit. Existing difficulty, actual Touch/Motion impact, daily golf and Long Drive mode tests passed.

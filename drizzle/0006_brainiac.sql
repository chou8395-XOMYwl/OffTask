CREATE TABLE brain_runs (
 id TEXT PRIMARY KEY NOT NULL,
 player_id TEXT NOT NULL REFERENCES players(id),
 day TEXT NOT NULL,
 mode TEXT NOT NULL,
 ranked INTEGER NOT NULL DEFAULT 1 CHECK(ranked IN (0,1)),
 seed TEXT NOT NULL,
 state TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 started_at INTEGER NOT NULL,
 completed_at INTEGER,
 total INTEGER NOT NULL DEFAULT 0,
 last_event TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX brain_daily_attempt ON brain_runs(player_id,day,mode) WHERE ranked=1;
--> statement-breakpoint
CREATE INDEX brain_ranking ON brain_runs(day,mode,ranked,total DESC,completed_at);

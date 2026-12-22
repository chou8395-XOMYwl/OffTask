CREATE TABLE championship_runs (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL REFERENCES players(id), course_id TEXT NOT NULL, controls TEXT NOT NULL CHECK(controls IN ('touch','motion')), difficulty TEXT NOT NULL CHECK(difficulty IN ('normal','pro','tour')), edition INTEGER NOT NULL DEFAULT 1, course TEXT NOT NULL, state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, completed_at INTEGER, total INTEGER NOT NULL DEFAULT 0, last_event TEXT, last_result TEXT);
--> statement-breakpoint
CREATE INDEX championship_player ON championship_runs(player_id,controls,difficulty,course_id,completed_at,started_at DESC);
--> statement-breakpoint
CREATE INDEX championship_board ON championship_runs(course_id,edition,controls,difficulty,completed_at,total,player_id);

CREATE TABLE daily_runs_difficulty (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL REFERENCES players(id), day TEXT NOT NULL, mode TEXT NOT NULL, difficulty TEXT NOT NULL DEFAULT 'normal' CHECK(difficulty IN ('normal','pro','tour')), state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, completed_at INTEGER, total INTEGER NOT NULL DEFAULT 0, last_event TEXT, last_result TEXT, UNIQUE(player_id,day,mode,difficulty));
--> statement-breakpoint
INSERT INTO daily_runs_difficulty(id,player_id,day,mode,state,revision,started_at,completed_at,total,last_event,last_result) SELECT id,player_id,day,mode,state,revision,started_at,completed_at,total,last_event,last_result FROM daily_runs;
--> statement-breakpoint
DROP TABLE daily_runs;
--> statement-breakpoint
ALTER TABLE daily_runs_difficulty RENAME TO daily_runs;
--> statement-breakpoint
CREATE INDEX daily_ranking ON daily_runs(day,mode,difficulty,total,completed_at);
--> statement-breakpoint
ALTER TABLE risk_runs ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'normal' CHECK(difficulty IN ('normal','pro','tour'));
--> statement-breakpoint
CREATE INDEX risk_difficulty_ranking ON risk_runs(difficulty,completed_at,total,player_id);

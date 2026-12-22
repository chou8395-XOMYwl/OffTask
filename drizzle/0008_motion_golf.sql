CREATE TABLE motion_daily_runs (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL REFERENCES players(id), day TEXT NOT NULL, mode TEXT NOT NULL, difficulty TEXT NOT NULL DEFAULT 'normal' CHECK(difficulty IN ('normal','pro','tour')), state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, completed_at INTEGER, total INTEGER NOT NULL DEFAULT 0, last_event TEXT, last_result TEXT, UNIQUE(player_id,day,mode,difficulty));
--> statement-breakpoint
CREATE INDEX motion_daily_ranking ON motion_daily_runs(day,mode,difficulty,total,completed_at);
--> statement-breakpoint
CREATE TABLE motion_risk_runs (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL REFERENCES players(id), day TEXT NOT NULL, mode TEXT NOT NULL DEFAULT 'risk', difficulty TEXT NOT NULL DEFAULT 'normal' CHECK(difficulty IN ('normal','pro','tour')), state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, completed_at INTEGER, total INTEGER NOT NULL DEFAULT 0, last_event TEXT, last_result TEXT);
--> statement-breakpoint
CREATE INDEX motion_risk_player ON motion_risk_runs(player_id,started_at DESC);
--> statement-breakpoint
CREATE INDEX motion_risk_ranking ON motion_risk_runs(difficulty,completed_at,total,player_id);

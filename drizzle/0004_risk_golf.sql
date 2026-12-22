CREATE TABLE risk_runs (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL REFERENCES players(id), day TEXT NOT NULL, mode TEXT NOT NULL DEFAULT 'risk', state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, completed_at INTEGER, total INTEGER NOT NULL DEFAULT 0, last_event TEXT, last_result TEXT);
--> statement-breakpoint
CREATE INDEX risk_runs_player ON risk_runs(player_id,started_at DESC);
--> statement-breakpoint
CREATE INDEX risk_runs_ranking ON risk_runs(completed_at,total DESC,player_id);

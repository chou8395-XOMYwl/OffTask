CREATE TABLE daily_runs (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL REFERENCES players(id), day TEXT NOT NULL, mode TEXT NOT NULL, state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, completed_at INTEGER, total INTEGER NOT NULL DEFAULT 0, last_event TEXT, last_result TEXT, UNIQUE(player_id,day,mode));
--> statement-breakpoint
CREATE INDEX daily_ranking ON daily_runs(day,mode,total,completed_at);
--> statement-breakpoint
CREATE TABLE golf_groups (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, owner TEXT NOT NULL REFERENCES players(id), invite TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE golf_members (group_id TEXT NOT NULL REFERENCES golf_groups(id), player_id TEXT NOT NULL REFERENCES players(id), joined_at INTEGER NOT NULL, PRIMARY KEY(group_id,player_id));

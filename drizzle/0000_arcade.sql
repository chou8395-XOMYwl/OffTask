CREATE TABLE players (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, best INTEGER NOT NULL DEFAULT 0, rounds INTEGER NOT NULL DEFAULT 0, achieved_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX players_ranking ON players(best DESC, achieved_at ASC, id ASC);
--> statement-breakpoint
CREATE TABLE rounds (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL REFERENCES players(id), started_at INTEGER NOT NULL, finished_at INTEGER, score INTEGER);
--> statement-breakpoint
CREATE INDEX rounds_player ON rounds(player_id,started_at DESC);

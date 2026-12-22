ALTER TABLE rounds ADD COLUMN court_id TEXT NOT NULL DEFAULT 'classic';
--> statement-breakpoint
CREATE TABLE court_scores (player_id TEXT NOT NULL REFERENCES players(id), court_id TEXT NOT NULL, best INTEGER NOT NULL DEFAULT 0, rounds INTEGER NOT NULL DEFAULT 0, achieved_at INTEGER NOT NULL, PRIMARY KEY(player_id,court_id));
--> statement-breakpoint
CREATE INDEX court_scores_ranking ON court_scores(court_id,best DESC,achieved_at ASC,player_id ASC);
--> statement-breakpoint
CREATE VIEW all_court_scores AS SELECT id AS player_id,'classic' AS court_id,best,rounds,achieved_at FROM players WHERE rounds > 0 UNION ALL SELECT player_id,court_id,best,rounds,achieved_at FROM court_scores WHERE rounds > 0;

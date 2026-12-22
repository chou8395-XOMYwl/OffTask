CREATE TABLE IF NOT EXISTS party_rooms (code TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS party_expiry ON party_rooms(expires);

CREATE TABLE IF NOT EXISTS party_voice_members (
  room TEXT NOT NULL,
  seat TEXT NOT NULL,
  peer TEXT NOT NULL,
  ticket TEXT NOT NULL,
  muted INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  PRIMARY KEY (room,seat),
  UNIQUE (room,peer)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS party_voice_expiry ON party_voice_members(expires);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS party_voice_mail (
  mid INTEGER PRIMARY KEY AUTOINCREMENT,
  sender TEXT NOT NULL,
  recipient TEXT NOT NULL,
  seq INTEGER NOT NULL,
  payload TEXT NOT NULL,
  expires INTEGER NOT NULL,
  UNIQUE (sender,seq)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS party_voice_delivery ON party_voice_mail(recipient,mid);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS party_mail_expiry ON party_voice_mail(expires);

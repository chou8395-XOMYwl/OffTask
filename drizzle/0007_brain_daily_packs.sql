CREATE TABLE brain_daily_packs (
 day TEXT NOT NULL,
 mode TEXT NOT NULL,
 puzzles TEXT NOT NULL,
 content_ids TEXT NOT NULL,
 PRIMARY KEY(day,mode)
);

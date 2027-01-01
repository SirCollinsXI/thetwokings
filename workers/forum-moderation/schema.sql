-- Install only in the forum database after review. No alteration of existing posts.
CREATE TABLE IF NOT EXISTS forum_review_choices (
  post_id TEXT PRIMARY KEY NOT NULL REFERENCES forum_posts(public_id) ON DELETE CASCADE,
  version TEXT NOT NULL CHECK(version IN ('shadow-v1','auto-v1')),
  chosen_at INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE TABLE IF NOT EXISTS forum_review_hints (
  post_id TEXT PRIMARY KEY NOT NULL REFERENCES forum_review_choices(post_id) ON DELETE CASCADE,
  version TEXT NOT NULL CHECK(version IN ('shadow-v1','auto-v1')),
  policy TEXT NOT NULL,
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  checked_at INTEGER NOT NULL DEFAULT(unixepoch()),
  verdict TEXT NOT NULL CHECK(verdict IN ('started','manual','safe','review','hold','failed')),
  reason TEXT NOT NULL,
  eligible INTEGER NOT NULL DEFAULT 0 CHECK(eligible IN (0,1)),
  automatic INTEGER NOT NULL DEFAULT 0 CHECK(automatic IN (0,1))
);
CREATE INDEX IF NOT EXISTS forum_hint_time ON forum_review_hints(checked_at);

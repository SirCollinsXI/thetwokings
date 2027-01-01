CREATE TABLE IF NOT EXISTS forum_login (
  id INTEGER PRIMARY KEY CHECK(id=1),
  mode TEXT NOT NULL CHECK(mode IN ('device','pilot','mail')),
  recipient TEXT CHECK(recipient IS NULL OR length(recipient)=64)
);
INSERT OR IGNORE INTO forum_login(id,mode) VALUES(1,'device');
CREATE TABLE IF NOT EXISTS forum_login_requests (
  nonce TEXT PRIMARY KEY NOT NULL CHECK(length(nonce)=64),
  recipient TEXT NOT NULL CHECK(length(recipient)=64),
  created INTEGER NOT NULL DEFAULT(unixepoch()),
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','claimed','sent','closed')),
  verifier TEXT CHECK(verifier IS NULL OR length(verifier)=64),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5)
);
CREATE TABLE IF NOT EXISTS forum_login_sessions (
  fingerprint TEXT PRIMARY KEY NOT NULL CHECK(length(fingerprint)=64),
  recipient TEXT NOT NULL CHECK(length(recipient)=64),
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS forum_pdca_daily (
  day INTEGER NOT NULL,
  category TEXT NOT NULL,
  metric TEXT NOT NULL CHECK(metric IN ('removed','approved','rejected','safeApproved','safeRejected','cautiousApproved','cautiousRejected','failed')),
  total INTEGER NOT NULL CHECK(total>0),
  PRIMARY KEY(day,category,metric)
);
CREATE TABLE IF NOT EXISTS forum_pdca_cycles (
  category TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  goal TEXT CHECK(goal IN ('safety','caution','coverage','reliability')),
  updated INTEGER NOT NULL DEFAULT(unixepoch())
);
INSERT OR IGNORE INTO forum_pdca_cycles(category) VALUES ('*');

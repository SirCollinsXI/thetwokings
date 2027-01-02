-- Production launch gate for the event-driven shadow evaluator. No default activation.
CREATE TABLE IF NOT EXISTS forum_review_runtime (
  id INTEGER PRIMARY KEY CHECK(id=1),
  state TEXT NOT NULL DEFAULT 'off' CHECK(state IN ('off','probe','checking','failed','passed','shadow')),
  tested_at INTEGER,
  started_at INTEGER,
  cleaned_at INTEGER NOT NULL DEFAULT 0,
  de TEXT, en TEXT, zh TEXT
);
INSERT OR IGNORE INTO forum_review_runtime(id) VALUES(1);

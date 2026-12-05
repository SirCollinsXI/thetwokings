-- Run only against the dedicated AI_GATEWAY_DB test database.
CREATE TABLE IF NOT EXISTS ai_mock_usage (
  request_id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL,
  utc_day TEXT NOT NULL,
  utc_month TEXT NOT NULL,
  application TEXT NOT NULL CHECK (application='pc-workshop'),
  units INTEGER NOT NULL CHECK (units=1)
);
CREATE INDEX IF NOT EXISTS ai_mock_usage_day ON ai_mock_usage(utc_day,application);
CREATE INDEX IF NOT EXISTS ai_mock_usage_month ON ai_mock_usage(utc_month,application);

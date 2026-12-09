-- Leads, conversation log, and agent audit log.
-- Previously created at runtime by better-sqlite3 in src/lib/db.ts.
-- D1 enforces foreign keys; no PRAGMA is required.

CREATE TABLE IF NOT EXISTS leads (
  id              TEXT PRIMARY KEY,
  first_name      TEXT NOT NULL,
  last_name       TEXT NOT NULL,
  phone           TEXT NOT NULL DEFAULT '',
  email           TEXT NOT NULL DEFAULT '',
  source          TEXT NOT NULL DEFAULT 'website',
  vehicle         TEXT NOT NULL DEFAULT '',
  interest        TEXT NOT NULL DEFAULT '',
  stage           TEXT NOT NULL DEFAULT 'new_lead',
  ai_handled      INTEGER NOT NULL DEFAULT 1,
  estimated_value INTEGER NOT NULL DEFAULT 0,
  last_contact_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lead_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id    TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  sender     TEXT NOT NULL CHECK (sender IN ('ai', 'customer', 'system', 'staff')),
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lead_messages_lead ON lead_messages(lead_id);

-- Audit log: every agent action.
CREATE TABLE IF NOT EXISTS agent_actions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  agent      TEXT NOT NULL,
  action     TEXT NOT NULL,
  subject_id TEXT,
  detail     TEXT NOT NULL DEFAULT '',
  tier       TEXT NOT NULL DEFAULT 'auto' CHECK (tier IN ('auto', 'notify', 'approve')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_agent_actions_agent ON agent_actions(agent);

-- Additive remap from the old Sarah stage names. No-op on a fresh database.
UPDATE leads SET stage = 'contacted' WHERE stage = 'ai_contacted';
UPDATE leads SET stage = 'conversation' WHERE stage = 'responded';
UPDATE leads SET stage = 'sale_pending' WHERE stage = 'appointment_set';
UPDATE leads SET stage = 'in_order' WHERE stage = 'confirmed_sale';

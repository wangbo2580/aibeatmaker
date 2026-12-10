-- The contact inbox in the platform's canonical shape: the owner's Studio and
-- QA's probe read (id, path, payload, created_at) — payload JSON with the
-- form's fields (name, email, message) — not the site-invented
-- (id, email, message) shape migration 0003 created. No message was ever
-- readable in the old shape, so the table is rebuilt, not migrated.
DROP TABLE IF EXISTS shipsite_contact_messages;
CREATE TABLE shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);

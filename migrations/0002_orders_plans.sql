-- Orders and the tier/limit configuration the plan route reads.
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  tier TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  status TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'waffo',
  provider_ref TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  tier TEXT NOT NULL,
  billing_period TEXT NOT NULL,
  price_usd REAL,
  max_beat_seconds INTEGER NOT NULL,
  export_formats TEXT NOT NULL,
  variants_per_render INTEGER NOT NULL,
  saved_projects INTEGER NOT NULL
);
INSERT INTO plans (id, tier, billing_period, price_usd, max_beat_seconds, export_formats, variants_per_render, saved_projects) VALUES
  ('free', 'free', 'none', 0, 60, '["mp3"]', 1, 0),
  ('pro', 'pro', 'monthly', 9, 180, '["mp3","wav","stems"]', 5, 20),
  ('pro-annual', 'pro', 'annual', 90, 180, '["mp3","wav","stems"]', 5, 20),
  ('studio', 'studio', 'monthly', 19, 300, '["mp3","wav","stems"]', 10, 100),
  ('studio-annual', 'studio', 'annual', 190, 300, '["mp3","wav","stems"]', 10, 100)
ON CONFLICT (id) DO NOTHING;

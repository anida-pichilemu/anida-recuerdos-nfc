-- ANIDA Recuerdos · Esquema oficial para Cloudflare D1 (SQLite en el Edge)
-- Ejecuta este archivo en tu base de datos D1 o deja que functions/api/[[path]].ts lo inicialice automáticamente.

CREATE TABLE IF NOT EXISTS meta_flags (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS capsules (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'turismo',
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  location_name TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hidden_spots (
  id TEXT PRIMARY KEY,
  capsule_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  has_mini_site INTEGER NOT NULL DEFAULT 0,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hidden_spots_capsule ON hidden_spots (capsule_id);

CREATE TABLE IF NOT EXISTS spot_categories (
  category TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  best_time TEXT NOT NULL,
  photo_tip TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS guide_visitors (
  visitor_id TEXT PRIMARY KEY,
  email TEXT NOT NULL DEFAULT '',
  visitor_type TEXT NOT NULL DEFAULT 'guia_visitante',
  capsule_id TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_guide_visitors_capsule ON guide_visitors (capsule_id);
CREATE INDEX IF NOT EXISTS idx_guide_visitors_email ON guide_visitors (email);

CREATE TABLE IF NOT EXISTS analytics_state (
  id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

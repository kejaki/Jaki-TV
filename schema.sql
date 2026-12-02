CREATE TABLE IF NOT EXISTS channels (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  url         TEXT NOT NULL UNIQUE,
  logo        TEXT,
  grp         TEXT NOT NULL DEFAULT 'Lainnya',
  tvg_id      TEXT,
  sort_order  INT  NOT NULL DEFAULT 0,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  healthy     BOOLEAN,
  last_checked TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_channels_active ON channels (active, grp, sort_order);

-- Anonymous device credentials are stored hashed; no emails, passwords or personal data.
CREATE TABLE IF NOT EXISTS guest_devices (
  token_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS guest_profiles (
  id TEXT PRIMARY KEY,
  device_hash TEXT NOT NULL REFERENCES guest_devices(token_hash),
  slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 8),
  revision INTEGER NOT NULL DEFAULT 0,
  state_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(device_hash, slot)
);
CREATE INDEX IF NOT EXISTS guest_profiles_device ON guest_profiles(device_hash);

-- เก็บรหัส PIN ผู้ดูแลแบบเข้ารหัสทางเดียว (scrypt) แค่แถวเดียว เพื่อไม่ให้ใครเปิดดูรหัสจริงได้
CREATE TABLE IF NOT EXISTS admin_credentials (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pin_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- เก็บเฉพาะค่าแฮช (SHA-256) ของโทเค็นรีเซ็ต PIN แบบใช้ครั้งเดียวและมีวันหมดอายุ
CREATE TABLE IF NOT EXISTS admin_pin_reset_tokens (
  token_hash TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_pin_reset_tokens_expires_at_idx
  ON admin_pin_reset_tokens (expires_at);

-- Keep personal information outside the public REST schema.
CREATE SCHEMA IF NOT EXISTS streetwise_support;
REVOKE ALL ON SCHEMA streetwise_support FROM PUBLIC;

CREATE TABLE streetwise_support.appointments (
  id UUID PRIMARY KEY,
  service TEXT NOT NULL CHECK (service IN ('setup','transfer','security','esim')),
  email VARCHAR(254) NOT NULL,
  day DATE NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('10:00','13:00','16:00')),
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested','confirmed','completed','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
REVOKE ALL ON streetwise_support.appointments FROM PUBLIC;
CREATE UNIQUE INDEX support_reserved_slot ON streetwise_support.appointments (day,slot)
  WHERE status = 'confirmed';
CREATE INDEX support_queue ON streetwise_support.appointments (day,slot,id);

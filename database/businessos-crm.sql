-- BusinessOS private customer directory (CRM)
-- Run once in the same Neon database used by NexaGPT.

CREATE TABLE IF NOT EXISTS nexagpt_business_customers (
  customer_id BIGSERIAL PRIMARY KEY,
  owner_key TEXT NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  company VARCHAR(160) NOT NULL DEFAULT '',
  customer_type TEXT NOT NULL CHECK (customer_type IN ('lead', 'customer')),
  notes VARCHAR(1200) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (email <> '' OR phone <> '')
);

CREATE INDEX IF NOT EXISTS idx_business_customers_owner_created
  ON nexagpt_business_customers (owner_key, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_business_customers_owner_type
  ON nexagpt_business_customers (owner_key, customer_type);

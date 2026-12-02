-- BusinessOS finance ledger
-- Run once in the same Neon database used by NexaGPT.

CREATE TABLE IF NOT EXISTS nexagpt_business_finance_records (
  record_id BIGSERIAL PRIMARY KEY,
  owner_key TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('sale', 'expense')),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(8) NOT NULL,
  category VARCHAR(80) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  entry_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_finance_owner_date
  ON nexagpt_business_finance_records (owner_key, entry_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_business_finance_owner_currency_type
  ON nexagpt_business_finance_records (owner_key, currency, entry_type);

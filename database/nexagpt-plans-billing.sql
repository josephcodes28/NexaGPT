-- NexaGPT account plans, monthly usage and verified Paystack payment records.
-- Run this migration once in the Neon SQL editor.

CREATE TABLE IF NOT EXISTS nexagpt_account_plans (
  owner_key TEXT PRIMARY KEY,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'premium')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'past_due', 'cancelled')),
  current_period_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nexagpt_usage_monthly (
  owner_key TEXT NOT NULL,
  month_key TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (owner_key, month_key)
);

CREATE TABLE IF NOT EXISTS nexagpt_payment_records (
  id BIGSERIAL PRIMARY KEY,
  owner_key TEXT NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  amount BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'refunded')),
  customer_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_nexagpt_usage_owner_month
  ON nexagpt_usage_monthly (owner_key, month_key);
CREATE INDEX IF NOT EXISTS idx_nexagpt_payments_owner_created
  ON nexagpt_payment_records (owner_key, created_at DESC);

-- BusinessOS independent AI workspace: persistent chat, customer history and orders.
-- Run this once in the same Neon database as NexaGPT.

-- Customer names can be saved before contact details are known.
ALTER TABLE nexagpt_business_customers
  DROP CONSTRAINT IF EXISTS nexagpt_business_customers_check;

CREATE TABLE IF NOT EXISTS nexagpt_businessos_messages (
  message_id BIGSERIAL PRIMARY KEY,
  owner_key TEXT NOT NULL,
  conversation_key VARCHAR(80) NOT NULL DEFAULT 'main',
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_businessos_messages_owner_conversation
  ON nexagpt_businessos_messages(owner_key, conversation_key, message_id DESC);

CREATE TABLE IF NOT EXISTS nexagpt_business_customer_history (
  history_id BIGSERIAL PRIMARY KEY,
  owner_key TEXT NOT NULL,
  customer_id BIGINT NOT NULL REFERENCES nexagpt_business_customers(customer_id) ON DELETE CASCADE,
  note VARCHAR(3000) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_business_customer_history_owner_customer
  ON nexagpt_business_customer_history(owner_key, customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS nexagpt_business_orders (
  order_id BIGSERIAL PRIMARY KEY,
  owner_key TEXT NOT NULL,
  customer_id BIGINT REFERENCES nexagpt_business_customers(customer_id) ON DELETE SET NULL,
  order_title VARCHAR(180) NOT NULL,
  description VARCHAR(1200) NOT NULL DEFAULT '',
  amount NUMERIC(14,2),
  currency VARCHAR(8) NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','cancelled')),
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (amount IS NULL OR amount >= 0)
);
CREATE INDEX IF NOT EXISTS idx_business_orders_owner_date
  ON nexagpt_business_orders(owner_key, order_date DESC, created_at DESC);

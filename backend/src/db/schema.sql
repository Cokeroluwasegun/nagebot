-- Required for gen_random_uuid() (Supabase + local PostgreSQL)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Business Configuration
CREATE TABLE IF NOT EXISTS business_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL,
  business_type TEXT DEFAULT 'product', -- 'product' or 'service'
  business_phone TEXT NOT NULL,
  business_email TEXT,
  business_address TEXT,
  business_hours TEXT,
  logo_url TEXT,
  portfolio_url TEXT,
  owner_name TEXT,
  subscription_plan TEXT DEFAULT 'Starter',
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE business_config ADD COLUMN IF NOT EXISTS owner_name TEXT;
ALTER TABLE business_config ADD COLUMN IF NOT EXISTS subscription_plan TEXT DEFAULT 'Starter';
ALTER TABLE business_config ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- Products (for product-based businesses)
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(15,2) NOT NULL,
  stock_quantity INTEGER DEFAULT 0,
  category TEXT,
  image_url TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_available ON products(is_available, created_at DESC);

-- Services (for service-based businesses)
CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  base_price NUMERIC(15,2) NOT NULL,
  delivery_time TEXT,
  category TEXT,
  features JSONB DEFAULT '[]'::jsonb,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_services_available ON services(is_available, created_at DESC);

-- Service Packages
CREATE TABLE IF NOT EXISTS packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  price NUMERIC(15,2) NOT NULL,
  features JSONB DEFAULT '[]'::jsonb,
  delivery_time TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customers
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT,
  phone TEXT UNIQUE NOT NULL,
  email TEXT,
  address TEXT,
  total_orders INTEGER DEFAULT 0,
  total_spent NUMERIC(15,2) DEFAULT 0,
  first_order_date TIMESTAMPTZ,
  last_order_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

-- Orders (for product businesses)
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES customers(id),
  customer_name TEXT,
  customer_phone TEXT,
  delivery_address TEXT,
  items JSONB NOT NULL,
  total_amount NUMERIC(15,2) NOT NULL,
  status TEXT DEFAULT 'pending',
  payment_status TEXT DEFAULT 'unpaid',
  payment_method TEXT,
  payment_date TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at DESC);

-- Projects (for service businesses)
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES customers(id),
  customer_name TEXT,
  customer_phone TEXT,
  service_id UUID REFERENCES services(id),
  package_id UUID REFERENCES packages(id),
  service_name TEXT NOT NULL,
  package_name TEXT,
  total_amount NUMERIC(15,2) NOT NULL,
  status TEXT DEFAULT 'pending',
  payment_status TEXT DEFAULT 'unpaid',
  deposit_amount NUMERIC(15,2),
  deposit_paid BOOLEAN DEFAULT false,
  start_date DATE,
  deadline DATE,
  delivery_date DATE,
  requirements TEXT,
  deliverables JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_customer ON projects(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status, created_at DESC);

-- Milestones (for service projects)
CREATE TABLE IF NOT EXISTS milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversations
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_phone TEXT NOT NULL,
  message TEXT NOT NULL,
  role TEXT NOT NULL,
  order_id UUID REFERENCES orders(id),
  project_id UUID REFERENCES projects(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_customer ON conversations(customer_phone, created_at DESC);

-- FAQs
CREATE TABLE IF NOT EXISTS faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_phone TEXT,
  event_type TEXT NOT NULL,
  event_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type, created_at DESC);

-- Subscription invoices (admin billing)
CREATE TABLE IF NOT EXISTS subscription_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  business_id UUID REFERENCES business_config(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  plan TEXT,
  period_label TEXT NOT NULL,
  due_date DATE NOT NULL,
  paid_date DATE,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_status ON subscription_invoices(status, due_date);

-- Support tickets (admin support)
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT UNIQUE NOT NULL,
  business_id UUID REFERENCES business_config(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'open',
  priority TEXT DEFAULT 'medium',
  category TEXT DEFAULT 'General',
  messages JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status, updated_at DESC);

-- Platform settings (admin config)
CREATE TABLE IF NOT EXISTS platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default business config
INSERT INTO business_config (business_name, business_type, business_phone, business_address, business_hours)
VALUES ('Sample Business', 'product', '+234XXXXXXXXXX', 'Sample Address', 'Mon-Sat: 9AM-7PM')
ON CONFLICT DO NOTHING;

-- Insert sample FAQs
INSERT INTO faqs (question, answer, category) VALUES
('What payment methods do you accept?', 'We accept cash, bank transfer, and card payments.', 'payment'),
('Do you offer delivery?', 'Yes, we offer delivery within Lagos and nationwide shipping.', 'delivery'),
('How can I contact you?', 'You can reach us via WhatsApp, phone, or email.', 'contact')
ON CONFLICT DO NOTHING;
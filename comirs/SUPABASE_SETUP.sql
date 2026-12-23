-- ============================================================================
-- HB.negoce - Supabase Database Setup
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. PRODUCTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS products (
  id BIGINT PRIMARY KEY,  -- Using timestamp as ID (from admin panel)
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_payload_category ON products USING GIN ((payload->>'category'));

-- RLS: Enable Row Level Security
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Policy: Public read access (for storefront)
CREATE POLICY "Public read access" ON products
  FOR SELECT USING (true);

-- Policy: Authenticated admins can insert
CREATE POLICY "Admins can insert products" ON products
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- Policy: Authenticated admins can update
CREATE POLICY "Admins can update products" ON products
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- Policy: Authenticated admins can delete
CREATE POLICY "Admins can delete products" ON products
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- ============================================================================
-- 2. ADMIN USERS TABLE (for additional admin management)
-- ============================================================================
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'admin', -- 'admin', 'super_admin'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- RLS on admin_users
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Policy: Users can see their own admin record
CREATE POLICY "Users can view own admin record" ON admin_users
  FOR SELECT USING (user_id = auth.uid());

-- Policy: Super admins can manage all admin users
CREATE POLICY "Super admins can manage admins" ON admin_users
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid()
      AND role = 'super_admin'
      AND is_active = true
    )
  );

-- ============================================================================
-- 3. ORDERS TABLE (optional - for order tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT UNIQUE NOT NULL,  -- HB-XXXXXX format
  customer JSONB NOT NULL,        -- {name, phone, address}
  items JSONB NOT NULL,           -- Array of order items
  total INTEGER NOT NULL,         -- In MAD cents (or MAD)
  currency TEXT DEFAULT 'MAD',
  status TEXT DEFAULT 'pending',  -- pending, confirmed, shipped, delivered, cancelled
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for order lookups
CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- RLS on orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Policy: Public can insert (from storefront)
CREATE POLICY "Public can create orders" ON orders
  FOR INSERT WITH CHECK (true);

-- Policy: Admins can read all orders
CREATE POLICY "Admins can read orders" ON orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- Policy: Admins can update order status
CREATE POLICY "Admins can update orders" ON orders
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- ============================================================================
-- 4. STORAGE BUCKET FOR PRODUCT IMAGES
-- ============================================================================
-- Run in Supabase Dashboard > Storage > Create bucket "product-images"
-- Or via SQL (requires storage extension):

-- INSERT INTO storage.buckets (id, name, public) VALUES ('product-images', 'product-images', true);

-- Storage policies for product-images bucket:
-- Public read access
-- CREATE POLICY "Public read product images" ON storage.objects
--   FOR SELECT USING (bucket_id = 'product-images');
--
-- Admins can upload
-- CREATE POLICY "Admins can upload product images" ON storage.objects
--   FOR INSERT WITH CHECK (
--     bucket_id = 'product-images' AND
--     EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true)
--   );
--
-- Admins can update/delete
-- CREATE POLICY "Admins can manage product images" ON storage.objects
--   FOR UPDATE USING (
--     bucket_id = 'product-images' AND
--     EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true)
--   );
-- CREATE POLICY "Admins can delete product images" ON storage.objects
--   FOR DELETE USING (
--     bucket_id = 'product-images' AND
--     EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true)
--   );

-- ============================================================================
-- 5. HELPER FUNCTIONS
-- ============================================================================

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE user_id = auth.uid()
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if current user is super admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE user_id = auth.uid()
    AND role = 'super_admin'
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 6. TRIGGERS FOR UPDATED_AT
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_users_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 7. INITIAL ADMIN USER SETUP
-- ============================================================================
-- After creating auth users in Supabase Auth, run this to grant admin access:
--
-- INSERT INTO admin_users (user_id, email, role, is_active)
-- VALUES
--   ('USER_UUID_FROM_AUTH', 'admin@hbnegoce.com', 'super_admin', true),
--   ('ANOTHER_USER_UUID', 'youssef@hbnegoce.com', 'admin', true)
-- ON CONFLICT (user_id) DO UPDATE SET
--   email = EXCLUDED.email,
--   role = EXCLUDED.role,
--   is_active = EXCLUDED.is_active;

-- ============================================================================
-- 8. VERIFICATION QUERIES
-- ============================================================================
-- Check RLS is enabled:
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';

-- Check policies:
-- SELECT * FROM pg_policies WHERE schemaname = 'public';

-- Check admin users:
-- SELECT * FROM admin_users;

-- ============================================================================
-- NOTES FOR PRODUCTION
-- ============================================================================
/*
1. ENABLE EMAIL CONFIRMATION in Supabase Auth settings:
   - Go to Authentication > Settings
   - Enable "Enable email confirmations"
   - Configure email templates

2. CONFIGURE PASSWORD REQUIREMENTS:
   - Minimum length: 8 characters
   - Require uppercase, lowercase, numbers, symbols

3. SET UP EMAIL TEMPLATES:
   - Confirmation email
   - Password reset email
   - Magic link email (optional)

4. ADD ALLOWED EMAILS to admin/auth.js:
   - Update AUTH_CONFIG.allowedEmails array

5. CREATE FIRST ADMIN USER:
   - Go to Authentication > Users > Add user
   - Enter email: admin@hbnegoce.com
   - Set password
   - Copy the User UUID
   - Run the INSERT INTO admin_users query above

6. TEST RLS POLICIES:
   - Use Supabase Dashboard > SQL Editor
   - Test with: SELECT * FROM products; (should work)
   - Test with auth.uid() context

7. SECURITY CHECKLIST:
   - [ ] RLS enabled on all tables
   - [ ] Policies restrict write to admins only
   - [ ] Email confirmation required
   - [ ] Strong password policy
   - [ ] Admin emails list configured in auth.js
   - [ ] HTTPS enforced (automatic on Supabase)
   - [ ] CORS configured for your domain
*/
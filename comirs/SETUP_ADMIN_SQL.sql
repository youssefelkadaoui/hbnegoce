-- ============================================================================
-- HB.negoce - Admin Setup SQL
-- انسخ هذا الكود كاملاً والصقه في Supabase Dashboard > SQL Editor > Run
-- ============================================================================

-- 1. تفعيل UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. جدول المنتجات (مع RLS)
CREATE TABLE IF NOT EXISTS products (
  id BIGINT PRIMARY KEY,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- قراءة للجميع (المتجر)
CREATE POLICY "Public read products" ON products
  FOR SELECT USING (true);

-- كتابة للمدراء فقط
CREATE POLICY "Admins insert products" ON products
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true)
  );

CREATE POLICY "Admins update products" ON products
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true)
  );

CREATE POLICY "Admins delete products" ON products
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true)
  );

-- 3. جدول المدراء (مع RLS)
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- المستخدم يرى سجله فقط
CREATE POLICY "Users view own admin record" ON admin_users
  FOR SELECT USING (user_id = auth.uid());

-- السوبر أدمن يدير الجميع
CREATE POLICY "Super admins manage admins" ON admin_users
  FOR ALL USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND role = 'super_admin' AND is_active = true)
  );

-- 4. جدول الطلبات (اختياري)
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT UNIQUE NOT NULL,
  customer JSONB NOT NULL,
  items JSONB NOT NULL,
  total INTEGER NOT NULL,
  currency TEXT DEFAULT 'MAD',
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- الجميع يمكنهم إنشاء طلبات (من المتجر)
CREATE POLICY "Public create orders" ON orders FOR INSERT WITH CHECK (true);

-- المدراء يقرؤون ويحدثون الطلبات
CREATE POLICY "Admins read orders" ON orders
  FOR SELECT USING (EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true));

CREATE POLICY "Admins update orders" ON orders
  FOR UPDATE USING (EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true));

-- 5. دوال مساعدة
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true);
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_super_admin() RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND role = 'super_admin' AND is_active = true);
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. تريجر لتحديث updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_admin_users_updated_at BEFORE UPDATE ON admin_users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 7. إنشاء أول مدير (سوبر أدمن) - نفذ هذا بعد إنشاء المستخدم في Auth
-- ============================================================================
/*
الخطوات:
1. اذهب إلى Authentication > Users > Add user
   Email: admin@hbnegoce.com
   Password: [كلمة مرور قوية]
   ✅ Auto Confirm User
   
2. انسخ الـ User UUID الناتج (مثال: a1b2c3d4-e5f6-7890-abcd-ef1234567890)

3. استبدل UUID أدناه وشغّل:
*/
-- INSERT INTO admin_users (user_id, email, role, is_active)
-- VALUES ('PASTE_USER_UUID_HERE', 'admin@hbnegoce.com', 'super_admin', true)
-- ON CONFLICT (user_id) DO UPDATE SET
--   email = EXCLUDED.email,
--   role = EXCLUDED.role,
--   is_active = EXCLUDED.is_active;

-- ============================================================================
-- 8. التحقق من الإعداد
-- ============================================================================
-- SELECT * FROM admin_users;
-- SELECT * FROM products;
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
-- SELECT * FROM pg_policies WHERE schemaname = 'public';

-- ============================================================================
-- ملخص الإعدادات في Supabase Dashboard:
-- ============================================================================
/*
Authentication > Settings:
  ✅ Enable email confirmations
  ✅ Enable email change confirmations
  ✅ Secure password requirements (min 8 chars)

Storage (اختياري للصور):
  - Create bucket: product-images (public)
  - Policies: Public read, Admins write
*/
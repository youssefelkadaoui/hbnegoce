# إعداد لوحة الإدارة المحمية - HB.negoce

## 🔐 ملخص نظام الحماية

تم تطبيق نظام حماية متعدد الطبقات للوحة الإدارة:

| الطبقة | الوصف |
|----------|-------|
| **Supabase Auth** | مصادقة بالبريد الإلكتروني وكلمة المرور |
| **Allowed Emails List** | قائمة بيضاء بالإيميلات المسموحة (في `auth.js`) |
| **Admin Users Table** | جدول `admin_users` في قاعدة البيانات للصلاحيات المتقدمة |
| **Row Level Security (RLS)** | سياسات على مستوى قاعدة البيانات |
| **Session Management** | إدارة جلسات آمنة مع تجديد تلقائي للتوكن |

---

## 📋 خطوات الإعداد

### 1. إعداد Supabase Project

```bash
# في Supabase Dashboard:
# 1. أنشئ مشروع جديد أو استخدم الموجود
# 2. اذهب إلى Settings > API
# 3. انسخ Project URL و anon/public key
# 4. حدث ملف config.js
```

**config.js:**
```javascript
window.HB_SUPABASE_CONFIG = {
  url: 'https://YOUR_PROJECT.supabase.co',
  anonKey: 'YOUR_ANON_KEY_HERE'
};
```

### 2. تشغيل استعلامات SQL

في **Supabase Dashboard > SQL Editor**، نفذ محتوى ملف `SUPABASE_SETUP.sql` بالترتيب:

1. إنشاء الجداول (`products`, `admin_users`, `orders`)
2. تفعيل RLS وإنشاء السياسات
3. إنشاء الدوال المساعدة (`is_admin()`, `is_super_admin()`)
4. إنشاء التريجرز لـ `updated_at`

### 3. إنشاء أول مدير (Super Admin)

**الطريقة أ: عبر Supabase Dashboard**
```
1. Authentication > Users > "Add user"
2. البريد: admin@hbnegoce.com
3. كلمة مرور قوية (8+ أحرف، حروف كبيرة وصغيرة، أرقام، رموز)
4. انسخ User UUID المُولد
```

**الطريقة ب: عبر SQL**
```sql
-- بعد إنشاء المستخدم في Auth، نفذ:
INSERT INTO admin_users (user_id, email, role, is_active)
VALUES ('COPIED_USER_UUID', 'admin@hbnegoce.com', 'super_admin', true);
```

### 4. إضافة إيميلات المدراء في `admin/auth.js`

```javascript
const AUTH_CONFIG = {
  allowedEmails: [
    'admin@hbnegoce.com',
    'youssef@hbnegoce.com',
    // أضف إيميلات المدراء هنا
  ],
  // ...
};
```

### 5. إعداد سياسات البريد الإلكتروني

في **Supabase Dashboard > Authentication > Settings**:

- ✅ **Enable email confirmations** - تفعيل تأكيد البريد
- ✅ **Enable email change confirmation** - تأكيد تغيير البريد
- ⚙️ **Password requirements**: الحد الأدنى 8 أحرف
- 📧 **Email templates**: خصص قوالب التأكيد وإعادة التعيين

### 6. اختبار لوحة الإدارة

```
1. افتح: https://your-domain.com/admin/login.html
2. أدخل بيانات المدير
3. يجب توجيهك إلى dashboard تلقائياً
4. جرب إضافة منتج
5. جرب تسجيل الخروج
```

---

## 🛡️ تفاصيل الأمان

### قائمة الإيميلات المسموحة (Client-side + Server-side)
```javascript
// admin/auth.js
allowedEmails: [
  'admin@hbnegoce.com',
  'youssef@hbnegoce.com',
]
```
- التحقق يتم من الجانبين: في المتصفح (تجربة مستخدم) وفي قاعدة البيانات (أمان حقيقي)

### Row Level Security Policies

**جدول المنتجات:**
```sql
-- القراءة: للجميع (المتجر)
CREATE POLICY "Public read" ON products FOR SELECT USING (true);

-- الكتابة: للمدراء فقط
CREATE POLICY "Admins write" ON products FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true));
```

**جدول المدراء:**
```sql
-- المستخدم يرى سجله فقط
CREATE POLICY "Own record" ON admin_users FOR SELECT USING (user_id = auth.uid());

-- السوبر أدمن يدير الجميع
CREATE POLICY "Super admin all" ON admin_users FOR ALL
USING (EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND role = 'super_admin'));
```

### إدارة الجلسات (Session Management)

| الميزة | الوصف |
|---------|-------|
| **تخزين آمن** | `sessionStorage` للجلسة الحالية، `localStorage` لـ "تذكرني" |
| **تجديد تلقائي** | التوكن يُجدد قبل 5 دقائق من الانتهاء |
| **تنظيف عند الخروج** | حذف كامل لبيانات الجلسة |
| **حماية CSRF** | Supabase يتعامل معها تلقائياً |

### تدفق المصادقة (Auth Flow)

```
1. المستخدم يدخل إلى /admin/login.html
2. auth.js يتحقق من الجلسة الموجودة
3. إذا يوجد جلسة صالحة → توجيه إلى dashboard
4. إذا لا يوجد → عرض نموذج الدخول
5. المستخدم يدخل الإيميل/كلمة المرور
6. supabase.auth.signInWithPassword()
7. عند النجاح: onAuthStateChange → SIGNED_IN
8. validateUser() يتحقق من allowedEmails + admin_users table
9. إذا مصرح → establishSession() → توجيه إلى dashboard
10. إذا غير مصرح → signOut() → عرض خطأ
```

---

## 🔧 استكشاف الأخطاء

### المشكلة: "غير مصرح لك بالالوصول"
**الحلول:**
1. تأكد من إضافة الإيميل في `auth.js` → `allowedEmails`
2. تأكد من وجود سجل في جدول `admin_users` مع `is_active = true`
3. تأكد من تأكيد البريد الإلكتروني (تحقق من `email_confirmed_at`)

### المشكلة: لا يتم توجيهي بعد الدخول
**الحلول:**
1. افتح Developer Tools > Console
2. ابحث عن أخطاء في `auth.js` أو `login.js`
3. تأكد من تحميل `auth.js` قبل `login.js` في HTML

### المشكلة: خطأ في RLS "row-level security policy violation"
**الحلول:**
1. تأكد من تفعيل RLS: `ALTER TABLE products ENABLE ROW LEVEL SECURITY;`
2. تأكد من وجود سياسة للقراءة العامة: `CREATE POLICY "Public read" ON products FOR SELECT USING (true);`
3. تأكد من أن المستخدم المصادق له سجل في `admin_users`

### المشكلة: "Too many requests" عند الدخول
**السبب:** حماية Supabase من brute force
**الحل:** انتظر 15 دقيقة أو استخدم IP مختلف

---

## 📁 هيكل الملفات

```
admin/
├── login.html          # صفحة تسجيل الدخول
├── index.html          # لوحة التحكم (محمية)
├── admin.css           # الأنماط المشتركة
├── auth.js             # وحدة المصادقة الأساسية
├── login.js            # منطق صفحة الدخول
├── admin.js            # منطق لوحة التحكم
└── auth.js             # (مشترك)
```

### ترتيب تحميل السكريبتس (مهم!)

**login.html:**
```html
<script src="auth.js"></script>    <!-- أولاً: تهيئة Supabase Auth -->
<script src="login.js"></script>   <!-- ثانياً: منطق الصفحة -->
```

**index.html (dashboard):**
```html
<script src="auth.js"></script>    <!-- أولاً: تهيئة + حماية المسار -->
<script src="admin.js"></script>   <!-- ثانياً: منطق الداشبورد -->
```

---

## ✅ قائمة التحقق قبل الإطلاق

- [ ] Supabase Project مُنشأ ومُعد
- [ ] `config.js` يحتوي على URL و Key صحيحين
- [ ] استعلامات `SUPABASE_SETUP.sql` منفذة بنجاح
- [ ] مستخدم مدير أول مُنشأ في Auth
- [ ] سجل المدير مُضاف في جدول `admin_users`
- [ ] إيميلات المدراء مُضافة في `auth.js`
- [ ] تأكيد البريد الإلكتروني مفعل في Supabase
- [ ] صفحة الدخول تعمل وتوجه للداشبورد
- [ ] الداشبورد يعرض بيانات المستخدم
- [ ] إضافة/حذف المنتجات تعمل
- [ ] تسجيل الخروج يعمل ويحذف الجلسة
- [ ] محاولة الدخول بإيميل غير مصرح ترفض
- [ ] RLS يعمل: الزوار يرون المنتجات، المدراء فقط يعدلون

---

## 🚀 نصائح أمان إضافية

### 1. استخدم متغيرات البيئة للإنتاج
```javascript
// في Netlify/Vercel Environment Variables
SUPABASE_URL = https://xxx.supabase.co
SUPABASE_ANON_KEY = xxxx
```

### 2. أضف معدل طلبات (Rate Limiting)
```javascript
// في auth.js - signIn function
// يمكن إضافة تأخير تصاعدي بعد محاولات فاشلة
```

### 3. سجل عمليات التدقيق (Audit Log)
```sql
-- أنشئ جدول audit_logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_user_id UUID REFERENCES admin_users(user_id),
  action TEXT NOT NULL, -- 'create_product', 'delete_product', 'login', 'logout'
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4. استخدم HTTPS فقط (تلقائي على Supabase/Netlify/Vercel)

### 5. راجع السجلات بانتظام
- Supabase Dashboard > Logs > Auth
- Supabase Dashboard > Logs > Postgres

---

## 📞 الدعم

للحصول على مساعدة:
1. راجع `SUPABASE_SETUP.sql` للتعليمات الكاملة
2. تحقق من Console المتصفح للأخطاء
3. راجع Supabase Dashboard > Logs
4. اختبر في وضع التصفح المتخفي (Incognito)
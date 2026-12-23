# نشر متجر HB.negoce مجاناً وإدارة المنتجات

## 📋 الملفات الجديدة لنظام الإدارة المحمية

| الملف | الوصف |
|-------|-------|
| `admin/login.html` | صفحة تسجيل دخول آمنة |
| `admin/auth.js` | وحدة المصادقة مع Supabase Auth |
| `admin/login.js` | منطق صفحة الدخول |
| `SUPABASE_SETUP.sql` | استعلامات SQL كاملة لـ RLS والسياسات |
| `ADMIN_SETUP_AR.md` | دليل تفصيلي لإعداد لوحة الإدارة |

---

## 1. قاعدة البيانات وتسجيل دخول المدير (Supabase)

### الطريقة الجديدة (موصى بها) - نظام حماية متقدم

1. **أنشئ مشروع Supabase** من [supabase.com](https://supabase.com/)

2. **شغّل استعلامات SQL** من ملف `SUPABASE_SETUP.sql` في **SQL Editor**:
   ```sql
   -- هذا ينشئ:
   -- - جدول products مع RLS
   -- - جدول admin_users للصلاحيات
   -- - جدول orders للطلبات
   -- - سياسات أمان صارمة
   -- - دوال مساعدة is_admin(), is_super_admin()
   ```

3. **أنشئ أول مدير (Super Admin)**:
   - اذهب إلى **Authentication → Users → Add user**
   - البريد: `admin@hbnegoce.com`
   - كلمة مرور قوية (8+ أحرف، حروف، أرقام، رموز)
   - انسخ **User UUID** المُولد

4. **أضف المدير في قاعدة البيانات**:
   ```sql
   -- استبدل UUID بالذي نسخته
   INSERT INTO admin_users (user_id, email, role, is_active)
   VALUES ('COPIED_UUID_HERE', 'admin@hbnegoce.com', 'super_admin', true);
   ```

5. **حدث ملف `config.js`**:
   ```javascript
   window.HB_SUPABASE_CONFIG = {
     url: 'https://YOUR_PROJECT.supabase.co',
     anonKey: 'YOUR_ANON_KEY_HERE'
   };
   ```

6. **أضف إيميلات المدراء في `admin/auth.js`**:
   ```javascript
   const AUTH_CONFIG = {
     allowedEmails: [
       'admin@hbnegoce.com',
       'youssef@hbnegoce.com',
       // أضف إيميلات أخرى هنا
     ],
   };
   ```

7. **فعّل تأكيد البريد** في **Authentication → Settings**:
   - ✅ Enable email confirmations
   - ✅ Enable email change confirmation

8. **اختبر لوحة الإدارة**:
   - افتح: `https://your-domain.com/admin/login.html`
   - سجل دخول ببيانات المدير
   - يجب توجيهك إلى الداشبورد تلقائياً

---

### الطريقة القديمة (مازالت تعمل) - بسيطة

```sql
-- في SQL Editor:
create table public.products (
  id bigint primary key,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
create policy "Anyone can view products" on public.products for select using (true);
create policy "Only store admin can manage products" on public.products
for all to authenticated
using ((auth.jwt() ->> 'email') = 'YOUR_EMAIL_HERE')
with check ((auth.jwt() ->> 'email') = 'YOUR_EMAIL_HERE');
```

---

## 2. نشر الموقع مجاناً (GitHub Pages)

1. أنشئ مستودعاً جديداً على GitHub، ارفع كل الملفات بما فيها مجلد `admin/`
2. **Settings → Pages** → **Deploy from a branch** → `main` → `/(root)`
3. انتظر دقيقة؛ سيظهر رابط مثل `https://username.github.io/repo-name/`
4. لوحة الإدارة: `https://username.github.io/repo-name/admin/login.html`

> ⚠️ **مهم**: لا تشارك رابط `/admin/login.html` ولا بيانات الدخول. الحماية الفعلية في Supabase RLS.

---

## 3. تحديث المنتجات من لوحة الإدارة

1. سجل دخول في `/admin/login.html`
2. املأ نموذج "إضافة منتج جديد":
   - **نوع المنتج**: اختر من القائمة
   - **اسم المنتج**: مطلوب
   - **السعر بالدرهم**: مطلوب
   - **الوصف**: مطلوب
   - **أنواع/خيارات**: أضف لون/مقاس لكل نوع مع صورة
3. اضغط "نشر المنتج"
4. المنتج سيظهر فوراً في المتجر الرئيسي

### صور المنتجات
- استخدم روابط مباشرة (Google Drive: مشاركة "أي شخص لديه الرابط")
- أو ارفع لـ **Supabase Storage** → bucket `product-images` → انسخ الرابط العام

---

## 4. تتبع الإعلانات (Meta Pixel + TikTok Pixel)

مُعد مسبقاً في الملفات:
- `tracking.js` - وحدة التتبع المركزية
- `products-data.js` - بيانات 11 منتج منظمة
- أحداث: `PageView`, `ViewContent`, `AddToCart`, `InitiateCheckout`, `Purchase`

**معرفات البكسلز:**
- Meta: `4021596771469994`
- TikTok: `DBJ5SVRC77U4J2JQP740`
- العملة: `MAD`

**اختبار:** افتح `tracking-test.html` في المتصفح

---

## 5. الملفات المهمة للمراجعة

| الملف | الأهمية |
|-------|---------|
| `config.js` | مفاتيح Supabase |
| `admin/auth.js` | إعدادات الأمان، إيميلات المدراء |
| `SUPABASE_SETUP.sql` | هيكل قاعدة البيانات والسياسات |
| `ADMIN_SETUP_AR.md` | دليل تفصيلي للوحة الإدارة |
| `TRACKING_SETUP_AR.md` | دليل تتبع الإعلانات |

---

## 🔒 قائمة التحقق الأمنية قبل الإطلاق

- [ ] RLS مفعل على جميع الجداول
- [ ] سياسات الكتابة مقصورة على المدراء فقط
- [ ] تأكيد البريد الإلكتروني مفعل
- [ ] كلمة مرور المدير قوية
- [ ] إيميلات المدراء محدثة في `auth.js`
- [ ] `service_role` key غير مستخدم في الواجهة الأمامية
- [ ] HTTPS مفعل (تلقائي على GitHub Pages/Supabase)
- [ ] اختبار الدخول بإيميل غير مصرح → يُرفض

---

## 📞 الدعم والمساعدة

- `ADMIN_SETUP_AR.md` - دليل لوحة الإدارة المفصل
- `TRACKING_SETUP_AR.md` - دليل تتبع الإعلانات
- `SUPABASE_SETUP.sql` - استعلامات قاعدة البيانات مع التعليقات
- Supabase Dashboard > Logs للتشخيص
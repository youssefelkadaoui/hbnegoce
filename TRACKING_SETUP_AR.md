# إعداد تتبع إعلانات HB.negoce - توثيق شامل

## 📋 ملخص التنفيذ

تم إعداد نظام تتبع إعلانات كامل لموقع HB.negoce باستخدام:
- **Meta/Facebook Pixel ID:** `4021596771469994`
- **TikTok Pixel ID:** `DBJ5SVRC77U4J2JQP740`
- **العملة:** MAD (درهم مغربي)

---

## 📁 الملفات المضافة/المحدثة

### ملفات جديدة:
| الملف | الوصف |
|----------|---------|
| `tracking.js` | وحدة التتبع المركزية (Meta + TikTok) مع منع التكرار |
| `products-data.js` | بيانات المنتجات المنظمة من ملفات الماركداون (11 منتج) |
| `tracking-test.html` | صفحة اختبار للتحقق من الأحداث |
| `TRACKING_SETUP_AR.md` | هذا الملف التوثيقي |

### ملفات محدثة:
| الملف | التغييرات |
|----------|------------|
| `index.html` | إضافة `products-data.js` و `tracking.js` |
| `product/product.html` | إضافة `../products-data.js` و `../tracking.js` |
| `thank-you/thank-you.html` | إضافة `../products-data.js` و `../tracking.js` |
| `script.js` | أحداث `AddToCart` و `InitiateCheckout` |
| `product/product.js` | أحداث `ViewContent` و `AddToCart` و `InitiateCheckout` |
| `thank-you/thank-you.js` | حدث `Purchase` (فقط بعد تأكيد الطلب) |

---

## 🎯 الأحداث المُنفذة

### 1. PageView (تحميل الصفحة)
- **الصفحات:** جميع الصفحات (index, product, thank-you)
- **البيانات:** `page_name`, `page_url`
- **التوقيت:** تلقائي عند تهيئة البكسلز

### 2. ViewContent (مشاهدة منتج)
- **الصفحة:** `product/product.html`
- **التوقيت:** عند عرض صفحة المنتج (`renderProductPage()`)
- **البيانات المرسلة:**
  - `content_ids`: [معرف المنتج]
  - `content_type`: "product"
  - `content_name`: اسم المنتج
  - `content_category`: الفئة (ساعات)
  - `content_brand`: العلامة التجارية (HUGO BOSS)
  - `value`: السعر
  - `currency`: "MAD"
  - `num_items`: 1

### 3. AddToCart (إضافة للسلة)
- **الصفحات:** `index.html` (زر +)، `product/product.html` (زر "اطلب الآن")
- **التوقيت:** عند إضافة منتج للسلة
- **البيانات المرسلة:** نفس ViewContent + `quantity` و `num_items`

### 4. InitiateCheckout (بدء الطلب)
- **الصفحات:** `index.html` (إتمام الطلب)، `product/product.html` (فتح checkout)
- **التوقيت:** عند فتح مودال الدفع
- **البيانات المرسلة:**
  - `content_ids`: مصفوفة معرفات كل المنتجات
  - `contents`: تفاصيل كل منتج (id, name, category, brand, price, quantity)
  - `value`: المجموع الكلي
  - `num_items`: إجمالي الكميات

### 5. Purchase (إتمام الشراء) ✅
- **الصفحة:** `thank-you/thank-you.html` فقط
- **الشروط:** فقط عند تأكيد نجاح الطلب (`isConfirmedOrder === true`)
- **البيانات المرسلة:**
  - `order_id`: رقم الطلب الفريد
  - `content_ids`: مصفوفة معرفات المنتجات
  - `contents`: تفاصيل المنتجات
  - `value`: المجموع الكلي
  - `currency`: "MAD"
  - **مهم:** لا تُرسل أي بيانات شخصية (الاسم، الهاتف، العنوان)

---

## 🔒 الحماية من التكرار (Deduplication)

نظام منع إطلاق الحدث مرتين:
- **نافذة زمنية:** 2 ثانية
- **مفتاح التكرار:** يعتمد على نوع الحدث + معرفات المنتجات + القيمة + العملة + رقم الطلب
- **التنظيف التلقائي:** entrées قديمة (>10 ثوانٍ) عند تجاوز 100 حدث

---

## 🛡️ خصوصية البيانات

| البيانات | تُرسل للبكسلز؟ |
|-----------|----------------|
| معرف المنتج، الاسم، الفئة، العلامة، السعر | ✅ نعم |
| كمية المنتج | ✅ نعم |
| رقم الطلب | ✅ نعم (للشراء فقط) |
| **اسم العميل** | ❌ لا |
| **رقم الهاتف** | ❌ لا |
| **العنوان** | ❌ لا |
| **الإيميل** | ❌ لا |

---

## 📦 بيانات المنتجات (products-data.js)

ملف منظم يحتوي على **11 منتج** من ساعات Hugo Boss:

| ID | SKU | الاسم | السعر (MAD) | المخزون |
|----|-----|-------|-------------|---------|
| 30 | HB-1513952 | HUGO BOSS Volane 1513952 | 1,300 | 14 |
| 31 | HB-1514247 | Hugo Boss Skytraveller 1514247 | 1,300 | 16 |
| 32 | HB-1513478 | Hugo Boss 1513478 Chronomètre Bleu | 1,300 | 16 |
| 33 | HB-1513477 | Hugo Boss Homme 1513477 | 1,300 | 13 |
| 34 | HB-1514195 | Hugo Boss 1514195 Skytraveller | 1,300 | 14 |
| 35 | HB-1513020 | Hugo Boss 1513020 Ambassador | 1,300 | 15 |
| 36 | HB-1513956 | Hugo Boss Chronograph Blue Silicone | 1,300 | 13 |
| 37 | HB-1513957 | Hugo Boss 1513957 Sport Chronograph | 1,300 | 22 |
| 38 | HB-1513441 | Hugo Boss Jet 1513441 | 1,300 | 16 |
| 39 | HB-1514246 | Hugo Boss Runner 1514246 | 1,300 | 12 |
| 40 | HB-1514141 | Hugo Boss Runner 1514141 | 1,300 | 11 |

**المصدر:** ملفات `معلومات-المنتجات/produit-30.md` إلى `produit-40.md`

---

## 🧪 الاختبار

### صفحة الاختبار: `tracking-test.html`
افتح الملف في المتصفح للتحقق من:
1. ✅ تحميل Meta Pixel و TikTok Pixel
2. ✅ اختيار منتج من القائمة
3. ✅ اختبار كل حدث على حدة:
   - ViewContent
   - AddToCart
   - InitiateCheckout
   - Purchase
4. ✅ مراقبة السجل الفوري للأحداث
5. ✅ التحقق من عدم التكرار (اضغط مرتين بسرعة)

### أدوات المطور (DevTools)
في علامة التبويب **Console**:
```javascript
// تفعيل وضع التصحيح
window.HBTracking.CONFIG.debug = true

// اختبار يدوي
window.HBTracking.trackViewContent({id: 30, name: 'Test', brand: 'HUGO BOSS', category: 'ساعات', price: 1300})
```

في علامة التبويب **Network** - فلتر `fbevents.js` و `events.js`:
- ابحث عن الطلبات إلى `facebook.net` و `tiktok.com`
- تحقق من الـ payload في علامة التبويب **Payload**

### Facebook Events Manager / TikTok Events Manager
1. اذهب إلى **Events Manager** في Meta Business Suite
2. اختر Pixel ID: `4021596771469994`
3. راقب تبويب **Test Events** أو **Diagnostics**
4. كرر الأمر نفسه في TikTok Ads Manager

---

## ✅ قائمة التحقق قبل النشر

- [ ] Meta Pixel ID صحيح: `4021596771469994`
- [ ] TikTok Pixel ID صحيح: `DBJ5SVRC77U4J2JQP740`
- [ ] PageView يعمل على جميع الصفحات
- [ ] ViewContent يعمل على صفحة المنتج
- [ ] AddToCart يعمل من الصفحة الرئيسية وصفحة المنتج
- [ ] InitiateCheckout يعمل عند فتح الدفع
- [ ] Purchase يعمل **فقط** على صفحة شكراً بعد تأكيد الطلب
- [ ] لا توجد أحداث مكررة (اضغط بسرعة للتحقق)
- [ ] لا تُرسل بيانات شخصية في أي حدث
- [ ] العملة MAD تظهر بشكل صحيح
- [ ] معرفات المنتجات (content_ids) تتطابق مع الكتالوج
- [ ] اختبار في بيئة تجريبية (staging) قبل الإنتاج

---

## 🔧 استكشاف الأخطاء

### البكسل لا يحمل
```javascript
// تحقق في الكونسول
console.log('fbq:', typeof window.fbq)
console.log('ttq:', typeof window.ttq)
```

### الأحداث لا تظهر في Events Manager
1. تأكد من عدم وجود مانع إعلانات (AdBlock)
2. تحقق من Network tab للطلبات الخارجة
3. جرب في وضع التصفح المتخفي (Incognito)

### خطأ "fbq is not defined"
- تأكد من تحميل `tracking.js` قبل أي استدعاء لـ `HBTracking`
- تحقق من ترتيب `<script>` في HTML

### منتج غير موجود في products-data.js
- سيستخدم البيانات من الكتالوج الديناميكي (Supabase)
- دالة `mergeWithCatalog()` تحدث البيانات تلقائياً

---

## 📝 ملاحظات مهمة

1. **وضع no-cors**: طلبات الإرسال للـ Google Apps Script تستخدم `mode: 'no-cors'` مما يعني عدم استجابة JSON، لكن البكسلز تعمل بشكل مستقل.

2. **localStorage**: يستخدم `hb_pending_purchase` و `hb_last_order` لتنسيق تتبع الشراء بين صفحة الدفع وصفحة الشكر.

3. **مزامنة الكتالوج**: `catalog-sync.js` يجلب المنتجات من Supabase ويطلق حدث `hb-catalog-updated` الذي يستمع له `products-data.js`.

4. **متعدد المتغيرات**: المنتجات تدعم المتغيرات (variants) لكن التتبع حالياً يستخدم المتغير الأول. يمكن توسيعه مستقبلاً.

---

## 📞 الدعم

للاستفسارات أو المشاكل:
- راجع `tracking-test.html` للاختبار اليدوي
- تفعيل `debug: true` في `tracking.js` للمزيد من التفاصيل في الكونسول
- تحقق من Facebook Events Manager و TikTok Events Manager للتأكد من استلام الأحداث
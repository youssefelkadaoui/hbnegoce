/**
 * HB.negoce Admin - Dashboard Logic
 * Protected by Supabase Auth + Row Level Security
 * Requires authentication via auth.js
 */

(function () {
  'use strict';

  // ============================================
  // DOM ELEMENTS
  // ============================================
  const authLoading = document.getElementById('authLoading');
  const unauthorizedView = document.getElementById('unauthorizedView');
  const dashboard = document.getElementById('dashboard');
  const app = document.getElementById('app');
  const userInfo = document.getElementById('userInfo');
  const userAvatar = document.getElementById('userAvatar');
  const userEmail = document.getElementById('userEmail');
  const logoutBtn = document.getElementById('logoutBtn');

  const productMessage = document.getElementById('productMessage');
  const variantFields = document.getElementById('variantFields');
  const productForm = document.getElementById('productForm');
  const productList = document.getElementById('productList');
  const draftList = document.getElementById('draftList');
  const draftCountEl = document.getElementById('draftCount');
  const countEl = document.getElementById('count');
  const clearCatalogBtn = document.getElementById('clearCatalog');

  // ============================================
  // STATE
  // ============================================
  let supabase = null;
  let catalog = [];
  let isAuthChecked = false;

  // ============================================
  // UTILITIES
  // ============================================
  const safe = value => String(value || '').replace(/[&<>'"]/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' })[char]);
  const imageUrl = value => window.HBImages?.normalize(value) || value;
  const setMessage = (text, ok = false) => { productMessage.textContent = text; productMessage.style.color = ok ? '#257344' : '#aa4038'; };

  // ============================================
  // INITIALIZATION
  // ============================================
  async function init() {
    // Wait for auth to be ready
    await waitForAuthReady();

    // Check authorization
    const authorized = await checkAuthorization();

    if (!authorized) {
      showUnauthorized();
      return;
    }

    // Authorized - initialize dashboard
    showDashboard();
    setupUserInfo();
    setupEventListeners();
    await loadProducts();
  }

  function waitForAuthReady() {
    return new Promise(resolve => {
      if (window.HBAdminAuth?.CONFIG) {
        // Auth already initialized
        if (window.HBAdminAuth.isAuthenticated()) {
          resolve();
        } else {
          // Listen for auth ready event
          window.addEventListener('hb-auth-ready', function handler(event) {
            window.removeEventListener('hb-auth-ready', handler);
            resolve();
          });
        }
      } else {
        // Wait for auth.js to initialize
        const checkInterval = setInterval(() => {
          if (window.HBAdminAuth?.CONFIG) {
            clearInterval(checkInterval);
            if (window.HBAdminAuth.isAuthenticated()) {
              resolve();
            } else {
              window.addEventListener('hb-auth-ready', function handler(event) {
                window.removeEventListener('hb-auth-ready', handler);
                resolve();
              });
            }
          }
        }, 50);
      }
    });
  }

  async function checkAuthorization() {
    // Check if user is authenticated and authorized
    if (!window.HBAdminAuth?.isAuthenticated()) {
      return false;
    }

    if (!window.HBAdminAuth.isAuthorized()) {
      // Sign out unauthorized user
      await window.HBAdminAuth.signOut();
      return false;
    }

    return true;
  }

  function showUnauthorized() {
    authLoading.hidden = true;
    unauthorizedView.hidden = false;
    app.hidden = false;
  }

  function showDashboard() {
    authLoading.hidden = true;
    dashboard.hidden = false;
    app.hidden = false;
  }

  function setupUserInfo() {
    const user = window.HBAdminAuth.getCurrentUser();
    if (user) {
      userInfo.style.display = 'flex';
      userEmail.textContent = user.email;

      // Set avatar from email first letter
      const firstLetter = user.email.charAt(0).toUpperCase();
      userAvatar.textContent = firstLetter;
    }
  }

  function setupEventListeners() {
    // Logout
    logoutBtn.addEventListener('click', handleLogout);

    // Variants
    document.getElementById('addVariantBtn').addEventListener('click', () => addVariant());
    variantFields.addEventListener('click', event => {
      const button = event.target.closest('.remove-variant');
      if (button && variantFields.children.length > 1) {
        button.closest('.variant-row').remove();
      }
    });

    // Product form
    productForm.addEventListener('submit', handleProductSubmit);

    // Product list actions
    productList.addEventListener('click', handleProductAction);
    draftList.addEventListener('click', handleDraftAction);

    // Clear catalog
    clearCatalogBtn.addEventListener('click', handleClearCatalog);
  }

  // ============================================
  // AUTH HANDLERS
  // ============================================
  async function handleLogout() {
    if (!confirm('هل تريد تسجيل الخروج؟')) return;

    logoutBtn.disabled = true;
    logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الخروج...';

    try {
      await window.HBAdminAuth.signOut();
      // auth.js will handle redirect to login
    } catch (error) {
      console.error('[Admin] Logout error:', error);
      logoutBtn.disabled = false;
      logoutBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i> خروج';
    }
  }

  // ============================================
  // PRODUCT MANAGEMENT
  // ============================================
  function addVariant(values = {}) {
    const row = document.createElement('div');
    row.className = 'variant-row';
    row.innerHTML = `<label>اسم النوع<input class="variant-name" placeholder="مثال: أسود / مقاس L" value="${safe(values.name)}" required></label><label>رابط صورة النوع<input class="variant-image" type="text" placeholder="رابط مشاركة Drive أو معرّف الصورة" value="${safe(values.image)}" required></label><button type="button" class="delete remove-variant">حذف</button>`;
    variantFields.appendChild(row);
  }

  async function loadProducts() {
    try {
      setMessage('جاري تحميل المنتجات...');
      const { data, error } = await supabase.from('products').select('id,payload').order('created_at', { ascending: false });
      if (error) throw error;

      catalog = data || [];
      clearCatalogBtn.hidden = catalog.length === 0;
      countEl.textContent = catalog.length;

      productList.innerHTML = catalog.length ? catalog.map(row => {
        const p = row.payload || {};
        const stock = p.stockStatus === 'limited' ? 'كمية محدودة' : 'كمية غير محدودة';
        return `<article class="item"><img class="product-admin-img" src="${safe(imageUrl(p.image))}" alt=""><div><strong>${safe(p.name)}</strong><small>${safe(p.category)} · ${safe(p.price)} د.م · ${stock}</small></div><button class="delete" data-id="${safe(row.id)}">حذف</button></article>`;
      }).join('') : '<p class="muted">لا توجد منتجات منشورة بعد.</p>';
      renderDrafts();

      setMessage('', true);
    } catch (error) {
      console.error('[Admin] Load products error:', error);
      setMessage('تعذر تحميل المنتجات: ' + error.message);
    }
  }

  function getLocalDrafts() {
    const source = window.HBProductsData?.getAllProducts?.() || [];
    const publishedIds = new Set(catalog.map(row => Number(row.id)));
    return source.filter(p => !publishedIds.has(Number(p.id))).map(p => {
      const images = (p.images || []).map(imageUrl).filter(Boolean);
      const image = images[0] || imageUrl(p.variants?.[0]?.image || '');
      return {
        id: Number(p.id), name: p.name, brand: p.brand || 'HUGO BOSS', category: p.category || 'ساعات',
        price: Number(p.price) || 0, oldPrice: p.oldPrice || null, image, images,
        variants: (p.variants?.length ? p.variants : [{ index: 1, name: 'الخيار 1', image }]).map(v => ({ ...v, image: imageUrl(v.image) })),
        stockStatus: p.stockStatus || 'limited', badge: p.stockQuantity > 0 ? 'جديد' : '',
        desc: p.shortDescription || p.description || '', specs: p.specs || {}
      };
    });
  }

  function renderDrafts() {
    const drafts = getLocalDrafts();
    draftCountEl.textContent = drafts.length;
    draftList.innerHTML = drafts.length ? drafts.map(p => `<article class="item"><img class="product-admin-img" src="${safe(p.image)}" alt=""><div><strong>${safe(p.name)}</strong><small>${safe(p.category)} · ${safe(p.price)} د.م · ${p.images.length} صور</small></div><button data-publish-id="${safe(p.id)}">نشر</button></article>`).join('') : '<p class="muted">تم نشر جميع المنتجات الجاهزة.</p>';
  }

  async function handleDraftAction(event) {
    const button = event.target.closest('[data-publish-id]');
    if (!button) return;
    const product = getLocalDrafts().find(p => p.id === Number(button.dataset.publishId));
    if (!product) return;
    button.disabled = true;
    setMessage('جارٍ نشر المنتج...');
    try {
      const { error } = await supabase.from('products').upsert({ id: product.id, payload: product }, { onConflict: 'id' });
      if (error) throw error;
      setMessage('تم نشر المنتج بنجاح.', true);
      await loadProducts();
    } catch (error) {
      console.error('[Admin] Draft publish error:', error);
      button.disabled = false;
      setMessage('تعذر النشر: ' + error.message);
    }
  }

  async function handleProductSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const variants = [...variantFields.querySelectorAll('.variant-row')].map((row, index) => ({
      index: index + 1,
      name: row.querySelector('.variant-name').value.trim(),
      image: imageUrl(row.querySelector('.variant-image').value.trim())
    }));

    if (variants.some(v => !v.name || !v.image)) {
      return setMessage('أكمل اسم وصورة كل نوع من أنواع المنتج.');
    }

    const payload = {
      id: Date.now(),
      name: formData.get('name').trim(),
      brand: formData.get('brand').trim() || 'HB.negoce',
      category: formData.get('category'),
      price: Number(formData.get('price')),
      oldPrice: formData.get('oldPrice') ? Number(formData.get('oldPrice')) : null,
      image: variants[0].image,
      images: variants.map(v => v.image),
      variants,
      stockStatus: formData.get('stockStatus'),
      badge: formData.get('badge').trim() || 'جديد',
      desc: formData.get('desc').trim(),
      specs: []
    };

    setMessage('جارٍ النشر…');

    try {
      const { error } = await supabase.from('products').insert({ id: payload.id, payload });
      if (error) throw error;

      event.target.reset();
      variantFields.innerHTML = '';
      addVariant();
      setMessage('تم نشر المنتج بنجاح.', true);
      await loadProducts();
    } catch (error) {
      console.error('[Admin] Publish error:', error);
      setMessage('تعذر النشر: ' + error.message);
    }
  }

  async function handleProductAction(event) {
    const button = event.target.closest('.delete');
    if (!button) return;

    const id = Number(button.dataset.id);
    if (!id || !confirm('هل تريد حذف هذا المنتج نهائياً؟')) return;

    try {
      setMessage('جارٍ الحذف...');
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;

      setMessage('تم حذف المنتج.', true);
      await loadProducts();
    } catch (error) {
      console.error('[Admin] Delete error:', error);
      setMessage('تعذر الحذف: ' + error.message);
    }
  }

  async function handleClearCatalog() {
    if (!confirm('سيتم حذف جميع المنتجات المنشورة نهائياً. هل تريد المتابعة؟')) return;

    try {
      setMessage('جارٍ حذف الكتالوج...');
      const { error } = await supabase.from('products').delete().gt('id', 0);
      if (error) throw error;

      setMessage('تم إفراغ الكتالوج.', true);
      await loadProducts();
    } catch (error) {
      console.error('[Admin] Clear catalog error:', error);
      setMessage('تعذر حذف الكتالوج: ' + error.message);
    }
  }

  // ============================================
  // SUPABASE INITIALIZATION
  // ============================================
  function initSupabase() {
    const config = window.HB_SUPABASE_CONFIG || {};
    if (!config.url || !config.anonKey) {
      authLoading.innerHTML = '<div class="loader" aria-hidden="true"></div><p class="kicker">تنبيه</p><h1>إعدادات لوحة الإدارة</h1><p class="muted">أكمل بيانات Supabase في ملف config.js أولاً، واتبع SETUP_AR.md.</p>';
      return false;
    }

    supabase = window.supabase.createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      }
    });

    return true;
  }

  // ============================================
  // START
  // ============================================
  if (!initSupabase()) return;

  // Initialize auth (auth.js handles its own init)
  // Wait for DOM ready then start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Add initial variant
  addVariant();
})();

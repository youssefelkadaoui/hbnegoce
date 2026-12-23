/* الكتالوج: يجلب المنتجات من Supabase (لوحة المدير) مع بيانات افتراضية من products-data.js */
const catalogStorageVersion = 'admin-only-v2'; // Updated version to force refresh

function normalizeProductImageUrl(value) {
  return window.HBImages.normalize(value);
}

function normalizeCatalogProduct(product) {
  const normalized = { ...product };
  normalized.image = normalizeProductImageUrl(normalized.image);
  if (Array.isArray(normalized.images)) normalized.images = normalized.images.map(normalizeProductImageUrl);
  if (Array.isArray(normalized.variants)) normalized.variants = normalized.variants.map(variant => ({ ...variant, image: normalizeProductImageUrl(variant.image) }));
  return normalized;
}

// تحويل بيانات products-data.js إلى تنسيق الكتالوج
function getDefaultProducts() {
  if (!window.HBProductsData) {
    console.warn('[Catalog] HBProductsData not loaded yet');
    return [];
  }
  
  const allProducts = window.HBProductsData.getAllProducts();
  console.log('[Catalog] Found default products:', allProducts.length);
  return allProducts.map(p => ({
    id: p.id,
    payload: {
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: p.price,
      oldPrice: p.oldPrice,
      image: p.images?.[0] || (p.variants?.[0]?.image) || '',
      images: p.images || [],
      variants: p.variants || [{ index: 1, name: p.name, image: p.images?.[0] || '' }],
      stockStatus: p.stockStatus || 'unlimited',
      badge: p.stockQuantity > 0 ? 'جديد' : '',
      desc: p.shortDescription || p.description || '',
      specs: p.specs || {}
    }
  }));
}

function getCatalogProducts() {
  try {
    // Force clear old version cache
    if (localStorage.getItem('hb_catalog_storage_version') !== catalogStorageVersion) {
      console.log('[Catalog] Clearing old cache, version mismatch');
      localStorage.removeItem('hb_catalog_products');
      localStorage.removeItem('hb_remote_catalog');
      localStorage.setItem('hb_catalog_storage_version', catalogStorageVersion);
    }
    
    const remoteCatalog = JSON.parse(localStorage.getItem('hb_remote_catalog') || 'null');
    const remoteProducts = Array.isArray(remoteCatalog) ? remoteCatalog.map(normalizeCatalogProduct) : [];
    
    console.log('[Catalog] Remote products from Supabase:', remoteProducts.length);
    
    // إذا كان الكتالوج من Supabase فارغ، استخدم المنتجات الافتراضية
    if (remoteProducts.length === 0) {
      const defaultProducts = getDefaultProducts();
      if (defaultProducts.length > 0) {
        console.log('[Catalog] Using default products from products-data.js:', defaultProducts.length);
        return defaultProducts;
      }
    }
    
    return remoteProducts;
  } catch (error) {
    console.error('[Catalog] Error loading products:', error);
    // في حالة الخطأ، جرب المنتجات الافتراضية
    const defaultProducts = getDefaultProducts();
    return defaultProducts.length > 0 ? defaultProducts : [];
  }
}

// Force refresh function for debugging
window.refreshCatalog = function() {
  localStorage.removeItem('hb_catalog_products');
  localStorage.removeItem('hb_remote_catalog');
  localStorage.removeItem('hb_catalog_storage_version');
  location.reload();
};

let products = getCatalogProducts();
console.log('[Catalog] Final products loaded:', products.length);

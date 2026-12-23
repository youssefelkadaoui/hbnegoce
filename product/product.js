const params = new URLSearchParams(window.location.search);
let productId = Number(params.get('id'));
if (!productId) productId = Number(sessionStorage.getItem('hb_lastProduct'));
let product = products.find(p => p.id === productId);

function fmtPrice(n) {
  try { return n.toLocaleString('ar'); } catch (e) { return String(n); }
}

const cartItems = document.getElementById('cartItems');
const cartCount = document.getElementById('cartCount');
const cartSubtotal = document.getElementById('cartSubtotal');
const cartTotal = document.getElementById('cartTotal');
const cartSidebar = document.getElementById('cartSidebar');
const cartOverlay = document.getElementById('cartOverlay');
const cartBtn = document.getElementById('cartBtn');
const closeCart = document.getElementById('closeCart');
const closeCartBtn = document.getElementById('closeCartBtn');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');
const checkoutModal = document.getElementById('checkoutModal');
const closeCheckout = document.getElementById('closeCheckout');
const checkoutBtn = document.getElementById('checkoutBtn');
const checkoutSummary = document.getElementById('checkoutSummary');
const checkoutForm = document.getElementById('orderForm');
const infoBtn = document.getElementById('infoBtn');
const socialPopup = document.getElementById('socialPopup');
const socialPopupClose = document.getElementById('socialPopupClose');

let cart = JSON.parse(localStorage.getItem('hb_cart')) || [];
let toastTimeout;
let selectedQty = 1;
let selectedVariantIndex = 0;

function showToast(message) {
  toastMsg.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2800);
}

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  cartCount.textContent = count;
  cartCount.style.display = count > 0 ? 'grid' : 'none';
}

function renderCart() {
  if (!cart.length) {
    cartItems.innerHTML = '<div class="cart-empty"><i class="fas fa-shopping-bag"></i><p>سلتك فارغة حالياً</p><span class="cart-empty-sub">أضف منتجات للبدء في التسوق</span></div>';
    cartSubtotal.textContent = '0 درهم';
    cartTotal.textContent = '0 درهم';
    checkoutBtn.disabled = true;
    return;
  }
  checkoutBtn.disabled = false;
  cartItems.innerHTML = cart.map((item) => `
    <div class="cart-item">
      <div class="cart-item-row">
        <div class="cart-item-image"><img src="${item.image}" alt="${item.name}" /></div>
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <p class="cart-item-variant">رقم ${item.variant}</p>
          <p class="cart-item-brand">${item.brand}</p>
          <p class="cart-item-price">${fmtPrice(item.price)} درهم</p>
        </div>
      </div>
      <div class="cart-item-actions">
        <div class="cart-item-qty">
          <button class="qty-down" data-id="${item.id}" data-variant="${item.variantIndex}">−</button>
          <span>${item.qty}</span>
          <button class="qty-up" data-id="${item.id}" data-variant="${item.variantIndex}">+</button>
        </div>
        <button class="cart-item-remove" data-id="${item.id}" data-variant="${item.variantIndex}"><i class="fas fa-trash-alt"></i></button>
      </div>
    </div>
  `).join('');
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  cartSubtotal.textContent = `${fmtPrice(subtotal)} درهم`;
  cartTotal.textContent = `${fmtPrice(subtotal)} درهم`;
}

function saveCart() {
  try {
    localStorage.setItem('hb_cart', JSON.stringify(cart));
    updateCartCount();
    renderCart();
    console.log('saveCart: saved', cart);
  } catch (e) {
    console.error('saveCart error', e);
  }
}

function changeQty(productId, variantIndex, delta) {
  const existing = cart.find((item) => item.id === productId && item.variantIndex === variantIndex);
  if (!existing) return;
  existing.qty += delta;
  if (existing.qty <= 0) cart = cart.filter((item) => !(item.id === productId && item.variantIndex === variantIndex));
  saveCart();
}

function removeFromCart(productId, variantIndex) {
  cart = cart.filter((item) => !(item.id === productId && item.variantIndex === variantIndex));
  saveCart();
  showToast('تمت إزالة المنتج من السلة');
}

function openCart() {
  cartSidebar.classList.add('open');
  cartOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCartSidebar() {
  cartSidebar.classList.remove('open');
  cartOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

function openCheckout() {
  if (!cart.length) { showToast('أضف منتجات إلى السلة أولاً'); return; }

  // Track InitiateCheckout event
  if (window.HBTracking) {
    window.HBTracking.trackInitiateCheckout(cart.map(item => ({
      id: item.id,
      name: item.name,
      brand: item.brand,
      category: item.category || '',
      price: item.price,
      qty: item.qty
    })));
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  checkoutSummary.innerHTML = `
    <h4>ملخص الطلب</h4>
    <div style="margin-bottom:12px; padding:10px 12px; border:1px solid rgba(255,255,255,0.12); border-radius:12px; background:rgba(255,255,255,0.03);">
      <div style="font-size:0.8rem; color:#cbbf8a; margin-bottom:6px;">المنتج</div>
      <div style="display:flex; justify-content:space-between; gap:10px; align-items:center;">
        <div>
          <div style="font-weight:700;">${cart[0].name}</div>
          <div style="font-size:0.8rem; color:#d9d9d9;">${cart[0].variant ? 'رقم ' + cart[0].variant : 'بدون خيار'} × ${cart[0].qty}</div>
        </div>
        <div style="font-weight:700; color:#fff;">${fmtPrice(cart[0].price * cart[0].qty)} درهم</div>
      </div>
    </div>
    <ul>${cart.map((item) => `<li><span>${item.name} ${item.variant ? '(رقم ' + item.variant + ')' : ''} × ${item.qty}</span><span>${fmtPrice(item.price * item.qty)} درهم</span></li>`).join('')}</ul>
    <div class="cart-total" style="margin-top:12px;"><span>الإجمالي</span><span>${fmtPrice(total)} درهم</span></div>
  `;
  checkoutModal.classList.add('open');
  checkoutModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('checkout-open');
  requestAnimationFrame(() => document.getElementById('fullName')?.focus());
}

function closeCheckoutModal() {
  checkoutModal.classList.remove('open');
  checkoutModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('checkout-open');
}

function buyNowFromPage() {
  if (!product) return;
  const variant = product.variants[selectedVariantIndex];
  const existing = cart.find(item => item.id === product.id && item.variantIndex === selectedVariantIndex);
  if (existing) {
    existing.qty += selectedQty;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      brand: product.brand,
      price: product.price,
      image: variant.image,
      variant: variant.index,
      variantIndex: selectedVariantIndex,
      qty: selectedQty
    });
  }
  try {
    saveCart();
    console.log('buyNowFromPage: cart set', cart);
  } catch (e) {
    console.error('buyNowFromPage error', e);
  }

  // Track AddToCart event
  if (window.HBTracking && product) {
    window.HBTracking.trackAddToCart({
      id: product.id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price
    }, selectedQty);
  }

  openCheckout();
  showToast(`تمت إضافة ${product.name} (رقم ${variant.index}) إلى طلب الشراء`);
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#buyNowBtn')) {
    e.preventDefault();
    buyNowFromPage();
    return;
  }
  const up = e.target.closest('.qty-up');
  if (up) { changeQty(Number(up.dataset.id), Number(up.dataset.variant), 1); return; }
  const down = e.target.closest('.qty-down');
  if (down) { changeQty(Number(down.dataset.id), Number(down.dataset.variant), -1); return; }
  const remove = e.target.closest('.cart-item-remove');
  if (remove) removeFromCart(Number(remove.dataset.id), Number(remove.dataset.variant));
});

if (cartBtn) {
  cartBtn.style.display = 'none';
  cartBtn.setAttribute('aria-hidden', 'true');
}
if (cartSidebar) cartSidebar.style.display = 'none';
if (cartOverlay) cartOverlay.style.display = 'none';
if (closeCart) closeCart.style.display = 'none';
if (closeCartBtn) closeCartBtn.style.display = 'none';
if (checkoutBtn) checkoutBtn.style.display = 'none';

closeCheckout.addEventListener('click', closeCheckoutModal);
infoBtn.addEventListener('click', () => { socialPopup.classList.add('open'); });
socialPopupClose.addEventListener('click', () => { socialPopup.classList.remove('open'); });
socialPopup.addEventListener('click', (e) => { if (e.target === socialPopup) socialPopup.classList.remove('open'); });

checkoutForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = document.getElementById('fullName').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();

  if (!cart.length) {
    showToast('سلة الطلب فارغة');
    return;
  }

  if (!name || !phone || !address) {
    showToast('يرجى تعبئة جميع الحقول المطلوبة');
    return;
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const orderData = {
    orderId: `HB-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    customer: {
      name,
      phone,
      address
    },
    items: cart.map(item => ({
      id: item.id,
      name: item.name,
      brand: item.brand,
      price: item.price,
      image: item.image,
      variant: item.variant,
      variantIndex: item.variantIndex,
      qty: item.qty
    })),
    total,
    currency: 'MAD',
    createdAt: new Date().toISOString()
  };

  const submitButton = document.getElementById('submitBtn');
  submitButton.disabled = true;
  submitButton.textContent = 'جاري الإرسال...';
  try {
    await fetch(window.HB_ORDER_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ name, phone, address, imageLinks: [...new Set(orderData.items.map(item => item.image).filter(Boolean))].join('\n') })
    });
    localStorage.setItem('hb_last_order', JSON.stringify(orderData));
    localStorage.setItem('hb_pending_purchase', orderData.orderId);
    cart = [];
    saveCart();
    closeCheckoutModal();
    closeCartSidebar();
    window.location.assign('../thank-you/thank-you.html');
  } catch (error) {
    console.error('Order submission failed:', error);
    submitButton.disabled = false;
    submitButton.textContent = 'تأكيد الطلب';
    showToast('تعذر إرسال الطلب. تحقق من الاتصال وحاول مجدداً.');
  }
});

document.getElementById('addAnotherProduct')?.addEventListener('click', () => {
  closeCheckoutModal();
  window.location.href = '../../index.html#products';
});

function renderNotFound() {
  document.getElementById('productContent').innerHTML = '<div style="text-align:center;padding:100px 0;color:var(--soft);"><i class="fas fa-exclamation-triangle" style="font-size:2rem;margin-bottom:12px;display:block;color:var(--blue);"></i><p style="font-weight:700;">المنتج غير موجود</p><p style="margin-top:8px;font-size:0.9rem;">جارٍ تحويلك إلى صفحة المنتجات...</p><a href="../index.html#products" class="btn-primary" style="margin-top:16px;display:inline-flex;">العودة للمنتجات</a></div>';
  setTimeout(() => { window.location.href = '../index.html#products'; }, 2500);
}

if (product) {
  renderProductPage();
} else {
  // قد يكون الكتالوج ما زال قيد المزامنة من Supabase
  document.getElementById('productContent').innerHTML = '<div style="text-align:center;padding:100px 0;color:var(--soft);"><i class="fas fa-circle-notch fa-spin" style="font-size:2rem;margin-bottom:12px;display:block;color:var(--blue);"></i><p>جارٍ تحميل المنتج...</p></div>';
  let redirected = false;
  const retry = () => {
    const found = products.find(p => p.id === productId);
    if (found) {
      product = found;
      window.removeEventListener('hb-catalog-updated', retry);
      renderProductPage();
    } else if (!redirected) {
      redirected = true;
      window.removeEventListener('hb-catalog-updated', retry);
      renderNotFound();
    }
  };
  window.addEventListener('hb-catalog-updated', retry);
  setTimeout(retry, 8000);
}

function renderProductPage() {
try {
  document.title = `HB.negoce | ${product.name}`;
  const pageDescription = document.querySelector('meta[name="description"]');
  if (pageDescription) {
    pageDescription.setAttribute('content', `${product.name} من ${product.brand} لدى HB.negoce. ${product.desc} اطلب الآن مع التوصيل إلى جميع مدن المغرب.`);
  }

  // Track ViewContent event when product page loads
  if (window.HBTracking && product) {
    window.HBTracking.trackViewContent({
      id: product.id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price
    });
  }
  const allImages = product.images && product.images.length ? product.images : [product.image];
  const variants = product.variants || [{ index: 0, name: '', image: allImages[0] }];
  const stockIsLimited = product.stockStatus === 'limited';

  document.getElementById('productContent').innerHTML = `
    <div class="pd-layout">
      <div class="pd-gallery">
        <div class="pd-main-image">
          <img id="mainImage" src="${allImages[0] || variants[0].image}" alt="${product.name}" />
        </div>
        <div class="pd-thumbnails">
          ${allImages.map((img, i) => `<div class="pd-thumb ${i === 0 ? 'active' : ''}" data-index="${i}"><img src="${img}" alt="${product.name}" /></div>`).join('')}
        </div>
      </div>
      <div class="pd-details">
        <span class="pd-brand">${product.brand}</span>
        <h1 class="pd-name">${product.name}</h1>
        ${product.salesTitle ? `<h2 class="pd-sales-title">${product.salesTitle}</h2>` : ''}
        <p class="pd-desc">${product.desc}</p>
        ${product.salesDesc ? `<p class="pd-sales-desc">${product.salesDesc}</p>` : ''}
        <div class="pd-price">${product.oldPrice ? `<span class="pd-old-price">${fmtPrice(product.oldPrice)} درهم</span>` : ''} ${fmtPrice(product.price)} درهم</div>
        <div class="pd-stock ${stockIsLimited ? 'pd-limited-stock' : 'pd-unlimited-stock'}"><i class="fas fa-${stockIsLimited ? 'fire' : 'boxes-stacked'}"></i> ${stockIsLimited ? 'الكمية محدودة' : 'الكمية غير محدودة'}</div>
        <div class="pd-specs">
          ${product.specs.map(s => s === 'الاعلى جودة...بلامنازع.' ? `<div class="pd-spec pd-spec-quality"><i class="fas fa-star"></i> ${s}</div>` : `<div class="pd-spec"><i class="fas fa-check"></i> ${s}</div>`).join('')}
        </div>
        ${product.orderBenefits?.length ? `<div class="pd-order-benefits"><strong><i class="fas fa-gift"></i> مميزات خاصة لطلبك اليوم</strong><ul>${product.orderBenefits.map(benefit => `<li><i class="fas fa-check-circle"></i>${benefit}</li>`).join('')}</ul></div>` : ''}

        <div class="pd-variants" id="pdVariants">
          <div class="pd-variants-grid">
            ${variants.map((v, i) => `
              <button class="pd-variant ${i === 0 ? 'active' : ''}" data-index="${i}" title="${v.name || 'الخيار ' + (i+1)}" aria-label="${v.name || 'الخيار ' + (i+1)}">
                <img class="pd-variant-img" src="${v.image}" alt="${v.name || ''}" />
                <span class="pd-variant-name">${v.name || 'الخيار ' + (i + 1)}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="pd-qty-section">
          <span class="pd-qty-label">الكمية</span>
          <div class="pd-qty-selector">
            <button class="pd-qty-btn" id="qtyMinus">−</button>
            <span class="pd-qty-value" id="qtyValue">1</span>
            <button class="pd-qty-btn" id="qtyPlus">+</button>
          </div>
        </div>
        <div class="pd-actions">
          <div class="pd-sticky-order-info">
            <span class="pd-sticky-product-name">${product.name}</span>
            <strong class="pd-sticky-product-price">${fmtPrice(product.price)} د.م</strong>
          </div>
          <button type="button" class="btn-primary pd-add-btn pd-sticky-order-btn" id="buyNowBtn">
            <i class="fas fa-bag-shopping"></i> اطلب الآن
          </button>
        </div>
        <div class="pd-guarantees">
          <div><i class="fas fa-truck"></i> الشحن في اقل من 48 ساعة</div>
          <div><i class="fas fa-shield-alt"></i> جودة ممتازة</div>

        </div>
      </div>
    </div>
  `;

  const mainImage = document.getElementById('mainImage');
  const thumbs = document.querySelectorAll('.pd-thumb');
  const variantBtns = document.querySelectorAll('.pd-variant');
  const qtyMinus = document.getElementById('qtyMinus');
  const qtyPlus = document.getElementById('qtyPlus');
  const qtyValue = document.getElementById('qtyValue');
  const stickyProductPrice = document.querySelector('.pd-sticky-product-price');
  const stickyOrderBar = document.querySelector('.pd-actions');
  if (stickyOrderBar) document.body.appendChild(stickyOrderBar);

  // Variant selection
  variantBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      variantBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedVariantIndex = Number(btn.dataset.index);
      const variant = variants[selectedVariantIndex];
      mainImage.src = variant.image;
      // Update active thumb
      thumbs.forEach((t, i) => t.classList.toggle('active', i === selectedVariantIndex));
    });
  });

  // Thumbnail click
  thumbs.forEach(thumb => {
    thumb.addEventListener('click', () => {
      thumbs.forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      const idx = Number(thumb.dataset.index);
      mainImage.src = allImages[idx];
      // Find matching variant
      const variantIdx = variants.findIndex(v => v.image === allImages[idx]);
      if (variantIdx >= 0) {
        variantBtns.forEach(b => b.classList.remove('active'));
        variantBtns[variantIdx].classList.add('active');
        selectedVariantIndex = variantIdx;
      }
    });
  });

  // Keep the total in the fixed order bar in sync with the selected quantity.
  function updateOrderBarPrice() {
    const total = product.price * selectedQty;
    stickyProductPrice.textContent = `${fmtPrice(total)} د.م`;
    stickyProductPrice.setAttribute('aria-label', `إجمالي ${selectedQty} قطعة: ${fmtPrice(total)} درهم`);
  }

  qtyMinus.addEventListener('click', () => {
    if (selectedQty > 1) {
      selectedQty--;
      qtyValue.textContent = selectedQty;
      updateOrderBarPrice();
    }
  });
  qtyPlus.addEventListener('click', () => {
    if (selectedQty < 99) {
      selectedQty++;
      qtyValue.textContent = selectedQty;
      updateOrderBarPrice();
    }
  });
  // Inject dynamic Product JSON-LD into <head> for rich results
  try {
    const productJson = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      image: allImages,
      description: (product.desc || '').slice(0, 300),
      sku: product.sku || String(product.id),
      mpn: product.mpn || undefined,
      brand: { "@type": "Brand", name: product.brand },
      offers: {
        "@type": "Offer",
        url: window.location.href,
        priceCurrency: "MAD",
        price: (product.price !== undefined ? String(product.price) : "0"),
        availability: (product.inStock === false) ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition"
      }
    };

    if (product.rating || product.aggregateRating) {
      const agg = product.aggregateRating || (product.rating ? { ratingValue: String(product.rating), reviewCount: String(product.reviewCount || 0) } : null);
      if (agg) productJson.aggregateRating = Object.assign({ "@type": "AggregateRating" }, agg);
    }

    if (Array.isArray(product.reviews) && product.reviews.length) {
      productJson.review = product.reviews.map(r => ({
        "@type": "Review",
        author: r.author || r.name || 'عميل',
        datePublished: r.datePublished || undefined,
        reviewBody: r.reviewBody || r.text || '',
        reviewRating: r.rating ? { "@type": "Rating", ratingValue: String(r.rating), bestRating: r.bestRating || '5', worstRating: r.worstRating || '1' } : undefined
      }));
    }

    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(productJson);
    document.head.appendChild(s);
    console.log('product.js: injected Product JSON-LD');
  } catch (e) { console.error('product.js: failed to inject Product JSON-LD', e); }
} catch (e) {
  document.getElementById('productContent').innerHTML = '<div style="text-align:center;padding:60px 0;color:var(--soft);"><i class="fas fa-exclamation-triangle" style="font-size:2rem;margin-bottom:12px;display:block;color:var(--blue);"></i><p>تعذر تحميل المنتج</p><a href="../index.html#products" class="btn-primary" style="margin-top:16px;display:inline-flex;">العودة للمنتجات</a></div>';
}
}

const bgVideo = document.querySelector('.video-bg');
if (bgVideo) {
  bgVideo.muted = true;
  bgVideo.defaultMuted = true;
  bgVideo.setAttribute('playsinline', '');
  const hideIfNotPlaying = () => {
    setTimeout(() => {
      if (bgVideo.paused) bgVideo.style.visibility = 'hidden';
    }, 400);
  };
  const tryPlay = () => {
    const p = bgVideo.play();
    if (p) p.catch(() => {});
    hideIfNotPlaying();
  };
  bgVideo.addEventListener('playing', () => { bgVideo.style.visibility = 'visible'; });
  bgVideo.addEventListener('loadeddata', tryPlay);
  bgVideo.addEventListener('canplay', tryPlay);
  window.addEventListener('load', tryPlay);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tryPlay(); });
  window.addEventListener('touchstart', tryPlay, { once: true });
  window.addEventListener('scroll', tryPlay, { once: true });
  tryPlay();
}

const waFloat = document.getElementById('waFloat');
if (waFloat) setTimeout(() => waFloat.classList.add('show'), 1200);

saveCart();

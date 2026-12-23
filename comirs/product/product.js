/**
 * HB.negoce - Product Page Logic
 * Direct order form on product page (no cart)
 */

const params = new URLSearchParams(window.location.search);
let productId = Number(params.get('id'));
if (!productId) productId = Number(sessionStorage.getItem('hb_lastProduct'));
let product = products.find(p => p.id === productId);

function fmtPrice(n) {
  try { return n.toLocaleString('ar'); } catch (e) { return String(n); }
}

const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');
const infoBtn = document.getElementById('infoBtn');
const socialPopup = document.getElementById('socialPopup');
const socialPopupClose = document.getElementById('socialPopupClose');

let toastTimeout;
let selectedQty = 1;
let selectedVariantIndex = 0;

function showToast(message) {
  toastMsg.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2800);
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString('ar-MA');
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

infoBtn.addEventListener('click', () => { socialPopup.classList.add('open'); });
socialPopupClose.addEventListener('click', () => { socialPopup.classList.remove('open'); });
socialPopup.addEventListener('click', (e) => { if (e.target === socialPopup) socialPopup.classList.remove('open'); });

function renderNotFound() {
  document.getElementById('productContent').innerHTML = `
    <div style="text-align:center;padding:100px 0;color:var(--soft);">
      <i class="fas fa-exclamation-triangle" style="font-size:2rem;margin-bottom:12px;display:block;color:var(--blue);"></i>
      <p style="font-weight:700;">المنتج غير موجود</p>
      <p style="margin-top:8px;font-size:0.9rem;">جارٍ تحويلك إلى صفحة المنتجات...</p>
      <a href="../index.html#products" class="btn-primary" style="margin-top:16px;display:inline-flex;">العودة للمنتجات</a>
    </div>
  `;
  setTimeout(() => { window.location.href = '../index.html#products'; }, 2500);
}

if (product) {
  renderProductPage();
} else {
  document.getElementById('productContent').innerHTML = `
    <div style="text-align:center;padding:100px 0;color:var(--soft);">
      <i class="fas fa-circle-notch fa-spin" style="font-size:2rem;margin-bottom:12px;display:block;color:var(--blue);"></i>
      <p>جارٍ تحميل المنتج...</p>
    </div>
  `;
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

    // Calculate total price
    const totalPrice = product.price * selectedQty;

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
            ${Object.entries(product.specs || {}).map(([key, value]) => `<div class="pd-spec"><i class="fas fa-check"></i> <strong>${key}:</strong> ${value}</div>`).join('')}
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
              <button class="pd-qty-btn" id="qtyMinus" aria-label="تقليل الكمية">−</button>
              <span class="pd-qty-value" id="qtyValue">${selectedQty}</span>
              <button class="pd-qty-btn" id="qtyPlus" aria-label="زيادة الكمية">+</button>
            </div>
          </div>

          <!-- Order Form Directly on Product Page -->
          <section class="pd-order-section" aria-labelledby="order-title">
            <h2 id="order-title" class="pd-order-title"><i class="fas fa-clipboard-check"></i> إتمام الطلب</h2>
            <form id="orderForm" class="pd-order-form" novalidate>
              <div class="order-form-row">
                <div class="order-form-group">
                  <label for="fullName"><i class="fas fa-user"></i> الاسم الكامل <span class="required">*</span></label>
                  <input type="text" id="fullName" name="name" placeholder="أدخل اسمك الكامل" required autocomplete="name">
                </div>
                <div class="order-form-group">
                  <label for="phone"><i class="fas fa-phone"></i> رقم الهاتف <span class="required">*</span></label>
                  <input type="tel" id="phone" name="phone" placeholder="مثال: 06XX XX XX XX" required inputmode="numeric" pattern="[0-9]{10,15}" minlength="10" maxlength="15" autocomplete="tel" oninput="this.value=this.value.replace(/[^0-9]/g, '')">
                </div>
              </div>
              <div class="order-form-group">
                <label for="address"><i class="fas fa-map-marker-alt"></i> العنوان الكامل <span class="required">*</span></label>
                <input type="text" id="address" name="address" placeholder="العنوان، المدينة، الحي، رقم المنزل..." required autocomplete="address-line1">
              </div>
              <div class="order-form-group">
                <label for="notes"><i class="fas fa-sticky-note"></i> ملاحظات (اختياري)</label>
                <textarea id="notes" name="notes" placeholder="أي ملاحظات خاصة بالتوصيل، وقت مفضل، رقم الطابق، إلخ..." rows="3"></textarea>
              </div>

              <!-- Order Summary -->
              <div class="order-summary" id="orderSummary">
                <h3><i class="fas fa-receipt"></i> ملخص الطلب</h3>
                <div class="summary-item">
                  <span>${product.name}${variants[selectedVariantIndex]?.name ? ` (${variants[selectedVariantIndex].name})` : ''} × ${selectedQty}</span>
                  <span id="summaryPrice">${formatPrice(totalPrice)} درهم</span>
                </div>
                <div class="summary-item summary-total">
                  <span>الإجمالي</span>
                  <span id="summaryTotal">${formatPrice(totalPrice)} درهم</span>
                </div>
              </div>

              <button type="submit" id="submitBtn" class="btn-primary pd-submit-btn">
                <i class="fas fa-paper-plane"></i> تأكيد وإرسال الطلب
              </button>
            </form>
          </section>

          <div class="pd-guarantees">
            <div><i class="fas fa-truck"></i> الشحن في أقل من 48 ساعة</div>
            <div><i class="fas fa-shield-alt"></i> جودة ممتازة</div>
            <div><i class="fas fa-eye"></i> حق المعاينة قبل الدفع</div>
            <div><i class="fas fa-box-open"></i> علبة فاخرة مع كل منتج</div>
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
    const summaryPrice = document.getElementById('summaryPrice');
    const summaryTotal = document.getElementById('summaryTotal');
    const orderForm = document.getElementById('orderForm');
    const submitBtn = document.getElementById('submitBtn');

    // Variant selection
    variantBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        variantBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedVariantIndex = Number(btn.dataset.index);
        const variant = variants[selectedVariantIndex];
        mainImage.src = variant.image;
        thumbs.forEach((t, i) => t.classList.toggle('active', i === selectedVariantIndex));
        updateOrderSummary();
      });
    });

    // Thumbnail click
    thumbs.forEach(thumb => {
      thumb.addEventListener('click', () => {
        thumbs.forEach(t => t.classList.remove('active'));
        thumb.classList.add('active');
        const idx = Number(thumb.dataset.index);
        mainImage.src = allImages[idx];
        const variantIdx = variants.findIndex(v => v.image === allImages[idx]);
        if (variantIdx >= 0) {
          variantBtns.forEach(b => b.classList.remove('active'));
          variantBtns[variantIdx].classList.add('active');
          selectedVariantIndex = variantIdx;
        }
        updateOrderSummary();
      });
    });

    // Quantity controls
    function updateOrderSummary() {
      const total = product.price * selectedQty;
      if (qtyValue) qtyValue.textContent = selectedQty;
      if (summaryPrice) summaryPrice.textContent = `${formatPrice(total)} درهم`;
      if (summaryTotal) summaryTotal.textContent = `${formatPrice(total)} درهم`;
      
      // Update summary item text
      const summaryItem = document.querySelector('.summary-item');
      if (summaryItem) {
        summaryItem.innerHTML = `<span>${product.name}${variants[selectedVariantIndex]?.name ? ` (${variants[selectedVariantIndex].name})` : ''} × ${selectedQty}</span><span>${formatPrice(total)} درهم</span>`;
      }
    }

    qtyMinus.addEventListener('click', () => {
      if (selectedQty > 1) {
        selectedQty--;
        updateOrderSummary();
      }
    });

    qtyPlus.addEventListener('click', () => {
      if (selectedQty < 99) {
        selectedQty++;
        updateOrderSummary();
      }
    });

    // Form submission
    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('fullName').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const address = document.getElementById('address').value.trim();
      const notes = document.getElementById('notes').value.trim();

      if (!name || !phone || !address) {
        showToast('يرجى تعبئة جميع الحقول المطلوبة');
        return;
      }

      const total = product.price * selectedQty;
      const selectedVariant = variants[selectedVariantIndex];

      const orderData = {
        orderId: `HB-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        customer: { name, phone, address, notes },
        items: [{
          id: product.id,
          name: product.name,
          brand: product.brand,
          category: product.category,
          price: product.price,
          image: selectedVariant.image,
          variant: selectedVariant.name,
          variantIndex: selectedVariantIndex,
          qty: selectedQty
        }],
        total,
        currency: 'MAD',
        createdAt: new Date().toISOString()
      };

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الإرسال...';

      try {
        // Send to Google Apps Script
        await fetch(window.HB_ORDER_ENDPOINT, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({ 
            name, 
            phone, 
            address, 
            notes,
            imageLinks: selectedVariant.image 
          })
        });

        // Store order for thank you page
        localStorage.setItem('hb_last_order', JSON.stringify(orderData));
        localStorage.setItem('hb_pending_purchase', orderData.orderId);

        // Track Purchase event
        if (window.HBTracking) {
          window.HBTracking.trackPurchase({
            orderId: orderData.orderId,
            items: orderData.items.map(item => ({
              id: item.id,
              name: item.name,
              brand: item.brand,
              category: item.category || '',
              price: item.price,
              qty: item.qty
            })),
            total: orderData.total,
            currency: orderData.currency
          });
        }

        showToast('تم إرسال طلبك بنجاح! جاري التوجيه...');
        
        setTimeout(() => {
          window.location.href = '../thank-you/thank-you.html';
        }, 1500);

      } catch (error) {
        console.error('Order submission failed:', error);
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> تأكيد وإرسال الطلب';
        showToast('تعذر إرسال الطلب. تحقق من الاتصال وحاول مجدداً.');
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
    document.getElementById('productContent').innerHTML = `
      <div style="text-align:center;padding:60px 0;color:var(--soft);">
        <i class="fas fa-exclamation-triangle" style="font-size:2rem;margin-bottom:12px;display:block;color:var(--blue);"></i>
        <p>تعذر تحميل المنتج</p>
        <a href="../index.html#products" class="btn-primary" style="margin-top:16px;display:inline-flex;">العودة للمنتجات</a>
      </div>
    `;
  }
}

// Background video handling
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
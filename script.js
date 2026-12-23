const grid = document.getElementById('productsGrid'), filters = document.getElementById('filters'), search = document.getElementById('searchInput');
let active = 'all', query = '', cart = JSON.parse(localStorage.getItem('hb_cart') || '[]');
const money = n => `${Number(n).toLocaleString('ar-MA')} د.م`;
const toast = msg => { const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2500); };
function saveCart() { localStorage.setItem('hb_cart', JSON.stringify(cart)); document.getElementById('cartCount').textContent = cart.reduce((sum, item) => sum + item.qty, 0); renderCart(); }
function render() {
  products = getCatalogProducts();
  const categories = ['all', ...new Set(products.map(p => p.category))];
  filters.innerHTML = categories.map(c => `<button class="${c === active ? 'active' : ''}" data-category="${c}">${c === 'all' ? 'الكل' : c}</button>`).join('');
  const categorySection = document.getElementById('categories');
  if (categorySection) {
    categorySection.hidden = !products.length;
    if (products.length) {
      const icons = { 'all': 'fa-solid fa-border-all', 'عطور': 'fa-solid fa-spray-can-sparkles', 'ملابس': 'fa-solid fa-shirt', 'أحذية': 'fa-solid fa-shoe-prints', 'ساعات': 'fa-regular fa-clock', 'إكسسوارات': 'fa-solid fa-gem', 'محافظ': 'fa-solid fa-wallet', 'حقائب': 'fa-solid fa-briefcase' };
      const labels = { 'all': 'كل المنتجات' };
      const esc = value => String(value || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      categorySection.innerHTML = `<div class="container"><div class="section-intro"><span class="eyebrow dark">اختر عالمك</span><h2>أقسام مصممة لأسلوبك</h2></div><div class="category-grid">${categories.map(c => `<button data-filter="${esc(c)}"><i class="${icons[c] || 'fa-solid fa-tag'}"></i><span>${esc(labels[c] || c)}</span></button>`).join('')}</div></div>`;
    }
  }
  const list = products.filter(p => (active === 'all' || p.category === active) && `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
  grid.innerHTML = list.length ? list.map(p => `<article class="product-card" data-id="${p.id}"><div class="product-media">${p.badge ? `<span class="badge">${p.badge}</span>` : ''}<img src="${p.image}" alt="${p.name}" loading="lazy"></div><div class="product-body"><div class="product-brand">${p.brand}</div><h3 class="product-title">${p.name}</h3><p class="product-desc">${p.desc}</p><div class="product-bottom"><div><span class="price">${money(p.price)}</span>${p.oldPrice ? `<span class="old-price">${money(p.oldPrice)}</span>` : ''}</div><button class="add-btn" aria-label="أضف للسلة"><i class="fa-solid fa-plus"></i></button></div></div></article>`).join('') : `<div class="empty">${products.length ? 'لا توجد منتجات مطابقة.<br><small>جرب كلمة بحث أخرى أو فئة مختلفة.</small>' : 'لا توجد منتجات منشورة حالياً.<br><small>نعمل على إضافة مجموعتنا قريباً — تابعنا!</small>'}</div>`;
}
function renderCart() { const target = document.getElementById('cartItems'), total = cart.reduce((sum, item) => sum + item.price * item.qty, 0); target.innerHTML = cart.length ? cart.map(item => `<div class="cart-row"><img src="${item.image}" alt=""><div><h4>${item.name}</h4><p>${money(item.price)} × ${item.qty}</p></div><button class="remove" data-remove="${item.id}"><i class="fa-solid fa-trash"></i></button></div>`).join('') : '<div class="empty">سلتك فارغة حالياً</div>'; document.getElementById('cartTotal').textContent = money(total); }
function add(id) {
  const product = products.find(p => p.id === id);
  const item = cart.find(p => p.id === id);
  if (item) item.qty++; else cart.push({ ...product, qty: 1 });
  saveCart();
  toast('تمت إضافة المنتج إلى السلة');

  // Track AddToCart event
  if (window.HBTracking && product) {
    window.HBTracking.trackAddToCart({
      id: product.id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price
    }, item ? item.qty : 1);
  }
}
const open = id => document.getElementById(id).classList.add('open'), close = id => document.getElementById(id).classList.remove('open');
window.addEventListener('hb-catalog-updated', render);
document.addEventListener('click', event => {
  const cat = event.target.closest('[data-category]'); if (cat) { active = cat.dataset.category; render(); }
  const shortcut = event.target.closest('[data-filter]'); if (shortcut) { active = shortcut.dataset.filter; render(); document.querySelector('#products').scrollIntoView({ behavior: 'smooth' }); }
  const addButton = event.target.closest('.add-btn'); if (addButton) { add(Number(addButton.closest('.product-card').dataset.id)); return; }
  const card = event.target.closest('.product-card'); if (card) { sessionStorage.setItem('hb_lastProduct', card.dataset.id); window.location.href = `product/product.html?id=${card.dataset.id}`; }
  if (event.target.closest('#adminBtn')) window.location.href = 'admin/index.html';
  if (event.target.closest('#cartBtn')) { document.getElementById('cartSidebar').classList.add('open'); document.getElementById('overlay').classList.add('show'); }
  if (event.target.closest('#closeCart') || event.target.id === 'overlay') { document.getElementById('cartSidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }
  if (event.target.closest('[data-close]')) close(event.target.closest('[data-close]').dataset.close);
  const remove = event.target.closest('[data-remove]'); if (remove) { cart = cart.filter(item => item.id !== Number(remove.dataset.remove)); saveCart(); }
});
search.addEventListener('input', event => { query = event.target.value; render(); });
document.getElementById('checkoutBtn').addEventListener('click', () => {
  if (!cart.length) return toast('أضف منتجاً إلى السلة أولاً');

  // Track InitiateCheckout event
  if (window.HBTracking) {
    window.HBTracking.trackInitiateCheckout(cart.map(item => ({
      id: item.id,
      name: item.name,
      brand: item.brand,
      category: item.category,
      price: item.price,
      qty: item.qty
    })));
  }

  open('checkoutModal');
});
document.getElementById('orderForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!cart.length) return toast('أضف منتجاً إلى السلة أولاً');
  const name = document.getElementById('fullName').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const orderData = { orderId: `HB-${Date.now()}`, customer: { name, phone, address }, items: cart, total, currency: 'MAD', createdAt: new Date().toISOString() };
  const submitButton = document.getElementById('submitBtn');
  submitButton.disabled = true;
  submitButton.textContent = 'جاري الإرسال...';
  try {
    await fetch(window.HB_ORDER_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ name, phone, address, imageLinks: [...new Set(cart.map(item => item.image).filter(Boolean))].join('\n') })
    });
    localStorage.setItem('hb_last_order', JSON.stringify(orderData));
    localStorage.setItem('hb_pending_purchase', orderData.orderId);
    cart = [];
    saveCart();
    close('checkoutModal');
    window.location.assign('thank-you/thank-you.html');
  } catch (error) {
    console.error('Order submission failed:', error);
    submitButton.disabled = false;
    submitButton.textContent = 'تأكيد وإرسال الطلب';
    toast('تعذر إرسال الطلب. تحقق من الاتصال وحاول مجدداً.');
  }
});
render(); saveCart();

/**
 * HB.negoce - Main Page Logic
 * Product grid, filtering, search (no cart)
 */

const grid = document.getElementById('productsGrid');
const filters = document.getElementById('filters');
const search = document.getElementById('searchInput');

let active = 'all';
let query = '';
const money = n => `${Number(n).toLocaleString('ar-MA')} د.م`;

const toast = msg => {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2500);
};

function render() {
  products = getCatalogProducts();
  const categories = ['all', ...new Set(products.map(p => p.category))];
  
  filters.innerHTML = categories.map(c => 
    `<button class="${c === active ? 'active' : ''}" data-category="${c}">${c === 'all' ? 'الكل' : c}</button>`
  ).join('');

  const categorySection = document.getElementById('categories');
  if (categorySection) {
    categorySection.hidden = !products.length;
    if (products.length) {
      const icons = { 
        'all': 'fa-solid fa-border-all', 
        'عطور': 'fa-solid fa-spray-can-sparkles', 
        'ملابس': 'fa-solid fa-shirt', 
        'أحذية': 'fa-solid fa-shoe-prints', 
        'ساعات': 'fa-regular fa-clock', 
        'إكسسوارات': 'fa-solid fa-gem', 
        'محافظ': 'fa-solid fa-wallet', 
        'حقائب': 'fa-solid fa-briefcase' 
      };
      const labels = { 'all': 'كل المنتجات' };
      const esc = value => String(value || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      
      categorySection.innerHTML = `
        <div class="container">
          <div class="section-intro">
            <span class="eyebrow dark">اختر عالمك</span>
            <h2>أقسام مصممة لأسلوبك</h2>
          </div>
          <div class="category-grid">
            ${categories.map(c => `
              <button data-filter="${esc(c)}">
                <i class="${icons[c] || 'fa-solid fa-tag'}"></i>
                <span>${esc(labels[c] || c)}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }
  }

  const list = products.filter(p => 
    (active === 'all' || p.category === active) && 
    `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query.toLowerCase())
  );

  grid.innerHTML = list.length 
    ? list.map(p => `
        <article class="product-card" data-id="${p.id}">
          <div class="product-media">
            ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
            <img src="${p.image}" alt="${p.name}" loading="lazy">
          </div>
          <div class="product-body">
            <div class="product-brand">${p.brand}</div>
            <h3 class="product-title">${p.name}</h3>
            <p class="product-desc">${p.desc}</p>
            <div class="product-bottom">
              <div>
                <span class="price">${money(p.price)}</span>
                ${p.oldPrice ? `<span class="old-price">${money(p.oldPrice)}</span>` : ''}
              </div>
            </div>
          </div>
        </article>
      `).join('') 
    : `<div class="empty">
         ${products.length 
           ? 'لا توجد منتجات مطابقة.<br><small>جرب كلمة بحث أخرى أو فئة مختلفة.</small>' 
           : 'لا توجد منتجات منشورة حالياً.<br><small>نعمل على إضافة مجموعتنا قريباً — تابعنا!</small>'
         }
       </div>`;
}

document.addEventListener('click', event => {
  const cat = event.target.closest('[data-category]');
  if (cat) { 
    active = cat.dataset.category; 
    render(); 
    return;
  }

  const shortcut = event.target.closest('[data-filter]');
  if (shortcut) { 
    active = shortcut.dataset.filter; 
    render(); 
    document.querySelector('#products').scrollIntoView({ behavior: 'smooth' }); 
    return;
  }

  const card = event.target.closest('.product-card');
  if (card) { 
    sessionStorage.setItem('hb_lastProduct', card.dataset.id); 
    window.location.href = `product/product.html?id=${card.dataset.id}`; 
    return;
  }

  if (event.target.closest('#adminBtn')) {
    window.location.href = 'admin/admin.html';
  }
});

search.addEventListener('input', event => { 
  query = event.target.value; 
  render(); 
});

window.addEventListener('hb-catalog-updated', render);

render();
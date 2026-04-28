/* ===== HOME PAGE JS ===== */
requireAuth();

let currentPage = 1;
let currentCategory = '';
let currentSort = '';
let currentSearch = '';
let wishlistIds = [];

const token = localStorage.getItem('dn_token');
const user = getUser();

async function apiGet(url) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  return res.json();
}
async function apiPost(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  return res.json();
}
async function apiDelete(url) {
  const res = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
  return res.json();
}

async function loadWishlist() {
  try {
    const data = await apiGet('/api/wishlist');
    wishlistIds = Array.isArray(data) ? data.map(p => p.id) : [];
    const b = document.getElementById('wishBadge');
    if (wishlistIds.length > 0) { b.style.display = 'flex'; b.textContent = wishlistIds.length; }
    else b.style.display = 'none';
  } catch {}
}

async function loadCartBadge() {
  try {
    const data = await apiGet('/api/cart');
    const total = Array.isArray(data) ? data.reduce((s, i) => s + i.quantity, 0) : 0;
    const b = document.getElementById('cartBadge');
    if (total > 0) { b.style.display = 'flex'; b.textContent = total; }
    else b.style.display = 'none';
  } catch {}
}

async function loadProducts() {
  const grid = document.getElementById('productsGrid');
  grid.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
  const params = new URLSearchParams();
  if (currentCategory) params.set('category', currentCategory);
  if (currentSearch) params.set('search', currentSearch);
  if (currentSort) params.set('sort', currentSort);
  params.set('page', currentPage);
  params.set('limit', 12);
  try {
    const data = await fetch(`/api/products?${params}`).then(r => r.json());
    const { products, total, totalPages } = data;
    document.getElementById('resultCount').textContent = `${total} product${total !== 1 ? 's' : ''} found`;
    if (!products || products.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="icon">🔍</div><h3>No products found</h3><p>Try a different category or search term.</p></div>`;
      document.getElementById('pagination').innerHTML = ''; return;
    }
    grid.innerHTML = products.map(p => renderProductCard(p)).join('');
    renderPagination(totalPages);
    attachCardEvents();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="icon">⚠️</div><h3>Failed to load products</h3><p>${err.message}</p></div>`;
  }
}

function renderProductCard(p) {
  const isWishlisted = wishlistIds.includes(p.id);
  const discount = p.originalPrice && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
  return `
  <div class="product-card" data-id="${p.id}">
    <div class="product-card-image">
      <img src="${p.images[0]}" alt="${p.name}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400'" />
      <div class="product-card-badges">
        ${p.isNew ? '<span class="badge badge-new">New</span>' : ''}
        ${discount > 0 ? `<span class="badge badge-sale">-${discount}%</span>` : ''}
        ${p.featured && !p.isNew ? '<span class="badge badge-featured">Featured</span>' : ''}
      </div>
      <button class="product-card-wish ${isWishlisted ? 'active' : ''}" data-pid="${p.id}" title="Add to wishlist">❤️</button>
    </div>
    <div class="product-card-body">
      <p class="product-category">${categoryLabel(p.category)}</p>
      <h3 class="product-name">${p.name}</h3>
      <div class="product-rating">
        ${renderStars(p.rating)}
        <span class="rating-count">(${p.reviewCount})</span>
      </div>
      <div class="product-price">
        <span class="price-current">${formatPrice(p.price)}</span>
        ${p.originalPrice && p.originalPrice > p.price ? `<span class="price-original">${formatPrice(p.originalPrice)}</span>` : ''}
        ${discount > 0 ? `<span class="price-discount">Save ${discount}%</span>` : ''}
      </div>
    </div>
    <div class="product-card-footer">
      <button class="btn btn-primary btn-sm add-cart-btn" data-pid="${p.id}">🛒 Add to Cart</button>
    </div>
  </div>`;
}

function renderPagination(totalPages) {
  const el = document.getElementById('pagination');
  if (totalPages <= 1) { el.innerHTML = ''; return; }
  let html = `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="goPage(${currentPage - 1})">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) {
      html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
    } else if (Math.abs(i - currentPage) === 2) html += `<span style="padding:0 4px;color:var(--text-muted)">…</span>`;
  }
  html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="goPage(${currentPage + 1})">›</button>`;
  el.innerHTML = html;
}

window.goPage = (p) => { currentPage = p; loadProducts(); window.scrollTo({ top: document.getElementById('shopSection').offsetTop - 80, behavior: 'smooth' }); };

function attachCardEvents() {
  document.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.product-card-wish') || e.target.closest('.add-cart-btn')) return;
      window.location.href = `/product.html?id=${card.dataset.id}`;
    });
  });
  document.querySelectorAll('.product-card-wish').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const pid = btn.dataset.pid;
      try {
        if (wishlistIds.includes(pid)) {
          await apiDelete(`/api/wishlist/${pid}`);
          wishlistIds = wishlistIds.filter(id => id !== pid);
          btn.classList.remove('active');
          showToast('Removed from wishlist', 'info');
        } else {
          await apiPost('/api/wishlist', { productId: pid });
          wishlistIds.push(pid);
          btn.classList.add('active');
          showToast('Added to wishlist ❤️', 'success');
        }
        const b = document.getElementById('wishBadge');
        if (wishlistIds.length > 0) { b.style.display = 'flex'; b.textContent = wishlistIds.length; } else b.style.display = 'none';
      } catch { showToast('Error updating wishlist', 'error'); }
    });
  });
  document.querySelectorAll('.add-cart-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      btn.disabled = true; btn.textContent = 'Adding…';
      try {
        await apiPost('/api/cart', { productId: btn.dataset.pid, quantity: 1 });
        showToast('Added to cart 🛒', 'success');
        await loadCartBadge();
      } catch { showToast('Error adding to cart', 'error'); }
      btn.disabled = false; btn.textContent = '🛒 Add to Cart';
    });
  });
}

// Category sidebar links
document.querySelectorAll('.sidebar-nav-link').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-nav-link').forEach(l => l.classList.remove('active'));
    link.classList.add('active');
    currentCategory = link.dataset.cat;
    currentPage = 1;
    const labels = { '': 'All Products', 'living-room': 'Living Room', bedroom: 'Bedroom', dining: 'Dining', office: 'Office', outdoor: 'Outdoor', decor: 'Decor', lighting: 'Lighting', storage: 'Storage' };
    document.getElementById('catTitle').textContent = labels[currentCategory] || 'Products';
    loadProducts();
  });
});

// Sort
document.getElementById('sortSelect').addEventListener('change', (e) => {
  currentSort = e.target.value; currentPage = 1; loadProducts();
});

// Live search
const searchInput = document.getElementById('searchInput');
const suggestionsEl = document.getElementById('searchSuggestions');
const doSearch = debounce(async (q) => {
  if (q.length < 2) { suggestionsEl.classList.remove('show'); return; }
  const data = await fetch(`/api/products/search-suggestions?q=${encodeURIComponent(q)}`).then(r => r.json());
  if (!data.length) { suggestionsEl.classList.remove('show'); return; }
  suggestionsEl.innerHTML = data.map(p => `
    <div class="suggestion-item" onclick="window.location.href='/product.html?id=${p.id}'">
      <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=80'" />
      <div class="suggestion-info"><div class="name">${p.name}</div><div class="cat">${categoryLabel(p.category)}</div></div>
      <div class="suggestion-price">${formatPrice(p.price)}</div>
    </div>`).join('');
  suggestionsEl.classList.add('show');
}, 280);

searchInput.addEventListener('input', (e) => { currentSearch = e.target.value.trim(); doSearch(currentSearch); });
searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { suggestionsEl.classList.remove('show'); currentPage = 1; loadProducts(); } });
document.addEventListener('click', (e) => { if (!e.target.closest('.search-bar')) suggestionsEl.classList.remove('show'); });

// Parse URL params
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('cat')) {
  currentCategory = urlParams.get('cat');
  document.querySelectorAll('.sidebar-nav-link').forEach(l => { l.classList.remove('active'); if (l.dataset.cat === currentCategory) l.classList.add('active'); });
}
if (urlParams.get('search')) { currentSearch = urlParams.get('search'); searchInput.value = currentSearch; }

// Init — load wishlist FIRST so heart icons render correctly, then products
(async () => {
  await loadWishlist();
  loadCartBadge();
  loadProducts();
  renderHistory('recentSection');
})();


requireAuth();
const token = localStorage.getItem('dn_token');

async function loadWishlist() {
  const grid = document.getElementById('wishlistGrid');
  try {
    const res = await fetch('/api/wishlist', { headers: { Authorization: `Bearer ${token}` } });
    const items = await res.json();
    if (!items.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="icon">❤️</div><h3>Your wishlist is empty</h3><p>Save items you love to find them easily later.</p><a href="/home.html" class="btn btn-primary" style="margin-top:16px;">Browse Products</a></div>`;
      return;
    }
    grid.innerHTML = items.map(p => {
      const discount = p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
      return `
      <div class="product-card" onclick="window.location.href='/product.html?id=${p.id}'" style="cursor:pointer;">
        <div class="product-card-image">
          <img src="${p.images[0]}" alt="${p.name}" />
          ${discount > 0 ? `<div class="product-card-badges"><span class="badge badge-sale">-${discount}%</span></div>` : ''}
        </div>
        <div class="product-card-body">
          <p class="product-category">${categoryLabel(p.category)}</p>
          <h3 class="product-name">${p.name}</h3>
          <div class="product-price">
            <span class="price-current">${formatPrice(p.price)}</span>
            ${p.originalPrice > p.price ? `<span class="price-original">${formatPrice(p.originalPrice)}</span>` : ''}
          </div>
        </div>
        <div class="product-card-footer" style="display:flex;gap:10px;">
          <button class="btn btn-primary btn-sm" style="flex:1;" onclick="moveToCart(event, '${p.id}')">🛒 Move to Cart</button>
          <button class="btn btn-ghost btn-sm btn-icon" onclick="removeWish(event, '${p.id}')">🗑</button>
        </div>
      </div>`;
    }).join('');
  } catch { grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Error loading wishlist</h3></div>`; }
}

window.moveToCart = async (e, pid) => {
  e.stopPropagation();
  try {
    await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ productId: pid, quantity: 1 }) });
    await fetch(`/api/wishlist/${pid}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    showToast('Moved to cart 🛒', 'success');
    loadWishlist();
  } catch { showToast('Error moving item', 'error'); }
};

window.removeWish = async (e, pid) => {
  e.stopPropagation();
  try {
    await fetch(`/api/wishlist/${pid}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    showToast('Removed from wishlist', 'info');
    loadWishlist();
  } catch { showToast('Error removing item', 'error'); }
};

loadWishlist();

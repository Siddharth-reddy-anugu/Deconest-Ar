requireAuth();
const token = localStorage.getItem('dn_token');
let cartItems = [];
let couponDiscount = 0;
let couponCode = null;
const COUPONS = { 'SAVE10': 10, 'DECO15': 15, 'NEST20': 20 };

const apiAuth = async (url, opts = {}) => {
  const res = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers||{}) } });
  return res.json();
};

async function loadCart() {
  document.getElementById('cartItems').innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
  try {
    cartItems = await apiAuth('/api/cart');
    renderCart();
  } catch { document.getElementById('cartItems').innerHTML = '<div class="empty-state"><div class="icon">⚠️</div><h3>Failed to load cart</h3></div>'; }
}

function renderCart() {
  const el = document.getElementById('cartItems');
  if (!cartItems.length) {
    el.innerHTML = `<div class="empty-state"><div class="icon">🛒</div><h3>Your cart is empty</h3><p>Browse our collection and add items you love.</p><a href="/home.html" class="btn btn-primary" style="margin-top:16px;">Start Shopping</a></div>`;
    updateSummary(); return;
  }
  el.innerHTML = cartItems.map(item => {
    const p = item.product;
    return `<div class="cart-item">
      <div class="cart-item-img"><img src="${p.images[0]}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=200'" /></div>
      <div class="cart-item-info">
        <div class="cart-item-name"><a href="/product.html?id=${p.id}" style="color:var(--text);">${p.name}</a></div>
        <div class="cart-item-meta">${item.color ? 'Color: ' + item.color : ''}</div>
        <div class="cart-item-actions">
          <div class="qty-control">
            <button class="qty-btn" onclick="updateQty('${p.id}', ${item.quantity - 1})">−</button>
            <input class="qty-input" type="number" value="${item.quantity}" min="1" onchange="updateQty('${p.id}', this.value)" style="width:44px;" />
            <button class="qty-btn" onclick="updateQty('${p.id}', ${item.quantity + 1})">+</button>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="removeItem('${p.id}')">🗑 Remove</button>
          <button class="btn btn-ghost btn-sm" onclick="moveToWish('${p.id}')">❤️ Save</button>
        </div>
      </div>
      <div class="cart-item-price">${formatPrice(p.price * item.quantity)}</div>
    </div>`;
  }).join('');
  updateSummary();
}

function updateSummary() {
  const subtotal = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shipping = subtotal === 0 ? 0 : subtotal >= 500 ? 0 : 49;
  const discount = Math.round(subtotal * couponDiscount / 100);
  const total = subtotal + shipping - discount;
  document.getElementById('subtotalVal').textContent = formatPrice(subtotal);
  document.getElementById('shippingVal').textContent = shipping === 0 && subtotal > 0 ? 'FREE 🎉' : shipping > 0 ? formatPrice(shipping) : '—';
  document.getElementById('totalVal').textContent = formatPrice(total);
  const discRow = document.getElementById('discountRow');
  if (discount > 0) { discRow.style.display = 'flex'; document.getElementById('discountVal').textContent = '−' + formatPrice(discount); }
  else discRow.style.display = 'none';
  document.getElementById('checkoutBtn').disabled = cartItems.length === 0;
}

window.updateQty = async (pid, qty) => {
  qty = parseInt(qty);
  if (qty < 1) { removeItem(pid); return; }
  try {
    await apiAuth(`/api/cart/${pid}`, { method: 'PUT', body: JSON.stringify({ quantity: qty }) });
    cartItems = await apiAuth('/api/cart');
    renderCart();
  } catch { showToast('Error updating cart', 'error'); }
};

window.removeItem = async (pid) => {
  try {
    await apiAuth(`/api/cart/${pid}`, { method: 'DELETE' });
    cartItems = await apiAuth('/api/cart');
    renderCart(); showToast('Item removed', 'info');
  } catch { showToast('Error', 'error'); }
};

window.moveToWish = async (pid) => {
  try {
    await apiAuth('/api/wishlist', { method: 'POST', body: JSON.stringify({ productId: pid }) });
    await apiAuth(`/api/cart/${pid}`, { method: 'DELETE' });
    cartItems = await apiAuth('/api/cart');
    renderCart(); showToast('Saved to wishlist ❤️', 'success');
  } catch { showToast('Error', 'error'); }
};

document.getElementById('applyCouponBtn').addEventListener('click', () => {
  const code = document.getElementById('couponInput').value.trim().toUpperCase();
  const err = document.getElementById('couponError');
  if (COUPONS[code]) {
    couponDiscount = COUPONS[code]; couponCode = code;
    showToast(`Coupon applied! ${couponDiscount}% off 🎉`, 'success');
    err.textContent = ''; updateSummary();
  } else { err.textContent = 'Invalid coupon code.'; couponDiscount = 0; couponCode = null; updateSummary(); }
});

document.getElementById('checkoutBtn').addEventListener('click', () => {
  if (!cartItems.length) return;
  const subtotal = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shipping = subtotal >= 500 ? 0 : 49;
  const discount = Math.round(subtotal * couponDiscount / 100);
  sessionStorage.setItem('dn_checkout', JSON.stringify({ subtotal, shipping, discount, total: subtotal + shipping - discount, coupon: couponCode }));
  window.location.href = '/checkout.html';
});

loadCart();

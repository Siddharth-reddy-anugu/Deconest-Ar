requireAuth();
const token = localStorage.getItem('dn_token');
let cartItems = [];
let summary = JSON.parse(sessionStorage.getItem('dn_checkout'));

if (!summary) window.location.href = '/cart.html';

const apiAuth = async (url, opts = {}) => {
  const res = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers||{}) } });
  return res.json();
};

async function loadCheckout() {
  try {
    cartItems = await apiAuth('/api/cart');
    if (!cartItems.length) window.location.href = '/cart.html';
    
    document.getElementById('checkoutItems').innerHTML = cartItems.map(i => `
      <div class="summary-item">
        <img src="${i.product.images[0]}" alt="${i.product.name}" onerror="this.src='https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=100'" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:0.875rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${i.product.name}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);">Qty: ${i.quantity} ${i.color ? `| ${i.color}` : ''}</div>
        </div>
        <div style="font-weight:600;font-size:0.9rem;">${formatPrice(i.product.price * i.quantity)}</div>
      </div>
    `).join('');

    document.getElementById('cSubtotal').textContent = formatPrice(summary.subtotal);
    document.getElementById('cShipping').textContent = summary.shipping === 0 ? 'FREE' : formatPrice(summary.shipping);
    document.getElementById('cTotal').textContent = formatPrice(summary.total);
    if (summary.discount > 0) {
      document.getElementById('cDiscRow').style.display = 'flex';
      document.getElementById('cDiscount').textContent = '−' + formatPrice(summary.discount);
    }
    
    const user = getUser();
    if (user && user.name) {
      const parts = user.name.split(' ');
      document.getElementById('fn').value = parts[0] || '';
      document.getElementById('ln').value = parts.slice(1).join(' ') || '';
    }
  } catch { showToast('Error loading checkout', 'error'); }
}

document.querySelectorAll('.payment-method').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.payment-method').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('paymentMethod').value = btn.dataset.method;
  });
});

document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('placeOrderBtn');
  btn.disabled = true; btn.textContent = 'Processing...';
  
  const addr = {
    firstName: document.getElementById('fn').value.trim(),
    lastName: document.getElementById('ln').value.trim(),
    address: document.getElementById('addr').value.trim(),
    city: document.getElementById('city').value.trim(),
    zip: document.getElementById('zip').value.trim(),
    phone: document.getElementById('phone').value.trim()
  };

  const payload = {
    items: cartItems.map(i => ({ productId: i.productId, name: i.product.name, price: i.product.price, image: i.product.images[0], quantity: i.quantity, color: i.color })),
    shippingAddress: addr,
    paymentMethod: document.getElementById('paymentMethod').value,
    subtotal: summary.subtotal,
    shipping: summary.shipping,
    discount: summary.discount,
    total: summary.total,
    coupon: summary.coupon
  };

  try {
    const res = await apiAuth('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
    if (res.error) throw new Error(res.error);
    sessionStorage.removeItem('dn_checkout');
    document.getElementById('successOrderId').textContent = res.id;
    document.getElementById('successModal').classList.add('show');
  } catch (err) {
    showToast(err.message || 'Order failed', 'error');
    btn.disabled = false; btn.textContent = 'Place Order';
  }
});

loadCheckout();

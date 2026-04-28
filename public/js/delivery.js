requireAuth();
const user = getUser();
if (user.role !== 'delivery' && user.role !== 'admin') window.location.href = '/home.html';

document.getElementById('deliveryName').textContent = `${user.role === 'admin' ? 'Administrator View' : 'Logged in as ' + user.name}`;

const token = localStorage.getItem('dn_token');
let currentTab = 'pending';
let allCachedOrders = [];

async function loadDeliveries() {
  const list = document.getElementById('ordersList');
  list.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
  
  try {
    const res = await fetch('/api/orders', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch orders');
    
    allCachedOrders = data;
    updateStats(allCachedOrders);
    renderOrders();

  } catch (err) {
    list.innerHTML = `<div class="empty-dispatch"><div class="icon">⚠️</div><h3>Error loading deliveries</h3><p>${err.message}</p></div>`;
  }
}

function updateStats(orders) {
  // If agent, only count their own
  const myOrders = user.role === 'delivery' ? orders.filter(o => o.deliveryAgentId === user.id) : orders;
  
  const pending = myOrders.filter(o => (o.status || '').toLowerCase() === 'processing').length;
  const shipped = myOrders.filter(o => (o.status || '').toLowerCase() === 'shipped').length;
  const done = myOrders.filter(o => (o.status || '').toLowerCase() === 'delivered').length;

  document.getElementById('countPending').textContent = pending;
  document.getElementById('countShipped').textContent = shipped;
  document.getElementById('countDone').textContent = done;
}

function renderOrders() {
  const list = document.getElementById('ordersList');
  let orders = [];

  if (currentTab === 'pending') {
    orders = allCachedOrders.filter(o => {
      const s = (o.status || '').toLowerCase();
      const isPending = s === 'processing' || s === 'shipped';
      if (user.role === 'delivery') {
        return isPending && o.deliveryAgentId === user.id;
      }
      return isPending;
    });
  } else {
    orders = allCachedOrders.filter(o => {
      const isDelivered = (o.status || '').toLowerCase() === 'delivered';
      if (user.role === 'delivery') {
        return isDelivered && o.deliveryAgentId === user.id;
      }
      return isDelivered;
    });
  }

  if (!orders.length) {
    list.innerHTML = `
      <div class="empty-dispatch">
        <div class="icon">📦</div>
        <h3>No ${currentTab} orders</h3>
        <p>When orders are assigned to you, they will appear here.</p>
      </div>`;
    return;
  }

  list.innerHTML = orders.map(o => `
    <div class="order-card">
      <div class="card-top">
        <div style="display:flex; align-items:center; gap:12px;">
          <span style="font-weight:800; color:var(--text);">#${o.id}</span>
          <span class="status-badge ${(o.status||'').toLowerCase()}">${o.status}</span>
        </div>
        <div style="font-size:0.85rem; color:var(--text-muted); font-weight:600;">
          Placed on ${formatDate(o.createdAt)}
        </div>
      </div>
      
      <div class="card-main">
        <div>
          <div class="info-group">
            <span class="info-label">Customer Details</span>
            <div class="info-value">${o.userName}</div>
            <div style="font-size:0.85rem; color:var(--text-secondary);">${o.userEmail}</div>
          </div>
          <div class="info-group">
            <span class="info-label">Shipping Address</span>
            <div class="info-value">
              ${o.shippingAddress.address}<br>
              ${o.shippingAddress.city}, ${o.shippingAddress.zip}
            </div>
          </div>
          <div class="info-group">
            <span class="info-label">Contact Number</span>
            <div class="info-value">
              <a href="tel:${o.shippingAddress.phone}" style="color:var(--accent); text-decoration:none;">📞 ${o.shippingAddress.phone}</a>
            </div>
          </div>
        </div>

        <div>
          <span class="info-label">Package Contents (${o.items.length} items)</span>
          <div style="margin-top:12px;">
            ${o.items.map(i => `
              <div class="item-pill">
                <img src="${i.image}" alt="">
                <div style="flex:1;">
                  <div style="font-weight:600;">${i.name}</div>
                  <div style="font-size:0.75rem; color:var(--text-muted);">Qty: ${i.quantity}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="action-group">
        ${o.status === 'Processing' ? `
          <button class="btn btn-primary btn-sm" style="flex:2;" onclick="updateStatus('${o.id}', 'Shipped')">🚀 Start Delivery</button>
        ` : ''}
        ${o.status === 'Shipped' ? `
          <button class="btn btn-accent btn-sm" style="flex:2;" onclick="updateStatus('${o.id}', 'Delivered')">✅ Mark as Delivered</button>
        ` : ''}
        ${o.status !== 'Delivered' ? `
          <button class="btn btn-nav btn-sm" style="flex:1;" onclick="openMaps('${o.shippingAddress.address}, ${o.shippingAddress.city}, ${o.shippingAddress.zip}')">🗺️ Navigate</button>
        ` : ''}
        ${user.role === 'admin' ? `<div style="font-size:0.7rem; margin-left:auto; color:var(--text-muted);">Assigned to: ${o.deliveryAgentName || 'Nobody'}</div>` : ''}
      </div>
    </div>
  `).join('');
}

window.updateStatus = async (id, status) => {
  try {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error();
    showToast(`Order updated to ${status}`, 'success');
    loadDeliveries();
  } catch {
    showToast('Error updating order', 'error');
  }
};

window.openMaps = (address) => {
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  window.open(url, '_blank');
};

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTab = btn.dataset.tab;
    renderOrders();
  });
});

loadDeliveries();

requireAuth();
const token = localStorage.getItem('dn_token');
let user = getUser();

const apiAuth = async (url, opts = {}) => {
  const res = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers||{}) } });
  return res.json();
};

document.getElementById('userName').textContent = user.name;
document.getElementById('userEmail').textContent = user.email;
document.getElementById('userAvatar').textContent = user.name[0].toUpperCase();
document.getElementById('profName').value = user.name;
document.getElementById('profEmail').value = user.email;

if (user.role === 'admin') {
  const adminSec = document.getElementById('adminSection');
  if (adminSec) adminSec.style.display = 'block';
}
if (user.role === 'delivery' || user.role === 'admin') {
  const delSec = document.getElementById('deliverySection');
  if (delSec) delSec.style.display = 'block';
}

document.querySelectorAll('.sidebar-nav-link').forEach(link => {
  if (link.hasAttribute('onclick')) return;
  link.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-nav-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.dash-view').forEach(v => v.style.display = 'none');
    link.classList.add('active');
    document.getElementById(`view-${link.dataset.target}`).style.display = 'block';
  });
});

async function loadOrders() {
  const el = document.getElementById('ordersList');
  try {
    const orders = await apiAuth('/api/orders');
    if (!orders.length) {
      el.innerHTML = `<div class="empty-state"><div class="icon">📦</div><h3>No orders yet</h3><p>When you place an order, it will appear here.</p><a href="/home.html" class="btn btn-primary" style="margin-top:16px;">Start Shopping</a></div>`;
      return;
    }
    el.innerHTML = orders.map(o => `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div style="font-weight:600;margin-bottom:4px;">Order ${o.id}</div>
            <div style="font-size:0.8rem;color:var(--text-muted);">${formatDate(o.createdAt)} • ${o.items.length} items • ${formatPrice(o.total)}</div>
          </div>
          <div class="status-badge ${o.status.toLowerCase()}">${o.status}</div>
        </div>
        <div class="order-items">
          ${o.items.map(i => `<img src="${i.image}" class="order-item-img" title="${i.name}" />`).join('')}
        </div>
      </div>
    `).join('');
  } catch { el.innerHTML = `<div class="empty-state"><h3>Failed to load orders</h3></div>`; }
}

document.getElementById('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('profSaveBtn');
  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    const res = await apiAuth('/api/auth/profile', { method: 'PUT', body: JSON.stringify({ name: document.getElementById('profName').value.trim(), phone: document.getElementById('profPhone').value.trim() }) });
    if (res.error) throw new Error(res.error);
    localStorage.setItem('dn_user', JSON.stringify({ ...user, name: res.name }));
    document.getElementById('userName').textContent = res.name;
    document.getElementById('userAvatar').textContent = res.name[0].toUpperCase();
    showToast('Profile updated', 'success');
  } catch (err) { showToast(err.message || 'Error updating profile', 'error'); }
  btn.disabled = false; btn.textContent = 'Save Changes';
});

document.getElementById('passwordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('pwSaveBtn');
  btn.disabled = true; btn.textContent = 'Updating...';
  try {
    const res = await apiAuth('/api/auth/password', { method: 'PUT', body: JSON.stringify({ currentPassword: document.getElementById('currPw').value, newPassword: document.getElementById('newPw').value }) });
    if (res.error) throw new Error(res.error);
    showToast('Password updated', 'success');
    document.getElementById('passwordForm').reset();
    document.getElementById('pwError').textContent = '';
  } catch (err) { document.getElementById('pwError').textContent = err.message || 'Error updating password'; }
  btn.disabled = false; btn.textContent = 'Update Password';
});

loadOrders();

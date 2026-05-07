requireAuth();
const user = getUser();
if (user.role !== 'admin') window.location.href = '/dashboard.html';

const token = localStorage.getItem('dn_token');
const apiAuth = async (url, opts = {}) => {
  const res = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers||{}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

document.querySelectorAll('.sidebar-nav-link').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-nav-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.dash-view').forEach(v => v.style.display = 'none');
    link.classList.add('active');
    document.getElementById(`view-${link.dataset.target}`).style.display = 'block';
  });
});

async function loadAdminData() {
  try {
    const stats = await apiAuth('/api/admin/stats');
    document.getElementById('stRev').innerHTML = `${formatPrice(stats.revenue)} <span style="font-size:0.8rem;color:var(--success);font-weight:700;">+12% ↑</span>`;
    document.getElementById('stOrd').innerHTML = `${stats.totalOrders} <span style="font-size:0.8rem;color:var(--success);font-weight:700;">+5% ↑</span>`;
    document.getElementById('stUsr').textContent = stats.totalUsers;
    document.getElementById('stPrd').textContent = stats.totalProducts;
    
    document.getElementById('recentOrdersTbody').innerHTML = stats.recentOrders.map(o => `
      <tr><td>${o.id}</td><td>${o.userName}</td><td>${formatDate(o.createdAt)}</td><td>${formatPrice(o.total)}</td><td><span class="status-badge ${o.status.toLowerCase()}">${o.status}</span></td></tr>
    `).join('');

    const orders = await apiAuth('/api/admin/orders');
    window.cachedOrders = orders; // For modal lookup
    document.getElementById('allOrdersTbody').innerHTML = orders.map(o => `
      <tr>
        <td>${o.id}</td><td>${o.userName}<br><span style="font-size:0.75rem;color:var(--text-muted);">${o.userEmail}</span></td>
        <td>${formatDate(o.createdAt)}</td><td>${formatPrice(o.total)}</td>
        <td>
          <select onchange="updateOrderStatus('${o.id}', this.value)" style="padding:4px;border-radius:4px;border:1px solid var(--border);">
            <option value="Processing" ${o.status==='Processing'?'selected':''}>Processing</option>
            <option value="Shipped" ${o.status==='Shipped'?'selected':''}>Shipped</option>
            <option value="Delivered" ${o.status==='Delivered'?'selected':''}>Delivered</option>
            <option value="Cancelled" ${o.status==='Cancelled'?'selected':''}>Cancelled</option>
          </select>
        </td>
        <td><button class="btn btn-ghost btn-sm" onclick="viewOrder('${o.id}')">View</button></td>
      </tr>
    `).join('');

    const products = await fetch('/api/products?limit=1000').then(r=>r.json());
    document.getElementById('allProductsTbody').innerHTML = products.products.map(p => `
      <tr>
        <td><img src="${p.images[0]}" style="width:40px;height:40px;object-fit:cover;border-radius:4px;" onerror="this.src='https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=80'"/></td>
        <td><div style="font-weight:600;max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</div></td>
        <td>${categoryLabel(p.category)}</td><td>${formatPrice(p.price)}</td>
        <td>
          ${p.stock < 5 ? `<span style="background:var(--error-bg);color:var(--error);padding:2px 8px;border-radius:4px;font-weight:700;">${p.stock} LOW</span>` : p.stock}
        </td>
        <td>
          <button class="btn btn-ghost btn-sm" onclick="editProduct('${p.id}')">Edit</button>
          <button class="btn btn-ghost btn-sm" onclick="deleteProduct('${p.id}')" style="color:var(--error);">Del</button>
        </td>
      </tr>
    `).join('');

    const users = await apiAuth('/api/admin/users');
    window.cachedUsers = users; // Store for assignment dropdown
    document.getElementById('allUsersTbody').innerHTML = users.map(u => `
      <tr>
        <td>${u.name}</td><td>${u.email}</td>
        <td><span class="badge ${u.role==='admin'?'badge-featured':''}">${u.role}</span></td>
        <td>${formatDate(u.createdAt)}</td>
        <td>
           <div style="display:flex;gap:8px;">
             ${u.role !== 'admin' ? `<button class="btn btn-ghost btn-sm" onclick="setRole('${u.id}', 'admin')">🛡️ Admin</button>` : ''}
             ${u.role !== 'delivery' ? `<button class="btn btn-ghost btn-sm" onclick="setRole('${u.id}', 'delivery')">🚚 Delivery</button>` : ''}
             ${u.role !== 'user' ? `<button class="btn btn-ghost btn-sm" onclick="setRole('${u.id}', 'user')">👤 User</button>` : ''}
           </div>
        </td>
      </tr>
    `).join('');

  } catch { showToast('Error loading admin data', 'error'); }
}

window.viewOrder = (id) => {
  const o = window.cachedOrders.find(x => x.id === id);
  if (!o) return;
  const content = document.getElementById('orderDetailContent');
  content.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:32px;">
      <div>
        <h4 style="margin-bottom:12px;">Customer & Shipping</h4>
        <p><strong>${o.userName}</strong></p>
        <p class="text-sm">${o.userEmail}</p>
        <hr style="margin:16px 0;border-color:var(--border-light);">
        <p class="text-sm">${o.shippingAddress.address}<br>${o.shippingAddress.city}, ${o.shippingAddress.zip}</p>
        <p class="text-sm">Phone: ${o.shippingAddress.phone}</p>
        <div style="margin-top:20px;padding:12px;background:var(--bg-secondary);border-radius:8px;">
          <p class="text-sm"><strong>Method:</strong> ${o.paymentMethod}</p>
          <p class="text-sm"><strong>Total:</strong> ${formatPrice(o.total)}</p>
        </div>
        
        <div style="margin-top:20px;">
          <h4 style="margin-bottom:8px;font-size:0.85rem;">Delivery Assignment</h4>
          <select onchange="assignDelivery('${o.id}', this.value)" style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--surface);">
            <option value="">Unassigned</option>
            ${(window.cachedUsers || []).filter(u => u.role === 'delivery').map(u => `
              <option value="${u.id}" ${o.deliveryAgentId === u.id ? 'selected' : ''}>${u.name}</option>
            `).join('')}
          </select>
          ${o.deliveryAgentName ? `<p style="font-size:0.75rem;margin-top:4px;color:var(--success);">Currently assigned to: ${o.deliveryAgentName}</p>` : ''}
        </div>
      </div>
      <div>
        <h4 style="margin-bottom:12px;">Items</h4>
        ${o.items.map(i => `
          <div style="display:flex;gap:12px;margin-bottom:12px;align-items:center;">
            <img src="${i.image}" style="width:50px;height:50px;object-fit:cover;border-radius:4px;">
            <div style="flex:1;">
              <p class="text-sm" style="font-weight:600;">${i.name}</p>
              <p class="text-xs color-muted">Qty: ${i.quantity} × ${formatPrice(i.price)}</p>
            </div>
            <p class="text-sm" style="font-weight:700;">${formatPrice(i.price * i.quantity)}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  document.getElementById('orderModal').classList.add('show');
};

window.assignDelivery = async (orderId, agentId) => {
  try {
    await apiAuth(`/api/admin/orders/${orderId}/assign-delivery`, { 
      method: 'PUT', 
      body: JSON.stringify({ deliveryAgentId: agentId || null }) 
    });
    showToast('Delivery agent assigned successfully', 'success');
    loadAdminData(); // Refresh to update modal content next time
  } catch (err) {
    showToast(err.message || 'Error assigning agent', 'error');
  }
};

window.setRole = async (uid, newRole) => {
  if (!confirm(`Change user role to ${newRole}?`)) return;
  try {
    await apiAuth(`/api/admin/users/${uid}/role`, { method: 'PUT', body: JSON.stringify({ role: newRole }) });
    showToast(`Role updated to ${newRole}`, 'success');
    loadAdminData();
  } catch (err) { showToast(err.message || 'Error updating role', 'error'); }
};



window.applyBulkDiscount = async () => {
  const category = document.getElementById('bulkCat').value;
  const discountPercent = parseInt(document.getElementById('bulkPercent').value);
  if (!discountPercent || discountPercent < 1 || discountPercent > 99) return showToast('Enter a valid percentage (1-99)', 'warning');
  
  if (!confirm(`Apply ${discountPercent}% discount to ${category === 'all' ? 'all products' : category + ' category'}?`)) return;
  
  try {
    const res = await apiAuth('/api/admin/bulk-discount', { method: 'POST', body: JSON.stringify({ category, discountPercent }) });
    showToast(res.message, 'success');
    loadAdminData();
  } catch { showToast('Error applying discount', 'error'); }
};

// Search Logic - Global Header Search & Product Search
const handleSearch = (query) => {
  const q = query.toLowerCase();
  const activeView = document.querySelector('.sidebar-nav-link.active').dataset.target;
  
  let targetTbody;
  if (activeView === 'products') targetTbody = '#allProductsTbody';
  else if (activeView === 'orders') targetTbody = '#allOrdersTbody';
  else if (activeView === 'users') targetTbody = '#allUsersTbody';
  else if (activeView === 'dashboard') targetTbody = '#recentOrdersTbody';

  if (!targetTbody) return;

  const rows = document.querySelectorAll(`${targetTbody} tr`);
  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(q) ? '' : 'none';
  });
};

document.getElementById('searchInput').addEventListener('input', (e) => handleSearch(e.target.value));
document.getElementById('adminPrdSearch').addEventListener('input', (e) => handleSearch(e.target.value));


window.updateOrderStatus = async (id, status) => {
  try {
    await apiAuth(`/api/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
    showToast('Order status updated', 'success');
  } catch { showToast('Error updating status', 'error'); }
};

window.showProductModal = () => {
  document.getElementById('productForm').reset();
  document.getElementById('pmId').value = '';
  document.getElementById('pmTitle').textContent = 'Add Product';
  document.getElementById('productModal').classList.add('show');
};

window.editProduct = async (id) => {
  const data = await fetch(`/api/products/${id}`).then(r=>r.json());
  const p = data.product;
  document.getElementById('pmId').value = p.id;
  document.getElementById('pmName').value = p.name;
  document.getElementById('pmCat').value = p.category;
  document.getElementById('pmPrice').value = p.price;
  document.getElementById('pmImg').value = p.images[0];
  document.getElementById('pmDesc').value = p.description;
  document.getElementById('pmStock').value = p.stock;
  document.getElementById('pmFeatured').checked = p.featured;
  document.getElementById('pmTitle').textContent = 'Edit Product';
  document.getElementById('productModal').classList.add('show');
};

window.deleteProduct = async (id) => {
  if (!confirm('Are you sure you want to delete this product?')) return;
  try {
    await apiAuth(`/api/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted', 'info'); loadAdminData();
  } catch { showToast('Error deleting product', 'error'); }
};

document.getElementById('productForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('pmId').value;
  const payload = {
    name: document.getElementById('pmName').value,
    category: document.getElementById('pmCat').value,
    price: parseFloat(document.getElementById('pmPrice').value),
    originalPrice: parseFloat(document.getElementById('pmPrice').value),
    images: [document.getElementById('pmImg').value],
    description: document.getElementById('pmDesc').value,
    stock: parseInt(document.getElementById('pmStock').value),
    featured: document.getElementById('pmFeatured').checked,
    isNew: !id
  };
  try {
    if (id) {
      await apiAuth(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Product updated', 'success');
    } else {
      await apiAuth('/api/products', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Product created', 'success');
    }
    document.getElementById('productModal').classList.remove('show');
    loadAdminData();
  } catch { showToast('Error saving product', 'error'); }
});

// Support Functionality
let activeUserId = null;
let supportPollingInterval = null;

async function loadConversations() {
  try {
    const conversations = await apiAuth('/api/support/conversations');
    const list = document.getElementById('conversationList');
    
    if (conversations.length === 0) {
      list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No active conversations</div>';
      return;
    }

    list.innerHTML = conversations.map(c => `
      <div class="conv-item ${activeUserId === c.userId ? 'active' : ''}" onclick="selectConversation('${c.userId}', '${c.userName}')">
        <div class="name">${c.userName} ${c.unreadCount > 0 ? `<span class="unread">${c.unreadCount}</span>` : ''}</div>
        <div class="last-msg">${c.lastMessage}</div>
        <div class="meta">
          <span style="font-size:0.7rem;color:var(--text-muted);">${formatDate(c.lastTimestamp)}</span>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load conversations', err);
  }
}

window.selectConversation = async (userId, userName) => {
  activeUserId = userId;
  
  // Update UI to show chat
  const chatArea = document.getElementById('activeChat');
  chatArea.innerHTML = `
    <div class="active-chat-header">
      <div>
        <h3 style="margin:0;">Chat with ${userName}</h3>
        <span style="font-size:0.8rem;color:var(--text-muted);">User ID: ${userId}</span>
      </div>
    </div>
    <div class="active-chat-messages" id="adminChatMessages">
      <div class="loading-overlay"><div class="spinner"></div></div>
    </div>
    <form class="active-chat-input" id="adminChatForm">
      <input type="text" id="adminChatInput" class="form-control" placeholder="Type your reply..." autocomplete="off">
      <button type="submit" class="btn btn-primary">Send Message</button>
    </form>
  `;

  // Attach event listener to new form
  document.getElementById('adminChatForm').onsubmit = handleAdminSend;

  // Mark as read
  await apiAuth(`/api/support/mark-read/${userId}`, { method: 'POST' });
  
  loadConversations(); // Refresh list to update unread counts
  loadAdminMessages();
  
  // Highlight active item
  document.querySelectorAll('.conv-item').forEach(el => el.classList.remove('active'));
  loadConversations(); // Re-render to show active
};

async function loadAdminMessages() {
  if (!activeUserId) return;
  try {
    const messages = await apiAuth(`/api/support/messages/${activeUserId}`);
    const messagesDiv = document.getElementById('adminChatMessages');
    if (!messagesDiv) return;

    messagesDiv.innerHTML = messages.map(msg => `
      <div class="message ${msg.senderRole === 'admin' ? 'user' : 'admin'}" style="max-width:70%; ${msg.senderRole === 'admin' ? 'align-self: flex-end;' : 'align-self: flex-start;'}">
        ${msg.text}
        <span class="time">${new Date(msg.timestamp).toLocaleTimeString()}</span>
      </div>
    `).join('');
    
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  } catch (err) {
    console.error('Failed to load messages', err);
  }
}

async function handleAdminSend(e) {
  e.preventDefault();
  const input = document.getElementById('adminChatInput');
  const text = input.value.trim();
  if (!text || !activeUserId) return;

  input.value = '';
  try {
    await apiAuth('/api/support/send', {
      method: 'POST',
      body: JSON.stringify({ text, recipientId: activeUserId })
    });
    loadAdminMessages();
    loadConversations();
  } catch (err) {
    showToast('Failed to send message', 'error');
  }
}

// Initial load and tab switching logic
document.querySelectorAll('.sidebar-nav-link').forEach(link => {
  link.addEventListener('click', () => {
    if (link.dataset.target === 'support') {
      loadConversations();
      if (!supportPollingInterval) {
        supportPollingInterval = setInterval(() => {
          loadConversations();
          loadAdminMessages();
        }, 4000);
      }
    } else {
      if (supportPollingInterval) {
        clearInterval(supportPollingInterval);
        supportPollingInterval = null;
      }
    }
  });
});

loadAdminData();


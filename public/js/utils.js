/* ===== SHARED JS UTILITIES ===== */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3500);
}

function requireAuth() {
  const token = localStorage.getItem('dn_token');
  if (!token) { window.location.href = '/'; return null; }
  return token;
}

function getUser() {
  const u = localStorage.getItem('dn_user');
  return u ? JSON.parse(u) : null;
}

function logout() {
  localStorage.removeItem('dn_token');
  localStorage.removeItem('dn_user');
  window.location.href = '/';
}

function formatPrice(price) {
  return '$' + price.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function renderStars(rating, max = 5) {
  let html = '';
  for (let i = 1; i <= max; i++) {
    if (i <= Math.floor(rating)) html += '★';        // full star
    else if (i - rating <= 0.5) html += '½';          // half star
    else html += '☆';                                  // empty star
  }
  return `<span class="stars">${html}</span>`;
}

function debounce(fn, delay = 300) {
  let timeout;
  return (...args) => { clearTimeout(timeout); timeout = setTimeout(() => fn(...args), delay); };
}

function categoryLabel(slug) {
  const map = { 'living-room': 'Living Room', bedroom: 'Bedroom', dining: 'Dining', office: 'Office', outdoor: 'Outdoor', decor: 'Decor', lighting: 'Lighting', storage: 'Storage' };
  return map[slug] || slug;
}

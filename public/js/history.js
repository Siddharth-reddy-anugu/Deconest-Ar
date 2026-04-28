/* ===== RECENTLY VIEWED PRODUCTS ===== */
const HISTORY_KEY = 'dn_recent_history';
const MAX_HISTORY = 4;

function addToHistory(product) {
  if (!product || !product.id) return;
  
  let history = getHistory();
  // Remove if already exists (to move to front)
  history = history.filter(p => p.id !== product.id);
  
  // Add to front
  const item = {
    id: product.id,
    name: product.name,
    price: product.price,
    image: product.images[0],
    category: product.category
  };
  
  history.unshift(item);
  
  // Keep only latest X
  if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
  
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function renderHistory(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  const history = getHistory();
  if (history.length === 0) {
    container.style.display = 'none';
    return;
  }
  
  container.style.display = 'block';
  const grid = container.querySelector('.history-grid');
  if (!grid) return;
  
  grid.innerHTML = history.map(p => `
    <div class="history-card" onclick="window.location.href='/product.html?id=${p.id}'">
      <div class="history-img"><img src="${p.image}" alt="${p.name}" /></div>
      <div class="history-info">
        <p class="cat">${p.category.replace('-', ' ')}</p>
        <p class="name">${p.name}</p>
        <p class="price">$${p.price.toLocaleString()}</p>
      </div>
    </div>
  `).join('');
}

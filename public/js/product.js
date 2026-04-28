requireAuth();
const token = localStorage.getItem('dn_token');
const pid = new URLSearchParams(window.location.search).get('id');
if (!pid) window.location.href = '/home.html';

let product = null;
let selectedColor = null;
let selectedRating = 0;
let qty = 1;

const apiAuth = async (url, opts = {}) => {
  const res = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers || {}) } });
  return res.json();
};

async function loadProduct() {
  try {
    const data = await fetch(`/api/products/${pid}`).then(r => r.json());
    if (data.error) { document.getElementById('productContent').innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>Product not found</h3><a href="/home.html" class="btn btn-primary" style="margin-top:16px;">Back to Shop</a></div>`; return; }
    product = data.product;
    addToHistory(product);
    document.title = `${product.name} — Deco Nest`;
    document.getElementById('breadProduct').textContent = product.name;
    selectedColor = product.colors?.[0] || null;
    renderProduct();
    renderRelated(data.related || []);
    loadReviews();
    loadCartBadge();
  } catch (err) {
    document.getElementById('productContent').innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>Failed to load</h3></div>`;
  }
}

function renderProduct() {
  const p = product;
  const discount = p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
  document.getElementById('productContent').innerHTML = `
    <div class="product-layout">
      <div class="gallery">
        <div class="gallery-main"><img id="mainImg" src="${p.images[0]}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600'" /></div>
        <div class="gallery-thumbs">${p.images.map((img, i) => `<div class="gallery-thumb ${i===0?'active':''}" data-idx="${i}"><img src="${img}" alt="View ${i+1}" /></div>`).join('')}</div>
      </div>
      <div class="product-info">
        <p style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:var(--accent);margin-bottom:8px;">${categoryLabel(p.category)}</p>
        <h1>${p.name}</h1>
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;">${renderStars(p.rating)}<span style="font-size:0.875rem;color:var(--text-muted);">(${p.reviewCount} reviews)</span></div>
          <span style="font-size:0.85rem;color:${p.stock>0?'var(--success)':'var(--error)'};">${p.stock>0?'✓ In Stock':'✗ Out of Stock'}</span>
        </div>
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:8px;">
          <span style="font-size:2rem;font-weight:800;">${formatPrice(p.price)}</span>
          ${p.originalPrice>p.price?`<span style="font-size:1.1rem;color:var(--text-light);text-decoration:line-through;">${formatPrice(p.originalPrice)}</span><span class="price-discount">Save ${discount}%</span>`:''}
        </div>
        <div class="price-trend"><span class="trend-icon">📈</span> Price drop! Lowest in 30 days</div>
        <p style="margin:20px 0;line-height:1.7;">${p.description}</p>
        ${p.colors?.length ? `<div style="margin-bottom:20px;"><h5 style="font-size:0.875rem;margin-bottom:10px;">Color: <strong id="selColorLabel">${selectedColor}</strong></h5><div class="color-btns">${p.colors.map(c=>`<button class="color-btn ${c===selectedColor?'active':''}" data-color="${c}">${c}</button>`).join('')}</div></div>` : ''}
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:24px;">
          <span style="font-size:0.875rem;font-weight:600;">Quantity:</span>
          <div class="qty-control">
            <button class="qty-btn" id="qtyMinus">−</button>
            <input class="qty-input" type="number" id="qtyInput" value="1" min="1" max="${p.stock}" />
            <button class="qty-btn" id="qtyPlus">+</button>
          </div>
          <span style="font-size:0.8rem;color:var(--text-muted);">${p.stock} available</span>
        </div>
        <div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap;">
          <button class="btn btn-primary" style="flex:1;" id="addCartBtn" ${p.stock===0?'disabled':''}>🛒 Add to Cart</button>
          <button class="btn btn-outline" style="flex:1;" id="buyNowBtn" ${p.stock===0?'disabled':''}>Buy Now</button>
          <button class="btn btn-ghost btn-icon" id="wishBtn" title="Add to wishlist">❤️</button>
        </div>
        <button class="ar-btn" id="arBtn"><span class="ar-icon">📱</span>View in AR — See it in Your Space</button>
        <div class="product-highlights">
          <div class="highlight"><span class="icon">🚚</span>Free delivery over $500</div>
          <div class="highlight"><span class="icon">↩️</span>30-day returns</div>
          <div class="highlight"><span class="icon">🔒</span>Secure checkout</div>
          <div class="highlight"><span class="icon">✅</span>Quality guaranteed</div>
        </div>
      </div>
    </div>`;

  // Events
  const mainContainer = document.querySelector('.gallery-main');
  const mainImg = document.getElementById('mainImg');
  
  mainContainer.addEventListener('mousemove', (e) => {
    const { left, top, width, height } = mainContainer.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    mainImg.style.transformOrigin = `${x}% ${y}%`;
  });

  document.querySelectorAll('.gallery-thumb').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.gallery-thumb').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      mainImg.src = p.images[t.dataset.idx];
    });
  });
  document.querySelectorAll('.color-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.color-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); selectedColor = b.dataset.color;
      document.getElementById('selColorLabel').textContent = selectedColor;
    });
  });
  const qtyInput = document.getElementById('qtyInput');
  document.getElementById('qtyMinus').addEventListener('click', () => { if (qtyInput.value > 1) qtyInput.value = parseInt(qtyInput.value) - 1; });
  document.getElementById('qtyPlus').addEventListener('click', () => { if (qtyInput.value < p.stock) qtyInput.value = parseInt(qtyInput.value) + 1; });

  document.getElementById('addCartBtn').addEventListener('click', async () => {
    const btn = document.getElementById('addCartBtn');
    btn.disabled = true; btn.textContent = 'Adding…';
    try {
      await apiAuth('/api/cart', { method: 'POST', body: JSON.stringify({ productId: pid, quantity: parseInt(qtyInput.value), color: selectedColor }) });
      showToast('Added to cart! 🛒', 'success'); loadCartBadge();
    } catch { showToast('Error adding to cart', 'error'); }
    btn.disabled = false; btn.innerHTML = '🛒 Add to Cart';
  });

  document.getElementById('buyNowBtn').addEventListener('click', async () => {
    try {
      await apiAuth('/api/cart', { method: 'POST', body: JSON.stringify({ productId: pid, quantity: parseInt(qtyInput.value), color: selectedColor }) });
      window.location.href = '/checkout.html';
    } catch { showToast('Error', 'error'); }
  });

  document.getElementById('wishBtn').addEventListener('click', async () => {
    try {
      await apiAuth('/api/wishlist', { method: 'POST', body: JSON.stringify({ productId: pid }) });
      showToast('Added to wishlist ❤️', 'success');
    } catch { showToast('Error', 'error'); }
  });

  // AR Logic
  let arStream = null;
  let arScale = 1;
  let arRotation = 0;
  let isDragging = false;
  let startX, startY, initialLeft, initialTop;

  const arModal = document.getElementById('arModal');
  const arVideo = document.getElementById('arVideo');
  const arDraggable = document.getElementById('arDraggable');

  document.getElementById('arBtn').addEventListener('click', async () => {
    document.getElementById('arProductImg').src = p.images[0];
    document.getElementById('arProductName').textContent = p.name;
    
    try {
      arStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      arVideo.srcObject = arStream;
      arModal.classList.add('show');
      document.body.style.overflow = 'hidden';
    } catch (err) {
      showToast('Camera access denied or not supported', 'error');
      // Fallback: show without camera
      arModal.classList.add('show');
    }
  });

  window.closeAR = () => {
    if (arStream) {
      arStream.getTracks().forEach(track => track.stop());
      arStream = null;
    }
    arModal.classList.remove('show');
    document.body.style.overflow = '';
  };

  // Dragging
  arDraggable.addEventListener('pointerdown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = arDraggable.getBoundingClientRect();
    initialLeft = rect.left + rect.width / 2;
    initialTop = rect.top + rect.height / 2;
    arDraggable.setPointerCapture(e.pointerId);
  });

  arDraggable.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    arDraggable.style.left = `calc(50% + ${dx}px)`;
    arDraggable.style.top = `calc(50% + ${dy}px)`;
  });

  arDraggable.addEventListener('pointerup', () => { isDragging = false; });

  // Controls
  document.getElementById('scaleUp').addEventListener('click', () => { arScale += 0.1; updateARTransform(); });
  document.getElementById('scaleDown').addEventListener('click', () => { if (arScale > 0.2) arScale -= 0.1; updateARTransform(); });
  document.getElementById('rotateLeft').addEventListener('click', () => { arRotation -= 15; updateARTransform(); });
  document.getElementById('rotateRight').addEventListener('click', () => { arRotation += 15; updateARTransform(); });

  function updateARTransform() {
    document.getElementById('arProductImg').style.transform = `scale(${arScale}) rotate(${arRotation}deg)`;
  }

  // Capture
  document.getElementById('arCapture').addEventListener('click', () => {
    const canvas = document.getElementById('arCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = arVideo.videoWidth;
    canvas.height = arVideo.videoHeight;
    
    // Draw Video
    ctx.drawImage(arVideo, 0, 0, canvas.width, canvas.height);
    
    // Draw Product (simplified - draw centered for now)
    const img = document.getElementById('arProductImg');
    const iw = img.naturalWidth * arScale * (canvas.width / window.innerWidth);
    const ih = img.naturalHeight * arScale * (canvas.width / window.innerWidth);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(arRotation * Math.PI / 180);
    ctx.drawImage(img, -iw/2, -ih/2, iw, ih);
    ctx.restore();

    const link = document.createElement('a');
    link.download = `DecoNest-AR-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
    showToast('Photo saved to gallery!', 'success');
  });


  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'specs') renderSpecs();
    });
  });

  document.getElementById('reviewsSection').style.display = 'block';
  document.getElementById('specsContent').innerHTML = renderSpecsHTML();
}

function renderSpecsHTML() {
  if (!product?.specifications) return '<p>No specifications available.</p>';
  return `<table class="specs-table">${Object.entries(product.specifications).map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`;
}
function renderSpecs() { document.getElementById('specsContent').innerHTML = renderSpecsHTML(); }

async function loadCartBadge() {
  try {
    const data = await apiAuth('/api/cart');
    const total = Array.isArray(data) ? data.reduce((s, i) => s + i.quantity, 0) : 0;
    const b = document.getElementById('cartBadge');
    if (total > 0) { b.style.display = 'flex'; b.textContent = total; } else b.style.display = 'none';
  } catch {}
}

async function loadReviews() {
  try {
    const reviews = await fetch(`/api/reviews/${pid}`).then(r => r.json());
    document.getElementById('reviewCount').textContent = reviews.length;
    const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : 0;
    document.getElementById('avgRating').textContent = avg;
    document.getElementById('avgStars').innerHTML = renderStars(avg);
    document.getElementById('totalReviews').textContent = `${reviews.length} review${reviews.length !== 1 ? 's' : ''}`;
    const bars = [5,4,3,2,1].map(star => {
      const count = reviews.filter(r => r.rating === star).length;
      const pct = reviews.length ? Math.round(count/reviews.length*100) : 0;
      return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;"><span style="font-size:0.8rem;width:16px;">${star}</span><span style="font-size:0.8rem;">★</span><div style="flex:1;height:8px;background:var(--border);border-radius:4px;overflow:hidden;"><div style="height:100%;background:#F6AD00;width:${pct}%;transition:width 0.5s;"></div></div><span style="font-size:0.78rem;color:var(--text-muted);width:24px;">${pct}%</span></div>`;
    }).join('');
    document.getElementById('ratingBars').innerHTML = bars;
    document.getElementById('reviewsList').innerHTML = reviews.length ? reviews.map(r => `
      <div class="review-card">
        <div class="review-header"><div class="reviewer-info"><div class="reviewer-avatar">${r.userName[0].toUpperCase()}</div><div><div class="reviewer-name">${r.userName}</div><div class="review-date">${formatDate(r.createdAt)}</div></div></div><div>${renderStars(r.rating)}</div></div>
        ${r.title ? `<div class="review-title">${r.title}</div>` : ''}
        <div class="review-body">${r.comment}</div>
      </div>`).join('') : `<div class="empty-state"><div class="icon">💬</div><h4>No reviews yet</h4><p>Be the first to review this product!</p></div>`;
  } catch {}
}

// Star input
let selRating = 0;
document.querySelectorAll('.star-input .star').forEach(star => {
  star.addEventListener('click', () => { selRating = parseInt(star.dataset.v); highlightStars(selRating); });
  star.addEventListener('mouseenter', () => highlightStars(parseInt(star.dataset.v)));
  star.addEventListener('mouseleave', () => highlightStars(selRating));
});
function highlightStars(val) { document.querySelectorAll('.star-input .star').forEach(s => { s.classList.toggle('active', parseInt(s.dataset.v) <= val); }); }

document.getElementById('reviewForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!selRating) { document.getElementById('reviewError').textContent = 'Please select a rating.'; return; }
  const comment = document.getElementById('reviewComment').value.trim();
  if (!comment) { document.getElementById('reviewError').textContent = 'Please write a comment.'; return; }
  document.getElementById('reviewError').textContent = '';
  const btn = document.getElementById('reviewSubmitBtn');
  btn.disabled = true; btn.textContent = 'Submitting…';
  try {
    const res = await apiAuth(`/api/reviews/${pid}`, { method: 'POST', body: JSON.stringify({ rating: selRating, title: document.getElementById('reviewTitle').value, comment }) });
    if (res.error) {
      document.getElementById('reviewError').textContent = res.error;
      btn.disabled = false; btn.textContent = 'Submit Review';
      return;
    }
    showToast('Review submitted! Thank you.', 'success');
    document.getElementById('reviewForm').reset(); selRating = 0; highlightStars(0);
    loadReviews();
  } catch (err) { document.getElementById('reviewError').textContent = err.message || 'Failed to submit.'; }
  btn.disabled = false; btn.textContent = 'Submit Review';
});

function renderRelated(related) {
  if (!related.length) return;
  document.getElementById('relatedSection').style.display = 'block';
  document.getElementById('relatedGrid').innerHTML = related.map(p => `
    <div class="product-card" onclick="window.location.href='/product.html?id=${p.id}'" style="cursor:pointer;">
      <div class="product-card-image"><img src="${p.images[0]}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" /></div>
      <div class="product-card-body"><p class="product-category">${categoryLabel(p.category)}</p><h3 class="product-name">${p.name}</h3><div class="product-price"><span class="price-current">${formatPrice(p.price)}</span></div></div>
    </div>`).join('');
}

// Search suggestions
const searchInput = document.getElementById('searchInput');
const suggestionsEl = document.getElementById('searchSuggestions');
const doSearch = debounce(async (q) => {
  if (q.length < 2) { suggestionsEl.classList.remove('show'); return; }
  const data = await fetch(`/api/products/search-suggestions?q=${encodeURIComponent(q)}`).then(r => r.json());
  if (!data.length) { suggestionsEl.classList.remove('show'); return; }
  suggestionsEl.innerHTML = data.map(p => `<div class="suggestion-item" onclick="window.location.href='/product.html?id=${p.id}'"><img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=80'" /><div class="suggestion-info"><div class="name">${p.name}</div><div class="cat">${categoryLabel(p.category)}</div></div><div class="suggestion-price">${formatPrice(p.price)}</div></div>`).join('');
  suggestionsEl.classList.add('show');
}, 280);
searchInput.addEventListener('input', e => doSearch(e.target.value.trim()));
searchInput.addEventListener('keydown', e => { if (e.key==='Enter') window.location.href=`/home.html?search=${encodeURIComponent(e.target.value)}`; });
document.addEventListener('click', e => { if (!e.target.closest('.search-bar')) suggestionsEl.classList.remove('show'); });

renderHistory('recentSection');
loadProduct();

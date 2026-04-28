/* ===== THEME TOGGLE & GLOBAL JS ===== */
(function () {
  const saved = localStorage.getItem('dn_theme') || 'dark'; // Default to dark for this theme
  document.documentElement.setAttribute('data-theme', saved);
  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('themeToggle');
    if (btn) {
      const update = () => {
        const t = document.documentElement.getAttribute('data-theme');
        btn.textContent = t === 'dark' ? '☀️' : '🌙';
        btn.title = t === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
      };
      update();
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('dn_theme', next);
        update();
      });
    }

    // Header scroll effect
    const header = document.querySelector('.header');
    if (header) {
      window.addEventListener('scroll', () => {
        if (window.scrollY > 20) {
          header.classList.add('scrolled');
        } else {
          header.classList.remove('scrolled');
        }
      });
      // Trigger once on load
      if (window.scrollY > 20) header.classList.add('scrolled');
    }

    // Inject Support Bubble
    const bubble = document.createElement('div');
    bubble.className = 'support-bubble';
    bubble.innerHTML = '💬';
    bubble.title = 'Premium Support';
    bubble.onclick = () => {
      showToast('Live support will be available soon!', 'success');
    };
    document.body.appendChild(bubble);
  });
})();


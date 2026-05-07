// Customer Support Chat Logic
(function() {
  console.log("🛋️ Deco Nest Support: Initializing...");
  const user = getUser();
  
  if (!user) {
    console.log("🛋️ Deco Nest Support: No user logged in. Widget hidden.");
    return;
  }
  
  if (user.role === 'admin') {
    console.log("🛋️ Deco Nest Support: Admin detected. Use the Admin Dashboard for support.");
    return;
  }

  console.log("🛋️ Deco Nest Support: Active for", user.name);

  // Create UI elements
  const widget = document.createElement('div');
  widget.className = 'support-widget';
  widget.innerHTML = `
    <button id="supportToggle" class="support-toggle">💬</button>
    <div id="chatContainer" class="chat-container">
      <div class="chat-header">
        <div class="status-dot"></div>
        <div>
          <div style="font-weight:700;font-size:0.95rem;">Deco Nest Support</div>
          <div style="font-size:0.75rem;opacity:0.9;">We're online to help</div>
        </div>
      </div>
      <div id="chatMessages" class="chat-messages">
        <div class="message admin">
          Hello ${user.name.split(' ')[0]}! How can we help you today?
          <span class="time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>
      </div>
      <form id="chatForm" class="chat-input-area">
        <input type="text" id="chatInput" class="chat-input" placeholder="Type a message..." autocomplete="off">
        <button type="submit" class="chat-send">🕊️</button>
      </form>
    </div>
  `;
  document.body.appendChild(widget);

  const toggle = document.getElementById('supportToggle');
  const container = document.getElementById('chatContainer');
  const messagesDiv = document.getElementById('chatMessages');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');

  let pollingInterval;

  toggle.onclick = () => {
    const isShowing = container.classList.toggle('show');
    toggle.classList.toggle('active');
    toggle.textContent = isShowing ? '✕' : '💬';
    
    if (isShowing) {
      loadMessages();
      startPolling();
      setTimeout(() => chatInput.focus(), 300);
    } else {
      stopPolling();
    }
  };

  chatForm.onsubmit = async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    chatInput.value = '';
    
    // Optimistic UI
    appendMessage({
      senderRole: 'user',
      text,
      timestamp: new Date().toISOString()
    });

    try {
      const res = await fetch('/api/support/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('dn_token')}`
        },
        body: JSON.stringify({ text })
      });
      
      if (!res.ok) throw new Error('Failed to send');
      
      scrollToBottom();
    } catch (err) {
      console.error(err);
      showToast('Message failed to send', 'error');
    }
  };

  async function loadMessages() {
    try {
      const res = await fetch('/api/support/messages', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const messages = await res.json();
      
      messagesDiv.innerHTML = `
        <div class="message admin">
          Hello ${user.name.split(' ')[0]}! How can we help you today?
          <span class="time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>
      `;
      
      messages.forEach(appendMessage);
      scrollToBottom();
    } catch (err) {
      console.error('🛋️ Deco Nest Support: Failed to load messages', err);
    }
  }

  function appendMessage(msg) {
    const div = document.createElement('div');
    div.className = `message ${msg.senderRole}`;
    const time = new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    div.innerHTML = `${msg.text} <span class="time">${time}</span>`;
    messagesDiv.appendChild(div);
    scrollToBottom();
  }

  function scrollToBottom() {
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  function startPolling() {
    stopPolling();
    pollingInterval = setInterval(loadMessages, 3000);
  }

  function stopPolling() {
    if (pollingInterval) clearInterval(pollingInterval);
  }

})();

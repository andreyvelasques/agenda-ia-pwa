// src/ui.js
import { signIn, signOut, sendMessage, openDrawer, closeDrawer, state } from './main.js';

const QUICK = [
  { icon: '📋', label: 'Próximos eventos', text: 'Quais são meus próximos eventos?' },
  { icon: '➕', label: 'Criar evento', text: 'Quero criar um evento' },
  { icon: '🗓️', label: 'Agenda da semana', text: 'Mostre minha agenda desta semana' },
];

export function renderApp() {
  document.getElementById('app').innerHTML = `
    <!-- Overlay -->
    <div id="overlay" class="overlay" onclick="import('./main.js').then(m => m.closeDrawer())"></div>

    <!-- Drawer -->
    <aside id="drawer" class="drawer">
      <div class="drawer-header">
        <div class="logo-mark">AI</div>
        <div>
          <div class="logo-title">Agenda IA</div>
          <div class="logo-sub">powered by Claude</div>
        </div>
      </div>

      <div class="drawer-section">
        <div class="section-label">CONTA GOOGLE</div>
        <div id="auth-area">
          <button class="btn-connect" id="btn-signin">
            <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Conectar Google Calendar
          </button>
        </div>
      </div>

      <div class="drawer-section">
        <div class="section-label">COMO USAR</div>
        <div class="how-list">
          <div class="how-item"><span>💬</span><span>Fale naturalmente: "Reunião amanhã às 15h"</span></div>
          <div class="how-item"><span>📅</span><span>Peça para listar seus próximos eventos</span></div>
          <div class="how-item"><span>✏️</span><span>Edite ou cancele compromissos pelo chat</span></div>
        </div>
      </div>

      <div class="drawer-footer">
        <button class="btn-clear" onclick="
          if(confirm('Limpar conversa?')){
            document.getElementById('messages').innerHTML='';
            import('./main.js').then(m=>{m.state.messages=[];m.state.apiMessages=[];});
          }
        ">Limpar conversa</button>
        <p class="version-text">Agenda IA v1.0</p>
      </div>
    </aside>

    <!-- Main -->
    <div class="main">
      <!-- Header -->
      <header class="header">
        <button class="btn-menu" id="btn-menu" aria-label="Menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <div class="header-center">
          <div class="header-logo">AI</div>
          <span class="header-title">Agenda IA</span>
        </div>
        <div id="header-status" class="status-dot status-off"></div>
      </header>

      <!-- Quick commands -->
      <div class="quick-strip" id="quick-strip">
        ${QUICK.map(q => `
          <button class="quick-btn" data-text="${q.text}">
            <span>${q.icon}</span>${q.label}
          </button>
        `).join('')}
      </div>

      <!-- Messages -->
      <div class="messages" id="messages">
        <!-- Typing indicator -->
        <div id="typing" class="msg msg--assistant" style="display:none">
          <div class="avatar">AI</div>
          <div class="bubble-col">
            <div class="bubble bubble--typing">
              <span></span><span></span><span></span>
            </div>
          </div>
        </div>
      </div>

      <!-- Input -->
      <div class="input-area">
        <textarea
          id="input"
          class="input-box"
          placeholder="Digite uma mensagem…"
          rows="1"
          maxlength="600"
        ></textarea>
        <button class="btn-send" id="btn-send" disabled>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
        </button>
      </div>
    </div>
  `;

  // ── Event listeners ──────────────────────────────
  document.getElementById('btn-menu').addEventListener('click', openDrawer);
  document.getElementById('btn-signin').addEventListener('click', signIn);

  const input = document.getElementById('input');
  const sendBtn = document.getElementById('btn-send');

  input.addEventListener('input', () => {
    sendBtn.disabled = !input.value.trim() || state.isLoading;
    // Auto-grow textarea
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';

    // Hide quick strip after first input
    if (input.value) document.getElementById('quick-strip').style.display = 'none';
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      doSend();
    }
  });

  sendBtn.addEventListener('click', doSend);

  document.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('quick-strip').style.display = 'none';
      sendMessage(btn.dataset.text);
    });
  });

  function doSend() {
    const text = input.value.trim();
    if (!text || state.isLoading) return;
    input.value = '';
    input.style.height = 'auto';
    sendBtn.disabled = true;
    sendMessage(text);
  }
}

export function updateAuthState(authed) {
  // Header dot
  const dot = document.getElementById('header-status');
  dot.className = `status-dot ${authed ? 'status-on' : 'status-off'}`;

  // Drawer auth area
  const area = document.getElementById('auth-area');
  if (authed) {
    area.innerHTML = `
      <div class="connected-box">
        <div class="connected-row">
          <span class="dot-green"></span>
          <span class="connected-text">Google Calendar conectado</span>
        </div>
        <button class="btn-disconnect" id="btn-signout">Desconectar</button>
      </div>
    `;
    document.getElementById('btn-signout').addEventListener('click', signOut);
  } else {
    area.innerHTML = `
      <button class="btn-connect" id="btn-signin">
        <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
        Conectar Google Calendar
      </button>
    `;
    document.getElementById('btn-signin').addEventListener('click', signIn);
  }
}

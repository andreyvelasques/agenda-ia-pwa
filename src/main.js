import './styles.css';
// src/main.js
import { CONFIG } from './config.js';
import { renderApp, updateAuthState } from './ui.js';

// ── State ────────────────────────────────────────
export const state = {
  token: null,
  messages: [],       // UI messages
  apiMessages: [],    // Claude API history
  isLoading: false,
  drawerOpen: false,
};

// ── Google Auth ──────────────────────────────────
let tokenClient = null;

function initGoogleAuth() {
  // Wait for GIS to load
  const tryInit = () => {
    if (!window.google?.accounts?.oauth2) {
      setTimeout(tryInit, 200);
      return;
    }
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.GOOGLE_CLIENT_ID,
      scope: 'https://www.googleapis.com/auth/calendar',
      callback: (resp) => {
        if (resp.error) { console.error('OAuth error', resp); return; }
        state.token = resp.access_token;
        // Save token (expires in 1h, so sessionStorage is fine)
        sessionStorage.setItem('g_token', resp.access_token);
        updateAuthState(true);
        closeDrawer();
      },
    });
  };
  tryInit();

  // Restore from session
  const saved = sessionStorage.getItem('g_token');
  if (saved) state.token = saved;
}

export function signIn() {
  if (!tokenClient) { alert('Google ainda carregando, tente novamente.'); return; }
  tokenClient.requestAccessToken({ prompt: '' });
}

export function signOut() {
  if (state.token) window.google?.accounts?.oauth2?.revoke(state.token);
  state.token = null;
  sessionStorage.removeItem('g_token');
  updateAuthState(false);
}

// ── Drawer ───────────────────────────────────────
export function openDrawer() { state.drawerOpen = true; document.getElementById('drawer').classList.add('open'); document.getElementById('overlay').classList.add('open'); }
export function closeDrawer() { state.drawerOpen = false; document.getElementById('drawer').classList.remove('open'); document.getElementById('overlay').classList.remove('open'); }

// ── Send message ─────────────────────────────────
export async function sendMessage(text) {
  if (!text.trim() || state.isLoading) return;

  // Add user message to UI
  addMessage({ role: 'user', text, time: now() });
  state.apiMessages.push({ role: 'user', content: text });
  state.isLoading = true;
  showTyping(true);
  scrollToBottom();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: state.apiMessages,
        googleToken: state.token,
        isAuthed: !!state.token,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    });

    const data = await res.json();
    showTyping(false);
    addMessage({ role: 'assistant', text: data.text, time: now(), toolsUsed: data.toolsUsed });
    state.apiMessages.push({ role: 'assistant', content: data.text });
  } catch (e) {
    showTyping(false);
    addMessage({ role: 'assistant', text: `❌ Erro: ${e.message}`, time: now(), isError: true });
  } finally {
    state.isLoading = false;
    scrollToBottom();
  }
}

// ── Helpers ──────────────────────────────────────
function now() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function addMessage(msg) {
  state.messages.push(msg);
  const list = document.getElementById('messages');
  const el = createMessageEl(msg);
  list.appendChild(el);
  // Trigger animation
  requestAnimationFrame(() => el.classList.add('visible'));
}

function createMessageEl(msg) {
  const wrap = document.createElement('div');
  wrap.className = `msg msg--${msg.role}${msg.isError ? ' msg--error' : ''}`;

  const TOOL_DONE = {
    criar_agendamento: '✅ Evento criado',
    listar_agendamentos: '✅ Agenda carregada',
    deletar_agendamento: '✅ Evento removido',
    atualizar_agendamento: '✅ Evento atualizado',
  };

  wrap.innerHTML = `
    ${msg.role === 'assistant' ? '<div class="avatar">AI</div>' : ''}
    <div class="bubble-col ${msg.role === 'user' ? 'bubble-col--user' : ''}">
      ${msg.toolsUsed?.length ? `<div class="tools-done">${msg.toolsUsed.map(t => `<span class="tool-chip">${TOOL_DONE[t.name] || t.name}</span>`).join('')}</div>` : ''}
      <div class="bubble">${markdownToHtml(msg.text)}</div>
      <div class="msg-time">${msg.time}</div>
    </div>
    ${msg.role === 'user' ? '<div class="avatar avatar--user">Eu</div>' : ''}
  `;
  return wrap;
}

function markdownToHtml(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^- (.+)/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>(\n|$))+/g, m => `<ul>${m}</ul>`)
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

function showTyping(show) {
  const el = document.getElementById('typing');
  el.style.display = show ? 'flex' : 'none';
  if (show) scrollToBottom();
}

function scrollToBottom() {
  setTimeout(() => {
    const list = document.getElementById('messages');
    list.scrollTop = list.scrollHeight;
  }, 50);
}

// ── Boot ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderApp();
  initGoogleAuth();

  // Add welcome message after render
  setTimeout(() => {
    addMessage({
      role: 'assistant',
      text: 'Olá! Sou a **Agenda IA** ✨\n\nPosso criar eventos, listar sua agenda, editar e cancelar compromissos — tudo pelo chat!\n\nConecte sua conta Google para começar.',
      time: now(),
    });
  }, 300);
});

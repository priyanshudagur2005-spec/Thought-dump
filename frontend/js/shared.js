// ============================================================
// THOUGHT DUMP — Shared Utilities
// ============================================================

const API = 'http://localhost:5000/api';

// ─── Auth Helpers ────────────────────────────────────────────
const Auth = {
  getToken: () => localStorage.getItem('td_token'),
  getUser: () => { try { return JSON.parse(localStorage.getItem('td_user')); } catch { return null; } },
  setSession: (token, user) => { localStorage.setItem('td_token', token); localStorage.setItem('td_user', JSON.stringify(user)); },
  clearSession: () => { localStorage.removeItem('td_token'); localStorage.removeItem('td_user'); },
  isLoggedIn: () => !!localStorage.getItem('td_token'),
  isAdmin: () => { const u = Auth.getUser(); return u && u.isAdmin; },
  headers: (extra = {}) => {
    const h = { 'Content-Type': 'application/json', ...extra };
    const t = Auth.getToken();
    if (t) h['Authorization'] = `Bearer ${t}`;
    const u = Auth.getUser();
    if (u) h['x-user-id'] = u.id;
    return h;
  }
};

// ─── API Fetch ───────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: Auth.headers(),
    ...options,
    headers: { ...Auth.headers(), ...(options.headers || {}) }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

// ─── Toast ───────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ─── Relative Time ───────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

// ─── Dark Mode ───────────────────────────────────────────────
function initTheme() {
  const saved = localStorage.getItem('td_theme');
  if (saved === 'light') document.body.classList.add('light-mode');
}
function toggleTheme() {
  document.body.classList.toggle('light-mode');
  localStorage.setItem('td_theme', document.body.classList.contains('light-mode') ? 'light' : 'dark');
}

// ─── Meme Background ─────────────────────────────────────────
function initMemeBackground() {
  const container = document.querySelector('.meme-bg');
  if (!container) return;
  const emojis = ['🤣','😂','💀','🔥','💯','🤯','😭','🤔','💭','🧠','✨','🌀','💥','🎭','🃏','😱','🤪','👀','🎪','🤡','💫','⚡','🌈','🎉','😤','🥴','🤤','😵','🥳','🫠'];
  for (let i = 0; i < 25; i++) {
    const el = document.createElement('div');
    el.className = 'floating-emoji';
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left = `${Math.random() * 100}%`;
    el.style.animationDuration = `${8 + Math.random() * 15}s`;
    el.style.animationDelay = `${-Math.random() * 20}s`;
    el.style.fontSize = `${16 + Math.random() * 30}px`;
    container.appendChild(el);
  }
}

// ─── Category & Mood Colors ──────────────────────────────────
const CATEGORY_COLORS = {
  Love: { bg: 'rgba(255,0,204,0.15)', color: '#ff79e8', border: 'rgba(255,0,204,0.3)' },
  Life: { bg: 'rgba(139,92,246,0.15)', color: '#a78bfa', border: 'rgba(139,92,246,0.3)' },
  Study: { bg: 'rgba(0,245,255,0.1)', color: '#00f5ff', border: 'rgba(0,245,255,0.3)' },
  Confession: { bg: 'rgba(255,165,0,0.15)', color: '#ffb347', border: 'rgba(255,165,0,0.3)' },
  Funny: { bg: 'rgba(57,255,20,0.1)', color: '#39ff14', border: 'rgba(57,255,20,0.3)' },
  Motivation: { bg: 'rgba(255,215,0,0.1)', color: '#ffd700', border: 'rgba(255,215,0,0.3)' },
  Rant: { bg: 'rgba(255,60,60,0.15)', color: '#ff6b6b', border: 'rgba(255,60,60,0.3)' },
  Dream: { bg: 'rgba(191,0,255,0.15)', color: '#e879ff', border: 'rgba(191,0,255,0.3)' },
  Other: { bg: 'rgba(100,100,100,0.15)', color: '#aaa', border: 'rgba(100,100,100,0.3)' }
};

const MOOD_EMOJIS = {
  Happy: '😄', Sad: '😢', Angry: '😡', Motivated: '💪',
  Anxious: '😰', Excited: '🤩', Confused: '🤔', Nostalgic: '🥺',
  Grateful: '🙏', Frustrated: '😤'
};

function categoryBadge(cat) {
  const c = CATEGORY_COLORS[cat] || CATEGORY_COLORS.Other;
  return `<span style="background:${c.bg};color:${c.color};border:1px solid ${c.border};padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:0.5px;">${cat}</span>`;
}
function moodBadge(mood) {
  return `<span style="background:rgba(139,92,246,0.15);color:#c4b5fd;border:1px solid rgba(139,92,246,0.2);padding:3px 10px;border-radius:20px;font-size:11px;">${MOOD_EMOJIS[mood] || '✨'} ${mood}</span>`;
}

// ─── Copy text ───────────────────────────────────────────────
function copyText(text) {
  navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard! 📋', 'success')).catch(() => showToast('Copy failed', 'error'));
}

// ─── Share ───────────────────────────────────────────────────
function shareThought(thought) {
  const text = `"${thought.content.slice(0, 100)}..." — ${thought.anonymousName} on Thought Dump`;
  if (navigator.share) {
    navigator.share({ title: 'Thought Dump', text, url: window.location.href });
  } else {
    copyText(text);
    showToast('Link copied for sharing! 🔗', 'success');
  }
}

// Initialize on every page
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initMemeBackground();
});

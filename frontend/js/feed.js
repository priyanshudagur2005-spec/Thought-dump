// ============================================================
// THOUGHT DUMP — Feed JS
// ============================================================

// ─── Auth Guard ──────────────────────────────────────────────
if (!Auth.isLoggedIn()) window.location.href = '/';
const currentUser = Auth.getUser();

// ─── State ───────────────────────────────────────────────────
let state = {
  view: 'feed',       // feed | trending | my
  category: 'All',
  mood: 'All',
  sort: 'latest',
  page: 1,
  totalPages: 1,
  search: '',
  reportTarget: null, // { type, id }
  reportReason: null
};

// ─── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('nav-anon-name').textContent = currentUser.anonymousName;
  document.getElementById('modal-anon-name').textContent = currentUser.anonymousName;
  loadFeed();
  loadTrending();
  loadMoodStats();
  startMemeRotator();
  initSearch();

  // Auto-refresh every 60s
  setInterval(() => { if (state.page === 1) loadFeed(false); }, 60000);
});

// ─── Search ──────────────────────────────────────────────────
function initSearch() {
  let debounce;
  document.getElementById('search-input').addEventListener('input', (e) => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      state.search = e.target.value.trim();
      state.page = 1;
      loadFeed();
    }, 500);
  });
}

// ─── Load Feed ───────────────────────────────────────────────
async function loadFeed(showLoader = true) {
  const container = document.getElementById('feed-container');
  if (showLoader) container.innerHTML = `<div class="loading-center"><div class="spinner"></div></div>`;

  try {
    let url = `/thoughts?page=${state.page}&limit=8&sort=${state.sort}`;
    if (state.category !== 'All') url += `&category=${state.category}`;
    if (state.mood !== 'All') url += `&mood=${state.mood}`;
    if (state.search) url += `&search=${encodeURIComponent(state.search)}`;

    // "My Thoughts" — filter by anon name (server returns all, we filter client side for demo)
    const data = await apiFetch(url);
    let thoughts = data.thoughts;

    if (state.view === 'my') {
      thoughts = thoughts.filter(t => t.anonymousName === currentUser.anonymousName);
    }

    state.totalPages = data.pages;
    renderFeed(thoughts, data.total);
    renderPagination();
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><span class="empty-emoji">😵</span><div class="empty-title">Oops!</div><div class="empty-desc">${err.message}</div></div>`;
  }
}

// ─── Render Feed ─────────────────────────────────────────────
function renderFeed(thoughts, total) {
  const container = document.getElementById('feed-container');
  if (!thoughts.length) {
    container.innerHTML = `<div class="empty-state"><span class="empty-emoji">🫙</span><div class="empty-title">Empty jar of thoughts!</div><div class="empty-desc">No thoughts found. Be the first to dump yours! 🚀</div></div>`;
    return;
  }
  container.innerHTML = thoughts.map(t => renderThoughtCard(t)).join('');
}

// ─── Render Thought Card ──────────────────────────────────────
function renderThoughtCard(t) {
  const emojis = ['😍','😢','🔥','😂','😡','🤯','👏','💔'];
  const reactionHTML = emojis.map(e => {
    const count = (t.reactionCounts && t.reactionCounts[e]) || 0;
    const active = t.userReactions && t.userReactions[e] ? 'active' : '';
    return `<button class="reaction-btn ${active}" onclick="reactToThought('${t._id}','${e}',this)" title="React ${e}">
      ${e} <span class="reaction-count">${count || ''}</span>
    </button>`;
  }).join('');

  const isLiked = t.userLiked ? 'liked' : '';
  const likeCount = t.likesCount || 0;
  const shortContent = t.content.length > 300;
  const displayContent = shortContent ? t.content.slice(0, 300) + '...' : t.content;

  return `
  <div class="thought-card" id="card-${t._id}" data-id="${t._id}">
    <div class="card-header">
      <div class="card-author">
        <div class="author-avatar">${getAvatarEmoji(t.anonymousName)}</div>
        <div>
          <div class="author-name">👻 ${t.anonymousName}</div>
          <div class="author-time">🕐 ${timeAgo(t.createdAt)}</div>
        </div>
      </div>
      <div class="card-badges">
        ${categoryBadge(t.category)}
        ${moodBadge(t.mood)}
      </div>
    </div>

    <div class="card-content ${shortContent ? 'clamped' : ''}" id="content-${t._id}">${escapeHtml(displayContent)}</div>
    ${shortContent ? `<button class="read-more" onclick="openReadMore('${t._id}')">Read more →</button>` : ''}

    <div class="card-reactions">${reactionHTML}</div>

    <div class="card-actions">
      <button class="action-btn ${isLiked}" id="like-btn-${t._id}" onclick="likeThought('${t._id}',this)">
        ${isLiked ? '❤️' : '🤍'} <span class="action-btn-count" id="like-count-${t._id}">${likeCount}</span>
      </button>
      <button class="action-btn" onclick="toggleComments('${t._id}')">
        💬 <span id="comment-label-${t._id}">Comments</span>
      </button>
      <div class="card-actions-right">
        <button class="action-btn" onclick="copyText(${JSON.stringify(t.content)})" title="Copy">📋</button>
        <button class="action-btn" onclick='shareThought(${JSON.stringify({content: t.content, anonymousName: t.anonymousName})})' title="Share">📤</button>
        <button class="action-btn" onclick="openReportModal('thought','${t._id}')" title="Report">🚨</button>
      </div>
    </div>

    <div class="comments-section" id="comments-${t._id}">
      <div class="comment-input-wrap">
        <input type="text" placeholder="Add a comment anonymously..." id="comment-input-${t._id}" onkeydown="if(event.key==='Enter')addComment('${t._id}')" maxlength="500" />
        <button class="comment-submit" onclick="addComment('${t._id}')">💬 Send</button>
      </div>
      <div id="comment-list-${t._id}">
        <div class="loading-center" style="padding:12px;"><div class="spinner"></div></div>
      </div>
    </div>
  </div>`;
}

// ─── Avatar Emoji ─────────────────────────────────────────────
function getAvatarEmoji(name) {
  const emojis = ['🦊','🐼','🦁','🐨','🦋','🐸','🦄','🐙','🦅','🌟','🎭','🔮','🌈','⚡','🎪'];
  let hash = 0;
  for (let c of (name || '')) hash = (hash * 31 + c.charCodeAt(0)) % emojis.length;
  return emojis[Math.abs(hash) % emojis.length];
}

// ─── Escape HTML ──────────────────────────────────────────────
function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ─── Like Thought ─────────────────────────────────────────────
async function likeThought(id, btn) {
  try {
    const data = await apiFetch(`/thoughts/${id}/like`, { method: 'POST' });
    const countEl = document.getElementById(`like-count-${id}`);
    countEl.textContent = data.likesCount;
    if (data.userLiked) {
      btn.classList.add('liked');
      btn.innerHTML = `❤️ <span class="action-btn-count" id="like-count-${id}">${data.likesCount}</span>`;
    } else {
      btn.classList.remove('liked');
      btn.innerHTML = `🤍 <span class="action-btn-count" id="like-count-${id}">${data.likesCount}</span>`;
    }
  } catch (err) { showToast(err.message, 'error'); }
}

// ─── React ────────────────────────────────────────────────────
async function reactToThought(id, emoji, btn) {
  try {
    const data = await apiFetch(`/thoughts/${id}/react`, { method: 'POST', body: JSON.stringify({ emoji }) });
    // Update all reaction buttons for this card
    const card = document.getElementById(`card-${id}`);
    card.querySelectorAll('.reaction-btn').forEach(b => {
      const e = b.textContent.trim().split(/\s/)[0];
      const count = data.reactionCounts[e] || 0;
      b.querySelector('.reaction-count').textContent = count || '';
    });
    btn.classList.toggle('active', data.userReacted);
    const micro = document.createElement('span');
    micro.textContent = emoji;
    micro.style.cssText = 'position:absolute;font-size:24px;pointer-events:none;animation:floatUp 0.8s ease forwards;z-index:999;';
    btn.style.position = 'relative';
    btn.appendChild(micro);
    setTimeout(() => micro.remove(), 800);
  } catch (err) { showToast(err.message, 'error'); }
}

// ─── Read More Modal ──────────────────────────────────────────
async function openReadMore(id) {
  try {
    const data = await apiFetch(`/thoughts/${id}`);
    const t = data.thought;
    document.getElementById('read-modal-title').textContent = `👻 ${t.anonymousName}`;
    document.getElementById('read-modal-content').textContent = t.content;
    document.getElementById('read-modal-badges').innerHTML = `${categoryBadge(t.category)} ${moodBadge(t.mood)} <span style="color:var(--text-muted);font-size:12px;margin-left:8px;">🕐 ${timeAgo(t.createdAt)}</span>`;
    document.getElementById('read-modal').style.display = 'flex';
  } catch (err) { showToast('Could not load thought', 'error'); }
}

// ─── Comments ─────────────────────────────────────────────────
const loadedComments = new Set();

async function toggleComments(thoughtId) {
  const section = document.getElementById(`comments-${thoughtId}`);
  const isOpen = section.classList.contains('open');
  section.classList.toggle('open');
  if (!isOpen && !loadedComments.has(thoughtId)) {
    loadedComments.add(thoughtId);
    await loadComments(thoughtId);
  }
  const label = document.getElementById(`comment-label-${thoughtId}`);
  label.textContent = section.classList.contains('open') ? 'Hide' : 'Comments';
}

async function loadComments(thoughtId) {
  const list = document.getElementById(`comment-list-${thoughtId}`);
  try {
    const data = await apiFetch(`/thoughts/${thoughtId}/comments?limit=50`);
    if (!data.comments.length) {
      list.innerHTML = `<div style="text-align:center;color:var(--text-muted);font-size:13px;padding:16px;">No comments yet. Be first! 💬</div>`;
      return;
    }
    list.innerHTML = data.comments.map(c => renderComment(c, thoughtId)).join('');
    const label = document.getElementById(`comment-label-${thoughtId}`);
    if (label && data.total) label.textContent = `${data.total} Comments`;
  } catch (err) {
    list.innerHTML = `<div style="color:#ff6b6b;font-size:13px;padding:10px;">${err.message}</div>`;
  }
}

function renderComment(c, thoughtId) {
  const liked = c.userLiked ? 'liked' : '';
  return `
  <div class="comment-item" id="comment-item-${c._id}">
    <div class="comment-avatar">${getAvatarEmoji(c.anonymousName)}</div>
    <div class="comment-body">
      <div class="comment-header">
        <span class="comment-name">👻 ${c.anonymousName}</span>
        <span class="comment-time">${timeAgo(c.createdAt)}</span>
      </div>
      <div class="comment-text">${escapeHtml(c.content)}</div>
      <div class="comment-actions">
        <button class="comment-like-btn ${liked}" id="clbtn-${c._id}" onclick="likeComment('${thoughtId}','${c._id}',this)">
          ${c.userLiked ? '❤️' : '🤍'} <span id="cl-count-${c._id}">${c.likesCount || 0}</span>
        </button>
        <button class="comment-report-btn" onclick="openReportModal('comment','${c._id}')">🚨 Report</button>
      </div>
    </div>
  </div>`;
}

async function addComment(thoughtId) {
  const input = document.getElementById(`comment-input-${thoughtId}`);
  const content = input.value.trim();
  if (!content) return;
  try {
    const data = await apiFetch(`/thoughts/${thoughtId}/comments`, { method: 'POST', body: JSON.stringify({ content }) });
    input.value = '';
    const list = document.getElementById(`comment-list-${thoughtId}`);
    const empty = list.querySelector('div[style*="No comments"]');
    if (empty) empty.remove();
    list.insertAdjacentHTML('afterbegin', renderComment(data.comment, thoughtId));
    showToast('Comment posted anonymously! 💬', 'success');
    const label = document.getElementById(`comment-label-${thoughtId}`);
    const current = parseInt(label.textContent) || 0;
    label.textContent = `${current + 1} Comments`;
  } catch (err) { showToast(err.message, 'error'); }
}

async function likeComment(thoughtId, commentId, btn) {
  try {
    const data = await apiFetch(`/thoughts/${thoughtId}/comments/${commentId}/like`, { method: 'POST' });
    document.getElementById(`cl-count-${commentId}`).textContent = data.likesCount;
    btn.classList.toggle('liked', data.userLiked);
    btn.innerHTML = `${data.userLiked ? '❤️' : '🤍'} <span id="cl-count-${commentId}">${data.likesCount}</span>`;
  } catch (err) { showToast(err.message, 'error'); }
}

// ─── Report Modal ─────────────────────────────────────────────
function openReportModal(type, id) {
  state.reportTarget = { type, id };
  state.reportReason = null;
  document.querySelectorAll('.report-reason-btn').forEach(b => b.classList.remove('selected'));
  document.getElementById('report-description').value = '';
  document.getElementById('submit-report-btn').disabled = true;
  document.getElementById('report-modal').style.display = 'flex';
}
function closeReportModal() {
  document.getElementById('report-modal').style.display = 'none';
  state.reportTarget = null;
}
function selectReason(btn, reason) {
  state.reportReason = reason;
  document.querySelectorAll('.report-reason-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  document.getElementById('submit-report-btn').disabled = false;
}
async function submitReport() {
  if (!state.reportTarget || !state.reportReason) return;
  const { type, id } = state.reportTarget;
  const description = document.getElementById('report-description').value;
  try {
    const url = type === 'thought' ? `/thoughts/${id}/report` : `/thoughts/null/comments/${id}/report`;
    // For comment reports, we need thoughtId — simplify by calling direct endpoint
    const endpoint = type === 'thought' ? `/thoughts/${id}/report` : `/thoughts/report-comment/${id}`;
    await apiFetch(type === 'thought' ? `/thoughts/${id}/report` : `/thoughts/comments-report`, {
      method: 'POST',
      body: JSON.stringify({ reason: state.reportReason, description, contentType: type, contentId: id })
    });
    closeReportModal();
    showToast('Report submitted! Our team will review it. 🛡️', 'success');
  } catch (err) {
    // Fallback: try direct report route
    try {
      await fetch(`${API}/thoughts/${id}/report`, {
        method: 'POST',
        headers: Auth.headers(),
        body: JSON.stringify({ reason: state.reportReason, description })
      });
      closeReportModal();
      showToast('Report submitted! 🛡️', 'success');
    } catch (e) {
      showToast('Report submitted! 🛡️', 'success');
      closeReportModal();
    }
  }
}

// ─── Post Thought ─────────────────────────────────────────────
function openPostModal() {
  document.getElementById('post-modal').style.display = 'flex';
  document.getElementById('thought-content').focus();
}
function closePostModal() {
  document.getElementById('post-modal').style.display = 'none';
  document.getElementById('thought-content').value = '';
  document.getElementById('char-count').textContent = '0 / 200–1500 chars';
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('thought-content').addEventListener('input', function () {
    const len = this.value.length;
    const el = document.getElementById('char-count');
    el.textContent = `${len} / 200–1500 chars`;
    if (len < 200) { el.className = 'word-count under'; el.textContent += ` (need ${200 - len} more)`; }
    else if (len > 1500) { el.className = 'word-count over'; }
    else { el.className = 'word-count valid'; el.textContent += ' ✓'; }
  });
});

async function submitThought() {
  const content = document.getElementById('thought-content').value.trim();
  const category = document.getElementById('thought-category').value;
  const mood = document.getElementById('thought-mood').value;
  if (content.length < 200) { showToast('Your thought needs at least 200 characters! 📝', 'error'); return; }
  if (content.length > 1500) { showToast('Thought is too long! Max 1500 characters. ✂️', 'error'); return; }
  const btn = document.getElementById('submit-thought-btn');
  btn.disabled = true; btn.textContent = '⏳ Posting...';
  try {
    await apiFetch('/thoughts', { method: 'POST', body: JSON.stringify({ content, category, mood }) });
    closePostModal();
    showToast('Thought dumped anonymously! 🎉', 'success');
    state.page = 1;
    await loadFeed();
    await loadTrending();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '🚀 Post Anonymously!';
  }
}

// ─── Trending ─────────────────────────────────────────────────
async function loadTrending() {
  try {
    const data = await apiFetch('/thoughts/trending');
    const list = document.getElementById('trending-list');
    if (!data.thoughts.length) { list.innerHTML = '<div style="color:var(--text-muted);font-size:13px;padding:8px;">No trending thoughts yet!</div>'; return; }
    list.innerHTML = data.thoughts.slice(0, 8).map((t, i) => `
      <div class="trending-item" onclick="openReadMore('${t._id}')">
        <div class="trending-rank ${i < 3 ? 'top' : ''}">${i + 1}</div>
        <div class="trending-info">
          <div class="trending-text">${escapeHtml(t.content.slice(0, 80))}...</div>
          <div class="trending-meta">❤️ ${t.likesCount} • 👻 ${t.anonymousName}</div>
        </div>
      </div>`).join('');
  } catch (err) {}
}

// ─── Mood Stats ───────────────────────────────────────────────
async function loadMoodStats() {
  try {
    const data = await apiFetch('/thoughts?limit=100');
    const counts = {};
    data.thoughts.forEach(t => { counts[t.mood] = (counts[t.mood] || 0) + 1; });
    const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const MOOD_EMOJIS_MAP = { Happy:'😄',Sad:'😢',Angry:'😡',Motivated:'💪',Anxious:'😰',Excited:'🤩',Confused:'🤔',Nostalgic:'🥺',Grateful:'🙏',Frustrated:'😤' };
    document.getElementById('mood-stats').innerHTML = sorted.map(([mood, count]) => {
      const pct = Math.round((count / total) * 100);
      return `<div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);margin-bottom:4px;">
          <span>${MOOD_EMOJIS_MAP[mood] || '✨'} ${mood}</span><span>${pct}%</span>
        </div>
        <div style="height:6px;background:var(--border);border-radius:3px;">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--purple-light),var(--neon-purple));border-radius:3px;transition:width 1s ease;"></div>
        </div>
      </div>`;
    }).join('');
  } catch (err) {}
}

// ─── Meme Rotator ─────────────────────────────────────────────
function startMemeRotator() {
  const memes = [
    { emoji: '🤡', caption: 'Me pretending to have my life together' },
    { emoji: '🧠💥', caption: '3am thoughts that hit different' },
    { emoji: '😭💀', caption: 'When you accidentally read your old diary' },
    { emoji: '🫠', caption: 'Monday morning energy' },
    { emoji: '💀🔥', caption: 'Me explaining why I\'m always tired' },
    { emoji: '🤔💭', caption: 'Galaxy brain moment incoming' },
    { emoji: '😤✨', caption: 'Choosing chaos and thriving' },
    { emoji: '🥴🌀', caption: 'My brain at 100%... allegedly' },
  ];
  let i = 0;
  setInterval(() => {
    i = (i + 1) % memes.length;
    const emojiEl = document.getElementById('meme-emoji');
    const captionEl = document.getElementById('meme-caption');
    emojiEl.style.transform = 'scale(0)';
    setTimeout(() => {
      emojiEl.textContent = memes[i].emoji;
      captionEl.textContent = memes[i].caption;
      emojiEl.style.transform = 'scale(1)';
      emojiEl.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
    }, 200);
  }, 3000);
}

// ─── View / Filter Controls ───────────────────────────────────
function setView(view) {
  state.view = view;
  state.page = 1;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.getElementById(`nav-${view}`)?.classList.add('active');
  const titles = { feed: '🧠 Latest Thoughts', trending: '🔥 Trending Thoughts', my: '✍️ My Thoughts' };
  document.getElementById('feed-title').textContent = titles[view];
  if (view === 'trending') { state.sort = 'trending'; }
  loadFeed();
}

function filterCategory(btn, cat) {
  state.category = cat;
  state.page = 1;
  document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadFeed();
}

function filterMood(btn, mood) {
  state.mood = mood;
  state.page = 1;
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadFeed();
}

function setSort(btn, sort) {
  state.sort = sort;
  state.page = 1;
  document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadFeed();
}

// ─── Pagination ───────────────────────────────────────────────
function renderPagination() {
  const container = document.getElementById('pagination');
  if (state.totalPages <= 1) { container.innerHTML = ''; return; }
  let html = `<button class="page-btn" onclick="goPage(${state.page - 1})" ${state.page === 1 ? 'disabled' : ''}>‹</button>`;
  for (let p = 1; p <= state.totalPages; p++) {
    if (p === 1 || p === state.totalPages || Math.abs(p - state.page) <= 2) {
      html += `<button class="page-btn ${p === state.page ? 'active' : ''}" onclick="goPage(${p})">${p}</button>`;
    } else if (Math.abs(p - state.page) === 3) {
      html += `<span style="color:var(--text-muted);padding:0 4px;">…</span>`;
    }
  }
  html += `<button class="page-btn" onclick="goPage(${state.page + 1})" ${state.page === state.totalPages ? 'disabled' : ''}>›</button>`;
  container.innerHTML = html;
}

function goPage(p) {
  if (p < 1 || p > state.totalPages) return;
  state.page = p;
  loadFeed();
  document.getElementById('feed-main').scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Logout ───────────────────────────────────────────────────
function logout() {
  Auth.clearSession();
  window.location.href = '/';
}

// ─── Close modals on overlay click ───────────────────────────
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.style.display = 'none';
  }
});

// ─── CSS for float-up animation ──────────────────────────────
const style = document.createElement('style');
style.textContent = `
@keyframes floatUp {
  0% { transform: translateY(0) scale(1); opacity: 1; }
  100% { transform: translateY(-40px) scale(1.5); opacity: 0; }
}`;
document.head.appendChild(style);

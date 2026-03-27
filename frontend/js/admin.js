// ============================================================
// THOUGHT DUMP — Admin Panel JS
// ============================================================

let adminToken = null;
let adminUser = null;
let confirmCallback = null;
let blockTargetId = null;
let adminPages = { reports: 1, thoughts: 1, users: 1 };

// ─── Admin Login ──────────────────────────────────────────────
async function adminLogin() {
  const email = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;
  const btn = document.getElementById('admin-login-btn');
  const errEl = document.getElementById('admin-login-error');
  errEl.style.display = 'none';
  btn.disabled = true; btn.textContent = '⏳ Verifying...';
  try {
    const res = await fetch(`${API}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    adminToken = data.token;
    adminUser = data.user;
    Auth.setSession(data.token, data.user);
    showAdminDashboard();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
    btn.disabled = false;
    btn.textContent = '🛡️ Enter the Vault';
  }
}

function showAdminDashboard() {
  document.getElementById('admin-login-screen').style.display = 'none';
  document.getElementById('admin-dashboard').style.display = 'block';
  document.getElementById('admin-name-display').textContent = adminUser?.username || 'Admin';
  loadStats();
  loadDashboardActivity();
}

function adminLogout() {
  Auth.clearSession();
  adminToken = null;
  adminUser = null;
  document.getElementById('admin-dashboard').style.display = 'none';
  document.getElementById('admin-login-screen').style.display = 'flex';
}

// ─── Admin API Fetch ──────────────────────────────────────────
async function adminFetch(path, options = {}) {
  const token = adminToken || Auth.getToken();
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, ...((options.headers) || {}) },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Admin request failed');
  return data;
}

// ─── Navigation ───────────────────────────────────────────────
function showAdminPage(page) {
  document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.admin-nav-item').forEach(b => b.classList.remove('active'));
  document.getElementById(`page-${page}`)?.classList.add('active');
  document.getElementById(`anav-${page}`)?.classList.add('active');

  if (page === 'reports') loadReports(1);
  else if (page === 'thoughts') loadAdminThoughts(1);
  else if (page === 'users') loadUsers(1);
  else if (page === 'dashboard') { loadStats(); loadDashboardActivity(); }
}

// ─── Stats ────────────────────────────────────────────────────
async function loadStats() {
  try {
    const data = await adminFetch('/admin/stats');
    const s = data.stats;
    document.getElementById('pending-count-badge').textContent = s.pendingReports;
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><span class="stat-emoji">👥</span><div class="stat-value">${s.users}</div><div class="stat-label">Users</div></div>
      <div class="stat-card success"><span class="stat-emoji">💭</span><div class="stat-value">${s.thoughts}</div><div class="stat-label">Thoughts</div></div>
      <div class="stat-card"><span class="stat-emoji">💬</span><div class="stat-value">${s.comments}</div><div class="stat-label">Comments</div></div>
      <div class="stat-card"><span class="stat-emoji">🚨</span><div class="stat-value">${s.reports}</div><div class="stat-label">Reports</div></div>
      <div class="stat-card warning"><span class="stat-emoji">⏳</span><div class="stat-value">${s.pendingReports}</div><div class="stat-label">Pending</div></div>
      <div class="stat-card danger"><span class="stat-emoji">🚫</span><div class="stat-value">${s.blockedUsers}</div><div class="stat-label">Blocked</div></div>`;
  } catch (err) { showToast('Failed to load stats', 'error'); }
}

// ─── Dashboard Activity ───────────────────────────────────────
async function loadDashboardActivity() {
  // Recent reports
  try {
    const data = await adminFetch('/admin/reports?limit=5&status=pending');
    const el = document.getElementById('recent-reports-list');
    if (!data.reports.length) { el.innerHTML = '<div style="color:var(--text-muted)">No pending reports 🎉</div>'; }
    else {
      el.innerHTML = data.reports.map(r => `
        <div style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;align-items:flex-start;gap:10px;">
          <span class="status-badge status-pending">${r.contentType}</span>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;color:var(--text-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.reason}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${timeAgo(r.createdAt)}</div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="showAdminPage('reports')">View</button>
        </div>`).join('');
    }
  } catch (e) {}

  // Top thoughts
  try {
    const data = await adminFetch('/admin/thoughts?limit=5');
    const el = document.getElementById('top-thoughts-list');
    const sorted = [...data.thoughts].sort((a,b) => b.likesCount - a.likesCount).slice(0,5);
    el.innerHTML = sorted.map((t,i) => `
      <div style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;gap:10px;align-items:flex-start;">
        <span style="font-family:var(--font-display);font-size:20px;color:${i<3?'var(--neon-purple)':'var(--text-muted)'};width:24px;">${i+1}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;color:var(--text-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.content.slice(0,70))}…</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">❤️ ${t.likesCount} · 👻 ${t.anonymousName}</div>
        </div>
      </div>`).join('');
  } catch (e) {}
}

// ─── Reports Table ────────────────────────────────────────────
async function loadReports(page = 1) {
  adminPages.reports = page;
  const status = document.getElementById('report-status-filter')?.value || '';
  const container = document.getElementById('reports-table-body');
  container.innerHTML = `<div class="loading-center"><div class="spinner"></div></div>`;
  try {
    const data = await adminFetch(`/admin/reports?page=${page}&limit=15${status ? '&status=' + status : ''}`);
    if (!data.reports.length) {
      container.innerHTML = `<div class="empty-state"><span class="empty-emoji">✅</span><div class="empty-title">No reports found</div></div>`;
      document.getElementById('reports-pagination').innerHTML = '';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr>
          <th>Type</th><th>Reason</th><th>Content Preview</th><th>Reporter</th><th>Status</th><th>Date</th><th>Actions</th>
        </tr></thead>
        <tbody>
          ${data.reports.map(r => `
            <tr>
              <td><span class="badge badge-purple">${r.contentType}</span></td>
              <td style="color:var(--lavender);font-weight:600;">${r.reason}</td>
              <td>
                <div class="report-detail">
                  ${r.content ? (r.content.isDeleted ? '<em style="color:#ff6b6b">⚠️ Already deleted</em>' : `<strong>${r.content.anonymousName || '?'}</strong>: ${escapeHtml((r.content.content || '').slice(0, 120))}…`) : '<em style="color:var(--text-muted)">Content not found</em>'}
                </div>
                ${r.description ? `<div style="font-size:11px;color:var(--text-muted);margin-top:4px;">Note: ${escapeHtml(r.description)}</div>` : ''}
              </td>
              <td style="color:var(--text-muted);">${r.reporter?.anonymousName || '?'}</td>
              <td><span class="status-badge status-${r.status}">${r.status}</span></td>
              <td style="color:var(--text-muted);white-space:nowrap;">${timeAgo(r.createdAt)}</td>
              <td>
                <div class="table-actions">
                  ${r.status === 'pending' ? `
                    <button class="btn btn-sm" style="background:rgba(57,255,20,0.1);color:var(--neon-green);border:1px solid rgba(57,255,20,0.3);" onclick="updateReportStatus('${r._id}','resolved')">✅ Resolve</button>
                    <button class="btn btn-sm" style="background:rgba(100,100,100,0.1);color:#888;border:1px solid rgba(100,100,100,0.3);" onclick="updateReportStatus('${r._id}','dismissed')">❌ Dismiss</button>
                  ` : `<button class="btn btn-sm btn-secondary" onclick="updateReportStatus('${r._id}','pending')">↩ Reset</button>`}
                  ${r.content && !r.content.isDeleted ? `<button class="btn btn-sm btn-danger" onclick="deleteContent('${r.contentType}','${r.contentId}','${r._id}')">🗑️ Delete</button>` : ''}
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
    renderAdminPagination('reports', page, Math.ceil(data.total / 15), 'loadReports');
  } catch (err) { container.innerHTML = `<div style="padding:20px;color:#ff6b6b;">${err.message}</div>`; }
}

async function updateReportStatus(reportId, status) {
  try {
    await adminFetch(`/admin/reports/${reportId}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    showToast(`Report marked as ${status} ✅`, 'success');
    loadReports(adminPages.reports);
    loadStats();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteContent(type, contentId, reportId) {
  openConfirm(
    '🗑️ Delete Content',
    `Are you sure you want to delete this ${type}? This action cannot be undone.`,
    async () => {
      try {
        const endpoint = type === 'thought' ? `/admin/thoughts/${contentId}` : `/admin/comments/${contentId}`;
        await adminFetch(endpoint, { method: 'DELETE' });
        if (reportId) await adminFetch(`/admin/reports/${reportId}`, { method: 'PATCH', body: JSON.stringify({ status: 'resolved' }) });
        showToast(`${type} deleted successfully 🗑️`, 'success');
        loadReports(adminPages.reports);
        loadStats();
      } catch (err) { showToast(err.message, 'error'); }
    }
  );
}

// ─── Thoughts Table ───────────────────────────────────────────
async function loadAdminThoughts(page = 1) {
  adminPages.thoughts = page;
  const container = document.getElementById('thoughts-table-body');
  container.innerHTML = `<div class="loading-center"><div class="spinner"></div></div>`;
  try {
    const data = await adminFetch(`/admin/thoughts?page=${page}&limit=15`);
    if (!data.thoughts.length) { container.innerHTML = `<div style="padding:20px;color:var(--text-muted);">No thoughts found.</div>`; return; }
    container.innerHTML = `
      <table>
        <thead><tr>
          <th>Author</th><th>Content</th><th>Category</th><th>Mood</th><th>Likes</th><th>Status</th><th>Date</th><th>Actions</th>
        </tr></thead>
        <tbody>
          ${data.thoughts.map(t => `
            <tr>
              <td><span style="color:var(--lavender);font-weight:600;">👻 ${t.anonymousName}</span></td>
              <td><div class="table-text-clamp">${escapeHtml(t.content)}</div></td>
              <td>${categoryBadge(t.category)}</td>
              <td>${moodBadge(t.mood)}</td>
              <td style="color:var(--neon-pink);font-weight:700;">❤️ ${t.likesCount}</td>
              <td><span class="status-badge ${t.isDeleted ? 'status-blocked' : 'status-active'}">${t.isDeleted ? 'Deleted' : 'Active'}</span></td>
              <td style="color:var(--text-muted);white-space:nowrap;">${timeAgo(t.createdAt)}</td>
              <td>
                ${!t.isDeleted ? `<button class="btn btn-sm btn-danger" onclick="deleteContent('thought','${t._id}',null)">🗑️ Delete</button>` : '<span style="color:var(--text-muted);font-size:12px;">Deleted</span>'}
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
    renderAdminPagination('thoughts', page, Math.ceil(data.total / 15), 'loadAdminThoughts');
  } catch (err) { container.innerHTML = `<div style="padding:20px;color:#ff6b6b;">${err.message}</div>`; }
}

// ─── Users Table ──────────────────────────────────────────────
async function loadUsers(page = 1) {
  adminPages.users = page;
  const container = document.getElementById('users-table-body');
  container.innerHTML = `<div class="loading-center"><div class="spinner"></div></div>`;
  try {
    const data = await adminFetch(`/admin/users?page=${page}&limit=15`);
    if (!data.users.length) { container.innerHTML = `<div style="padding:20px;color:var(--text-muted);">No users found.</div>`; return; }
    container.innerHTML = `
      <table>
        <thead><tr>
          <th>Username</th><th>Anonymous Name</th><th>Email</th><th>Status</th><th>Joined</th><th>Actions</th>
        </tr></thead>
        <tbody>
          ${data.users.map(u => `
            <tr>
              <td style="font-weight:600;color:var(--text-primary);">@${u.username}</td>
              <td><span style="color:var(--lavender);">👻 ${u.anonymousName}</span></td>
              <td style="color:var(--text-muted);">${u.email}</td>
              <td>
                <span class="status-badge ${u.isBlocked ? 'status-blocked' : 'status-active'}">${u.isBlocked ? '🚫 Blocked' : '✅ Active'}</span>
                ${u.isBlocked && u.blockedReason ? `<div style="font-size:11px;color:var(--text-muted);margin-top:3px;">${u.blockedReason}</div>` : ''}
              </td>
              <td style="color:var(--text-muted);white-space:nowrap;">${timeAgo(u.createdAt)}</td>
              <td>
                ${u.isBlocked
                  ? `<button class="btn btn-sm" style="background:rgba(57,255,20,0.1);color:var(--neon-green);border:1px solid rgba(57,255,20,0.3);" onclick="toggleBlock('${u._id}',false,'${u.username}')">✅ Unblock</button>`
                  : `<button class="btn btn-sm btn-danger" onclick="openBlockModal('${u._id}','${u.username}')">🚫 Block</button>`
                }
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
    renderAdminPagination('users', page, Math.ceil(data.total / 15), 'loadUsers');
  } catch (err) { container.innerHTML = `<div style="padding:20px;color:#ff6b6b;">${err.message}</div>`; }
}

// ─── Block / Unblock ──────────────────────────────────────────
function openBlockModal(userId, username) {
  blockTargetId = userId;
  document.getElementById('block-modal').style.display = 'flex';
}
async function confirmBlockUser() {
  const reason = document.getElementById('block-reason').value;
  await toggleBlock(blockTargetId, true, null, reason);
  document.getElementById('block-modal').style.display = 'none';
}
async function toggleBlock(userId, block, username, reason = '') {
  const action = block ? 'block' : 'unblock';
  openConfirm(
    `${block ? '🚫 Block' : '✅ Unblock'} User`,
    `Are you sure you want to ${action} this user? ${block ? 'They will not be able to post, comment, or react.' : 'They will regain full access.'}`,
    async () => {
      try {
        await adminFetch(`/admin/users/${userId}/block`, { method: 'PATCH', body: JSON.stringify({ block, reason }) });
        showToast(`User ${action}ed successfully ${block ? '🚫' : '✅'}`, 'success');
        loadUsers(adminPages.users);
        loadStats();
      } catch (err) { showToast(err.message, 'error'); }
    }
  );
}

// ─── Confirm Modal ────────────────────────────────────────────
function openConfirm(title, text, callback) {
  confirmCallback = callback;
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-text').textContent = text;
  document.getElementById('confirm-modal').style.display = 'flex';
}
function executeConfirm() {
  document.getElementById('confirm-modal').style.display = 'none';
  if (confirmCallback) { confirmCallback(); confirmCallback = null; }
}

// ─── Pagination ───────────────────────────────────────────────
function renderAdminPagination(section, current, total, fnName) {
  const container = document.getElementById(`${section}-pagination`);
  if (total <= 1) { container.innerHTML = ''; return; }
  let html = `<div class="admin-page-info">Page ${current} of ${total}</div>`;
  html += `<button class="page-btn" onclick="${fnName}(${current - 1})" ${current === 1 ? 'disabled' : ''}>‹ Prev</button>`;
  for (let p = Math.max(1, current - 2); p <= Math.min(total, current + 2); p++) {
    html += `<button class="page-btn ${p === current ? 'active' : ''}" onclick="${fnName}(${p})">${p}</button>`;
  }
  html += `<button class="page-btn" onclick="${fnName}(${current + 1})" ${current === total ? 'disabled' : ''}>Next ›</button>`;
  container.innerHTML = html;
}

// ─── Utility ─────────────────────────────────────────────────
function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str || '';
  return d.innerHTML;
}

// ─── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Check if already logged in as admin
  if (Auth.isLoggedIn() && Auth.isAdmin()) {
    adminToken = Auth.getToken();
    adminUser = Auth.getUser();
    showAdminDashboard();
  }
  // Close modals on overlay click
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.style.display = 'none';
    }
  });
  // Enter key on password
  document.getElementById('admin-password')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') adminLogin();
  });
});

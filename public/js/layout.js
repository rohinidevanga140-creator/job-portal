// Shared Navbar, Footer, Notifications, Toast, and In-Portal Messaging Modal

function showToast(message, type = 'success') {
  let container = document.getElementById('portalToastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'portalToastContainer';
    container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    container.style.zIndex = '1090';
    document.body.appendChild(container);
  }
  const bg = type === 'error' ? 'text-bg-danger' : type === 'warning' ? 'text-bg-warning' : 'text-bg-success';
  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center ${bg} border-0`;
  toastEl.setAttribute('role', 'alert');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body fw-semibold">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  container.appendChild(toastEl);
  const toast = new bootstrap.Toast(toastEl, { delay: 3500 });
  toast.show();
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

function renderNavbar(activePage) {
  const host = document.getElementById('navbarHost');
  if (!host) return;
  const user = getStoredUser();
  const lang = getCurrentLang();

  let roleLinks = '';
  if (!user) {
    roleLinks = `
      <li class="nav-item"><a class="nav-link ${activePage === 'worker-register' ? 'active' : ''}" href="/worker-register.html" data-i18n="navWorkerReg">${t('navWorkerReg')}</a></li>
      <li class="nav-item"><a class="nav-link ${activePage === 'employer-register' ? 'active' : ''}" href="/employer-register.html" data-i18n="navEmployerReg">${t('navEmployerReg')}</a></li>
      <li class="nav-item ms-lg-1"><a class="btn btn-light text-primary fw-semibold px-3 py-1 mt-1 mt-lg-0" href="/login.html" data-i18n="navLogin">${t('navLogin')}</a></li>
    `;
  } else {
    const dashUrl =
      user.role === 'worker'
        ? '/worker-dashboard.html'
        : user.role === 'employer'
          ? '/employer-dashboard.html'
          : '/admin-dashboard.html';

    const extraLinks =
      user.role === 'worker'
        ? `<li class="nav-item"><a class="nav-link ${activePage === 'my-applications' ? 'active' : ''}" href="/my-applications.html" data-i18n="navMyApps">${t('navMyApps')}</a></li>`
        : user.role === 'employer'
          ? `<li class="nav-item"><a class="nav-link ${activePage === 'post-job' ? 'active' : ''}" href="/post-job.html" data-i18n="navPostJob">${t('navPostJob')}</a></li>`
          : '';

    roleLinks = `
      ${extraLinks}
      <li class="nav-item"><a class="nav-link ${activePage === 'dashboard' ? 'active' : ''}" href="${dashUrl}" data-i18n="navDashboard">${t('navDashboard')}</a></li>
      <li class="nav-item dropdown me-1">
        <a class="nav-link position-relative" href="#" id="notifBellBtn" data-bs-toggle="dropdown" aria-expanded="false" title="Notifications">
          <i class="bi bi-bell-fill fs-5"></i>
          <span id="notifBadgeCount" class="badge rounded-pill bg-danger notif-badge d-none">0</span>
        </a>
        <div class="dropdown-menu dropdown-menu-end shadow-lg p-0" style="width: 320px; max-height: 380px; overflow-y: auto;" id="notifDropdownMenu">
          <div class="d-flex justify-content-between align-items-center px-3 py-2 border-bottom bg-light">
            <strong class="small">Notifications</strong>
            <button class="btn btn-link btn-sm p-0 text-decoration-none" id="markAllReadBtn">Mark all read</button>
          </div>
          <div id="notifListContainer" class="p-2 small text-muted text-center">Loading...</div>
        </div>
      </li>
      <li class="nav-item d-flex align-items-center gap-2 ms-lg-1">
        <span class="badge bg-white text-primary px-2 py-2"><i class="bi bi-person-circle me-1"></i>${escapeHtml(user.name)}</span>
        <button class="btn btn-outline-light btn-sm fw-semibold" id="logoutBtn" data-i18n="navLogout">${t('navLogout')}</button>
      </li>
    `;
  }

  host.innerHTML = `
    <nav class="navbar navbar-expand-lg navbar-dark portal-navbar sticky-top">
      <div class="container">
        <a class="navbar-brand d-flex align-items-center gap-2" href="/index.html">
          <span class="bg-white text-primary rounded-circle d-inline-flex align-items-center justify-content-center" style="width:36px;height:36px;">
            <i class="bi bi-briefcase-fill"></i>
          </span>
          <span data-i18n="brandName">${t('brandName')}</span>
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainPortalNav">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="mainPortalNav">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <li class="nav-item"><a class="nav-link ${activePage === 'home' ? 'active' : ''}" href="/index.html" data-i18n="navHome">${t('navHome')}</a></li>
            <li class="nav-item"><a class="nav-link ${activePage === 'jobs' ? 'active' : ''}" href="/jobs.html" data-i18n="navJobs">${t('navJobs')}</a></li>
            <li class="nav-item"><a class="nav-link ${activePage === 'workers' ? 'active' : ''}" href="/workers.html" data-i18n="navWorkers">${t('navWorkers')}</a></li>
            <li class="nav-item"><a class="nav-link ${activePage === 'about' ? 'active' : ''}" href="/about.html" data-i18n="navAbout">${t('navAbout')}</a></li>
            <li class="nav-item"><a class="nav-link ${activePage === 'contact' ? 'active' : ''}" href="/contact.html" data-i18n="navContact">${t('navContact')}</a></li>
          </ul>
          <ul class="navbar-nav align-items-lg-center gap-1">
            <li class="nav-item me-lg-2">
              <div class="btn-group btn-group-sm" role="group" aria-label="Language toggle">
                <button type="button" class="btn ${lang === 'en' ? 'btn-light text-primary fw-bold' : 'btn-outline-light'}" id="langEnBtn">EN</button>
                <button type="button" class="btn ${lang === 'kn' ? 'btn-light text-primary fw-bold' : 'btn-outline-light'}" id="langKnBtn">ಕನ್ನಡ</button>
              </div>
            </li>
            ${roleLinks}
          </ul>
        </div>
      </div>
    </nav>
  `;

  document.getElementById('langEnBtn')?.addEventListener('click', () => switchLanguage('en', activePage));
  document.getElementById('langKnBtn')?.addEventListener('click', () => switchLanguage('kn', activePage));
  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    clearAuth();
    window.location.href = '/index.html';
  });

  if (user) {
    loadNavbarNotifications();
    document.getElementById('markAllReadBtn')?.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
        loadNavbarNotifications();
      } catch (_) {}
    });
  }
}

async function switchLanguage(lang, activePage) {
  setCurrentLang(lang);
  if (getToken()) {
    try {
      await apiFetch('/api/auth/language', {
        method: 'PATCH',
        body: JSON.stringify({ preferred_language: lang })
      });
    } catch (_) {}
  }
  renderNavbar(activePage);
  applyI18n();
  window.dispatchEvent(new CustomEvent('portal:languageChanged', { detail: { lang } }));
}

async function loadNavbarNotifications() {
  try {
    const { notifications, unreadCount } = await apiFetch('/api/notifications');
    const badge = document.getElementById('notifBadgeCount');
    const list = document.getElementById('notifListContainer');
    if (badge) {
      badge.textContent = unreadCount;
      badge.classList.toggle('d-none', unreadCount === 0);
    }
    if (list) {
      if (!notifications.length) {
        list.innerHTML = '<div class="p-3 text-muted">No notifications yet.</div>';
        return;
      }
      list.innerHTML = notifications
        .slice(0, 8)
        .map(
          (n) => `
          <div class="p-2 border-bottom text-start ${n.is_read ? '' : 'bg-primary-subtle rounded-2'}">
            <div class="fw-semibold text-dark">${escapeHtml(n.title)}</div>
            <div class="text-muted small">${escapeHtml(n.message)}</div>
            <div class="text-muted" style="font-size:0.72rem;">${formatDate(n.created_at)}</div>
          </div>`
        )
        .join('');
    }
  } catch (_) {}
}

function renderFooter() {
  const host = document.getElementById('footerHost');
  if (!host) return;
  host.innerHTML = `
    <footer class="portal-footer">
      <div class="container">
        <div class="row g-4">
          <div class="col-md-5">
            <h5 class="text-white fw-bold mb-2">
              <i class="bi bi-briefcase-fill text-success me-2"></i>
              <span data-i18n="brandFull">${t('brandFull')}</span>
            </h5>
            <p class="small mb-2">Empowering daily-wage workers across Karnataka & India with direct local job matching, fair transparent wages, and zero middleman fees.</p>
            <span class="badge bg-success-subtle text-success">English & ಕನ್ನಡ Support</span>
          </div>
          <div class="col-md-3">
            <h6 class="text-white fw-semibold mb-2">Quick Links</h6>
            <ul class="list-unstyled small d-grid gap-1">
              <li><a href="/index.html">Home</a></li>
              <li><a href="/jobs.html">Available Jobs</a></li>
              <li><a href="/worker-register.html">Worker Registration</a></li>
              <li><a href="/employer-register.html">Employer Registration</a></li>
              <li><a href="/about.html">About Us</a></li>
              <li><a href="/contact.html">Contact Us</a></li>
            </ul>
          </div>
          <div class="col-md-4">
            <h6 class="text-white fw-semibold mb-2">Support Helpline</h6>
            <p class="small mb-1"><i class="bi bi-telephone-fill text-success me-2"></i>+91 80 4123 5678 (Mon–Sat, 8 AM – 7 PM)</p>
            <p class="small mb-1"><i class="bi bi-whatsapp text-success me-2"></i>WhatsApp Helpdesk: +91 90000 00000</p>
            <p class="small mb-0"><i class="bi bi-geo-alt-fill text-primary me-2"></i>Bengaluru, Karnataka, India</p>
          </div>
        </div>
        <hr class="border-secondary my-3">
        <div class="d-flex flex-column flex-sm-row justify-content-between small text-secondary">
          <span>© 2026 Local Job & Skill Matching Portal for Daily-Wage Workers</span>
          <span>Built with HTML5, Bootstrap 5, Node.js & MySQL</span>
        </div>
      </div>
    </footer>
  `;
}

// Shared In-Portal Messaging Modal
function ensureMessageModal() {
  if (document.getElementById('portalMessageModal')) return;
  const modalHtml = `
    <div class="modal fade" id="portalMessageModal" tabindex="-1">
      <div class="modal-dialog modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header bg-primary text-white">
            <h5 class="modal-title"><i class="bi bi-chat-dots-fill me-2"></i><span id="msgModalPeerName">Chat</span></h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body bg-light" id="msgModalHistory" style="min-height: 240px; max-height: 340px; overflow-y: auto;"></div>
          <form id="msgModalForm" class="modal-footer d-flex gap-2">
            <input type="hidden" id="msgPeerId">
            <input type="hidden" id="msgJobId">
            <input type="text" class="form-control" id="msgInputText" placeholder="Type your message..." required>
            <button type="submit" class="btn btn-success px-3"><i class="bi bi-send-fill"></i></button>
          </form>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', modalHtml);

  document.getElementById('msgModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const peerId = document.getElementById('msgPeerId').value;
    const jobId = document.getElementById('msgJobId').value || null;
    const input = document.getElementById('msgInputText');
    const content = input.value.trim();
    if (!content) return;
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ receiver_id: peerId, job_id: jobId, content })
      });
      input.value = '';
      await loadConversationHistory(peerId);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function openMessageModal(peerId, peerName, jobId = null) {
  if (!getToken()) {
    window.location.href = '/login.html';
    return;
  }
  ensureMessageModal();
  document.getElementById('msgPeerId').value = peerId;
  document.getElementById('msgJobId').value = jobId || '';
  document.getElementById('msgModalPeerName').textContent = peerName || 'Direct Chat';
  const modal = new bootstrap.Modal(document.getElementById('portalMessageModal'));
  modal.show();
  await loadConversationHistory(peerId);
}

async function loadConversationHistory(peerId) {
  const historyEl = document.getElementById('msgModalHistory');
  const currentUser = getStoredUser();
  historyEl.innerHTML = '<div class="text-center text-muted py-3">Loading messages...</div>';
  try {
    const { messages } = await apiFetch(`/api/messages/${peerId}`);
    if (!messages.length) {
      historyEl.innerHTML = '<div class="text-center text-muted py-4">No messages yet. Say hello!</div>';
      return;
    }
    historyEl.innerHTML = messages
      .map((m) => {
        const isMe = currentUser && m.sender_id === currentUser.id;
        return `
          <div class="d-flex flex-column ${isMe ? 'align-items-end' : 'align-items-start'} mb-2">
            <div class="px-3 py-2 rounded-3 ${isMe ? 'bg-primary text-white' : 'bg-white border'}" style="max-width: 82%;">
              <div class="small">${escapeHtml(m.content)}</div>
            </div>
            <small class="text-muted" style="font-size:0.7rem;">${escapeHtml(m.sender_name)} • ${formatDate(m.created_at)}</small>
          </div>`;
      })
      .join('');
    historyEl.scrollTop = historyEl.scrollHeight;
  } catch (err) {
    historyEl.innerHTML = `<div class="text-danger small">${escapeHtml(err.message)}</div>`;
  }
}

function initLayout(activePage) {
  renderNavbar(activePage);
  renderFooter();
  applyI18n();
}

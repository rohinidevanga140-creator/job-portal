document.addEventListener('DOMContentLoaded', () => {
  initLayout('workers');
  populateWorkerSkillFilter();
  loadPublicWorkers();

  window.addEventListener('portal:languageChanged', () => {
    populateWorkerSkillFilter();
    loadPublicWorkers();
  });

  document.getElementById('workersFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadPublicWorkers();
  });
});

function populateWorkerSkillFilter() {
  const sel = document.getElementById('wfSkill');
  const current = sel.value || 'all';
  sel.innerHTML = `<option value="all">${t('searchSkillAll')}</option>` +
    SKILLS_META.map((s) => `<option value="${s.key}">${escapeHtml(translateSkill(s.key))}</option>`).join('');
  sel.value = current;
}

async function loadPublicWorkers() {
  const grid = document.getElementById('workersGrid');
  const countEl = document.getElementById('workersCountText');
  const noticeEl = document.getElementById('workersGuestNotice');

  const params = new URLSearchParams();
  const loc = document.getElementById('wfLocation').value.trim();
  const skill = document.getElementById('wfSkill').value;
  const maxWage = document.getElementById('wfMaxWage').value;
  if (loc) params.set('location', loc);
  if (skill && skill !== 'all') params.set('skill', skill);
  if (maxWage) params.set('maxWage', maxWage);

  try {
    const { workers, canContactDirectly } = await apiFetch(`/api/workers/public?${params.toString()}`);
    countEl.textContent = `${workers.length} registered worker(s) found`;

    if (!canContactDirectly) {
      noticeEl.innerHTML = `
        <div class="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span><i class="bi bi-info-circle-fill me-2"></i><strong>Employer Tip:</strong> Log in as an Employer to view phone numbers, WhatsApp, and past reviews to hire workers directly.</span>
          <a href="/login.html" class="btn btn-primary btn-sm fw-semibold">Employer Login</a>
        </div>`;
    } else {
      noticeEl.innerHTML = '';
    }

    if (!workers.length) {
      grid.innerHTML = '<div class="col-12"><div class="portal-card p-5 text-center text-muted">No workers match these filters.</div></div>';
      return;
    }

    grid.innerHTML = workers.map((w) => {
      const availBadge = w.availability_status === 'available'
        ? '<span class="badge bg-success-subtle text-success border border-success-subtle">Available</span>'
        : '<span class="badge bg-secondary-subtle text-secondary">Busy</span>';

      const waMsg = `Hello ${w.name}, I saw your profile on Local Job Portal and would like to hire you.`;
      const actionHtml = canContactDirectly && w.phone
        ? `
          <button type="button" class="btn btn-primary btn-sm view-full-worker-btn" data-id="${w.id}">
            <i class="bi bi-person-vcard me-1"></i>View Profile & Reviews
          </button>
          <a href="${buildWhatsAppUrl(w.phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
            <i class="bi bi-whatsapp me-1"></i>WhatsApp
          </a>
          <a href="tel:+91${escapeHtml(w.phone)}" class="btn btn-outline-primary btn-sm">
            <i class="bi bi-telephone-fill"></i>
          </a>`
        : `
          <a href="/login.html" class="btn btn-primary btn-sm w-100 fw-semibold">
            <i class="bi bi-box-arrow-in-right me-1"></i>Login as Employer to Contact
          </a>`;

      return `
        <div class="col-md-6 col-lg-4">
          <div class="portal-card p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                <h5 class="fw-bold mb-0">${escapeHtml(w.name)}</h5>
                ${availBadge}
              </div>
              <div class="mb-2">${renderStars(w.avg_rating, w.total_reviews)}</div>
              <div class="small text-muted mb-2">
                <i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHtml(w.location)}
                <span class="mx-1">•</span>
                <strong class="text-success">₹${w.expected_daily_wage || 600}/day</strong>
              </div>
              ${w.bio ? `<p class="small text-secondary mb-3">${escapeHtml(w.bio)}</p>` : ''}
              <div class="d-flex flex-wrap gap-1 mb-3">${renderSkillBadges(w.skills)}</div>
            </div>
            <div class="d-flex flex-wrap gap-2 pt-3 border-top">
              ${actionHtml}
            </div>
          </div>
        </div>`;
    }).join('');

    document.querySelectorAll('.view-full-worker-btn').forEach((btn) => {
      btn.addEventListener('click', () => openPublicWorkerDetail(btn.dataset.id));
    });
  } catch (err) {
    grid.innerHTML = `<div class="col-12"><div class="alert alert-danger">${escapeHtml(err.message)}</div></div>`;
  }
}

async function openPublicWorkerDetail(workerId) {
  const modalEl = document.getElementById('publicWorkerModal');
  const bodyEl = document.getElementById('publicWorkerModalBody');
  bodyEl.innerHTML = '<div class="text-center text-muted py-4">Loading profile...</div>';
  new bootstrap.Modal(modalEl).show();

  try {
    const { profile: w, reviews } = await apiFetch(`/api/workers/${workerId}`);
    const waMsg = `Hello ${w.name}, I checked your profile on Local Job Portal and would like to hire you.`;
    bodyEl.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h4 class="fw-bold mb-1">${escapeHtml(w.name)}</h4>
          <div>${renderStars(w.avg_rating, w.total_reviews)}</div>
        </div>
        <span class="badge ${w.availability_status === 'available' ? 'bg-success' : 'bg-secondary'}">
          ${w.availability_status === 'available' ? 'Available for Work' : 'Currently Busy'}
        </span>
      </div>
      <div class="row g-2 small mb-3">
        <div class="col-sm-6"><strong>Age:</strong> ${w.age || '-'} yrs</div>
        <div class="col-sm-6"><strong>Experience:</strong> ${w.experience_years ?? 1} year(s)</div>
        <div class="col-sm-6"><strong>Location:</strong> ${escapeHtml(w.location)}</div>
        <div class="col-sm-6"><strong>Expected Wage:</strong> <span class="text-success fw-bold">₹${w.expected_daily_wage || 600}/day</span></div>
        <div class="col-sm-6"><strong>Phone:</strong> ${escapeHtml(w.phone)}</div>
      </div>
      <div class="d-flex flex-wrap gap-1 mb-3">${renderSkillBadges(w.skills)}</div>
      ${w.bio ? `<p class="small bg-light p-3 rounded border mb-3">${escapeHtml(w.bio)}</p>` : ''}
      <div class="d-flex flex-wrap gap-2 mb-4">
        <a href="${buildWhatsAppUrl(w.phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
          <i class="bi bi-whatsapp me-1"></i>WhatsApp
        </a>
        <a href="tel:+91${escapeHtml(w.phone)}" class="btn btn-outline-primary btn-sm">
          <i class="bi bi-telephone-fill me-1"></i>Call ${escapeHtml(w.phone)}
        </a>
        <button type="button" class="btn btn-outline-secondary btn-sm pub-msg-worker-btn">
          <i class="bi bi-chat-dots me-1"></i>Send Message
        </button>
      </div>
      <h6 class="fw-bold border-top pt-3 mb-2">Reviews (${reviews.length})</h6>
      ${reviews.length ? reviews.map((r) => `
        <div class="border rounded p-2 mb-2 small bg-light">
          <div class="d-flex justify-content-between">
            <strong>${escapeHtml(r.business_name || r.employer_name)}</strong>
            <span>${renderStars(r.rating, 1).replace('• 1', '')}</span>
          </div>
          <div class="text-secondary mt-1">${escapeHtml(r.comment || '')}</div>
        </div>
      `).join('') : '<div class="text-muted small">No reviews yet.</div>'}
    `;
    bodyEl.querySelector('.pub-msg-worker-btn')?.addEventListener('click', () => {
      bootstrap.Modal.getInstance(modalEl)?.hide();
      openMessageModal(w.id, w.name);
    });
  } catch (err) {
    bodyEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

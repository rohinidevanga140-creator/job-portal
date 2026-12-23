document.addEventListener('DOMContentLoaded', () => {
  const user = requireRoleGuard(['employer']);
  if (!user) return;
  initLayout('dashboard');

  populateDirectorySkills();
  loadEmployerDashboard();
  loadWorkersDirectory();

  document.getElementById('dirSkillFilter')?.addEventListener('change', loadWorkersDirectory);
  document.getElementById('dirLocationFilter')?.addEventListener('input', loadWorkersDirectory);

  document.getElementById('employerProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/employers/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: document.getElementById('epName').value.trim(),
          business_name: document.getElementById('epBusiness').value.trim(),
          location: document.getElementById('epLocation').value.trim(),
          employer_type: document.getElementById('epType').value,
          description: document.getElementById('epDesc').value.trim()
        })
      });
      const current = getStoredUser();
      saveAuth(getToken(), { ...current, ...res.profile, role: 'employer' });
      showToast('Employer profile updated!');
      loadEmployerDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('rateWorkerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          worker_id: Number(document.getElementById('rwWorkerId').value),
          job_id: Number(document.getElementById('rwJobId').value) || null,
          rating: Number(document.getElementById('rwRating').value),
          comment: document.getElementById('rwComment').value.trim()
        })
      });
      bootstrap.Modal.getInstance(document.getElementById('rateWorkerModal')).hide();
      showToast('Review submitted!');
      loadEmployerDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});

async function loadEmployerDashboard() {
  try {
    const [{ profile }, { jobs }, { applications }] = await Promise.all([
      apiFetch('/api/employers/profile'),
      apiFetch('/api/employers/jobs'),
      apiFetch('/api/employers/applications')
    ]);

    document.getElementById('empWelcomeSub').textContent = `${profile.business_name || profile.name} • ${profile.location}`;
    document.getElementById('epName').value = profile.name || '';
    document.getElementById('epBusiness').value = profile.business_name || '';
    document.getElementById('epLocation').value = profile.location || '';
    document.getElementById('epType').value = profile.employer_type || 'individual';
    document.getElementById('epDesc').value = profile.description || '';

    document.getElementById('empStatJobs').textContent = jobs.length;
    document.getElementById('empStatPending').textContent = applications.filter((a) => a.status === 'pending').length;
    document.getElementById('empStatAccepted').textContent = applications.filter((a) => a.status === 'accepted').length;

    // Applications List
    const appsEl = document.getElementById('empApplicationsList');
    if (!applications.length) {
      appsEl.innerHTML = '<div class="text-muted small">No worker applications received yet.</div>';
    } else {
      appsEl.innerHTML = applications.map((app) => {
        const waMsg = `Hello ${app.worker_name}, regarding your application for "${app.job_title}" on Local Job Portal.`;
        return `
          <div class="border rounded-3 p-3 bg-light">
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
              <div>
                <h6 class="fw-bold mb-0">${escapeHtml(app.worker_name)} ${renderStars(app.avg_rating, app.total_reviews)}</h6>
                <div class="small text-muted">
                  Applied for: <strong>${escapeHtml(app.job_title)}</strong> • ${escapeHtml(app.worker_location)}
                </div>
                <div class="small text-muted">
                  Expected: ₹${app.expected_daily_wage || '-'}/day • Exp: ${app.experience_years || 0} yrs
                </div>
              </div>
              <div>${getStatusBadge(app.status)}</div>
            </div>

            <div class="d-flex flex-wrap gap-1 mb-2">${renderSkillBadges(app.worker_skills)}</div>
            ${app.cover_note ? `<p class="small bg-white p-2 rounded border mb-2">"${escapeHtml(app.cover_note)}"</p>` : ''}

            <div class="d-flex flex-wrap gap-2 pt-2 border-top">
              ${app.status === 'pending' ? `
                <button type="button" class="btn btn-success btn-sm app-action-btn" data-id="${app.id}" data-status="accepted">
                  <i class="bi bi-check-lg me-1"></i>Accept
                </button>
                <button type="button" class="btn btn-outline-danger btn-sm app-action-btn" data-id="${app.id}" data-status="rejected">
                  <i class="bi bi-x-lg me-1"></i>Reject
                </button>
              ` : ''}
              <button type="button" class="btn btn-outline-dark btn-sm view-worker-profile-btn" data-worker="${app.worker_id}">
                <i class="bi bi-person-vcard me-1"></i>View Profile
              </button>
              <a href="${buildWhatsAppUrl(app.worker_phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
                <i class="bi bi-whatsapp me-1"></i>WhatsApp
              </a>
              <a href="tel:+91${escapeHtml(app.worker_phone)}" class="btn btn-outline-primary btn-sm">
                <i class="bi bi-telephone-fill me-1"></i>${escapeHtml(app.worker_phone)}
              </a>
              <button type="button" class="btn btn-outline-secondary btn-sm msg-worker-btn" data-id="${app.worker_id}" data-name="${escapeHtml(app.worker_name)}" data-job="${app.job_id}">
                <i class="bi bi-chat-dots me-1"></i>Chat
              </button>
              ${app.status === 'accepted' ? `
                <button type="button" class="btn btn-outline-warning text-dark btn-sm ms-auto rate-worker-btn" data-worker="${app.worker_id}" data-name="${escapeHtml(app.worker_name)}" data-job="${app.job_id}">
                  <i class="bi bi-star-fill me-1"></i>Rate Worker
                </button>
              ` : ''}
            </div>
          </div>`;
      }).join('');

      document.querySelectorAll('.app-action-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await apiFetch(`/api/applications/${btn.dataset.id}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status: btn.dataset.status })
            });
            showToast(res.message);
            loadEmployerDashboard();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      document.querySelectorAll('.msg-worker-btn').forEach((btn) => {
        btn.addEventListener('click', () => openMessageModal(btn.dataset.id, btn.dataset.name, btn.dataset.job));
      });

      document.querySelectorAll('.view-worker-profile-btn').forEach((btn) => {
        btn.addEventListener('click', () => openWorkerProfileModal(btn.dataset.worker));
      });

      document.querySelectorAll('.rate-worker-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('rwWorkerId').value = btn.dataset.worker;
          document.getElementById('rwJobId').value = btn.dataset.job;
          document.getElementById('rwWorkerName').textContent = `Worker: ${btn.dataset.name}`;
          document.getElementById('rwComment').value = '';
          new bootstrap.Modal(document.getElementById('rateWorkerModal')).show();
        });
      });
    }

    // Posted Jobs List
    const jobsEl = document.getElementById('empJobsList');
    if (!jobs.length) {
      jobsEl.innerHTML = '<div class="text-muted small">You have not posted any jobs yet. <a href="/post-job.html">Post one now</a>.</div>';
    } else {
      jobsEl.innerHTML = jobs.map((job) => `
        <div class="border rounded-3 p-3">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
            <div>
              <h6 class="fw-bold mb-1">${escapeHtml(job.title)}</h6>
              <div class="small text-muted">${escapeHtml(job.location)} • ₹${job.daily_salary}/day • ${job.application_count || 0} applicant(s)</div>
            </div>
            <div class="d-flex align-items-center gap-2">
              ${getStatusBadge(job.status)}
              <select class="form-select form-select-sm job-status-select" data-id="${job.id}" style="width:auto;">
                <option value="open" ${job.status === 'open' ? 'selected' : ''}>Open</option>
                <option value="filled" ${job.status === 'filled' ? 'selected' : ''}>Filled</option>
                <option value="closed" ${job.status === 'closed' ? 'selected' : ''}>Closed</option>
              </select>
              <button type="button" class="btn btn-outline-danger btn-sm delete-job-btn" data-id="${job.id}" title="Delete Job">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </div>
        </div>
      `).join('');

      document.querySelectorAll('.job-status-select').forEach((sel) => {
        sel.addEventListener('change', async () => {
          try {
            await apiFetch(`/api/jobs/${sel.dataset.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ status: sel.value })
            });
            showToast('Job availability updated!');
            loadEmployerDashboard();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      document.querySelectorAll('.delete-job-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this job posting?')) return;
          try {
            await apiFetch(`/api/jobs/${btn.dataset.id}`, { method: 'DELETE' });
            showToast('Job deleted.');
            loadEmployerDashboard();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function populateDirectorySkills() {
  const sel = document.getElementById('dirSkillFilter');
  if (!sel) return;
  sel.innerHTML = `<option value="all">${t('searchSkillAll')}</option>` +
    SKILLS_META.map((s) => `<option value="${s.key}">${escapeHtml(translateSkill(s.key))}</option>`).join('');
}

async function loadWorkersDirectory() {
  const container = document.getElementById('empWorkersDirectory');
  if (!container) return;
  const skill = document.getElementById('dirSkillFilter')?.value || 'all';
  const location = document.getElementById('dirLocationFilter')?.value.trim() || '';
  const params = new URLSearchParams();
  if (skill !== 'all') params.set('skill', skill);
  if (location) params.set('location', location);

  try {
    const { workers } = await apiFetch(`/api/workers?${params.toString()}`);
    if (!workers.length) {
      container.innerHTML = '<div class="col-12 text-muted small">No workers match this filter.</div>';
      return;
    }
    container.innerHTML = workers.map((w) => {
      const waMsg = `Hello ${w.name}, I saw your worker profile on Local Job Portal and would like to discuss work.`;
      const availBadge = w.availability_status === 'available'
        ? '<span class="badge bg-success-subtle text-success">Available</span>'
        : '<span class="badge bg-secondary-subtle text-secondary">Busy</span>';
      return `
        <div class="col-md-6">
          <div class="border rounded-3 p-3 h-100 d-flex flex-column justify-content-between bg-light">
            <div>
              <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                <h6 class="fw-bold mb-0">${escapeHtml(w.name)}</h6>
                ${availBadge}
              </div>
              <div class="small mb-1">${renderStars(w.avg_rating, w.total_reviews)}</div>
              <div class="small text-muted mb-2">
                <i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHtml(w.location)} • <strong class="text-success">₹${w.expected_daily_wage || 600}/day</strong>
              </div>
              <div class="d-flex flex-wrap gap-1 mb-3">${renderSkillBadges(w.skills)}</div>
            </div>
            <div class="d-flex flex-wrap gap-2 pt-2 border-top">
              <button type="button" class="btn btn-primary btn-sm dir-view-profile-btn" data-worker="${w.id}">
                <i class="bi bi-person-vcard me-1"></i>Check Profile
              </button>
              <a href="${buildWhatsAppUrl(w.phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
                <i class="bi bi-whatsapp"></i>
              </a>
              <a href="tel:+91${escapeHtml(w.phone)}" class="btn btn-outline-primary btn-sm">
                <i class="bi bi-telephone-fill"></i>
              </a>
            </div>
          </div>
        </div>`;
    }).join('');

    container.querySelectorAll('.dir-view-profile-btn').forEach((btn) => {
      btn.addEventListener('click', () => openWorkerProfileModal(btn.dataset.worker));
    });
  } catch (err) {
    container.innerHTML = `<div class="col-12 text-danger small">${escapeHtml(err.message)}</div>`;
  }
}

async function openWorkerProfileModal(workerId) {
  const modalEl = document.getElementById('viewWorkerProfileModal');
  const bodyEl = document.getElementById('viewWorkerProfileBody');
  if (!modalEl || !bodyEl) return;

  bodyEl.innerHTML = '<div class="text-center text-muted py-4">Loading worker profile...</div>';
  new bootstrap.Modal(modalEl).show();

  try {
    const { profile: w, reviews } = await apiFetch(`/api/workers/${workerId}`);
    const waMsg = `Hello ${w.name}, I checked your profile on Local Job Portal and would like to hire you.`;
    const availBadge = w.availability_status === 'available'
      ? '<span class="badge bg-success">Available for Work</span>'
      : '<span class="badge bg-secondary">Currently Busy</span>';

    bodyEl.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h4 class="fw-bold mb-1">${escapeHtml(w.name)}</h4>
          <div>${renderStars(w.avg_rating, w.total_reviews)}</div>
        </div>
        <div>${availBadge}</div>
      </div>

      <div class="row g-2 mb-3 small">
        <div class="col-sm-6"><strong>Age:</strong> ${w.age || '-'} yrs</div>
        <div class="col-sm-6"><strong>Experience:</strong> ${w.experience_years ?? 1} year(s)</div>
        <div class="col-sm-6"><strong>Location:</strong> ${escapeHtml(w.location)}</div>
        <div class="col-sm-6"><strong>Expected Daily Wage:</strong> <span class="text-success fw-bold">₹${w.expected_daily_wage || 600}/day</span></div>
        <div class="col-sm-6"><strong>Phone:</strong> ${escapeHtml(w.phone)}</div>
      </div>

      <div class="mb-3">
        <div class="small fw-semibold mb-1">Skills</div>
        <div class="d-flex flex-wrap gap-1">${renderSkillBadges(w.skills)}</div>
      </div>

      ${w.bio ? `<div class="p-3 bg-light rounded border mb-3 small"><strong>About Worker:</strong><br>${escapeHtml(w.bio)}</div>` : ''}

      <div class="d-flex flex-wrap gap-2 mb-4">
        <a href="${buildWhatsAppUrl(w.phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
          <i class="bi bi-whatsapp me-1"></i>WhatsApp
        </a>
        <a href="tel:+91${escapeHtml(w.phone)}" class="btn btn-outline-primary btn-sm">
          <i class="bi bi-telephone-fill me-1"></i>Call ${escapeHtml(w.phone)}
        </a>
        <button type="button" class="btn btn-outline-secondary btn-sm modal-msg-worker-btn">
          <i class="bi bi-chat-dots me-1"></i>Send Message
        </button>
      </div>

      <h6 class="fw-bold border-top pt-3 mb-2">Past Employer Reviews (${reviews.length})</h6>
      ${reviews.length ? reviews.map((r) => `
        <div class="border rounded p-2 mb-2 small bg-light">
          <div class="d-flex justify-content-between">
            <strong>${escapeHtml(r.business_name || r.employer_name)}</strong>
            <span>${renderStars(r.rating, 1).replace('• 1', '')}</span>
          </div>
          <div class="text-secondary mt-1">${escapeHtml(r.comment || 'No comment')}</div>
          <div class="text-muted">${escapeHtml(r.job_title || '')} • ${formatDate(r.created_at)}</div>
        </div>
      `).join('') : '<div class="text-muted small">No reviews yet.</div>'}
    `;

    bodyEl.querySelector('.modal-msg-worker-btn')?.addEventListener('click', () => {
      bootstrap.Modal.getInstance(modalEl)?.hide();
      openMessageModal(w.id, w.name);
    });
  } catch (err) {
    bodyEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

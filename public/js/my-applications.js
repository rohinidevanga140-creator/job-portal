document.addEventListener('DOMContentLoaded', () => {
  const user = requireRoleGuard(['worker']);
  if (!user) return;
  initLayout('my-applications');
  loadMyApplications();
});

async function loadMyApplications() {
  const container = document.getElementById('myApplicationsContainer');
  try {
    const { applications } = await apiFetch('/api/applications/my');
    if (!applications.length) {
      container.innerHTML = `
        <div class="portal-card p-5 text-center">
          <i class="bi bi-inbox fs-1 text-muted mb-2"></i>
          <h5 class="fw-bold">You haven't applied to any jobs yet</h5>
          <p class="text-muted">Browse available jobs nearby and apply in one click.</p>
          <a href="/jobs.html" class="btn btn-success fw-semibold">Browse Available Jobs</a>
        </div>`;
      return;
    }

    container.innerHTML = applications.map((app) => {
      const waMsg = `Hello ${app.employer_name}, I applied for "${app.job_title}" on Local Job Portal.`;
      return `
        <div class="portal-card p-4">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
            <div>
              <h5 class="fw-bold mb-1">${escapeHtml(app.job_title)}</h5>
              <div class="text-muted small">
                <i class="bi bi-building me-1 text-primary"></i>${escapeHtml(app.business_name || app.employer_name)}
                <span class="mx-2">•</span>
                <i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHtml(app.job_location)}
                <span class="mx-2">•</span>
                <span class="fw-bold text-success">₹${app.daily_salary}/day</span>
              </div>
            </div>
            <div class="text-end">
              ${getStatusBadge(app.status)}
              <div class="small text-muted mt-1">Applied ${formatDate(app.applied_at)}</div>
            </div>
          </div>

          ${app.cover_note ? `<p class="small bg-light p-2 rounded border mb-3"><strong>Your Note:</strong> ${escapeHtml(app.cover_note)}</p>` : ''}

          <div class="d-flex flex-wrap gap-2 pt-2 border-top">
            <a href="${buildWhatsAppUrl(app.employer_phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
              <i class="bi bi-whatsapp me-1"></i>WhatsApp Employer
            </a>
            <a href="tel:+91${escapeHtml(app.employer_phone)}" class="btn btn-outline-primary btn-sm">
              <i class="bi bi-telephone-fill me-1"></i>Call (${escapeHtml(app.employer_phone)})
            </a>
            <button type="button" class="btn btn-outline-secondary btn-sm msg-emp-app-btn" data-id="${app.employer_id}" data-name="${escapeHtml(app.business_name || app.employer_name)}" data-job="${app.job_id}">
              <i class="bi bi-chat-dots me-1"></i>Message
            </button>
            ${app.status === 'pending' ? `<button type="button" class="btn btn-outline-danger btn-sm ms-auto withdraw-app-btn" data-id="${app.id}">Withdraw</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    document.querySelectorAll('.msg-emp-app-btn').forEach((btn) => {
      btn.addEventListener('click', () => openMessageModal(btn.dataset.id, btn.dataset.name, btn.dataset.job));
    });

    document.querySelectorAll('.withdraw-app-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await apiFetch(`/api/applications/${btn.dataset.id}/withdraw`, { method: 'PATCH' });
          showToast('Application withdrawn.');
          loadMyApplications();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

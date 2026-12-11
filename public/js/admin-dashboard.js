let cachedAdminUsers = [];

document.addEventListener('DOMContentLoaded', () => {
  const user = requireRoleGuard(['admin']);
  if (!user) return;
  initLayout('dashboard');

  loadAdminDashboard();

  document.getElementById('refreshAdminBtn').addEventListener('click', loadAdminDashboard);
  document.getElementById('admRoleFilter').addEventListener('change', renderAdminUsersTable);
});

async function loadAdminDashboard() {
  try {
    const [{ stats }, { users }, { jobs }, { inquiries }] = await Promise.all([
      apiFetch('/api/admin/stats'),
      apiFetch('/api/admin/users'),
      apiFetch('/api/admin/jobs'),
      apiFetch('/api/admin/inquiries')
    ]);

    document.getElementById('admWorkers').textContent = stats.total_workers;
    document.getElementById('admEmployers').textContent = stats.total_employers;
    document.getElementById('admActiveJobs').textContent = stats.active_jobs;
    document.getElementById('admFakeRemoved').textContent = stats.fake_jobs_removed;

    document.getElementById('admTotalApps').textContent = stats.total_applications;
    document.getElementById('admAcceptedApps').textContent = stats.accepted_applications;
    document.getElementById('admPendingApps').textContent = stats.pending_applications;
    document.getElementById('admSuspended').textContent = stats.suspended_users;

    // Skill Demand Bars
    const barsEl = document.getElementById('admSkillBars');
    const entries = Object.entries(stats.skill_breakdown || {});
    if (!entries.length) {
      barsEl.innerHTML = '<div class="text-muted small">No active job skill data yet.</div>';
    } else {
      const maxVal = Math.max(...entries.map(([, v]) => v), 1);
      barsEl.innerHTML = entries
        .sort((a, b) => b[1] - a[1])
        .map(([skill, count]) => {
          const pct = Math.round((count / maxVal) * 100);
          return `
            <div>
              <div class="d-flex justify-content-between small fw-semibold mb-1">
                <span>${escapeHtml(translateSkill(skill))}</span>
                <span>${count} job(s)</span>
              </div>
              <div class="progress" style="height: 10px;">
                <div class="progress-bar bg-primary" style="width: ${pct}%"></div>
              </div>
            </div>`;
        })
        .join('');
    }

    // Jobs Table
    const jobsBody = document.getElementById('admJobsTableBody');
    jobsBody.innerHTML = jobs.map((j) => `
      <tr class="${j.is_flagged_fake ? 'table-danger' : ''}">
        <td>
          <div class="fw-semibold">${escapeHtml(j.title)}</div>
          <small class="text-muted">${j.application_count || 0} app(s)</small>
        </td>
        <td>${escapeHtml(j.employer_name)}<br><small class="text-muted">${escapeHtml(j.employer_phone)}</small></td>
        <td>${escapeHtml(j.location)}</td>
        <td class="fw-bold text-success">₹${j.daily_salary}/day</td>
        <td>
          ${j.is_flagged_fake ? '<span class="badge bg-danger">Fake Removed</span>' : getStatusBadge(j.status)}
        </td>
        <td>
          ${!j.is_flagged_fake ? `
            <button type="button" class="btn btn-outline-danger btn-sm remove-fake-btn" data-id="${j.id}">
              <i class="bi bi-flag-fill me-1"></i>Remove Fake
            </button>` : '<span class="text-muted small">Moderated</span>'}
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.remove-fake-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Flag and remove this job as a fake/invalid advertisement?')) return;
        try {
          const res = await apiFetch(`/api/admin/jobs/${btn.dataset.id}/remove-fake`, { method: 'PATCH' });
          showToast(res.message);
          loadAdminDashboard();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Users Table
    cachedAdminUsers = users;
    renderAdminUsersTable();

    // Inquiries Table
    const inqBody = document.getElementById('admInquiriesTableBody');
    if (!inquiries.length) {
      inqBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">No inquiries yet.</td></tr>';
    } else {
      inqBody.innerHTML = inquiries.map((q) => `
        <tr>
          <td><strong>${escapeHtml(q.name)}</strong><br><small class="text-muted">${escapeHtml(q.phone)}</small></td>
          <td>${escapeHtml(q.subject)}</td>
          <td class="small">${escapeHtml(q.message)}</td>
          <td><span class="badge ${q.status === 'resolved' ? 'bg-success' : 'bg-warning text-dark'}">${escapeHtml(q.status)}</span></td>
          <td>
            ${q.status !== 'resolved' ? `<button type="button" class="btn btn-sm btn-outline-success resolve-inq-btn" data-id="${q.id}">Mark Resolved</button>` : 'Done'}
          </td>
        </tr>
      `).join('');

      document.querySelectorAll('.resolve-inq-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await apiFetch(`/api/admin/inquiries/${btn.dataset.id}/resolve`, { method: 'PATCH' });
          showToast('Inquiry resolved.');
          loadAdminDashboard();
        });
      });
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderAdminUsersTable() {
  const filter = document.getElementById('admRoleFilter').value;
  const users = cachedAdminUsers.filter((u) => filter === 'all' || u.role === filter);
  const tbody = document.getElementById('admUsersTableBody');

  tbody.innerHTML = users.map((u) => {
    const isAdmin = u.role === 'admin';
    return `
      <tr>
        <td>
          <div class="fw-semibold">${escapeHtml(u.name)}</div>
          <small class="text-muted">${u.business_name ? escapeHtml(u.business_name) : (u.skills?.length ? u.skills.join(', ') : '')}</small>
        </td>
        <td><span class="badge ${u.role === 'worker' ? 'bg-info-subtle text-dark' : u.role === 'employer' ? 'bg-primary-subtle text-primary' : 'bg-dark'}">${escapeHtml(u.role)}</span></td>
        <td>${escapeHtml(u.phone)}</td>
        <td>${escapeHtml(u.location)}</td>
        <td>${u.is_active ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-danger">Suspended</span>'}</td>
        <td>
          ${!isAdmin ? `
            <div class="d-flex gap-1">
              <button type="button" class="btn btn-sm ${u.is_active ? 'btn-outline-warning text-dark' : 'btn-outline-success'} toggle-user-btn" data-id="${u.id}" data-active="${u.is_active ? '0' : '1'}">
                ${u.is_active ? 'Suspend' : 'Activate'}
              </button>
              <button type="button" class="btn btn-sm btn-outline-danger delete-user-btn" data-id="${u.id}" title="Delete Account">
                <i class="bi bi-trash"></i>
              </button>
            </div>` : '<span class="text-muted small">Protected</span>'}
        </td>
      </tr>
    `;
  }).join('');

  document.querySelectorAll('.toggle-user-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiFetch(`/api/admin/users/${btn.dataset.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: btn.dataset.active === '1' })
        });
        showToast(res.message);
        loadAdminDashboard();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('.delete-user-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Permanently delete this user account?')) return;
      try {
        const res = await apiFetch(`/api/admin/users/${btn.dataset.id}`, { method: 'DELETE' });
        showToast(res.message);
        loadAdminDashboard();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

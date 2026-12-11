document.addEventListener('DOMContentLoaded', () => {
  const user = requireRoleGuard(['worker']);
  if (!user) return;
  initLayout('dashboard');

  loadWorkerDashboard();

  document.getElementById('workerProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('workerProfileAlert');
    alertBox.innerHTML = '';

    const skills = Array.from(document.querySelectorAll('.wp-skill-cb:checked')).map((c) => c.value);
    if (!skills.length) {
      alertBox.innerHTML = '<div class="alert alert-warning">Select at least one skill.</div>';
      return;
    }

    try {
      const res = await apiFetch('/api/workers/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: document.getElementById('wpName').value.trim(),
          age: Number(document.getElementById('wpAge').value),
          location: document.getElementById('wpLocation').value.trim(),
          expected_daily_wage: Number(document.getElementById('wpWage').value),
          experience_years: Number(document.getElementById('wpExp').value || 0),
          availability_status: document.getElementById('wpAvail').value,
          skills,
          bio: document.getElementById('wpBio').value.trim()
        })
      });
      const currentUser = getStoredUser();
      saveAuth(getToken(), { ...currentUser, ...res.profile, role: 'worker' });
      showToast('Profile updated!');
      loadWorkerDashboard();
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  });

  document.getElementById('dashMarkReadBtn').addEventListener('click', async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    loadWorkerDashboard();
    loadNavbarNotifications();
  });
});

async function loadWorkerDashboard() {
  try {
    const [{ profile, reviews }, { jobs: matchedJobs }, { applications }, { notifications, unreadCount }] = await Promise.all([
      apiFetch('/api/workers/profile'),
      apiFetch('/api/workers/matched-jobs'),
      apiFetch('/api/applications/my'),
      apiFetch('/api/notifications')
    ]);

    document.getElementById('workerWelcomeSub').textContent = `Welcome, ${profile.name} (${profile.location})`;
    document.getElementById('wpName').value = profile.name || '';
    document.getElementById('wpAge').value = profile.age || 25;
    document.getElementById('wpLocation').value = profile.location || '';
    document.getElementById('wpWage').value = profile.expected_daily_wage || 600;
    document.getElementById('wpExp').value = profile.experience_years ?? 1;
    document.getElementById('wpAvail').value = profile.availability_status || 'available';
    document.getElementById('wpBio').value = profile.bio || '';

    const selected = new Set(profile.skills || []);
    document.getElementById('wpSkillsGrid').innerHTML = SKILLS_META.map((s) => `
      <div>
        <input type="checkbox" class="btn-check skill-check-input wp-skill-cb" id="wp_sk_${s.key}" value="${s.key}" ${selected.has(s.key) ? 'checked' : ''}>
        <label class="skill-check-label" for="wp_sk_${s.key}">
          <i class="bi ${s.icon} text-primary"></i>
          <span>${escapeHtml(translateSkill(s.key))}</span>
        </label>
      </div>
    `).join('');

    // Stats
    document.getElementById('statMatchedCount').textContent = matchedJobs.length;
    document.getElementById('statAcceptedApps').textContent = applications.filter((a) => a.status === 'accepted').length;
    document.getElementById('statWorkerRating').textContent = Number(profile.avg_rating || 0).toFixed(1);
    document.getElementById('statUnreadNotifs').textContent = unreadCount;

    // Matched Jobs
    const matchedEl = document.getElementById('matchedJobsList');
    if (!matchedJobs.length) {
      matchedEl.innerHTML = '<div class="text-muted">No skill-matched jobs right now. <a href="/jobs.html">Browse all jobs</a>.</div>';
    } else {
      matchedEl.innerHTML = matchedJobs.slice(0, 5).map((job) => {
        const waMsg = `Hello ${job.employer_name}, I saw "${job.title}" matching my skills on Local Job Portal.`;
        return `
          <div class="border rounded-3 p-3 bg-light">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <h6 class="fw-bold mb-1">${escapeHtml(job.title)}</h6>
                <div class="small text-muted">${escapeHtml(job.business_name || job.employer_name)} • ${escapeHtml(job.location)}</div>
              </div>
              <span class="wage-badge">₹${job.daily_salary}/day</span>
            </div>
            <div class="d-flex flex-wrap gap-1 my-2">${renderSkillBadges(job.required_skills)}</div>
            <div class="d-flex flex-wrap gap-2 mt-2">
              <button type="button" class="btn btn-success btn-sm quick-apply-btn" data-id="${job.id}">
                <i class="bi bi-send-check me-1"></i>Quick Apply
              </button>
              <a href="${buildWhatsAppUrl(job.employer_phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
                <i class="bi bi-whatsapp me-1"></i>WhatsApp
              </a>
              <a href="${buildGoogleMapsUrl(job.location, job.latitude, job.longitude)}" target="_blank" rel="noopener" class="btn btn-outline-secondary btn-sm">
                <i class="bi bi-map me-1"></i>Map
              </a>
            </div>
          </div>`;
      }).join('');

      document.querySelectorAll('.quick-apply-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await apiFetch('/api/applications', {
              method: 'POST',
              body: JSON.stringify({ job_id: Number(btn.dataset.id) })
            });
            showToast(res.message);
            loadWorkerDashboard();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    }

    // Reviews
    const reviewsEl = document.getElementById('workerReviewsList');
    if (!reviews.length) {
      reviewsEl.innerHTML = '<div class="small text-muted">No reviews yet. Complete jobs to earn ratings!</div>';
    } else {
      reviewsEl.innerHTML = reviews.map((r) => `
        <div class="border rounded-3 p-3">
          <div class="d-flex justify-content-between">
            <strong class="small">${escapeHtml(r.business_name || r.employer_name)}</strong>
            <span>${renderStars(r.rating, 1).replace('• 1', '')}</span>
          </div>
          <p class="small text-secondary mb-1 mt-1">${escapeHtml(r.comment || '')}</p>
          <small class="text-muted">${escapeHtml(r.job_title || '')} • ${formatDate(r.created_at)}</small>
        </div>
      `).join('');
    }

    // Notifications
    const notifsEl = document.getElementById('workerNotificationsList');
    if (!notifications.length) {
      notifsEl.innerHTML = '<div class="small text-muted">No notifications yet.</div>';
    } else {
      notifsEl.innerHTML = notifications.slice(0, 6).map((n) => `
        <div class="p-2 border rounded-3 ${n.is_read ? '' : 'bg-primary-subtle border-primary-subtle'}">
          <div class="fw-semibold small">${escapeHtml(n.title)}</div>
          <div class="small text-muted">${escapeHtml(n.message)}</div>
        </div>
      `).join('');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

let userCoords = null;
let loadedJobs = [];

document.addEventListener('DOMContentLoaded', () => {
  initLayout('jobs');
  populateSkillFilter();
  readQueryParamsIntoFilters();
  fetchAndRenderJobs();

  window.addEventListener('portal:languageChanged', () => {
    populateSkillFilter();
    renderJobsList(loadedJobs);
  });

  document.getElementById('jobsFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    fetchAndRenderJobs();
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    document.getElementById('filterKeyword').value = '';
    document.getElementById('filterLocation').value = '';
    document.getElementById('filterSkill').value = 'all';
    document.getElementById('filterMinWage').value = '';
    document.getElementById('filterSort').value = 'newest';
    fetchAndRenderJobs();
  });

  document.getElementById('useMyLocationBtn').addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        document.getElementById('filterSort').value = 'distance';
        showToast('Sorted by distance from your location!');
        fetchAndRenderJobs();
      },
      () => showToast('Location permission denied. You can filter by typing your area.', 'warning')
    );
  });

  document.getElementById('applyJobForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const jobId = document.getElementById('applyJobId').value;
    const coverNote = document.getElementById('applyCoverNote').value.trim();
    try {
      const res = await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({ job_id: Number(jobId), cover_note: coverNote })
      });
      bootstrap.Modal.getInstance(document.getElementById('applyJobModal')).hide();
      showToast(res.message || 'Application submitted!');
      fetchAndRenderJobs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});

function populateSkillFilter() {
  const sel = document.getElementById('filterSkill');
  const current = sel.value || 'all';
  sel.innerHTML = `<option value="all">${t('searchSkillAll')}</option>` +
    SKILLS_META.map((s) => `<option value="${s.key}">${escapeHtml(translateSkill(s.key))}</option>`).join('');
  sel.value = current;
}

function readQueryParamsIntoFilters() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('location')) document.getElementById('filterLocation').value = params.get('location');
  if (params.get('skill')) document.getElementById('filterSkill').value = params.get('skill');
  if (params.get('q')) document.getElementById('filterKeyword').value = params.get('q');
}

async function fetchAndRenderJobs() {
  const params = new URLSearchParams({ status: 'open' });
  const q = document.getElementById('filterKeyword').value.trim();
  const location = document.getElementById('filterLocation').value.trim();
  const skill = document.getElementById('filterSkill').value;
  const minWage = document.getElementById('filterMinWage').value;
  const sort = document.getElementById('filterSort').value;

  if (q) params.set('q', q);
  if (location) params.set('location', location);
  if (skill && skill !== 'all') params.set('skill', skill);
  if (minWage) params.set('minWage', minWage);
  if (sort) params.set('sort', sort);
  if (userCoords) {
    params.set('lat', userCoords.lat);
    params.set('lng', userCoords.lng);
  }

  const container = document.getElementById('jobsListContainer');
  container.innerHTML = '<div class="portal-card p-4 text-center text-muted">Loading jobs...</div>';

  try {
    const { jobs } = await apiFetch(`/api/jobs?${params.toString()}`);
    loadedJobs = jobs;
    renderJobsList(jobs);
    renderNearbyJobsMap('jobsMapContainer', jobs, userCoords);

    const targetJobId = new URLSearchParams(window.location.search).get('jobId');
    if (targetJobId) {
      const targetJob = jobs.find((j) => j.id === Number(targetJobId));
      const user = getStoredUser();
      if (targetJob && user && user.role === 'worker') {
        document.getElementById('applyJobId').value = targetJob.id;
        document.getElementById('applyJobTitle').textContent = targetJob.title;
        document.getElementById('applyJobMeta').textContent = `${targetJob.business_name || targetJob.employer_name} • ${targetJob.location} • ₹${targetJob.daily_salary}/day`;
        new bootstrap.Modal(document.getElementById('applyJobModal')).show();
      }
    }
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

function renderJobsList(jobs) {
  const countEl = document.getElementById('jobsResultCount');
  const container = document.getElementById('jobsListContainer');
  countEl.textContent = `${jobs.length} open job(s) found`;

  if (!jobs.length) {
    container.innerHTML = `
      <div class="portal-card p-5 text-center">
        <i class="bi bi-search fs-1 text-muted mb-2"></i>
        <h5 class="fw-bold">No matching jobs found</h5>
        <p class="text-muted mb-0">Try clearing some filters or searching a nearby area.</p>
      </div>`;
    return;
  }

  const user = getStoredUser();

  container.innerHTML = jobs.map((job) => {
    const waMsg = `Hello ${job.employer_name}, I am interested in "${job.title}" (${job.location}) posted on Local Job Portal.`;
    const distanceHtml = job.distance_km != null
      ? `<span class="badge bg-info-subtle text-dark ms-2"><i class="bi bi-signpost-split me-1"></i>${job.distance_km} km away</span>`
      : '';

    let applyBtnHtml = '';
    if (!user) {
      applyBtnHtml = `<a href="/login.html" class="btn btn-primary fw-semibold"><i class="bi bi-box-arrow-in-right me-1"></i>Login to Apply</a>`;
    } else if (user.role === 'worker') {
      applyBtnHtml = `<button type="button" class="btn btn-success fw-semibold apply-trigger-btn" data-id="${job.id}"><i class="bi bi-send-check me-1"></i>${t('applyNow')}</button>`;
    }

    return `
      <div class="portal-card p-4">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <div>
            <h4 class="fw-bold mb-1">${escapeHtml(job.title)}</h4>
            <div class="text-muted small">
              <i class="bi bi-building text-primary me-1"></i><strong>${escapeHtml(job.business_name || job.employer_name)}</strong>
              <span class="mx-2">•</span>
              <i class="bi bi-clock me-1"></i>${escapeHtml(job.working_hours)}
            </div>
          </div>
          <div class="text-end">
            <div class="wage-badge">₹${job.daily_salary}${t('dailyWageLabel')}</div>
            <small class="text-muted d-block mt-1">${job.vacancies} ${t('vacanciesLabel')}</small>
          </div>
        </div>

        <p class="mb-2 text-secondary">${escapeHtml(job.description)}</p>

        <div class="mb-3 d-flex flex-wrap align-items-center gap-2">
          <span class="text-muted small"><i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHtml(job.location)}</span>
          ${distanceHtml}
        </div>

        <div class="d-flex flex-wrap gap-1 mb-3">${renderSkillBadges(job.required_skills)}</div>

        <div class="d-flex flex-wrap gap-2 pt-3 border-top">
          ${applyBtnHtml}
          <a href="${buildWhatsAppUrl(job.employer_phone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp">
            <i class="bi bi-whatsapp me-1"></i>${t('whatsappContact')}
          </a>
          <a href="tel:+91${escapeHtml(job.employer_phone)}" class="btn btn-outline-primary">
            <i class="bi bi-telephone-fill me-1"></i>${t('callNow')}
          </a>
          ${user && user.id !== job.employer_id ? `<button type="button" class="btn btn-outline-secondary msg-employer-btn" data-emp-id="${job.employer_id}" data-emp-name="${escapeHtml(job.business_name || job.employer_name)}" data-job-id="${job.id}"><i class="bi bi-chat-dots me-1"></i>${t('messageNow')}</button>` : ''}
          <a href="${buildGoogleMapsUrl(job.location, job.latitude, job.longitude)}" target="_blank" rel="noopener" class="btn btn-outline-dark ms-auto">
            <i class="bi bi-map me-1"></i>Directions
          </a>
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.apply-trigger-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const job = loadedJobs.find((j) => j.id === Number(btn.dataset.id));
      if (!job) return;
      document.getElementById('applyJobId').value = job.id;
      document.getElementById('applyJobTitle').textContent = job.title;
      document.getElementById('applyJobMeta').textContent = `${job.business_name || job.employer_name} • ${job.location} • ₹${job.daily_salary}/day`;
      document.getElementById('applyCoverNote').value = '';
      new bootstrap.Modal(document.getElementById('applyJobModal')).show();
    });
  });

  document.querySelectorAll('.msg-employer-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      openMessageModal(btn.dataset.empId, btn.dataset.empName, btn.dataset.jobId);
    });
  });
}

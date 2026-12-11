document.addEventListener('DOMContentLoaded', () => {
  initLayout('home');
  populateHomeSkills();
  loadFeaturedJobs();

  window.addEventListener('portal:languageChanged', () => {
    populateHomeSkills();
    loadFeaturedJobs();
  });

  document.getElementById('homeSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const loc = document.getElementById('homeLocationInput').value.trim();
    const skill = document.getElementById('homeSkillSelect').value;
    const params = new URLSearchParams();
    if (loc) params.set('location', loc);
    if (skill && skill !== 'all') params.set('skill', skill);
    window.location.href = `/jobs.html?${params.toString()}`;
  });
});

function populateHomeSkills() {
  const select = document.getElementById('homeSkillSelect');
  if (select) {
    const current = select.value || 'all';
    select.innerHTML = `<option value="all">${t('searchSkillAll')}</option>` +
      SKILLS_META.map((s) => `<option value="${s.key}">${escapeHtml(translateSkill(s.key))}</option>`).join('');
    select.value = current;
  }

  const grid = document.getElementById('homeSkillsGrid');
  if (!grid) return;
  grid.innerHTML = SKILLS_META.map((s) => `
    <div class="col-6 col-sm-4 col-md-3">
      <a href="/jobs.html?skill=${s.key}" class="text-decoration-none text-dark d-block skill-card h-100">
        <div class="skill-icon-circle"><i class="bi ${s.icon}"></i></div>
        <div class="fw-bold">${escapeHtml(translateSkill(s.key))}</div>
      </a>
    </div>
  `).join('');
}

async function loadFeaturedJobs() {
  const container = document.getElementById('homeFeaturedJobs');
  try {
    const { jobs } = await apiFetch('/api/jobs?status=open');
    const featured = jobs.slice(0, 6);
    if (!featured.length) {
      container.innerHTML = '<div class="col-12 text-center text-muted py-4">No open jobs available right now.</div>';
      return;
    }

    container.innerHTML = featured.map((job) => {
      const waText = `Hello ${job.employer_name}, I saw your job "${job.title}" on Local Job Portal and would like to apply.`;
      return `
        <div class="col-md-6 col-lg-4">
          <div class="portal-card p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                <h5 class="fw-bold mb-0">${escapeHtml(job.title)}</h5>
                <span class="wage-badge text-nowrap">₹${job.daily_salary}${t('dailyWageLabel')}</span>
              </div>
              <p class="text-muted small mb-2">
                <i class="bi bi-building me-1 text-primary"></i>${escapeHtml(job.business_name || job.employer_name)}
              </p>
              <p class="text-muted small mb-2">
                <i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHtml(job.location)}
              </p>
              <p class="small text-secondary mb-3">${escapeHtml(job.description.slice(0, 100))}${job.description.length > 100 ? '...' : ''}</p>
              <div class="d-flex flex-wrap gap-1 mb-3">${renderSkillBadges(job.required_skills)}</div>
            </div>
            <div class="d-flex gap-2 pt-2 border-top">
              <a href="/jobs.html?jobId=${job.id}" class="btn btn-primary btn-sm flex-grow-1 fw-semibold">
                <i class="bi bi-send-check me-1"></i>${t('applyNow')}
              </a>
              <a href="${buildWhatsAppUrl(job.employer_phone, waText)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
                <i class="bi bi-whatsapp"></i>
              </a>
              <a href="${buildGoogleMapsUrl(job.location, job.latitude, job.longitude)}" target="_blank" rel="noopener" class="btn btn-outline-secondary btn-sm" title="View on Google Maps">
                <i class="bi bi-map"></i>
              </a>
            </div>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `<div class="col-12 text-center text-danger py-4">Failed to load jobs: ${escapeHtml(err.message)}</div>`;
  }
}

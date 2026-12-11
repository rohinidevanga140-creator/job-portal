document.addEventListener('DOMContentLoaded', () => {
  const user = requireRoleGuard(['employer']);
  if (!user) return;
  initLayout('post-job');

  const dl = document.getElementById('jobLocList');
  dl.innerHTML = Object.keys(LOCATION_PRESETS).map((l) => `<option value="${escapeHtml(l)}">`).join('');

  document.getElementById('jobSkillsGrid').innerHTML = SKILLS_META.map((s) => `
    <div>
      <input type="checkbox" class="btn-check skill-check-input job-skill-cb" id="jsk_${s.key}" value="${s.key}">
      <label class="skill-check-label" for="jsk_${s.key}">
        <i class="bi ${s.icon} text-primary"></i>
        <span>${escapeHtml(translateSkill(s.key))}</span>
      </label>
    </div>
  `).join('');

  document.getElementById('jGeoBtn').addEventListener('click', () => {
    if (!navigator.geolocation) return showToast('Geolocation not supported.', 'warning');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        document.getElementById('jLat').value = pos.coords.latitude.toFixed(6);
        document.getElementById('jLng').value = pos.coords.longitude.toFixed(6);
        showToast('Job GPS coordinates captured!');
      },
      () => showToast('Unable to fetch GPS coordinates.', 'warning')
    );
  });

  document.getElementById('postJobForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('postJobAlert');
    alertBox.innerHTML = '';

    const requiredSkills = Array.from(document.querySelectorAll('.job-skill-cb:checked')).map((c) => c.value);
    if (!requiredSkills.length) {
      alertBox.innerHTML = '<div class="alert alert-warning">Please select at least one required skill.</div>';
      return;
    }

    const locVal = document.getElementById('jLocation').value.trim();
    const preset = LOCATION_PRESETS[locVal] || {};

    try {
      const res = await apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title: document.getElementById('jTitle').value.trim(),
          vacancies: Number(document.getElementById('jVacancies').value),
          daily_salary: Number(document.getElementById('jSalary').value),
          working_hours: document.getElementById('jHours').value.trim(),
          location: locVal,
          latitude: document.getElementById('jLat').value || preset.lat || null,
          longitude: document.getElementById('jLng').value || preset.lng || null,
          required_skills: requiredSkills,
          description: document.getElementById('jDesc').value.trim()
        })
      });
      showToast(res.message);
      window.location.href = '/employer-dashboard.html';
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  });
});

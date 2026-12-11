document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;
  const pageKey = path.includes('worker-register')
    ? 'worker-register'
    : path.includes('employer-register')
      ? 'employer-register'
      : 'login';

  initLayout(pageKey);
  populateLocationDatalist();
  renderSkillCheckboxes();

  window.addEventListener('portal:languageChanged', () => {
    renderSkillCheckboxes();
  });

  // Worker GPS detection
  document.getElementById('wDetectGeoBtn')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported by your browser.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        document.getElementById('wLat').value = pos.coords.latitude.toFixed(6);
        document.getElementById('wLng').value = pos.coords.longitude.toFixed(6);
        showToast('GPS coordinates captured!');
      },
      () => showToast('Could not detect GPS location. Please type your area name.', 'warning')
    );
  });

  // Worker Registration Submit
  document.getElementById('workerRegisterForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('workerRegAlert');
    alertBox.innerHTML = '';

    const selectedSkills = Array.from(document.querySelectorAll('.worker-skill-checkbox:checked')).map((cb) => cb.value);
    if (!selectedSkills.length) {
      alertBox.innerHTML = '<div class="alert alert-warning">Please select at least one skill.</div>';
      return;
    }

    const locVal = document.getElementById('wLocation').value.trim();
    const presetCoords = LOCATION_PRESETS[locVal] || {};
    const lat = document.getElementById('wLat').value || presetCoords.lat || null;
    const lng = document.getElementById('wLng').value || presetCoords.lng || null;

    try {
      const data = await apiFetch('/api/auth/register/worker', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('wName').value.trim(),
          age: Number(document.getElementById('wAge').value),
          experience_years: Number(document.getElementById('wExp').value || 1),
          phone: document.getElementById('wPhone').value.trim(),
          password: document.getElementById('wPassword').value,
          location: locVal,
          expected_daily_wage: Number(document.getElementById('wWage').value),
          skills: selectedSkills,
          bio: document.getElementById('wBio').value.trim(),
          preferred_language: getCurrentLang(),
          latitude: lat,
          longitude: lng
        })
      });
      saveAuth(data.token, { ...data.user, role: 'worker' });
      window.location.href = '/worker-dashboard.html';
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  });

  // Employer Registration Submit
  document.getElementById('employerRegisterForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('employerRegAlert');
    alertBox.innerHTML = '';

    const locVal = document.getElementById('eLocation').value.trim();
    const presetCoords = LOCATION_PRESETS[locVal] || {};

    try {
      const data = await apiFetch('/api/auth/register/employer', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('eName').value.trim(),
          business_name: document.getElementById('eBusiness').value.trim(),
          phone: document.getElementById('ePhone').value.trim(),
          employer_type: document.getElementById('eType').value,
          email: document.getElementById('eEmail').value.trim(),
          password: document.getElementById('ePassword').value,
          location: locVal,
          description: document.getElementById('eDesc').value.trim(),
          preferred_language: getCurrentLang(),
          latitude: presetCoords.lat || null,
          longitude: presetCoords.lng || null
        })
      });
      saveAuth(data.token, { ...data.user, role: 'employer' });
      window.location.href = '/employer-dashboard.html';
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  });

  // Login Form Submit
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('loginAlert');
    alertBox.innerHTML = '';

    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          phone: document.getElementById('loginPhone').value.trim(),
          password: document.getElementById('loginPassword').value,
          role: document.getElementById('loginRole').value
        })
      });
      saveAuth(data.token, data.user);
      if (data.user.preferred_language) setCurrentLang(data.user.preferred_language);

      if (data.user.role === 'worker') window.location.href = '/worker-dashboard.html';
      else if (data.user.role === 'employer') window.location.href = '/employer-dashboard.html';
      else window.location.href = '/admin-dashboard.html';
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  });

  // Demo quick-fill buttons
  document.querySelectorAll('.demo-fill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('loginPhone').value = btn.dataset.phone;
      document.getElementById('loginPassword').value = btn.dataset.pass;
      document.getElementById('loginRole').value = btn.dataset.role;
    });
  });
});

function populateLocationDatalist() {
  const dl = document.getElementById('locationPresetList');
  if (!dl) return;
  dl.innerHTML = Object.keys(LOCATION_PRESETS)
    .map((loc) => `<option value="${escapeHtml(loc)}">`)
    .join('');
}

function renderSkillCheckboxes() {
  const grid = document.getElementById('workerSkillsGrid');
  if (!grid) return;
  const checked = new Set(Array.from(document.querySelectorAll('.worker-skill-checkbox:checked')).map((c) => c.value));
  grid.innerHTML = SKILLS_META.map((s) => `
    <div>
      <input type="checkbox" class="btn-check skill-check-input worker-skill-checkbox" id="sk_${s.key}" value="${s.key}" ${checked.has(s.key) ? 'checked' : ''}>
      <label class="skill-check-label" for="sk_${s.key}">
        <i class="bi ${s.icon} text-primary"></i>
        <span>${escapeHtml(translateSkill(s.key))}</span>
      </label>
    </div>
  `).join('');
}

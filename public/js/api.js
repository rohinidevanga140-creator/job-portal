const SKILLS_META = [
  { key: 'construction', icon: 'bi-bricks', color: '#0d6efd' },
  { key: 'painting', icon: 'bi-paint-bucket', color: '#0284c7' },
  { key: 'plumbing', icon: 'bi-wrench-adjustable', color: '#2563eb' },
  { key: 'electrical', icon: 'bi-lightning-charge-fill', color: '#eab308' },
  { key: 'cleaning', icon: 'bi-stars', color: '#16a34a' },
  { key: 'gardening', icon: 'bi-tree-fill', color: '#15803d' },
  { key: 'driving', icon: 'bi-truck', color: '#0ea5e9' },
  { key: 'cooking', icon: 'bi-cup-hot-fill', color: '#16a34a' }
];

const LOCATION_PRESETS = {
  'Jayanagar, Bengaluru': { lat: 12.9250, lng: 77.5938 },
  'Indiranagar, Bengaluru': { lat: 12.9784, lng: 77.6408 },
  'JP Nagar, Bengaluru': { lat: 12.9063, lng: 77.5857 },
  'Koramangala, Bengaluru': { lat: 12.9352, lng: 77.6245 },
  'Whitefield, Bengaluru': { lat: 12.9698, lng: 77.7500 },
  'Vijayanagar, Mysuru': { lat: 12.3264, lng: 76.6152 },
  'Hebbal, Mysuru': { lat: 12.3536, lng: 76.6122 },
  'Vidyanagar, Hubballi': { lat: 15.3647, lng: 75.1240 },
  'Hampankatta, Mangaluru': { lat: 12.8698, lng: 74.8430 }
};

function getToken() {
  return localStorage.getItem('portal_token');
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('portal_user') || 'null');
  } catch {
    return null;
  }
}

function saveAuth(token, user) {
  localStorage.setItem('portal_token', token);
  localStorage.setItem('portal_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('portal_token');
  localStorage.removeItem('portal_user');
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(endpoint, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && token && !endpoint.includes('/auth/login')) {
      clearAuth();
    }
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

function requireRoleGuard(allowedRoles) {
  const user = getStoredUser();
  const token = getToken();
  if (!token || !user) {
    window.location.href = '/login.html';
    return null;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'worker'
        ? '/worker-dashboard.html'
        : user.role === 'employer'
          ? '/employer-dashboard.html'
          : '/admin-dashboard.html';
    window.location.href = fallback;
    return null;
  }
  return user;
}

function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

function buildGoogleMapsUrl(location, lat, lng) {
  if (lat != null && lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location || 'Bengaluru')}`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text == null ? '' : String(text);
  return div.innerHTML;
}

function renderSkillBadges(skills = []) {
  return (skills || [])
    .map((s) => {
      const meta = SKILLS_META.find((m) => m.key === s) || { icon: 'bi-tools' };
      return `<span class="skill-badge"><i class="bi ${meta.icon}"></i>${escapeHtml(translateSkill(s))}</span>`;
    })
    .join(' ');
}

function renderStars(avgRating = 0, totalReviews = 0) {
  const rating = Number(avgRating || 0);
  const full = Math.round(rating);
  let stars = '';
  for (let i = 1; i <= 5; i++) {
    stars += `<i class="bi ${i <= full ? 'bi-star-fill' : 'bi-star'} star-rating"></i>`;
  }
  return `<span title="${rating.toFixed(1)}/5">${stars} <small class="text-muted">(${rating.toFixed(1)} • ${totalReviews})</small></span>`;
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function getStatusBadge(status) {
  const map = {
    open: 'bg-success-subtle text-success border border-success-subtle',
    closed: 'bg-secondary-subtle text-secondary border border-secondary-subtle',
    filled: 'bg-primary-subtle text-primary border border-primary-subtle',
    removed: 'bg-danger-subtle text-danger border border-danger-subtle',
    pending: 'bg-warning-subtle text-dark border border-warning-subtle',
    accepted: 'bg-success-subtle text-success border border-success-subtle',
    rejected: 'bg-danger-subtle text-danger border border-danger-subtle',
    withdrawn: 'bg-secondary-subtle text-secondary border border-secondary-subtle'
  };
  const keyMap = {
    open: 'statusOpen',
    closed: 'statusClosed',
    filled: 'statusFilled',
    pending: 'statusPending',
    accepted: 'statusAccepted',
    rejected: 'statusRejected',
    withdrawn: 'statusWithdrawn'
  };
  const cls = map[status] || 'bg-light text-dark';
  const label = keyMap[status] ? t(keyMap[status]) : status;
  return `<span class="badge rounded-pill ${cls} px-3 py-2">${escapeHtml(label)}</span>`;
}

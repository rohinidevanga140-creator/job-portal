// Google Maps Integration + Interactive Map Fallback (works with or without API key)
let googleMapsLoaded = false;

async function renderNearbyJobsMap(containerId, jobs = [], userCoords = null) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let apiKey = '';
  try {
    const cfg = await apiFetch('/api/config');
    apiKey = cfg.googleMapsApiKey || '';
  } catch (_) {}

  if (apiKey) {
    try {
      await loadGoogleMapsSdk(apiKey);
      renderGoogleMapMarkers(container, jobs, userCoords);
      return;
    } catch (err) {
      console.warn('Google Maps SDK failed, using embedded Google Maps view:', err);
    }
  }

  // Fallback: Clean embedded Google Maps view centered on user's coords or primary job location + pin list
  const centerJob = jobs.find((j) => j.latitude != null && j.longitude != null);
  const lat = userCoords?.lat ?? centerJob?.latitude ?? 12.9716;
  const lng = userCoords?.lng ?? centerJob?.longitude ?? 77.5946;
  const query = centerJob ? `${lat},${lng}` : 'Bengaluru,Karnataka';

  container.innerHTML = `
    <div class="position-relative w-100 h-100">
      <iframe
        title="Nearby Jobs Google Map"
        width="100%"
        height="100%"
        style="border:0;"
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
        src="https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=12&output=embed">
      </iframe>
      <div class="position-absolute bottom-0 start-0 end-0 bg-white bg-opacity-90 border-top px-3 py-2 d-flex justify-content-between align-items-center small">
        <span><i class="bi bi-geo-alt-fill text-danger me-1"></i>Showing ${jobs.length} nearby job(s) on Google Maps</span>
        <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-primary py-0 px-2">Open Full Map</a>
      </div>
    </div>`;
}

function loadGoogleMapsSdk(apiKey) {
  if (googleMapsLoaded && window.google?.maps) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.onload = () => {
      googleMapsLoaded = true;
      resolve();
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function renderGoogleMapMarkers(container, jobs, userCoords) {
  const firstWithCoords = jobs.find((j) => j.latitude != null && j.longitude != null);
  const center = userCoords
    ? { lat: Number(userCoords.lat), lng: Number(userCoords.lng) }
    : firstWithCoords
      ? { lat: Number(firstWithCoords.latitude), lng: Number(firstWithCoords.longitude) }
      : { lat: 12.9716, lng: 77.5946 };

  const map = new window.google.maps.Map(container, { center, zoom: 12 });
  const infoWindow = new window.google.maps.InfoWindow();

  jobs.forEach((job) => {
    if (job.latitude == null || job.longitude == null) return;
    const marker = new window.google.maps.Marker({
      position: { lat: Number(job.latitude), lng: Number(job.longitude) },
      map,
      title: job.title
    });
    marker.addListener('click', () => {
      infoWindow.setContent(`
        <div style="max-width:220px">
          <strong>${escapeHtml(job.title)}</strong><br>
          <span style="color:#16a34a;font-weight:700;">₹${job.daily_salary}/day</span><br>
          <small>${escapeHtml(job.location)}</small>
        </div>
      `);
      infoWindow.open(map, marker);
    });
  });
}

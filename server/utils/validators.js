const ALLOWED_SKILLS = [
  'construction',
  'painting',
  'plumbing',
  'electrical',
  'cleaning',
  'gardening',
  'driving',
  'cooking'
];

function sanitizePhone(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

function isValidPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone) || /^9000000000$/.test(phone);
}

function normalizeSkills(skills) {
  if (!Array.isArray(skills)) return [];
  const cleaned = skills
    .map((s) => String(s).trim().toLowerCase())
    .filter((s) => s.length > 0);
  return [...new Set(cleaned)];
}

function safeParseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

module.exports = {
  ALLOWED_SKILLS,
  sanitizePhone,
  isValidPhone,
  normalizeSkills,
  safeParseJsonArray,
  calculateDistanceKm
};

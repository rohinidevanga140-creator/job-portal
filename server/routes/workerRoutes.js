const express = require('express');
const db = require('../config/db');
const { authenticateToken, optionalAuth, authorizeRoles } = require('../middleware/auth');
const { normalizeSkills, calculateDistanceKm } = require('../utils/validators');

const router = express.Router();

// Public worker directory (safe fields for anyone; direct phone included for authenticated employers/admins)
router.get('/public', optionalAuth, async (req, res) => {
  try {
    let workers = await db.getAllWorkersWithSkills();
    const skill = req.query.skill ? String(req.query.skill).trim().toLowerCase() : '';
    const location = req.query.location ? String(req.query.location).trim().toLowerCase() : '';
    const maxWage = req.query.maxWage ? Number(req.query.maxWage) : null;

    if (skill && skill !== 'all') {
      workers = workers.filter((w) => (w.skills || []).includes(skill));
    }
    if (location) {
      workers = workers.filter((w) => (w.location || '').toLowerCase().includes(location));
    }
    if (maxWage) {
      workers = workers.filter((w) => Number(w.expected_daily_wage || 0) <= maxWage);
    }

    const canSeePhone = req.user && ['employer', 'admin'].includes(req.user.role);
    const safeWorkers = workers.map((w) => ({
      id: w.id,
      name: w.name,
      location: w.location,
      skills: w.skills || [],
      expected_daily_wage: w.expected_daily_wage,
      experience_years: w.experience_years,
      availability_status: w.availability_status,
      bio: w.bio,
      avg_rating: w.avg_rating,
      total_reviews: w.total_reviews,
      phone: canSeePhone ? w.phone : null
    }));

    return res.json({ workers: safeWorkers, canContactDirectly: Boolean(canSeePhone) });
  } catch (err) {
    return res.status(500).json({ error: 'Could not load worker directory.' });
  }
});

// Browse active workers (Employer & Admin)
router.get('/', authenticateToken, authorizeRoles('employer', 'admin'), async (req, res) => {
  try {
    let workers = await db.getAllWorkersWithSkills();
    const skill = req.query.skill ? String(req.query.skill).trim().toLowerCase() : '';
    const location = req.query.location ? String(req.query.location).trim().toLowerCase() : '';
    if (skill && skill !== 'all') {
      workers = workers.filter((w) => (w.skills || []).includes(skill));
    }
    if (location) {
      workers = workers.filter((w) => (w.location || '').toLowerCase().includes(location));
    }
    return res.json({ workers });
  } catch (err) {
    return res.status(500).json({ error: 'Could not load workers.' });
  }
});

// Get own worker profile
router.get('/profile', authenticateToken, authorizeRoles('worker'), async (req, res) => {
  try {
    const profile = await db.getWorkerProfile(req.user.id);
    const reviews = await db.getReviewsForWorker(req.user.id);
    return res.json({ profile, reviews });
  } catch (err) {
    return res.status(500).json({ error: 'Could not load worker profile.' });
  }
});

// Update own worker profile
router.put('/profile', authenticateToken, authorizeRoles('worker'), async (req, res) => {
  try {
    const { name, email, location, age, skills, expected_daily_wage, experience_years, availability_status, bio, latitude, longitude } = req.body;
    await db.updateUser(req.user.id, {
      name: name ? String(name).trim() : undefined,
      email: email !== undefined ? (email ? String(email).trim() : null) : undefined,
      location: location ? String(location).trim() : undefined
    });

    const normalizedSkills = skills !== undefined ? normalizeSkills(skills) : undefined;
    const updated = await db.upsertWorkerProfile(req.user.id, {
      age,
      skills: normalizedSkills,
      expected_daily_wage,
      experience_years,
      availability_status: availability_status === 'busy' ? 'busy' : 'available',
      bio,
      latitude,
      longitude
    });
    return res.json({ profile: updated, message: 'Worker profile updated successfully.' });
  } catch (err) {
    return res.status(500).json({ error: 'Could not update worker profile.' });
  }
});

// Skill & location-matched recommended jobs for logged-in worker
router.get('/matched-jobs', authenticateToken, authorizeRoles('worker'), async (req, res) => {
  try {
    const profile = await db.getWorkerProfile(req.user.id);
    const allOpenJobs = await db.listJobs({ status: 'open' });
    const workerSkills = profile?.skills || [];
    const workerCity = (profile?.location || '').toLowerCase().split(',')[0].trim();

    const scored = allOpenJobs
      .map((job) => {
        const matchedSkills = (job.required_skills || []).filter((s) => workerSkills.includes(s));
        const locationMatch = workerCity && job.location.toLowerCase().includes(workerCity);
        const wageMatch = !profile?.expected_daily_wage || job.daily_salary >= profile.expected_daily_wage * 0.85;
        const distance_km =
          profile?.latitude != null && profile?.longitude != null
            ? calculateDistanceKm(profile.latitude, profile.longitude, job.latitude, job.longitude)
            : null;
        const score = matchedSkills.length * 10 + (locationMatch ? 5 : 0) + (wageMatch ? 2 : 0);
        return { ...job, matched_skills: matchedSkills, match_score: score, distance_km };
      })
      .filter((j) => j.match_score > 0)
      .sort((a, b) => b.match_score - a.match_score);

    return res.json({ jobs: scored });
  } catch (err) {
    return res.status(500).json({ error: 'Could not fetch matched jobs.' });
  }
});

// Public worker summary + reviews (used by employers reviewing applicants)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const profile = await db.getWorkerProfile(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Worker not found.' });
    const reviews = await db.getReviewsForWorker(req.params.id);
    return res.json({ profile, reviews });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load worker details.' });
  }
});

module.exports = router;

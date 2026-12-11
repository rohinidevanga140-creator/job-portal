const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Get own employer profile
router.get('/profile', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const profile = await db.getEmployerProfile(req.user.id);
    return res.json({ profile });
  } catch (err) {
    return res.status(500).json({ error: 'Could not load employer profile.' });
  }
});

// Update own employer profile
router.put('/profile', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const { name, email, location, business_name, employer_type, description, latitude, longitude } = req.body;
    await db.updateUser(req.user.id, {
      name: name ? String(name).trim() : undefined,
      email: email !== undefined ? (email ? String(email).trim() : null) : undefined,
      location: location ? String(location).trim() : undefined
    });

    const updated = await db.upsertEmployerProfile(req.user.id, {
      business_name,
      employer_type,
      description,
      latitude,
      longitude
    });
    return res.json({ profile: updated, message: 'Employer profile updated successfully.' });
  } catch (err) {
    return res.status(500).json({ error: 'Could not update employer profile.' });
  }
});

// Employer's posted jobs
router.get('/jobs', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const jobs = await db.listJobsByEmployer(req.user.id);
    return res.json({ jobs });
  } catch (err) {
    return res.status(500).json({ error: 'Could not load posted jobs.' });
  }
});

// Applications received by employer
router.get('/applications', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const applications = await db.getApplicationsByEmployer(req.user.id);
    return res.json({ applications });
  } catch (err) {
    return res.status(500).json({ error: 'Could not load applications.' });
  }
});

module.exports = router;

const express = require('express');
const db = require('../config/db');
const { authenticateToken, optionalAuth, authorizeRoles } = require('../middleware/auth');
const { normalizeSkills } = require('../utils/validators');

const router = express.Router();

// List available jobs with location, skill, wage, and keyword filters
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { q, location, skill, minWage, maxWage, status, sort, lat, lng } = req.query;
    const jobs = await db.listJobs({
      q,
      location,
      skill,
      minWage,
      maxWage,
      status: status || 'open',
      sort,
      lat,
      lng
    });
    return res.json({ jobs });
  } catch (err) {
    console.error('List jobs error:', err);
    return res.status(500).json({ error: 'Failed to load jobs.' });
  }
});

// Get single job details
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const job = await db.getJobById(req.params.id);
    if (!job || job.is_flagged_fake) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    return res.json({ job });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load job details.' });
  }
});

// Post a new job (Employer only)
router.post('/', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const { title, description, location, daily_salary, working_hours, required_skills, vacancies, latitude, longitude } = req.body;
    const skills = normalizeSkills(required_skills);

    if (!title || !description || !location || !daily_salary || !working_hours) {
      return res.status(400).json({ error: 'Title, description, location, daily salary, and working hours are required.' });
    }
    if (Number(daily_salary) < 100) {
      return res.status(400).json({ error: 'Daily salary must be at least ₹100.' });
    }
    if (skills.length === 0) {
      return res.status(400).json({ error: 'Please select at least one required skill.' });
    }

    const job = await db.createJob({
      employer_id: req.user.id,
      title: String(title).trim(),
      description: String(description).trim(),
      location: String(location).trim(),
      latitude,
      longitude,
      daily_salary: Number(daily_salary),
      working_hours: String(working_hours).trim(),
      required_skills: skills,
      vacancies: Number(vacancies || 1)
    });

    // Notify workers whose skills match this new job
    const workers = await db.getAllWorkersWithSkills();
    for (const worker of workers) {
      const hasSkillMatch = (worker.skills || []).some((s) => skills.includes(s));
      if (hasSkillMatch) {
        await db.createNotification({
          user_id: worker.id,
          title: 'New Matching Job Available',
          message: `${job.title} in ${job.location} (₹${job.daily_salary}/day) matches your skills.`,
          type: 'job_match',
          related_job_id: job.id
        });
      }
    }

    return res.status(201).json({ job, message: 'Job posted successfully!' });
  } catch (err) {
    console.error('Create job error:', err);
    return res.status(500).json({ error: 'Failed to post job.' });
  }
});

// Update job details or availability status (Owner Employer only)
router.patch('/:id', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const existing = await db.getJobById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Job not found.' });
    if (existing.employer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only update your own job postings.' });
    }

    const allowedStatuses = ['open', 'closed', 'filled'];
    const updates = {};
    if (req.body.status && allowedStatuses.includes(req.body.status)) updates.status = req.body.status;
    if (req.body.title) updates.title = String(req.body.title).trim();
    if (req.body.description) updates.description = String(req.body.description).trim();
    if (req.body.location) updates.location = String(req.body.location).trim();
    if (req.body.daily_salary) updates.daily_salary = Number(req.body.daily_salary);
    if (req.body.working_hours) updates.working_hours = String(req.body.working_hours).trim();
    if (req.body.vacancies) updates.vacancies = Number(req.body.vacancies);
    if (req.body.required_skills) updates.required_skills = normalizeSkills(req.body.required_skills);

    const updated = await db.updateJob(req.params.id, updates);
    return res.json({ job: updated, message: 'Job updated successfully.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update job.' });
  }
});

// Delete job (Owner Employer or Admin)
router.delete('/:id', authenticateToken, authorizeRoles('employer', 'admin'), async (req, res) => {
  try {
    const existing = await db.getJobById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Job not found.' });
    if (req.user.role === 'employer' && existing.employer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own job postings.' });
    }
    await db.deleteJob(req.params.id);
    return res.json({ message: 'Job deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete job.' });
  }
});

module.exports = router;

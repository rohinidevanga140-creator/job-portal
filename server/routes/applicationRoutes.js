const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Worker applies for a job
router.post('/', authenticateToken, authorizeRoles('worker'), async (req, res) => {
  try {
    const { job_id, cover_note } = req.body;
    if (!job_id) return res.status(400).json({ error: 'Job ID is required.' });

    const job = await db.getJobById(job_id);
    if (!job || job.is_flagged_fake || job.status !== 'open') {
      return res.status(400).json({ error: 'This job is no longer open for applications.' });
    }

    const application = await db.applyForJob(job.id, req.user.id, cover_note);

    // Notify employer
    await db.createNotification({
      user_id: job.employer_id,
      title: 'New Worker Application',
      message: `${req.user.name} applied for "${job.title}".`,
      type: 'application_update',
      related_job_id: job.id
    });

    return res.status(201).json({ application, message: 'Application submitted successfully!' });
  } catch (err) {
    if (err.statusCode === 409) {
      return res.status(409).json({ error: err.message });
    }
    console.error('Apply error:', err);
    return res.status(500).json({ error: 'Failed to submit application.' });
  }
});

// Worker views their own applications
router.get('/my', authenticateToken, authorizeRoles('worker'), async (req, res) => {
  try {
    const applications = await db.getApplicationsByWorker(req.user.id);
    return res.json({ applications });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

// Employer accepts or rejects an application
router.patch('/:id/status', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be accepted or rejected.' });
    }

    const application = await db.getApplicationById(req.params.id);
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (application.employer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only manage applications for your own jobs.' });
    }

    const updated = await db.updateApplicationStatus(req.params.id, status);

    await db.createNotification({
      user_id: application.worker_id,
      title: status === 'accepted' ? 'Application Accepted!' : 'Application Update',
      message:
        status === 'accepted'
          ? `Good news! Your application for "${application.job_title}" has been accepted.`
          : `Your application for "${application.job_title}" was not selected.`,
      type: 'application_update',
      related_job_id: application.job_id
    });

    return res.json({ application: updated, message: `Application ${status}.` });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update application status.' });
  }
});

// Worker withdraws a pending application
router.patch('/:id/withdraw', authenticateToken, authorizeRoles('worker'), async (req, res) => {
  try {
    const application = await db.getApplicationById(req.params.id);
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (application.worker_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only withdraw your own application.' });
    }
    if (application.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending applications can be withdrawn.' });
    }

    const updated = await db.updateApplicationStatus(req.params.id, 'withdrawn');
    return res.json({ application: updated, message: 'Application withdrawn.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to withdraw application.' });
  }
});

module.exports = router;

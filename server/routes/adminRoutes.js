const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('admin'));

// Platform Statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await db.getPlatformStats();
    return res.json({ stats });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load statistics.' });
  }
});

// List all users (workers, employers, admins)
router.get('/users', async (req, res) => {
  try {
    const users = await db.listAllUsers();
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load users.' });
  }
});

// Suspend / Activate user account
router.patch('/users/:id/status', async (req, res) => {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ error: 'You cannot suspend your own admin account.' });
    }
    const isActive = Boolean(req.body.is_active);
    const user = await db.toggleUserActive(req.params.id, isActive);
    return res.json({ user, message: isActive ? 'Account activated.' : 'Account suspended.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update user status.' });
  }
});

// Delete user account
router.delete('/users/:id', async (req, res) => {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own admin account.' });
    }
    await db.deleteUser(req.params.id);
    return res.json({ message: 'User account removed.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete user.' });
  }
});

// Monitor all jobs (including closed & flagged)
router.get('/jobs', async (req, res) => {
  try {
    const jobs = await db.listAllJobsForAdmin();
    return res.json({ jobs });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load jobs.' });
  }
});

// Flag & remove fake job advertisement
router.patch('/jobs/:id/remove-fake', async (req, res) => {
  try {
    const job = await db.flagAndRemoveFakeJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    await db.createNotification({
      user_id: job.employer_id,
      title: 'Job Removed by Moderator',
      message: `Your job post "${job.title}" was flagged as invalid/fake and removed by admin.`,
      type: 'system',
      related_job_id: job.id
    });

    return res.json({ job, message: 'Fake job advertisement flagged and removed.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to remove fake job.' });
  }
});

// View & resolve Contact Us inquiries
router.get('/inquiries', async (req, res) => {
  try {
    const inquiries = await db.listContactInquiries();
    return res.json({ inquiries });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load inquiries.' });
  }
});

router.patch('/inquiries/:id/resolve', async (req, res) => {
  try {
    await db.resolveContactInquiry(req.params.id);
    return res.json({ message: 'Inquiry marked as resolved.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update inquiry.' });
  }
});

module.exports = router;

const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Employer submits rating & review for a worker
router.post('/', authenticateToken, authorizeRoles('employer'), async (req, res) => {
  try {
    const { worker_id, job_id, rating, comment } = req.body;
    const numRating = Number(rating);
    if (!worker_id || !numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Worker ID and a rating between 1 and 5 are required.' });
    }

    const review = await db.addReview({
      worker_id: Number(worker_id),
      employer_id: req.user.id,
      job_id: job_id ? Number(job_id) : null,
      rating: numRating,
      comment: comment ? String(comment).trim() : null
    });

    await db.createNotification({
      user_id: Number(worker_id),
      title: `New ${numRating}-Star Rating Received`,
      message: `${req.user.name} rated your work ${numRating}/5${comment ? `: "${comment}"` : '.'}`,
      type: 'system',
      related_job_id: job_id ? Number(job_id) : null
    });

    return res.status(201).json({ review, message: 'Review submitted successfully.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to submit review.' });
  }
});

// Get reviews for a worker
router.get('/worker/:workerId', async (req, res) => {
  try {
    const reviews = await db.getReviewsForWorker(req.params.workerId);
    return res.json({ reviews });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

module.exports = router;

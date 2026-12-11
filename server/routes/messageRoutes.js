const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/:peerId', authenticateToken, async (req, res) => {
  try {
    const messages = await db.getConversationMessages(req.user.id, req.params.peerId);
    const peer = await db.findUserById(req.params.peerId);
    return res.json({ messages, peer });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load messages.' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { receiver_id, job_id, content } = req.body;
    if (!receiver_id || !content || !String(content).trim()) {
      return res.status(400).json({ error: 'Recipient and message content are required.' });
    }

    const message = await db.createMessage({
      sender_id: req.user.id,
      receiver_id: Number(receiver_id),
      job_id: job_id ? Number(job_id) : null,
      content: String(content).trim()
    });

    await db.createNotification({
      user_id: Number(receiver_id),
      title: `New message from ${req.user.name}`,
      message: String(content).trim().slice(0, 120),
      type: 'message',
      related_job_id: job_id ? Number(job_id) : null
    });

    return res.status(201).json({ message });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to send message.' });
  }
});

module.exports = router;

const express = require('express');
const db = require('../config/db');
const { sanitizePhone, isValidPhone } = require('../utils/validators');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { name, phone, email, subject, message } = req.body;
    const cleanPhone = sanitizePhone(phone);

    if (!name || !cleanPhone || !subject || !message) {
      return res.status(400).json({ error: 'Name, phone number, subject, and message are required.' });
    }
    if (!isValidPhone(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    const inquiry = await db.createContactInquiry({
      name: String(name).trim(),
      phone: cleanPhone,
      email: email ? String(email).trim() : null,
      subject: String(subject).trim(),
      message: String(message).trim()
    });

    return res.status(201).json({ inquiry, message: 'Thank you! Our support team will contact you shortly.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to submit contact form.' });
  }
});

module.exports = router;

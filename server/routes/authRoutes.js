const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { generateToken, authenticateToken } = require('../middleware/auth');
const { sanitizePhone, isValidPhone, normalizeSkills } = require('../utils/validators');

const router = express.Router();

// Register Worker
router.post('/register/worker', async (req, res) => {
  try {
    const { name, age, phone, email, password, location, skills, expected_daily_wage, experience_years, bio, preferred_language, latitude, longitude } = req.body;
    const cleanPhone = sanitizePhone(phone);

    if (!name || !cleanPhone || !password || !location) {
      return res.status(400).json({ error: 'Name, phone number, password, and location are required.' });
    }
    if (!isValidPhone(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const numAge = Number(age);
    if (!numAge || numAge < 18 || numAge > 75) {
      return res.status(400).json({ error: 'Worker age must be between 18 and 75.' });
    }

    const normalizedSkills = normalizeSkills(skills);
    if (normalizedSkills.length === 0) {
      return res.status(400).json({ error: 'Please select at least one skill.' });
    }

    const existing = await db.findUserByPhone(cleanPhone);
    if (existing) {
      return res.status(409).json({ error: 'An account with this phone number already exists.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await db.createUser({
      name: String(name).trim(),
      phone: cleanPhone,
      email: email ? String(email).trim() : null,
      password_hash,
      role: 'worker',
      location: String(location).trim(),
      preferred_language: preferred_language === 'kn' ? 'kn' : 'en'
    });

    const profile = await db.upsertWorkerProfile(user.id, {
      age: numAge,
      skills: normalizedSkills,
      expected_daily_wage: Number(expected_daily_wage || 600),
      experience_years: Number(experience_years || 1),
      availability_status: 'available',
      bio: bio || '',
      latitude,
      longitude
    });

    await db.createNotification({
      user_id: user.id,
      title: 'Welcome to Local Job & Skill Matching Portal!',
      message: 'Your worker profile is ready. Browse nearby jobs matching your skills.',
      type: 'system'
    });

    const token = generateToken(user);
    return res.status(201).json({ token, user: profile });
  } catch (err) {
    console.error('Worker register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Register Employer
router.post('/register/employer', async (req, res) => {
  try {
    const { name, phone, email, password, location, business_name, employer_type, description, preferred_language, latitude, longitude } = req.body;
    const cleanPhone = sanitizePhone(phone);

    if (!name || !cleanPhone || !password || !location) {
      return res.status(400).json({ error: 'Name, phone number, password, and location are required.' });
    }
    if (!isValidPhone(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await db.findUserByPhone(cleanPhone);
    if (existing) {
      return res.status(409).json({ error: 'An account with this phone number already exists.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await db.createUser({
      name: String(name).trim(),
      phone: cleanPhone,
      email: email ? String(email).trim() : null,
      password_hash,
      role: 'employer',
      location: String(location).trim(),
      preferred_language: preferred_language === 'kn' ? 'kn' : 'en'
    });

    const profile = await db.upsertEmployerProfile(user.id, {
      business_name: business_name ? String(business_name).trim() : String(name).trim(),
      employer_type: ['individual', 'contractor', 'company'].includes(employer_type) ? employer_type : 'individual',
      description: description || '',
      latitude,
      longitude
    });

    await db.createNotification({
      user_id: user.id,
      title: 'Employer Account Created',
      message: 'You can now post job vacancies and hire local workers directly without middlemen.',
      type: 'system'
    });

    const token = generateToken(user);
    return res.status(201).json({ token, user: profile });
  } catch (err) {
    console.error('Employer register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Login (Worker, Employer, or Admin)
router.post('/login', async (req, res) => {
  try {
    const { phone, password, role } = req.body;
    const cleanPhone = sanitizePhone(phone);

    if (!cleanPhone || !password) {
      return res.status(400).json({ error: 'Phone number and password are required.' });
    }

    const user = await db.findUserByPhone(cleanPhone);
    if (!user) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }

    if (role && role !== 'any' && user.role !== role) {
      return res.status(403).json({ error: `This account is registered as ${user.role}, not ${role}.` });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account has been suspended by the administrator.' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }

    let fullProfile = await db.findUserById(user.id);
    if (user.role === 'worker') fullProfile = await db.getWorkerProfile(user.id);
    if (user.role === 'employer') fullProfile = await db.getEmployerProfile(user.id);

    const token = generateToken(user);
    return res.json({ token, user: { ...fullProfile, role: user.role } });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// Current authenticated user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    let user = await db.findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (req.user.role === 'worker') user = await db.getWorkerProfile(req.user.id);
    if (req.user.role === 'employer') user = await db.getEmployerProfile(req.user.id);
    return res.json({ user: { ...user, role: req.user.role } });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load profile.' });
  }
});

router.patch('/language', authenticateToken, async (req, res) => {
  try {
    const lang = req.body.preferred_language === 'kn' ? 'kn' : 'en';
    const updated = await db.updateUser(req.user.id, { preferred_language: lang });
    return res.json({ user: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update language.' });
  }
});

module.exports = router;

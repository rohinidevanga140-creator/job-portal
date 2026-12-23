const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const workerRoutes = require('./routes/workerRoutes');
const employerRoutes = require('./routes/employerRoutes');
const jobRoutes = require('./routes/jobRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const messageRoutes = require('./routes/messageRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Public frontend static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// Public runtime config for frontend (maps key, db mode)
app.get('/api/config', (req, res) => {
  res.json({
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
    dbMode: db.mode
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await db.testConnection();
    res.json({ status: 'ok', dbMode: db.mode });
  } catch (err) {
    res.status(500).json({ status: 'error', dbMode: db.mode, message: err.message });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/workers', workerRoutes);
app.use('/api/employers', employerRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  try {
    await db.testConnection();
    console.log(`Database connected successfully (mode: ${db.mode}).`);
  } catch (err) {
    console.warn(`Database connection warning (${db.mode}): ${err.message}`);
    console.warn('If using MySQL, run "npm run db:init" or set DB_MODE=local in .env for instant local JSON storage.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Local Job & Skill Matching Portal running at http://localhost:${PORT}`);
  });
}

startServer();

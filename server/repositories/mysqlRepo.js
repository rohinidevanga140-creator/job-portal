const mysql = require('mysql2/promise');
const { safeParseJsonArray, calculateDistanceKm } = require('../utils/validators');

let pool = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'local_job_portal',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
  }
  return pool;
}

async function testConnection() {
  const p = getPool();
  const conn = await p.getConnection();
  conn.release();
}

async function findUserByPhone(phone) {
  const [rows] = await getPool().query('SELECT * FROM users WHERE phone = ? LIMIT 1', [phone]);
  return rows[0] || null;
}

async function findUserById(id) {
  const [rows] = await getPool().query(
    'SELECT id, name, phone, email, role, location, is_active, preferred_language, created_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function createUser({ name, phone, email, password_hash, role, location, preferred_language = 'en' }) {
  const [result] = await getPool().query(
    `INSERT INTO users (name, phone, email, password_hash, role, location, preferred_language)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [name, phone, email || null, password_hash, role, location, preferred_language]
  );
  return findUserById(result.insertId);
}

async function updateUser(id, fields) {
  const allowed = ['name', 'email', 'location', 'preferred_language'];
  const updates = [];
  const values = [];
  for (const key of allowed) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }
  if (updates.length === 0) return findUserById(id);
  values.push(id);
  await getPool().query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
  return findUserById(id);
}

async function getWorkerProfile(userId) {
  const [rows] = await getPool().query(
    `SELECT u.id, u.name, u.phone, u.email, u.location, u.preferred_language, u.is_active,
            wp.age, wp.skills, wp.expected_daily_wage, wp.experience_years, wp.availability_status,
            wp.bio, wp.latitude, wp.longitude, wp.avg_rating, wp.total_reviews
     FROM users u
     LEFT JOIN worker_profiles wp ON u.id = wp.user_id
     WHERE u.id = ? AND u.role = 'worker' LIMIT 1`,
    [userId]
  );
  if (!rows[0]) return null;
  const row = rows[0];
  row.skills = safeParseJsonArray(row.skills);
  return row;
}

async function upsertWorkerProfile(userId, profile) {
  const skillsJson = JSON.stringify(profile.skills || []);
  await getPool().query(
    `INSERT INTO worker_profiles (user_id, age, skills, expected_daily_wage, experience_years, availability_status, bio, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       age = VALUES(age),
       skills = VALUES(skills),
       expected_daily_wage = VALUES(expected_daily_wage),
       experience_years = VALUES(experience_years),
       availability_status = VALUES(availability_status),
       bio = VALUES(bio),
       latitude = VALUES(latitude),
       longitude = VALUES(longitude)`,
    [
      userId,
      Number(profile.age || 25),
      skillsJson,
      Number(profile.expected_daily_wage || 600),
      Number(profile.experience_years || 1),
      profile.availability_status || 'available',
      profile.bio || null,
      profile.latitude != null ? Number(profile.latitude) : null,
      profile.longitude != null ? Number(profile.longitude) : null
    ]
  );
  return getWorkerProfile(userId);
}

async function getAllWorkersWithSkills() {
  const [rows] = await getPool().query(
    `SELECT u.id, u.name, u.phone, u.location, u.is_active,
            wp.skills, wp.expected_daily_wage, wp.availability_status, wp.avg_rating, wp.total_reviews
     FROM users u
     JOIN worker_profiles wp ON u.id = wp.user_id
     WHERE u.role = 'worker' AND u.is_active = 1`
  );
  return rows.map((r) => ({ ...r, skills: safeParseJsonArray(r.skills) }));
}

async function getEmployerProfile(userId) {
  const [rows] = await getPool().query(
    `SELECT u.id, u.name, u.phone, u.email, u.location, u.preferred_language, u.is_active,
            ep.business_name, ep.employer_type, ep.description, ep.is_verified, ep.latitude, ep.longitude
     FROM users u
     LEFT JOIN employer_profiles ep ON u.id = ep.user_id
     WHERE u.id = ? AND u.role = 'employer' LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

async function upsertEmployerProfile(userId, profile) {
  await getPool().query(
    `INSERT INTO employer_profiles (user_id, business_name, employer_type, description, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       business_name = VALUES(business_name),
       employer_type = VALUES(employer_type),
       description = VALUES(description),
       latitude = VALUES(latitude),
       longitude = VALUES(longitude)`,
    [
      userId,
      profile.business_name || null,
      profile.employer_type || 'individual',
      profile.description || null,
      profile.latitude != null ? Number(profile.latitude) : null,
      profile.longitude != null ? Number(profile.longitude) : null
    ]
  );
  return getEmployerProfile(userId);
}

async function listJobs(filters = {}) {
  const conditions = ['j.is_flagged_fake = 0'];
  const params = [];

  if (filters.status && filters.status !== 'all') {
    conditions.push('j.status = ?');
    params.push(filters.status);
  } else if (!filters.includeClosed) {
    conditions.push("j.status = 'open'");
  }

  if (filters.location) {
    conditions.push('j.location LIKE ?');
    params.push(`%${filters.location}%`);
  }

  if (filters.minWage) {
    conditions.push('j.daily_salary >= ?');
    params.push(Number(filters.minWage));
  }

  if (filters.maxWage) {
    conditions.push('j.daily_salary <= ?');
    params.push(Number(filters.maxWage));
  }

  if (filters.q) {
    conditions.push('(j.title LIKE ? OR j.description LIKE ? OR j.location LIKE ?)');
    params.push(`%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`);
  }

  const sql = `
    SELECT j.*, u.name AS employer_name, u.phone AS employer_phone,
           ep.business_name, ep.is_verified AS employer_verified,
           (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status != 'withdrawn') AS application_count
    FROM jobs j
    JOIN users u ON j.employer_id = u.id
    LEFT JOIN employer_profiles ep ON u.id = ep.user_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY j.created_at DESC
  `;

  const [rows] = await getPool().query(sql, params);
  let jobs = rows.map((row) => ({
    ...row,
    required_skills: safeParseJsonArray(row.required_skills),
    distance_km:
      filters.lat != null && filters.lng != null
        ? calculateDistanceKm(Number(filters.lat), Number(filters.lng), row.latitude, row.longitude)
        : null
  }));

  if (filters.skill && filters.skill !== 'all') {
    const targetSkill = String(filters.skill).toLowerCase();
    jobs = jobs.filter((j) => j.required_skills.includes(targetSkill));
  }

  if (filters.sort === 'wage_desc') {
    jobs.sort((a, b) => b.daily_salary - a.daily_salary);
  } else if (filters.sort === 'distance' && filters.lat != null && filters.lng != null) {
    jobs.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
  }

  return jobs;
}

async function getJobById(id) {
  const [rows] = await getPool().query(
    `SELECT j.*, u.name AS employer_name, u.phone AS employer_phone,
            ep.business_name, ep.is_verified AS employer_verified
     FROM jobs j
     JOIN users u ON j.employer_id = u.id
     LEFT JOIN employer_profiles ep ON u.id = ep.user_id
     WHERE j.id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) return null;
  rows[0].required_skills = safeParseJsonArray(rows[0].required_skills);
  return rows[0];
}

async function createJob(jobData) {
  const [result] = await getPool().query(
    `INSERT INTO jobs (employer_id, title, description, location, latitude, longitude, daily_salary, working_hours, required_skills, vacancies, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
    [
      jobData.employer_id,
      jobData.title,
      jobData.description,
      jobData.location,
      jobData.latitude != null ? Number(jobData.latitude) : null,
      jobData.longitude != null ? Number(jobData.longitude) : null,
      Number(jobData.daily_salary),
      jobData.working_hours,
      JSON.stringify(jobData.required_skills || []),
      Number(jobData.vacancies || 1)
    ]
  );
  return getJobById(result.insertId);
}

async function updateJob(id, fields) {
  const updates = [];
  const params = [];
  const scalarFields = ['title', 'description', 'location', 'latitude', 'longitude', 'daily_salary', 'working_hours', 'vacancies', 'status'];
  for (const key of scalarFields) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = ?`);
      params.push(fields[key]);
    }
  }
  if (fields.required_skills !== undefined) {
    updates.push('required_skills = ?');
    params.push(JSON.stringify(fields.required_skills));
  }
  if (updates.length === 0) return getJobById(id);
  params.push(id);
  await getPool().query(`UPDATE jobs SET ${updates.join(', ')} WHERE id = ?`, params);
  return getJobById(id);
}

async function deleteJob(id) {
  await getPool().query('DELETE FROM jobs WHERE id = ?', [id]);
}

async function listJobsByEmployer(employerId) {
  const [rows] = await getPool().query(
    `SELECT j.*,
            (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status != 'withdrawn') AS application_count
     FROM jobs j
     WHERE j.employer_id = ? AND j.status != 'removed'
     ORDER BY j.created_at DESC`,
    [employerId]
  );
  return rows.map((r) => ({ ...r, required_skills: safeParseJsonArray(r.required_skills) }));
}

async function applyForJob(jobId, workerId, coverNote) {
  const [existing] = await getPool().query(
    'SELECT * FROM applications WHERE job_id = ? AND worker_id = ? LIMIT 1',
    [jobId, workerId]
  );
  if (existing[0]) {
    if (existing[0].status === 'withdrawn') {
      await getPool().query(
        "UPDATE applications SET status = 'pending', cover_note = ? WHERE id = ?",
        [coverNote || null, existing[0].id]
      );
      return getApplicationById(existing[0].id);
    }
    const err = new Error('You have already applied for this job.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await getPool().query(
    'INSERT INTO applications (job_id, worker_id, cover_note, status) VALUES (?, ?, ?, "pending")',
    [jobId, workerId, coverNote || null]
  );
  return getApplicationById(result.insertId);
}

async function getApplicationById(id) {
  const [rows] = await getPool().query(
    `SELECT a.*, j.title AS job_title, j.location AS job_location, j.daily_salary, j.employer_id,
            j.working_hours, j.status AS job_status,
            emp.name AS employer_name, emp.phone AS employer_phone, ep.business_name,
            wrk.name AS worker_name, wrk.phone AS worker_phone, wrk.location AS worker_location,
            wp.skills AS worker_skills, wp.expected_daily_wage, wp.experience_years, wp.avg_rating, wp.total_reviews
     FROM applications a
     JOIN jobs j ON a.job_id = j.id
     JOIN users emp ON j.employer_id = emp.id
     LEFT JOIN employer_profiles ep ON emp.id = ep.user_id
     JOIN users wrk ON a.worker_id = wrk.id
     LEFT JOIN worker_profiles wp ON wrk.id = wp.user_id
     WHERE a.id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) return null;
  rows[0].worker_skills = safeParseJsonArray(rows[0].worker_skills);
  return rows[0];
}

async function getApplicationsByWorker(workerId) {
  const [rows] = await getPool().query(
    `SELECT a.*, j.title AS job_title, j.location AS job_location, j.daily_salary, j.working_hours,
            j.required_skills, j.status AS job_status, j.employer_id,
            emp.name AS employer_name, emp.phone AS employer_phone, ep.business_name
     FROM applications a
     JOIN jobs j ON a.job_id = j.id
     JOIN users emp ON j.employer_id = emp.id
     LEFT JOIN employer_profiles ep ON emp.id = ep.user_id
     WHERE a.worker_id = ?
     ORDER BY a.applied_at DESC`,
    [workerId]
  );
  return rows.map((r) => ({ ...r, required_skills: safeParseJsonArray(r.required_skills) }));
}

async function getApplicationsByEmployer(employerId) {
  const [rows] = await getPool().query(
    `SELECT a.*, j.title AS job_title, j.location AS job_location, j.daily_salary,
            wrk.name AS worker_name, wrk.phone AS worker_phone, wrk.location AS worker_location,
            wp.age AS worker_age, wp.skills AS worker_skills, wp.expected_daily_wage,
            wp.experience_years, wp.avg_rating, wp.total_reviews, wp.availability_status
     FROM applications a
     JOIN jobs j ON a.job_id = j.id
     JOIN users wrk ON a.worker_id = wrk.id
     LEFT JOIN worker_profiles wp ON wrk.id = wp.user_id
     WHERE j.employer_id = ? AND a.status != 'withdrawn'
     ORDER BY a.applied_at DESC`,
    [employerId]
  );
  return rows.map((r) => ({ ...r, worker_skills: safeParseJsonArray(r.worker_skills) }));
}

async function updateApplicationStatus(id, status) {
  await getPool().query('UPDATE applications SET status = ? WHERE id = ?', [status, id]);
  return getApplicationById(id);
}

async function addReview({ worker_id, employer_id, job_id, rating, comment }) {
  const [result] = await getPool().query(
    'INSERT INTO reviews (worker_id, employer_id, job_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
    [worker_id, employer_id, job_id || null, Number(rating), comment || null]
  );
  // Recalculate worker's average rating
  await getPool().query(
    `UPDATE worker_profiles wp
     SET avg_rating = (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE worker_id = ?),
         total_reviews = (SELECT COUNT(*) FROM reviews WHERE worker_id = ?)
     WHERE wp.user_id = ?`,
    [worker_id, worker_id, worker_id]
  );
  const [rows] = await getPool().query('SELECT * FROM reviews WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function getReviewsForWorker(workerId) {
  const [rows] = await getPool().query(
    `SELECT r.*, u.name AS employer_name, ep.business_name, j.title AS job_title
     FROM reviews r
     JOIN users u ON r.employer_id = u.id
     LEFT JOIN employer_profiles ep ON u.id = ep.user_id
     LEFT JOIN jobs j ON r.job_id = j.id
     WHERE r.worker_id = ?
     ORDER BY r.created_at DESC`,
    [workerId]
  );
  return rows;
}

async function createNotification({ user_id, title, message, type = 'system', related_job_id = null }) {
  const [result] = await getPool().query(
    'INSERT INTO notifications (user_id, title, message, type, related_job_id) VALUES (?, ?, ?, ?, ?)',
    [user_id, title, message, type, related_job_id]
  );
  const [rows] = await getPool().query('SELECT * FROM notifications WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function getNotificationsForUser(userId) {
  const [rows] = await getPool().query(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30',
    [userId]
  );
  return rows;
}

async function markNotificationRead(id, userId) {
  await getPool().query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
}

async function markAllNotificationsRead(userId) {
  await getPool().query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
}

async function createMessage({ sender_id, receiver_id, job_id = null, content }) {
  const [result] = await getPool().query(
    'INSERT INTO messages (sender_id, receiver_id, job_id, content) VALUES (?, ?, ?, ?)',
    [sender_id, receiver_id, job_id, content]
  );
  const [rows] = await getPool().query(
    `SELECT m.*, s.name AS sender_name, r.name AS receiver_name
     FROM messages m
     JOIN users s ON m.sender_id = s.id
     JOIN users r ON m.receiver_id = r.id
     WHERE m.id = ?`,
    [result.insertId]
  );
  return rows[0];
}

async function getConversationMessages(userId, peerId) {
  const [rows] = await getPool().query(
    `SELECT m.*, s.name AS sender_name, r.name AS receiver_name
     FROM messages m
     JOIN users s ON m.sender_id = s.id
     JOIN users r ON m.receiver_id = r.id
     WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)
     ORDER BY m.created_at ASC`,
    [userId, peerId, peerId, userId]
  );
  return rows;
}

async function createContactInquiry({ name, phone, email, subject, message }) {
  const [result] = await getPool().query(
    'INSERT INTO contact_inquiries (name, phone, email, subject, message) VALUES (?, ?, ?, ?, ?)',
    [name, phone, email || null, subject, message]
  );
  const [rows] = await getPool().query('SELECT * FROM contact_inquiries WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function listContactInquiries() {
  const [rows] = await getPool().query('SELECT * FROM contact_inquiries ORDER BY created_at DESC');
  return rows;
}

async function resolveContactInquiry(id) {
  await getPool().query("UPDATE contact_inquiries SET status = 'resolved' WHERE id = ?", [id]);
}

async function listAllUsers() {
  const [rows] = await getPool().query(
    `SELECT u.id, u.name, u.phone, u.email, u.role, u.location, u.is_active, u.created_at,
            wp.skills, wp.expected_daily_wage, wp.avg_rating,
            ep.business_name, ep.employer_type
     FROM users u
     LEFT JOIN worker_profiles wp ON u.id = wp.user_id
     LEFT JOIN employer_profiles ep ON u.id = ep.user_id
     ORDER BY u.created_at DESC`
  );
  return rows.map((r) => ({ ...r, skills: safeParseJsonArray(r.skills) }));
}

async function toggleUserActive(id, isActive) {
  await getPool().query('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
  return findUserById(id);
}

async function deleteUser(id) {
  await getPool().query('DELETE FROM users WHERE id = ?', [id]);
}

async function listAllJobsForAdmin() {
  const [rows] = await getPool().query(
    `SELECT j.*, u.name AS employer_name, u.phone AS employer_phone,
            (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS application_count
     FROM jobs j
     JOIN users u ON j.employer_id = u.id
     ORDER BY j.created_at DESC`
  );
  return rows.map((r) => ({ ...r, required_skills: safeParseJsonArray(r.required_skills) }));
}

async function flagAndRemoveFakeJob(id) {
  await getPool().query("UPDATE jobs SET is_flagged_fake = 1, status = 'removed' WHERE id = ?", [id]);
  return getJobById(id);
}

async function getPlatformStats() {
  const [[userCounts]] = await getPool().query(`
    SELECT
      SUM(CASE WHEN role = 'worker' THEN 1 ELSE 0 END) AS total_workers,
      SUM(CASE WHEN role = 'employer' THEN 1 ELSE 0 END) AS total_employers,
      SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS suspended_users
    FROM users
  `);
  const [[jobCounts]] = await getPool().query(`
    SELECT
      COUNT(*) AS total_jobs,
      SUM(CASE WHEN status = 'open' AND is_flagged_fake = 0 THEN 1 ELSE 0 END) AS active_jobs,
      SUM(CASE WHEN is_flagged_fake = 1 THEN 1 ELSE 0 END) AS fake_jobs_removed
    FROM jobs
  `);
  const [[appCounts]] = await getPool().query(`
    SELECT
      COUNT(*) AS total_applications,
      SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted_applications,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_applications
    FROM applications
  `);

  const [jobs] = await getPool().query('SELECT required_skills FROM jobs WHERE is_flagged_fake = 0');
  const skillBreakdown = {};
  for (const row of jobs) {
    for (const s of safeParseJsonArray(row.required_skills)) {
      skillBreakdown[s] = (skillBreakdown[s] || 0) + 1;
    }
  }

  return {
    total_workers: Number(userCounts.total_workers || 0),
    total_employers: Number(userCounts.total_employers || 0),
    suspended_users: Number(userCounts.suspended_users || 0),
    total_jobs: Number(jobCounts.total_jobs || 0),
    active_jobs: Number(jobCounts.active_jobs || 0),
    fake_jobs_removed: Number(jobCounts.fake_jobs_removed || 0),
    total_applications: Number(appCounts.total_applications || 0),
    accepted_applications: Number(appCounts.accepted_applications || 0),
    pending_applications: Number(appCounts.pending_applications || 0),
    skill_breakdown: skillBreakdown
  };
}

module.exports = {
  mode: 'mysql',
  testConnection,
  findUserByPhone,
  findUserById,
  createUser,
  updateUser,
  getWorkerProfile,
  upsertWorkerProfile,
  getAllWorkersWithSkills,
  getEmployerProfile,
  upsertEmployerProfile,
  listJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  listJobsByEmployer,
  applyForJob,
  getApplicationById,
  getApplicationsByWorker,
  getApplicationsByEmployer,
  updateApplicationStatus,
  addReview,
  getReviewsForWorker,
  createNotification,
  getNotificationsForUser,
  markNotificationRead,
  markAllNotificationsRead,
  createMessage,
  getConversationMessages,
  createContactInquiry,
  listContactInquiries,
  resolveContactInquiry,
  listAllUsers,
  toggleUserActive,
  deleteUser,
  listAllJobsForAdmin,
  flagAndRemoveFakeJob,
  getPlatformStats
};

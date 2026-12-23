const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { calculateDistanceKm } = require('../utils/validators');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'local-db.json');

function createSeedData() {
  const hash = (plain) => bcrypt.hashSync(plain, 10);
  const now = new Date().toISOString();

  return {
    counters: {
      users: 14,
      jobs: 7,
      applications: 4,
      reviews: 6,
      notifications: 3,
      messages: 2,
      contact_inquiries: 1
    },
    users: [
      { id: 1, name: 'Portal Admin', phone: '9000000000', email: 'admin@localjobportal.in', password_hash: hash('Admin@123'), role: 'admin', location: 'Bengaluru', is_active: 1, preferred_language: 'en', created_at: now },
      { id: 2, name: 'Ramesh Gowda', phone: '9845011111', email: 'ramesh@gowdabuilders.in', password_hash: hash('Demo@123'), role: 'employer', location: 'Jayanagar, Bengaluru', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 3, name: 'Lakshmi Devi', phone: '9845022222', email: 'lakshmi.homes@gmail.com', password_hash: hash('Demo@123'), role: 'employer', location: 'Indiranagar, Bengaluru', is_active: 1, preferred_language: 'en', created_at: now },
      { id: 4, name: 'Suresh Shetty', phone: '9845033333', email: 'suresh.estates@gmail.com', password_hash: hash('Demo@123'), role: 'employer', location: 'Vijayanagar, Mysuru', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 5, name: 'Manjunath K', phone: '9900111111', email: 'manju.worker@gmail.com', password_hash: hash('Demo@123'), role: 'worker', location: 'Jayanagar, Bengaluru', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 6, name: 'Ravi Kumar', phone: '9900222222', email: 'ravi.painter@gmail.com', password_hash: hash('Demo@123'), role: 'worker', location: 'BTM Layout, Bengaluru', is_active: 1, preferred_language: 'en', created_at: now },
      { id: 7, name: 'Shanthamma M', phone: '9900333333', email: null, password_hash: hash('Demo@123'), role: 'worker', location: 'Indiranagar, Bengaluru', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 8, name: 'Prakash Naik', phone: '9900444444', email: 'prakash.elec@gmail.com', password_hash: hash('Demo@123'), role: 'worker', location: 'Vijayanagar, Mysuru', is_active: 1, preferred_language: 'en', created_at: now },
      { id: 9, name: 'Basavaraj Patil', phone: '9900555555', email: null, password_hash: hash('Demo@123'), role: 'worker', location: 'Koramangala, Bengaluru', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 10, name: 'Mahesh Poojary', phone: '9900666666', email: null, password_hash: hash('Demo@123'), role: 'worker', location: 'Hampankatta, Mangaluru', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 11, name: 'Kavitha R', phone: '9900777777', email: null, password_hash: hash('Demo@123'), role: 'worker', location: 'JP Nagar, Bengaluru', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 12, name: 'Santhosh Kumar', phone: '9900888888', email: null, password_hash: hash('Demo@123'), role: 'worker', location: 'Whitefield, Bengaluru', is_active: 1, preferred_language: 'en', created_at: now },
      { id: 13, name: 'Ningappa H', phone: '9900999999', email: null, password_hash: hash('Demo@123'), role: 'worker', location: 'Vidyanagar, Hubballi', is_active: 1, preferred_language: 'kn', created_at: now },
      { id: 14, name: 'Imran Pasha', phone: '9901000000', email: null, password_hash: hash('Demo@123'), role: 'worker', location: 'Hebbal, Mysuru', is_active: 1, preferred_language: 'en', created_at: now }
    ],
    worker_profiles: [
      { user_id: 5, age: 32, skills: ['construction', 'painting'], expected_daily_wage: 800, experience_years: 7, availability_status: 'available', bio: 'Experienced mason, concrete work, and house construction helper.', latitude: 12.9308, longitude: 77.5838, avg_rating: 5.0, total_reviews: 1 },
      { user_id: 6, age: 28, skills: ['painting', 'cleaning'], expected_daily_wage: 750, experience_years: 5, availability_status: 'available', bio: 'Interior and exterior wall painting, putty, and waterproofing.', latitude: 12.9166, longitude: 77.6101, avg_rating: 4.0, total_reviews: 1 },
      { user_id: 7, age: 36, skills: ['cleaning', 'cooking'], expected_daily_wage: 550, experience_years: 6, availability_status: 'available', bio: 'House cleaning, deep cleaning, and home-style South Indian cooking.', latitude: 12.9719, longitude: 77.6412, avg_rating: 5.0, total_reviews: 1 },
      { user_id: 8, age: 30, skills: ['electrical', 'plumbing'], expected_daily_wage: 850, experience_years: 6, availability_status: 'available', bio: 'Certified electrician & residential plumbing repairs.', latitude: 12.3300, longitude: 76.6200, avg_rating: 4.5, total_reviews: 1 },
      { user_id: 9, age: 34, skills: ['driving'], expected_daily_wage: 900, experience_years: 8, availability_status: 'available', bio: 'Valid LMV & commercial goods van driver familiar with Bengaluru routes.', latitude: 12.9352, longitude: 77.6245, avg_rating: 4.8, total_reviews: 1 },
      { user_id: 10, age: 38, skills: ['gardening', 'cleaning'], expected_daily_wage: 650, experience_years: 9, availability_status: 'available', bio: 'Lawn maintenance, tree trimming, nursery care, and compound cleaning.', latitude: 12.8698, longitude: 74.8430, avg_rating: 4.7, total_reviews: 1 },
      { user_id: 11, age: 33, skills: ['cooking', 'cleaning'], expected_daily_wage: 600, experience_years: 5, availability_status: 'available', bio: 'Experienced home & PG cook for North and South Indian vegetarian meals.', latitude: 12.9063, longitude: 77.5857, avg_rating: 4.9, total_reviews: 0 },
      { user_id: 12, age: 27, skills: ['plumbing', 'construction'], expected_daily_wage: 850, experience_years: 4, availability_status: 'available', bio: 'Bathroom pipe fitting, motor installation, and tile/masonry repairs.', latitude: 12.9698, longitude: 77.7500, avg_rating: 4.5, total_reviews: 0 },
      { user_id: 13, age: 40, skills: ['construction', 'gardening'], expected_daily_wage: 700, experience_years: 11, availability_status: 'available', bio: 'Site helper, stone work, compound wall construction, and farm upkeep.', latitude: 15.3647, longitude: 75.1240, avg_rating: 4.6, total_reviews: 0 },
      { user_id: 14, age: 29, skills: ['electrical', 'driving'], expected_daily_wage: 900, experience_years: 5, availability_status: 'available', bio: 'House wiring, inverter/UPS setup, and local delivery driving.', latitude: 12.3536, longitude: 76.6122, avg_rating: 4.7, total_reviews: 0 }
    ],
    employer_profiles: [
      { user_id: 2, business_name: 'Gowda Constructions', employer_type: 'contractor', description: 'Residential building & renovation contractor in South Bengaluru.', is_verified: 1, latitude: 12.9250, longitude: 77.5938 },
      { user_id: 3, business_name: 'Lakshmi Residence & PG', employer_type: 'individual', description: 'Independent house and ladies PG maintenance.', is_verified: 1, latitude: 12.9784, longitude: 77.6408 },
      { user_id: 4, business_name: 'Shetty Farm & Estates', employer_type: 'company', description: 'Garden maintenance, plumbing and farmhouse upkeep in Mysuru.', is_verified: 1, latitude: 12.3264, longitude: 76.6152 }
    ],
    jobs: [
      { id: 1, employer_id: 2, title: 'House Masonry & Plastering Helper', description: 'Need 3 construction helpers for 10 days of wall plastering and concrete mixing at Jayanagar 4th Block. Lunch tea provided.', location: 'Jayanagar, Bengaluru', latitude: 12.9250, longitude: 77.5938, daily_salary: 850, working_hours: '8:30 AM - 5:30 PM', required_skills: ['construction'], vacancies: 3, status: 'open', is_flagged_fake: 0, created_at: now },
      { id: 2, employer_id: 2, title: '2BHK Apartment Interior Painting', description: 'Looking for skilled painters for 2BHK flat repainting. Paint & rollers provided on site.', location: 'JP Nagar, Bengaluru', latitude: 12.9063, longitude: 77.5857, daily_salary: 800, working_hours: '9:00 AM - 6:00 PM', required_skills: ['painting'], vacancies: 2, status: 'open', is_flagged_fake: 0, created_at: now },
      { id: 3, employer_id: 3, title: 'PG Kitchen Cook (Morning & Evening)', description: 'Need experienced cook for 20-member PG in Indiranagar. Simple Kannada/South Indian meals.', location: 'Indiranagar, Bengaluru', latitude: 12.9784, longitude: 77.6408, daily_salary: 700, working_hours: '7:00 AM - 1:00 PM', required_skills: ['cooking', 'cleaning'], vacancies: 1, status: 'open', is_flagged_fake: 0, created_at: now },
      { id: 4, employer_id: 3, title: 'Bathroom Plumbing & Tap Replacement', description: 'Urgent leakage repair and 4 tap replacements in Indiranagar 12th Main.', location: 'Indiranagar, Bengaluru', latitude: 12.9716, longitude: 77.6412, daily_salary: 900, working_hours: '10:00 AM - 4:00 PM', required_skills: ['plumbing'], vacancies: 1, status: 'open', is_flagged_fake: 0, created_at: now },
      { id: 5, employer_id: 4, title: 'Garden Maintenance & Lawn Trimming', description: 'Weekly garden cleaning, hedge trimming, and watering setup in Vijayanagar Mysuru.', location: 'Vijayanagar, Mysuru', latitude: 12.3264, longitude: 76.6152, daily_salary: 650, working_hours: '8:00 AM - 4:00 PM', required_skills: ['gardening', 'cleaning'], vacancies: 2, status: 'open', is_flagged_fake: 0, created_at: now },
      { id: 6, employer_id: 4, title: 'Farmhouse Electrical Wiring Check', description: 'Check main switchboard, install 6 LED floodlights and motor starter.', location: 'Hebbal, Mysuru', latitude: 12.3536, longitude: 76.6122, daily_salary: 950, working_hours: '9:00 AM - 5:00 PM', required_skills: ['electrical'], vacancies: 1, status: 'open', is_flagged_fake: 0, created_at: now },
      { id: 7, employer_id: 2, title: 'Light Commercial Van Driver (Local)', description: 'Transport construction hardware within Bengaluru city limits. Valid LMV license required.', location: 'Koramangala, Bengaluru', latitude: 12.9352, longitude: 77.6245, daily_salary: 900, working_hours: '8:00 AM - 6:00 PM', required_skills: ['driving'], vacancies: 1, status: 'open', is_flagged_fake: 0, created_at: now }
    ],
    applications: [
      { id: 1, job_id: 1, worker_id: 5, cover_note: 'I have 7 years of masonry experience in Jayanagar area and can join tomorrow.', status: 'accepted', applied_at: now },
      { id: 2, job_id: 2, worker_id: 6, cover_note: 'Experienced in Asian Paints interior putty and roller work.', status: 'pending', applied_at: now },
      { id: 3, job_id: 3, worker_id: 7, cover_note: 'I live near Indiranagar and cook South Indian breakfast and lunch.', status: 'accepted', applied_at: now },
      { id: 4, job_id: 6, worker_id: 8, cover_note: 'Can fix all switchboards and motor starters cleanly.', status: 'pending', applied_at: now }
    ],
    reviews: [
      { id: 1, worker_id: 5, employer_id: 2, job_id: 1, rating: 5, comment: 'Very punctual and hardworking mason. Completed plastering on time.', created_at: now },
      { id: 2, worker_id: 7, employer_id: 3, job_id: 3, rating: 5, comment: 'Clean and hygienic cooking. Very reliable.', created_at: now },
      { id: 3, worker_id: 6, employer_id: 2, job_id: 2, rating: 4, comment: 'Good wall finish and neat cleanup afterwards.', created_at: now }
    ],
    notifications: [
      { id: 1, user_id: 5, title: 'Application Accepted!', message: 'Gowda Constructions accepted your application for House Masonry & Plastering Helper.', type: 'application_update', related_job_id: 1, is_read: 0, created_at: now },
      { id: 2, user_id: 6, title: 'New Matching Job Nearby', message: '2BHK Apartment Interior Painting in JP Nagar matches your painting skill (₹800/day).', type: 'job_match', related_job_id: 2, is_read: 0, created_at: now },
      { id: 3, user_id: 2, title: 'New Worker Application', message: 'Ravi Kumar applied for 2BHK Apartment Interior Painting.', type: 'application_update', related_job_id: 2, is_read: 0, created_at: now }
    ],
    messages: [
      { id: 1, sender_id: 2, receiver_id: 5, job_id: 1, content: 'Please come at 8:30 AM tomorrow near Jayanagar 4th Block complex.', created_at: now },
      { id: 2, sender_id: 5, receiver_id: 2, job_id: 1, content: 'Yes sir, I will reach by 8:15 AM.', created_at: now }
    ],
    contact_inquiries: [
      { id: 1, name: 'Anand Rao', phone: '9880012345', email: 'anand@example.com', subject: 'Need 5 helpers in Whitefield', message: 'How can I bulk-post masonry jobs for next month?', status: 'new', created_at: now }
    ]
  };
}

function loadDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const seed = createSeedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2));
    return seed;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function stripPassword(user) {
  if (!user) return null;
  const { password_hash, ...rest } = user;
  return rest;
}

module.exports = {
  mode: 'local',
  async testConnection() {
    loadDb();
  },
  async findUserByPhone(phone) {
    const db = loadDb();
    return db.users.find((u) => u.phone === phone) || null;
  },
  async findUserById(id) {
    const db = loadDb();
    return stripPassword(db.users.find((u) => u.id === Number(id)));
  },
  async createUser({ name, phone, email, password_hash, role, location, preferred_language = 'en' }) {
    const db = loadDb();
    const id = ++db.counters.users;
    const user = {
      id,
      name,
      phone,
      email: email || null,
      password_hash,
      role,
      location,
      is_active: 1,
      preferred_language,
      created_at: new Date().toISOString()
    };
    db.users.push(user);
    saveDb(db);
    return stripPassword(user);
  },
  async updateUser(id, fields) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === Number(id));
    if (!user) return null;
    for (const key of ['name', 'email', 'location', 'preferred_language']) {
      if (fields[key] !== undefined) user[key] = fields[key];
    }
    saveDb(db);
    return stripPassword(user);
  },
  async getWorkerProfile(userId) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === Number(userId) && u.role === 'worker');
    if (!user) return null;
    const wp = db.worker_profiles.find((p) => p.user_id === user.id) || {};
    return { ...stripPassword(user), ...wp, skills: wp.skills || [] };
  },
  async upsertWorkerProfile(userId, profile) {
    const db = loadDb();
    let wp = db.worker_profiles.find((p) => p.user_id === Number(userId));
    if (!wp) {
      wp = { user_id: Number(userId), avg_rating: 0, total_reviews: 0 };
      db.worker_profiles.push(wp);
    }
    wp.age = Number(profile.age || wp.age || 25);
    wp.skills = profile.skills || wp.skills || [];
    wp.expected_daily_wage = Number(profile.expected_daily_wage || wp.expected_daily_wage || 600);
    wp.experience_years = Number(profile.experience_years ?? wp.experience_years ?? 1);
    wp.availability_status = profile.availability_status || wp.availability_status || 'available';
    wp.bio = profile.bio !== undefined ? profile.bio : wp.bio;
    wp.latitude = profile.latitude != null ? Number(profile.latitude) : wp.latitude ?? null;
    wp.longitude = profile.longitude != null ? Number(profile.longitude) : wp.longitude ?? null;
    saveDb(db);
    return this.getWorkerProfile(userId);
  },
  async getAllWorkersWithSkills() {
    const db = loadDb();
    return db.users
      .filter((u) => u.role === 'worker' && u.is_active === 1)
      .map((u) => {
        const wp = db.worker_profiles.find((p) => p.user_id === u.id) || {};
        return { ...stripPassword(u), ...wp, skills: wp.skills || [] };
      });
  },
  async getEmployerProfile(userId) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === Number(userId) && u.role === 'employer');
    if (!user) return null;
    const ep = db.employer_profiles.find((p) => p.user_id === user.id) || {};
    return { ...stripPassword(user), ...ep };
  },
  async upsertEmployerProfile(userId, profile) {
    const db = loadDb();
    let ep = db.employer_profiles.find((p) => p.user_id === Number(userId));
    if (!ep) {
      ep = { user_id: Number(userId), is_verified: 1 };
      db.employer_profiles.push(ep);
    }
    ep.business_name = profile.business_name !== undefined ? profile.business_name : ep.business_name;
    ep.employer_type = profile.employer_type || ep.employer_type || 'individual';
    ep.description = profile.description !== undefined ? profile.description : ep.description;
    ep.latitude = profile.latitude != null ? Number(profile.latitude) : ep.latitude ?? null;
    ep.longitude = profile.longitude != null ? Number(profile.longitude) : ep.longitude ?? null;
    saveDb(db);
    return this.getEmployerProfile(userId);
  },
  async listJobs(filters = {}) {
    const db = loadDb();
    let jobs = db.jobs.filter((j) => j.is_flagged_fake === 0);

    if (filters.status && filters.status !== 'all') {
      jobs = jobs.filter((j) => j.status === filters.status);
    } else if (!filters.includeClosed) {
      jobs = jobs.filter((j) => j.status === 'open');
    }
    if (filters.location) {
      const loc = filters.location.toLowerCase();
      jobs = jobs.filter((j) => j.location.toLowerCase().includes(loc));
    }
    if (filters.minWage) jobs = jobs.filter((j) => j.daily_salary >= Number(filters.minWage));
    if (filters.maxWage) jobs = jobs.filter((j) => j.daily_salary <= Number(filters.maxWage));
    if (filters.q) {
      const q = filters.q.toLowerCase();
      jobs = jobs.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q)
      );
    }
    if (filters.skill && filters.skill !== 'all') {
      const target = filters.skill.toLowerCase();
      jobs = jobs.filter((j) => (j.required_skills || []).includes(target));
    }

    jobs = jobs.map((j) => {
      const emp = db.users.find((u) => u.id === j.employer_id) || {};
      const ep = db.employer_profiles.find((p) => p.user_id === j.employer_id) || {};
      const application_count = db.applications.filter(
        (a) => a.job_id === j.id && a.status !== 'withdrawn'
      ).length;
      const distance_km =
        filters.lat != null && filters.lng != null
          ? calculateDistanceKm(Number(filters.lat), Number(filters.lng), j.latitude, j.longitude)
          : null;
      return {
        ...j,
        employer_name: emp.name,
        employer_phone: emp.phone,
        business_name: ep.business_name,
        employer_verified: ep.is_verified ?? 1,
        application_count,
        distance_km
      };
    });

    jobs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    if (filters.sort === 'wage_desc') jobs.sort((a, b) => b.daily_salary - a.daily_salary);
    if (filters.sort === 'distance' && filters.lat != null && filters.lng != null) {
      jobs.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
    }
    return jobs;
  },
  async getJobById(id) {
    const db = loadDb();
    const j = db.jobs.find((item) => item.id === Number(id));
    if (!j) return null;
    const emp = db.users.find((u) => u.id === j.employer_id) || {};
    const ep = db.employer_profiles.find((p) => p.user_id === j.employer_id) || {};
    return {
      ...j,
      employer_name: emp.name,
      employer_phone: emp.phone,
      business_name: ep.business_name,
      employer_verified: ep.is_verified ?? 1
    };
  },
  async createJob(jobData) {
    const db = loadDb();
    const id = ++db.counters.jobs;
    const job = {
      id,
      employer_id: Number(jobData.employer_id),
      title: jobData.title,
      description: jobData.description,
      location: jobData.location,
      latitude: jobData.latitude != null ? Number(jobData.latitude) : null,
      longitude: jobData.longitude != null ? Number(jobData.longitude) : null,
      daily_salary: Number(jobData.daily_salary),
      working_hours: jobData.working_hours,
      required_skills: jobData.required_skills || [],
      vacancies: Number(jobData.vacancies || 1),
      status: 'open',
      is_flagged_fake: 0,
      created_at: new Date().toISOString()
    };
    db.jobs.push(job);
    saveDb(db);
    return this.getJobById(id);
  },
  async updateJob(id, fields) {
    const db = loadDb();
    const job = db.jobs.find((j) => j.id === Number(id));
    if (!job) return null;
    for (const key of ['title', 'description', 'location', 'latitude', 'longitude', 'daily_salary', 'working_hours', 'vacancies', 'status', 'required_skills']) {
      if (fields[key] !== undefined) job[key] = fields[key];
    }
    saveDb(db);
    return this.getJobById(id);
  },
  async deleteJob(id) {
    const db = loadDb();
    db.jobs = db.jobs.filter((j) => j.id !== Number(id));
    db.applications = db.applications.filter((a) => a.job_id !== Number(id));
    saveDb(db);
  },
  async listJobsByEmployer(employerId) {
    const db = loadDb();
    return db.jobs
      .filter((j) => j.employer_id === Number(employerId) && j.status !== 'removed')
      .map((j) => ({
        ...j,
        application_count: db.applications.filter((a) => a.job_id === j.id && a.status !== 'withdrawn').length
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  async applyForJob(jobId, workerId, coverNote) {
    const db = loadDb();
    const existing = db.applications.find(
      (a) => a.job_id === Number(jobId) && a.worker_id === Number(workerId)
    );
    if (existing) {
      if (existing.status === 'withdrawn') {
        existing.status = 'pending';
        existing.cover_note = coverNote || null;
        saveDb(db);
        return this.getApplicationById(existing.id);
      }
      const err = new Error('You have already applied for this job.');
      err.statusCode = 409;
      throw err;
    }
    const id = ++db.counters.applications;
    db.applications.push({
      id,
      job_id: Number(jobId),
      worker_id: Number(workerId),
      cover_note: coverNote || null,
      status: 'pending',
      applied_at: new Date().toISOString()
    });
    saveDb(db);
    return this.getApplicationById(id);
  },
  async getApplicationById(id) {
    const db = loadDb();
    const a = db.applications.find((item) => item.id === Number(id));
    if (!a) return null;
    const j = db.jobs.find((job) => job.id === a.job_id) || {};
    const emp = db.users.find((u) => u.id === j.employer_id) || {};
    const ep = db.employer_profiles.find((p) => p.user_id === j.employer_id) || {};
    const wrk = db.users.find((u) => u.id === a.worker_id) || {};
    const wp = db.worker_profiles.find((p) => p.user_id === a.worker_id) || {};
    return {
      ...a,
      job_title: j.title,
      job_location: j.location,
      daily_salary: j.daily_salary,
      employer_id: j.employer_id,
      working_hours: j.working_hours,
      job_status: j.status,
      employer_name: emp.name,
      employer_phone: emp.phone,
      business_name: ep.business_name,
      worker_name: wrk.name,
      worker_phone: wrk.phone,
      worker_location: wrk.location,
      worker_skills: wp.skills || [],
      expected_daily_wage: wp.expected_daily_wage,
      experience_years: wp.experience_years,
      avg_rating: wp.avg_rating || 0,
      total_reviews: wp.total_reviews || 0
    };
  },
  async getApplicationsByWorker(workerId) {
    const db = loadDb();
    return db.applications
      .filter((a) => a.worker_id === Number(workerId))
      .map((a) => {
        const j = db.jobs.find((job) => job.id === a.job_id) || {};
        const emp = db.users.find((u) => u.id === j.employer_id) || {};
        const ep = db.employer_profiles.find((p) => p.user_id === j.employer_id) || {};
        return {
          ...a,
          job_title: j.title,
          job_location: j.location,
          daily_salary: j.daily_salary,
          working_hours: j.working_hours,
          required_skills: j.required_skills || [],
          job_status: j.status,
          employer_id: j.employer_id,
          employer_name: emp.name,
          employer_phone: emp.phone,
          business_name: ep.business_name
        };
      })
      .sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at));
  },
  async getApplicationsByEmployer(employerId) {
    const db = loadDb();
    const empJobIds = new Set(db.jobs.filter((j) => j.employer_id === Number(employerId)).map((j) => j.id));
    return db.applications
      .filter((a) => empJobIds.has(a.job_id) && a.status !== 'withdrawn')
      .map((a) => {
        const j = db.jobs.find((job) => job.id === a.job_id) || {};
        const wrk = db.users.find((u) => u.id === a.worker_id) || {};
        const wp = db.worker_profiles.find((p) => p.user_id === a.worker_id) || {};
        return {
          ...a,
          job_title: j.title,
          job_location: j.location,
          daily_salary: j.daily_salary,
          worker_name: wrk.name,
          worker_phone: wrk.phone,
          worker_location: wrk.location,
          worker_age: wp.age,
          worker_skills: wp.skills || [],
          expected_daily_wage: wp.expected_daily_wage,
          experience_years: wp.experience_years,
          avg_rating: wp.avg_rating || 0,
          total_reviews: wp.total_reviews || 0,
          availability_status: wp.availability_status || 'available'
        };
      })
      .sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at));
  },
  async updateApplicationStatus(id, status) {
    const db = loadDb();
    const app = db.applications.find((a) => a.id === Number(id));
    if (!app) return null;
    app.status = status;
    saveDb(db);
    return this.getApplicationById(id);
  },
  async addReview({ worker_id, employer_id, job_id, rating, comment }) {
    const db = loadDb();
    const id = ++db.counters.reviews;
    const review = {
      id,
      worker_id: Number(worker_id),
      employer_id: Number(employer_id),
      job_id: job_id ? Number(job_id) : null,
      rating: Number(rating),
      comment: comment || null,
      created_at: new Date().toISOString()
    };
    db.reviews.push(review);
    const workerReviews = db.reviews.filter((r) => r.worker_id === Number(worker_id));
    const wp = db.worker_profiles.find((p) => p.user_id === Number(worker_id));
    if (wp) {
      wp.total_reviews = workerReviews.length;
      wp.avg_rating = Number(
        (workerReviews.reduce((acc, r) => acc + r.rating, 0) / workerReviews.length).toFixed(2)
      );
    }
    saveDb(db);
    return review;
  },
  async getReviewsForWorker(workerId) {
    const db = loadDb();
    return db.reviews
      .filter((r) => r.worker_id === Number(workerId))
      .map((r) => {
        const emp = db.users.find((u) => u.id === r.employer_id) || {};
        const ep = db.employer_profiles.find((p) => p.user_id === r.employer_id) || {};
        const job = db.jobs.find((j) => j.id === r.job_id) || {};
        return {
          ...r,
          employer_name: emp.name,
          business_name: ep.business_name,
          job_title: job.title
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  async createNotification({ user_id, title, message, type = 'system', related_job_id = null }) {
    const db = loadDb();
    const id = ++db.counters.notifications;
    const notif = {
      id,
      user_id: Number(user_id),
      title,
      message,
      type,
      related_job_id,
      is_read: 0,
      created_at: new Date().toISOString()
    };
    db.notifications.push(notif);
    saveDb(db);
    return notif;
  },
  async getNotificationsForUser(userId) {
    const db = loadDb();
    return db.notifications
      .filter((n) => n.user_id === Number(userId))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 30);
  },
  async markNotificationRead(id, userId) {
    const db = loadDb();
    const n = db.notifications.find((item) => item.id === Number(id) && item.user_id === Number(userId));
    if (n) {
      n.is_read = 1;
      saveDb(db);
    }
  },
  async markAllNotificationsRead(userId) {
    const db = loadDb();
    db.notifications.forEach((n) => {
      if (n.user_id === Number(userId)) n.is_read = 1;
    });
    saveDb(db);
  },
  async createMessage({ sender_id, receiver_id, job_id = null, content }) {
    const db = loadDb();
    const id = ++db.counters.messages;
    const msg = {
      id,
      sender_id: Number(sender_id),
      receiver_id: Number(receiver_id),
      job_id: job_id ? Number(job_id) : null,
      content,
      created_at: new Date().toISOString()
    };
    db.messages.push(msg);
    saveDb(db);
    const sender = db.users.find((u) => u.id === msg.sender_id) || {};
    const receiver = db.users.find((u) => u.id === msg.receiver_id) || {};
    return { ...msg, sender_name: sender.name, receiver_name: receiver.name };
  },
  async getConversationMessages(userId, peerId) {
    const db = loadDb();
    return db.messages
      .filter(
        (m) =>
          (m.sender_id === Number(userId) && m.receiver_id === Number(peerId)) ||
          (m.sender_id === Number(peerId) && m.receiver_id === Number(userId))
      )
      .map((m) => {
        const sender = db.users.find((u) => u.id === m.sender_id) || {};
        const receiver = db.users.find((u) => u.id === m.receiver_id) || {};
        return { ...m, sender_name: sender.name, receiver_name: receiver.name };
      })
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  },
  async createContactInquiry({ name, phone, email, subject, message }) {
    const db = loadDb();
    const id = ++db.counters.contact_inquiries;
    const item = { id, name, phone, email: email || null, subject, message, status: 'new', created_at: new Date().toISOString() };
    db.contact_inquiries.push(item);
    saveDb(db);
    return item;
  },
  async listContactInquiries() {
    const db = loadDb();
    return [...db.contact_inquiries].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  async resolveContactInquiry(id) {
    const db = loadDb();
    const item = db.contact_inquiries.find((c) => c.id === Number(id));
    if (item) {
      item.status = 'resolved';
      saveDb(db);
    }
  },
  async listAllUsers() {
    const db = loadDb();
    return db.users
      .map((u) => {
        const wp = db.worker_profiles.find((p) => p.user_id === u.id) || {};
        const ep = db.employer_profiles.find((p) => p.user_id === u.id) || {};
        return {
          ...stripPassword(u),
          skills: wp.skills || [],
          expected_daily_wage: wp.expected_daily_wage,
          avg_rating: wp.avg_rating,
          business_name: ep.business_name,
          employer_type: ep.employer_type
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  async toggleUserActive(id, isActive) {
    const db = loadDb();
    const u = db.users.find((item) => item.id === Number(id));
    if (u) {
      u.is_active = isActive ? 1 : 0;
      saveDb(db);
    }
    return stripPassword(u);
  },
  async deleteUser(id) {
    const db = loadDb();
    const uid = Number(id);
    db.users = db.users.filter((u) => u.id !== uid);
    db.worker_profiles = db.worker_profiles.filter((p) => p.user_id !== uid);
    db.employer_profiles = db.employer_profiles.filter((p) => p.user_id !== uid);
    db.jobs = db.jobs.filter((j) => j.employer_id !== uid);
    db.applications = db.applications.filter((a) => a.worker_id !== uid);
    saveDb(db);
  },
  async listAllJobsForAdmin() {
    const db = loadDb();
    return db.jobs
      .map((j) => {
        const emp = db.users.find((u) => u.id === j.employer_id) || {};
        return {
          ...j,
          employer_name: emp.name,
          employer_phone: emp.phone,
          application_count: db.applications.filter((a) => a.job_id === j.id).length
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  async flagAndRemoveFakeJob(id) {
    const db = loadDb();
    const job = db.jobs.find((j) => j.id === Number(id));
    if (job) {
      job.is_flagged_fake = 1;
      job.status = 'removed';
      saveDb(db);
    }
    return this.getJobById(id);
  },
  async getPlatformStats() {
    const db = loadDb();
    const skillBreakdown = {};
    for (const j of db.jobs.filter((job) => job.is_flagged_fake === 0)) {
      for (const s of j.required_skills || []) {
        skillBreakdown[s] = (skillBreakdown[s] || 0) + 1;
      }
    }
    return {
      total_workers: db.users.filter((u) => u.role === 'worker').length,
      total_employers: db.users.filter((u) => u.role === 'employer').length,
      suspended_users: db.users.filter((u) => u.is_active === 0).length,
      total_jobs: db.jobs.length,
      active_jobs: db.jobs.filter((j) => j.status === 'open' && j.is_flagged_fake === 0).length,
      fake_jobs_removed: db.jobs.filter((j) => j.is_flagged_fake === 1).length,
      total_applications: db.applications.length,
      accepted_applications: db.applications.filter((a) => a.status === 'accepted').length,
      pending_applications: db.applications.filter((a) => a.status === 'pending').length,
      skill_breakdown: skillBreakdown
    };
  }
};

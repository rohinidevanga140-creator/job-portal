const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function initDatabase() {
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'local_job_portal';

  console.log(`Connecting to MySQL at ${host}:${port} as ${user}...`);
  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true
  });

  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    let schemaSql = fs.readFileSync(schemaPath, 'utf8');
    schemaSql = schemaSql.replace(/local_job_portal/g, dbName);

    await connection.query(schemaSql);
    console.log(`Schema created/verified for database "${dbName}".`);

    // Check if users already exist
    const [existing] = await connection.query(`SELECT COUNT(*) AS count FROM \`${dbName}\`.users`);
    if (existing[0].count > 0) {
      console.log('Database already contains data. Skipping seed.');
      return;
    }

    const hash = (plain) => bcrypt.hashSync(plain, 10);

    // Seed Admin, Employers, Workers
    const usersToInsert = [
      ['Portal Admin', '9000000000', 'admin@localjobportal.in', hash('Admin@123'), 'admin', 'Bengaluru', 'en'],
      ['Ramesh Gowda', '9845011111', 'ramesh@gowdabuilders.in', hash('Demo@123'), 'employer', 'Jayanagar, Bengaluru', 'kn'],
      ['Lakshmi Devi', '9845022222', 'lakshmi.homes@gmail.com', hash('Demo@123'), 'employer', 'Indiranagar, Bengaluru', 'en'],
      ['Suresh Shetty', '9845033333', 'suresh.estates@gmail.com', hash('Demo@123'), 'employer', 'Vijayanagar, Mysuru', 'kn'],
      ['Manjunath K', '9900111111', 'manju.worker@gmail.com', hash('Demo@123'), 'worker', 'Jayanagar, Bengaluru', 'kn'],
      ['Ravi Kumar', '9900222222', 'ravi.painter@gmail.com', hash('Demo@123'), 'worker', 'BTM Layout, Bengaluru', 'en'],
      ['Shanthamma M', '9900333333', null, hash('Demo@123'), 'worker', 'Indiranagar, Bengaluru', 'kn'],
      ['Prakash Naik', '9900444444', 'prakash.elec@gmail.com', hash('Demo@123'), 'worker', 'Vijayanagar, Mysuru', 'en'],
      ['Basavaraj Patil', '9900555555', null, hash('Demo@123'), 'worker', 'Koramangala, Bengaluru', 'kn'],
      ['Mahesh Poojary', '9900666666', null, hash('Demo@123'), 'worker', 'Hampankatta, Mangaluru', 'kn'],
      ['Kavitha R', '9900777777', null, hash('Demo@123'), 'worker', 'JP Nagar, Bengaluru', 'kn'],
      ['Santhosh Kumar', '9900888888', null, hash('Demo@123'), 'worker', 'Whitefield, Bengaluru', 'en'],
      ['Ningappa H', '9900999999', null, hash('Demo@123'), 'worker', 'Vidyanagar, Hubballi', 'kn'],
      ['Imran Pasha', '9901000000', null, hash('Demo@123'), 'worker', 'Hebbal, Mysuru', 'en']
    ];

    for (const u of usersToInsert) {
      await connection.query(
        `INSERT INTO \`${dbName}\`.users (name, phone, email, password_hash, role, location, preferred_language) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        u
      );
    }

    // Fetch inserted IDs by phone
    const [userRows] = await connection.query(`SELECT id, phone FROM \`${dbName}\`.users`);
    const idByPhone = Object.fromEntries(userRows.map((r) => [r.phone, r.id]));

    // Employer Profiles
    await connection.query(
      `INSERT INTO \`${dbName}\`.employer_profiles (user_id, business_name, employer_type, description, is_verified, latitude, longitude) VALUES
      (?, 'Gowda Constructions', 'contractor', 'Residential building & renovation contractor in South Bengaluru.', 1, 12.9250, 77.5938),
      (?, 'Lakshmi Residence & PG', 'individual', 'Independent house and ladies PG maintenance.', 1, 12.9784, 77.6408),
      (?, 'Shetty Farm & Estates', 'company', 'Garden maintenance, plumbing and farmhouse upkeep in Mysuru.', 1, 12.3264, 76.6152)`,
      [idByPhone['9845011111'], idByPhone['9845022222'], idByPhone['9845033333']]
    );

    // Worker Profiles
    await connection.query(
      `INSERT INTO \`${dbName}\`.worker_profiles (user_id, age, skills, expected_daily_wage, experience_years, availability_status, bio, latitude, longitude, avg_rating, total_reviews) VALUES
      (?, 32, ?, 800, 7, 'available', 'Experienced mason, concrete work, and house construction helper.', 12.9308, 77.5838, 4.80, 2),
      (?, 28, ?, 750, 5, 'available', 'Interior and exterior wall painting, putty, and waterproofing.', 12.9166, 77.6101, 4.50, 1),
      (?, 36, ?, 550, 6, 'available', 'House cleaning, deep cleaning, and home-style South Indian cooking.', 12.9719, 77.6412, 5.00, 1),
      (?, 30, ?, 850, 6, 'available', 'Certified electrician & residential plumbing repairs.', 12.3300, 76.6200, 4.60, 1),
      (?, 34, ?, 900, 8, 'available', 'Valid LMV & commercial goods van driver familiar with Bengaluru routes.', 12.9352, 77.6245, 4.80, 1),
      (?, 38, ?, 650, 9, 'available', 'Lawn maintenance, tree trimming, nursery care, and compound cleaning.', 12.8698, 74.8430, 4.70, 1),
      (?, 33, ?, 600, 5, 'available', 'Experienced home & PG cook for North and South Indian vegetarian meals.', 12.9063, 77.5857, 4.90, 0),
      (?, 27, ?, 850, 4, 'available', 'Bathroom pipe fitting, motor installation, and tile/masonry repairs.', 12.9698, 77.7500, 4.50, 0),
      (?, 40, ?, 700, 11, 'available', 'Site helper, stone work, compound wall construction, and farm upkeep.', 15.3647, 75.1240, 4.60, 0),
      (?, 29, ?, 900, 5, 'available', 'House wiring, inverter/UPS setup, and local delivery driving.', 12.3536, 76.6122, 4.70, 0)`,
      [
        idByPhone['9900111111'], JSON.stringify(['construction', 'painting']),
        idByPhone['9900222222'], JSON.stringify(['painting', 'cleaning']),
        idByPhone['9900333333'], JSON.stringify(['cleaning', 'cooking']),
        idByPhone['9900444444'], JSON.stringify(['electrical', 'plumbing']),
        idByPhone['9900555555'], JSON.stringify(['driving']),
        idByPhone['9900666666'], JSON.stringify(['gardening', 'cleaning']),
        idByPhone['9900777777'], JSON.stringify(['cooking', 'cleaning']),
        idByPhone['9900888888'], JSON.stringify(['plumbing', 'construction']),
        idByPhone['9900999999'], JSON.stringify(['construction', 'gardening']),
        idByPhone['9901000000'], JSON.stringify(['electrical', 'driving'])
      ]
    );

    // Jobs
    const jobsToInsert = [
      [idByPhone['9845011111'], 'House Masonry & Plastering Helper', 'Need 3 construction helpers for 10 days of wall plastering and concrete mixing at Jayanagar 4th Block. Lunch tea provided.', 'Jayanagar, Bengaluru', 12.9250, 77.5938, 850, '8:30 AM - 5:30 PM', JSON.stringify(['construction']), 3, 'open'],
      [idByPhone['9845011111'], '2BHK Apartment Interior Painting', 'Looking for skilled painters for 2BHK flat repainting. Paint & rollers provided on site.', 'JP Nagar, Bengaluru', 12.9063, 77.5857, 800, '9:00 AM - 6:00 PM', JSON.stringify(['painting']), 2, 'open'],
      [idByPhone['9845022222'], 'PG Kitchen Cook (Morning & Evening)', 'Need experienced cook for 20-member PG in Indiranagar. Simple Kannada/South Indian meals.', 'Indiranagar, Bengaluru', 12.9784, 77.6408, 700, '7:00 AM - 1:00 PM', JSON.stringify(['cooking', 'cleaning']), 1, 'open'],
      [idByPhone['9845022222'], 'Bathroom Plumbing & Tap Replacement', 'Urgent leakage repair and 4 tap replacements in Indiranagar 12th Main.', 'Indiranagar, Bengaluru', 12.9716, 77.6412, 900, '10:00 AM - 4:00 PM', JSON.stringify(['plumbing']), 1, 'open'],
      [idByPhone['9845033333'], 'Garden Maintenance & Lawn Trimming', 'Weekly garden cleaning, hedge trimming, and watering setup in Vijayanagar Mysuru.', 'Vijayanagar, Mysuru', 12.3264, 76.6152, 650, '8:00 AM - 4:00 PM', JSON.stringify(['gardening', 'cleaning']), 2, 'open'],
      [idByPhone['9845033333'], 'Farmhouse Electrical Wiring Check', 'Check main switchboard, install 6 LED floodlights and motor starter.', 'Hebbal, Mysuru', 12.3536, 76.6122, 950, '9:00 AM - 5:00 PM', JSON.stringify(['electrical']), 1, 'open'],
      [idByPhone['9845011111'], 'Light Commercial Van Driver (Local)', 'Transport construction hardware within Bengaluru city limits. Valid LMV license required.', 'Koramangala, Bengaluru', 12.9352, 77.6245, 900, '8:00 AM - 6:00 PM', JSON.stringify(['driving']), 1, 'open']
    ];

    for (const j of jobsToInsert) {
      await connection.query(
        `INSERT INTO \`${dbName}\`.jobs (employer_id, title, description, location, latitude, longitude, daily_salary, working_hours, required_skills, vacancies, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        j
      );
    }

    const [jobRows] = await connection.query(`SELECT id, title FROM \`${dbName}\`.jobs`);

    // Applications
    await connection.query(
      `INSERT INTO \`${dbName}\`.applications (job_id, worker_id, cover_note, status) VALUES
      (?, ?, 'I have 7 years of masonry experience in Jayanagar area and can join tomorrow.', 'accepted'),
      (?, ?, 'Experienced in Asian Paints interior putty and roller work.', 'pending'),
      (?, ?, 'I live near Indiranagar and cook South Indian breakfast and lunch.', 'accepted'),
      (?, ?, 'Can fix all switchboards and motor starters cleanly.', 'pending')`,
      [
        jobRows[0].id, idByPhone['9900111111'],
        jobRows[1].id, idByPhone['9900222222'],
        jobRows[2].id, idByPhone['9900333333'],
        jobRows[5].id, idByPhone['9900444444']
      ]
    );

    // Reviews
    await connection.query(
      `INSERT INTO \`${dbName}\`.reviews (worker_id, employer_id, job_id, rating, comment) VALUES
      (?, ?, ?, 5, 'Very punctual and hardworking mason. Completed plastering on time.'),
      (?, ?, ?, 5, 'Clean and hygienic cooking. Very reliable.'),
      (?, ?, ?, 4, 'Good wall finish and neat cleanup afterwards.')`,
      [
        idByPhone['9900111111'], idByPhone['9845011111'], jobRows[0].id,
        idByPhone['9900333333'], idByPhone['9845022222'], jobRows[2].id,
        idByPhone['9900222222'], idByPhone['9845011111'], jobRows[1].id
      ]
    );

    // Notifications
    await connection.query(
      `INSERT INTO \`${dbName}\`.notifications (user_id, title, message, type, related_job_id) VALUES
      (?, 'Application Accepted!', 'Gowda Constructions accepted your application for House Masonry & Plastering Helper.', 'application_update', ?),
      (?, 'New Matching Job Nearby', '2BHK Apartment Interior Painting in JP Nagar matches your painting skill (₹800/day).', 'job_match', ?),
      (?, 'New Worker Application', 'Ravi Kumar applied for 2BHK Apartment Interior Painting.', 'application_update', ?)`,
      [
        idByPhone['9900111111'], jobRows[0].id,
        idByPhone['9900222222'], jobRows[1].id,
        idByPhone['9845011111'], jobRows[1].id
      ]
    );

    console.log('Seed data inserted successfully!');
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});

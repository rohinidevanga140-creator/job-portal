# Local Job & Skill Matching Portal for Daily-Wage Workers

A full-stack, mobile-friendly web application connecting unskilled and semi-skilled daily-wage workers directly with local employers—eliminating middlemen and commission agents.

Built with **HTML5, CSS3, JavaScript, Bootstrap 5** on the frontend and **Node.js, Express, JWT Auth, and MySQL** on the backend.

---

## Key Features

- **3 Role-Based Accounts**:
  - **Worker**: Register/login, build profile (skills, age, location, expected daily wage, availability), search nearby jobs, apply in 1 click, track application status, receive job-match notifications, and contact employers via WhatsApp, Call, or in-portal chat.
  - **Employer**: Register/login, post job vacancies (title, salary, working hours, location, required skills, vacancies), toggle job availability (`Open` / `Filled` / `Closed`), accept/reject applications, contact workers, and rate/review workers.
  - **Admin**: View platform statistics & skill demand breakdown, manage/suspend/delete worker & employer accounts, monitor jobs, flag/remove fake job advertisements, and resolve contact inquiries.
- **Bilingual Support**: Instant **English** and **Kannada (ಕನ್ನಡ)** language switching across the portal.
- **Google Maps Integration**: Interactive nearby jobs map + 1-click Google Maps directions + HTML5 GPS "Find Jobs Near Me".
- **WhatsApp & Direct Call**: 1-tap WhatsApp pre-filled chat and `tel:` call buttons.
- **Notifications & Reviews**: Real database-backed job alerts and 5-star worker rating system.

---

## Folder Structure

```text
local-job-portal/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── database/
│   ├── schema.sql                # MySQL tables (9 normalized tables)
│   └── initDb.js                 # Creates DB, tables, and realistic sample data
├── server/
│   ├── server.js                 # Express server entry point
│   ├── config/
│   │   └── db.js                 # Selects MySQL or local JSON mode
│   ├── middleware/
│   │   └── auth.js               # JWT authentication & role authorization
│   ├── repositories/
│   │   ├── mysqlRepo.js          # Parameterized MySQL queries
│   │   └── localRepo.js          # Zero-setup local JSON store (optional mode)
│   ├── routes/                   # REST API route handlers
│   └── utils/
│       └── validators.js
└── public/                       # 12 Responsive Bootstrap 5 Web Pages
    ├── index.html                # 1. Home Page
    ├── about.html                # 2. About Us
    ├── worker-register.html      # 3. Worker Registration
    ├── employer-register.html    # 4. Employer Registration
    ├── login.html                # 5. Login Page
    ├── worker-dashboard.html     # 6. Worker Dashboard
    ├── employer-dashboard.html   # 7. Employer Dashboard
    ├── jobs.html                 # 8. Available Jobs
    ├── post-job.html             # 9. Post a Job
    ├── my-applications.html      # 10. My Applications
    ├── contact.html              # 11. Contact Us
    ├── admin-dashboard.html      # 12. Admin Dashboard
    ├── css/styles.css
    └── js/                       # Frontend page scripts & i18n
```

---

## How to Run the Project in VS Code

### Prerequisites
1. Install **Node.js (LTS v18 or higher)**: https://nodejs.org/
2. Install **VS Code**: https://code.visualstudio.com/
3. Install **MySQL Community Server** (or XAMPP/MySQL Workbench): https://dev.mysql.com/downloads/

### Step-by-Step Setup in VS Code
1. **Open the Project Folder in VS Code**:
   - File → Open Folder → select `local-job-portal`.
2. **Open Integrated Terminal** (`Ctrl + ~`).
3. **Install Dependencies**:
   ```bash
   npm install
   ```
4. **Create `.env` File**:
   - Copy `.env.example` and rename it to `.env`:
     ```bash
     copy .env.example .env
     ```
   - Update `DB_USER` and `DB_PASSWORD` with your MySQL credentials:
     ```env
     PORT=5000
     JWT_SECRET=my_super_secret_key_2026
     DB_MODE=mysql
     DB_HOST=localhost
     DB_PORT=3306
     DB_USER=root
     DB_PASSWORD=your_mysql_password
     DB_NAME=local_job_portal
     ```
   > **Quick Classroom / Zero-MySQL Option**: If you don't have MySQL installed yet and want to demo immediately, set `DB_MODE=local` in `.env` and skip Step 5!
5. **Initialize the MySQL Database & Seed Sample Data**:
   ```bash
   npm run db:init
   ```
   This automatically executes `database/schema.sql` and inserts sample workers, employers, admin, jobs, applications, reviews, and notifications.
6. **Start the Server**:
   ```bash
   npm start
   ```
   (Or `npm run dev` for auto-restart during development.)
7. **Open in Browser**:
   Visit: `http://localhost:5000`

---

## Demo Login Credentials (Pre-Seeded)

| Role | Phone Number | Password |
| :--- | :--- | :--- |
| **Worker** | `9900111111` | `Demo@123` |
| **Employer** | `9845011111` | `Demo@123` |
| **Admin** | `9000000000` | `Admin@123` |

*(You can also register brand-new Worker and Employer accounts from the UI.)*

---

## Optional: Full Google Maps JavaScript SDK Key
The portal works out of the box with embedded Google Maps & direction links. To enable custom interactive map pins using the Google Maps JavaScript API:
1. Get an API key from [Google Cloud Console](https://console.cloud.google.com/) with **Maps JavaScript API** enabled.
2. Add it to `.env`:
   ```env
   GOOGLE_MAPS_API_KEY=your_api_key_here
   ```

---

## How to Deploy the Website Online (Free / Student Tier)

### Option A: Deploy Full Stack on Render + Cloud MySQL (Recommended)
1. **Push your code to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Local Job Portal"
   git branch -M main
   git remote add origin https://github.com/<your-username>/local-job-portal.git
   git push -u origin main
   ```
   *(Make sure `.env` and `node_modules/` are NOT committed—they are already in `.gitignore`.)*

2. **Create a Free Cloud MySQL Database**:
   - Sign up on **Aiven for MySQL** (free tier), **TiDB Cloud**, or **Railway**.
   - Copy the **Host**, **Port**, **Username**, **Password**, and **Database Name**.

3. **Deploy Backend + Frontend on Render (https://render.com)**:
   - Click **New +** → **Web Service** → connect your GitHub repository.
   - Set:
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
   - Add **Environment Variables** in Render Dashboard:
     - `PORT` = `5000`
     - `JWT_SECRET` = `<a-long-random-string>`
     - `DB_MODE` = `mysql`
     - `DB_HOST` = `<your-cloud-mysql-host>`
     - `DB_PORT` = `<your-cloud-mysql-port>`
     - `DB_USER` = `<your-cloud-mysql-user>`
     - `DB_PASSWORD` = `<your-cloud-mysql-password>`
     - `DB_NAME` = `<your-cloud-mysql-db>`
   - Deploy the service!

4. **Initialize Cloud Database Once**:
   - Either run `npm run db:init` once from your local VS Code terminal temporarily pointing `.env` to the cloud MySQL credentials, OR import `database/schema.sql` using MySQL Workbench connected to your cloud database.

5. **Open Your Live URL**:
   - Render will provide a public HTTPS link such as `https://local-job-portal.onrender.com` that works on mobile phones, tablets, and desktops!

---

## Main REST API Endpoints

- `POST /api/auth/register/worker` — Worker registration
- `POST /api/auth/register/employer` — Employer registration
- `POST /api/auth/login` — User login (returns JWT)
- `GET /api/jobs` — Search & filter jobs (`q`, `location`, `skill`, `minWage`, `sort`, `lat`, `lng`)
- `POST /api/jobs` — Post a new job (Employer)
- `PATCH /api/jobs/:id` — Update job details/status (Employer)
- `POST /api/applications` — Apply for a job (Worker)
- `GET /api/applications/my` — View worker's applications (Worker)
- `PATCH /api/applications/:id/status` — Accept/Reject application (Employer)
- `POST /api/reviews` — Rate & review a worker (Employer)
- `GET /api/notifications` — Get user notifications
- `GET /api/messages/:peerId` & `POST /api/messages` — Employer–Worker messaging
- `POST /api/contact` — Submit Contact Us inquiry
- `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/jobs/:id/remove-fake` — Admin management

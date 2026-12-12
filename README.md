# TalentFlow — Job Board & Applicant Tracking System (ATS)

A full-stack Job Board & Applicant Tracking System built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** (Light & Dark mode), **Prisma ORM**, and **MySQL** (configured for local Laravel Herd MySQL).

## Features

- **Public Job Board (`/`)**: Search by keyword or location, filter by work mode (`REMOTE`, `HYBRID`, `ONSITE`), job type (`FULL_TIME`, `PART_TIME`, `CONTRACT`, `INTERNSHIP`), and minimum salary, with pagination.
- **Job Details & Application (`/jobs/[id]`)**: Full role overview, requirements, salary range, and an interactive **Apply Now** drawer supporting both local PDF/DOCX resume upload (`public/uploads/resumes/`) and external resume URLs, with duplicate-application protection.
- **JWT Cookie Auth & RBAC (`/login`, `/register`, `/api/auth/*`)**: `bcryptjs` password hashing, signed `httpOnly` access + refresh JWT cookies (`jose`), one-click Demo Credentials, and role-based access control (`CANDIDATE`, `EMPLOYER`, `ADMIN`).
- **Candidate Dashboard (`/dashboard/candidate`)**: Profile & default resume URL editor plus an **Applications Tracker** showing stage badges and timestamps.
- **Employer ATS Dashboard (`/dashboard/employer`)**: Job management table (create, edit, open/close, delete) and an **ATS Candidate Pipeline** grouped by stage (`APPLIED`, `REVIEWING`, `SHORTLISTED`, `INTERVIEW`, `REJECTED`, `HIRED`) with quick stage updates, resume preview/download, and private recruiter notes.

## Local Setup (Laravel Herd MySQL)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create the MySQL database** in Herd (via TablePlus, Sequel Ace, or MySQL CLI):
   ```sql
   CREATE DATABASE IF NOT EXISTS job_board_ats CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Verify `DATABASE_URL` matches your local Herd MySQL instance (default: `mysql://root:@127.0.0.1:3306/job_board_ats`).

4. **Push schema / run migrations and seed demo data**:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts (Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Candidate** | `candidate@demo.com` | `Password123!` |
| **Employer** | `employer@demo.com` | `Password123!` |
| **Admin** | `admin@demo.com` | `Password123!` |

You can also use the one-click **Fill Demo Credentials** buttons on `/login`.

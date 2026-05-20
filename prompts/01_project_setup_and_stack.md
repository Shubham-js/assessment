You are an expert full-stack engineer. We need to build a secure, dockerized, production-ready full-stack application for a "Candidate Tracking System (ATS)" to satisfy a technical assessment.

Please plan and execute the development of this application following the specifications below.

---

### 1. APPLICATION DOMAIN & ROLES

- **Domain:** Candidate Tracking System (ATS)
- **Role 1 (HR):** Can view all job listings, create/edit job listings, view all applications, change application statuses (e.g., Applied, Interviewing, Accepted, Rejected), and view candidate resumes/details.
- **Role 2 (Candidate):** Can view open job listings, apply for jobs, upload a resume link or text, and view the status of their own applications.

---

### 2. TECH STACK

- **Frontend:** React (Vite) with TypeScript, Tailwind CSS, and Axios.
- **Backend:** Node.js with Express, TypeScript, and Prisma ORM.
- **Database:** PostgreSQL.
- **Authentication:** JWT (JSON Web Tokens) with role-based access control (RBAC). Passwords must be hashed using bcrypt.

---

### 3. PROJECT DIRECTORY STRUCTURE

We will organize the project as follows:

````text
/ats-app
  ├── /frontend
  │     ├── Dockerfile
  │     ├── src/
  │     └── package.json
  ├── /backend
  │     ├── Dockerfile
  │     ├── src/
  │     ├── prisma/ (database schema & migrations)
  │     └── package.json
  ├── docker-compose.yml
  ├── .env.example
  └── README.md


You are an expert full-stack engineer. We need to build a secure, dockerized, production-ready full-stack application for a "Candidate Tracking System (ATS)" to satisfy a technical assessment.

Please plan and execute the development of this application following the specifications below.

---

### 1. APPLICATION DOMAIN & ROLES
- **Domain:** Candidate Tracking System (ATS)
- **Role 1 (HR):** Can view all job listings, create/edit job listings, view all applications, change application statuses (e.g., Applied, Interviewing, Accepted, Rejected), and view candidate resumes/details.
- **Role 2 (Candidate):** Can view open job listings, apply for jobs, upload a resume link or text, and view the status of their own applications.

---

### 2. TECH STACK
- **Frontend:** React (Vite) with TypeScript, Tailwind CSS, and Axios.
- **Backend:** Node.js with Express, TypeScript, and Prisma ORM.
- **Database:** PostgreSQL.
- **Authentication:** JWT (JSON Web Tokens) with role-based access control (RBAC). Passwords must be hashed using bcrypt.

---

### 3. PROJECT DIRECTORY STRUCTURE
We will organize the project as follows:
```text
/ats-app
  ├── /frontend
  │     ├── Dockerfile
  │     ├── src/
  │     └── package.json
  ├── /backend
  │     ├── Dockerfile
  │     ├── src/
  │     ├── prisma/ (database schema & migrations)
  │     └── package.json
  ├── docker-compose.yml
  ├── .env.example
  └── README.md
4. DEVELOPMENT STEPS
Please implement the project in the following sequential order. Do not skip steps. Confirm completion of each step before moving to the next:
Step 1: Initialization & Environment Configuration
Initialize the root directory, /backend, and /frontend with basic package manifests.
Create a global .env.example file and configure Docker-compatible environment variables (e.g., DATABASE_URL, JWT_SECRET, PORT).
Step 2: Database Schema & Backend Setup (Express + Prisma + Postgres)
Set up Express with TypeScript.
Define the Prisma schema (prisma/schema.prisma) with the following models:
User (id, email, passwordHash, role [HR/CANDIDATE], createdAt)
Job (id, title, description, department, status [OPEN/CLOSED], createdAt)
Application (id, jobId, candidateId, resumeUrl/text, status [APPLIED/INTERVIEWING/ACCEPTED/REJECTED], createdAt)
Create a database seed script to populate default users (one HR, one Candidate) and a few sample jobs.
Step 3: Backend API Implementation (With Validation & Security)
Implement Middleware:
Authentication middleware to verify JWTs.
Authorization middleware to enforce role-based access control (RBAC).
Input validation middleware (using zod or a lightweight validator) for registration, login, job creation, and applications.
Implement Routes:
/api/auth/register & /api/auth/login
/api/jobs (GET - public/candidate, POST - HR only)
/api/applications (POST - Candidate apply, GET - HR views all, Candidate views own, PATCH - HR updates status)
Ensure proper, consistent error-handling middleware is used.
Step 4: Frontend Development (React + Tailwind + TypeScript)
Build a clean, responsive UI with Tailwind CSS.
Implement:
Auth Pages: Login and Register.
HR Dashboard: View/Create jobs, list applications, change application statuses via a simple dropdown.
Candidate Dashboard: View open jobs, apply to a job (form with description and resume link/text), view history of their applications with status tracking.
Protect routes on the frontend so candidates cannot access the HR view.
Step 5: Containerization (Docker & Compose)
Write a multi-stage Dockerfile for the frontend (using Nginx to serve the build) and the backend (Node environment).
Write a docker-compose.yml file orchestration:
db service (PostgreSQL image with persistent volume).
backend service (depends on db).
frontend service (depends on backend).
Ensure that running docker compose up --build sets up the database, runs migrations, seeds initial data, and starts both backend and frontend correctly.
Step 6: Testing
Write basic integration tests for the authentication and job application endpoints (e.g., using Jest and Supertest).
Verify that unauthorized roles are blocked from HR routes.
Step 7: Documentation
Generate a comprehensive README.md following the exact sections requested: Project Overview, Architecture Description, How to Run, Test Credentials (HR and Candidate), Feature Walkthrough, Tech Stack, and Known Limitations.
````

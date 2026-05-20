We need to enhance our existing Candidate Tracking System (ATS) with several new features and schema updates. Please implement the following changes step-by-step, ensuring both backend and frontend remain synchronized.

---

### 1. DATABASE SCHEMA UPDATES (Prisma)

Modify `prisma/schema.prisma` to incorporate the following:

- **Job Model:**
  - Add `postedById` (String/Int, references the HR `User` who created the job).
  - Add `organization` (String, representing the company name).
  - Update `department` to use an Enum: `ENGINEERING`, `PRODUCT`, `DESIGN`, `SALES`, `MARKETING`, `HR`, `OTHER`.
- **Application Model:**
  - Add candidate profile fields:
    - `fullName` (String)
    - `yearsOfExperience` (Float)
    - `location` (String)
    - `currentCtc` (String or Float)
    - `expectedCtc` (String or Float)
    - `noticePeriod` (String, e.g., "30 days" or "Immediate")
  - Update resume fields to support both a link and a file:
    - `resumeUrl` (String, optional - for external links)
    - `resumeFilePath` (String, optional - for locally uploaded files)
- Update seed scripts to match these schema changes and run migrations.

---

### 2. BACKEND API UPDATES (Express)

- **File Upload Configuration:**
  - Install and configure `multer` to handle file uploads (resumes) in the `/api/applications` route.
  - Store uploaded files in an `uploads/` directory on the server. Ensure this directory is served statically so files can be downloaded/viewed by HR.
- **Job Creation Endpoints:**
  - Update the POST `/api/jobs` endpoint. Automatically set `postedById` to the authenticated HR user's ID from the JWT payload.
  - Enforce department validation against the new enum values.
- **Application Submission Endpoint:**
  - Update the POST `/api/applications` endpoint to accept multipart/form-data.
  - Parse and validate the new fields (`fullName`, `yearsOfExperience`, `location`, `currentCtc`, `expectedCtc`, `noticePeriod`).
  - Accept either an attached PDF/Word file OR an external resume link.
- **Job Retrieval Endpoint:**
  - Update GET `/api/jobs` to include the `postedBy` relationship (only returning public-safe user fields like name/email) so the frontend can display who posted the job.

---

### 3. FRONTEND UPDATES (React + Tailwind)

- **Common Features:**
  - **Job Details Modal/View:** Clicking on a job card (for both HR and Candidates) must open a modal or dedicated page showing full job details, including the company name, department, full description, and the name/email of the HR who posted it.
- **HR Dashboard:**
  - **Create Job Form:** Replace the free-text department input with a dropdown select menu containing: Engineering, Product, Design, Sales, Marketing, HR, and Other.
  - Include an input field for "Organization / Company".
  - **Applications Table:** In the candidate application details view, display all the new candidate information (experience, location, CTC, notice period) and provide clickable links to view/download the uploaded resume file or external link.
- **Candidate Dashboard:**
  - **Job Listings:** Display the company/organization name clearly on each job card.
  - **Filters:** Add a filter bar allowing candidates to filter listings by:
    - Company name (text search)
    - Experience requirements using a dropdown/radio:
      - Fresher (0-1 years)
      - Mid-level (2-5 years)
      - Senior / Other (5+ years)
  - **Application Form:** Update the application modal/form to ask for the candidate's Full Name, Years of Experience, Location, Current CTC, Expected CTC, Notice Period, and provide two mutually exclusive options for resume submission:
    - Upload file from device (accepts .pdf, .doc, .docx)
    - Provide a link to an online resume

---

### 4. DOCKER & ENVIRONMENT ALIGNMENT

- Ensure the `uploads/` directory on the backend is mounted as a persistent Docker volume in `docker-compose.yml` so uploaded resumes are not lost if the container restarts.
- Set limit parameters on file uploads (e.g., maximum 5MB) to prevent server abuse.

Please review the existing files, plan the file-by-file changes, and execute them incrementally. Test the application flow once completed to verify that file uploads, filters, and relationship queries function correctly.

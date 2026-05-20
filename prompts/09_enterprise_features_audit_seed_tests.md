Please implement the following enterprise-grade features, optimizations, and privacy controls for "HireIT." Ensure all implementations conform to strict TypeScript types, defensive backend validations, and highly polished, accessible UI components.

---

### 1. DATABASE SCHEMA & RELATIONSHIPS (Prisma)

Update `schema.prisma` with the following entities and relations:

- **Job Model:**
  - Add `workplaceType` (Enum: `REMOTE`, `HYBRID`, `OFFICE`).
  - Add `locations` (String[] - representing array of cities).
  - Add a relation to a new `JobAuditLog` model.
- **CandidateProfile Model:**
  - Add `preferredLocation` (String - single city).
  - Add `openToWorkLocations` (String[] - array of cities).
- **Application Model:**
  - Add `openToRelocate` (Boolean, optional - default false).
- **JobAuditLog Model (New):**
  - Fields: `id`, `jobId`, `editedById` (references User), `editedFields` (JSON or String containing diffs), `createdAt`.

---

### 2. SECURITY & DATA PRIVACY (Backend Serialization)

- **Email Masking Layer (Crucial):**
  - Implement a backend Data Transfer Object (DTO) or serialization layer for the `GET /api/jobs` and `GET /api/jobs/:id` endpoints [1].
  - **Rule:** If the authenticated requester is a **Candidate**, the endpoint must mask the HR creator's email _before_ dispatching the JSON payload (e.g., transforming `hr.manager@company.com` into its prefix `hr.manager` or a masked format).
  - If the requester is an **HR** user, the endpoint returns the email unmasked.
- **Navbar Username Handling:**
  - Ensure candidate payloads return their `fullName` so the frontend navbar can display the name instead of the email.
  - For HR payloads, return the prefix of the email before the `@` to display in the navbar.

---

### 3. ADVANCED BUSINESS LOGIC & AUDITING (Backend)

- **Job Edit Audit Trail:**
  - Create a protected `PUT /api/jobs/:id` endpoint.
  - **Authorization:** Only HR users belonging to the same `organization` as the Job creator can update the job.
  - **Audit Logging:** Whenever a Job is updated, create an entry in the `JobAuditLog` table containing the `jobId`, the editor's `userId`, a timestamp, and a structured description of the changes.
- **Closed Job Rules:**
  - If a job is in a `CLOSED` state:
    - Block any application submissions via backend validation (`400 Bad Request`).
    - The GET endpoint should not render the "Save Job" capability or active apply routes.

---

### 4. MULTI-PARAMETER SEARCH & FILTER ENHANCEMENTS

- **HR Candidate Search:**
  - Replace the text-based "Candidate Search" label with a clean, vector magnifying glass search icon.
  - Update the backend search query to scan candidates by Name, Email, Phone, **Location (`preferredLocation` or `openToWorkLocations`)**, and **Skills**.
- **Candidate Job Search & Open Jobs Filters:**
  - Add a **Location Filter** to the candidate job search interface.
  - Location options must be selected from a standardized list of Indian cities: `Bengaluru`, `Mumbai`, `Delhi NCR`, `Pune`, `Hyderabad`, `Chennai`, plus `Remote`.
  - The job search query must execute a multi-match search covering **Job Title (Designation), Company, Location, and Skills**.

---

### 5. FRONTEND UI & FORM REFINEMENTS (React + Tailwind)

- **Interactive Location Logic:**
  - **Job Creation Form (HR):** Add select dropdowns for Location Type (`Remote`, `Hybrid`, `In-office`) and Location(s).
  - **Candidate Profile:** Add a single select for `preferredLocation` and a multi-select chip-input for `openToWorkLocations`.
  - **Application Modal:**
    - If the job has only 1 physical location (not Remote) and it is different from the candidate's `preferredLocation`, display a mandatory-check checkbox: _"Are you open to relocate to [Location City]?"_
    - The submit button must remain disabled (`disabled`) until all mandatory inputs are filled and marked with red asterisks (`*`).
- **HR Audit Trail Portal:**
  - Within each Job's detail view in the HR dashboard, display an "Edit History" timeline showing the change log tracked in `JobAuditLog` (who edited it and what fields were changed).

---

### 6. DETERMINISTIC SEED ENGINE & TEST CREDENTIALS FILE

- **Realistic Seed Script:**
  - Update your database seed engine to automatically create:
    - At least 2 HR accounts from the same organization.
    - 10 distinct Job openings with varying statuses (`OPEN`/`CLOSED`), locations, and workplace types.
    - 10 distinct Candidate accounts with completely filled profiles (skills, CTC, preferred locations).
    - Automatically apply candidates to these jobs deterministically so that most open jobs have at least 5 applicants.
  - **Credential Export:** Configure the seed script to write a static JSON file `test-credentials.json` directly to the project root directory during initialization containing the email/password credentials of the seeded HR and Candidate accounts so the assessor can access them instantly.

---

### 7. TESTING & QUALITY ASSURANCE (Jest/Supertest)

- Implement robust unit or integration tests verifying:
  - **RBAC Boundaries:** HR from Org A cannot edit Org B's jobs.
  - **Audit Logging:** An update to a job successfully writes a record to `JobAuditLog`.
  - **Closed Jobs:** Applications to a closed job are rejected with a 400 error.
  - **Email Masking:** Candidate-role requests do not receive HR email strings over the wire.

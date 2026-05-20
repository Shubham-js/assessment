Please implement the following business logic rules, user profile capabilities, and branding updates for our platform, "HireIT". Proceed step-by-step and verify database and API synchronization at each stage.

---

### 1. BRANDING & NAMING ("HireIT")

- Rename the entire application and platform to **"HireIT"**.
- Update the UI headers, login pages, tab titles, navigation bars, and README to consistently use the name **"HireIT"**.

---

### 2. DATABASE SCHEMA UPDATES (Prisma)

Modify `prisma/schema.prisma` to incorporate the following:

- **User Model:**
  - Add an optional `organization` field (String). It must be mandatory for users registering with the `HR` role.
  - Add a one-to-one relationship to a new `CandidateProfile` model.
- **CandidateProfile Model (New):**
  - Fields: `id`, `userId` (unique), `fullName`, `phone` (String), `yearsOfExperience` (Float), `location`, `currentCtc` (String - in LPA), `expectedCtc` (String - in LPA), `noticePeriod` (String), `resumeUrl` (optional), `resumeFilePath` (optional).
- **Job Model:**
  - Add `minExperienceRequired` (Float/Int, representing the minimum years of experience required for the role).
  - Ensure `organization` matches the HR creator's organization.
- **Application Model:**
  - Add `phone` (String) to the application details so historical data is captured.

---

### 3. BACKEND API UPDATES (Express)

- **Auth & Registration (HR-specific):**
  - Update the `/api/auth/register` endpoint. If the registering user has the role `HR`, validate that `organization` is provided, non-empty, and save it to the database.
- **Job Posting (HR Restriction):**
  - Update the POST `/api/jobs` endpoint. Ensure the `organization` field of the new job is **automatically** set to the HR user’s registered organization fetched from their database record (do not trust organization names sent in the request body to prevent tampering).
  - Ensure `minExperienceRequired` is saved correctly.
- **Candidate Profile Management:**
  - Create `GET /api/candidate/profile` to fetch the current candidate’s profile.
  - Create `PUT /api/candidate/profile` to create or update the profile details.
- **Application Submission:**
  - Update the POST `/api/applications` endpoint to require a `phone` number field along with the candidate details.

---

### 4. FRONTEND UPDATES (React + Tailwind)

- **HR Register & Job Creation:**
  - **Register Page:** Add a mandatory "Organization / Company" input field when registering as an HR user.
  - **Job Creation Form:** Prefill the "Organization" field with the logged-in HR's company name. Set this input field to `disabled` (read-only) so HR can only post jobs for their own organization.
  - **Job Creation Form:** Add a numeric input field for "Minimum Experience Required (in Years)".
- **Candidate Profile Section:**
  - Create a dedicated **Profile** page/tab for Candidates where they can save their details (Full Name, Phone, Location, Years of Experience, Current CTC, Expected CTC, Notice Period, and upload/link their default resume).
- **Candidate Job Application Prefilling:**
  - When a candidate clicks "Apply" on a job, fetch their saved Profile details.
  - Prefill the application modal/form fields with this profile information.
  - Keep the form fields editable, allowing the candidate to modify their information or resume specifically for that application before submitting.
- **INR / LPA Formatting:**
  - Ensure all CTC inputs and displays across the application (Candidate Profile, Job Details, Application Form, HR view) are in Indian Rupees (INR) represented in **LPA (Lakhs Per Annum)** format.
  - Update placeholders to show "e.g., 6.5 LPA" or "e.g., 12.0 LPA". Do not use USD or dollar signs anywhere.
- **Job Filtering & Details:**
  - Display "Experience Required" (e.g., "3+ years") on the Job details modal and Job cards.
  - Update the Candidate's Job filtering logic to match job results based on the new `minExperienceRequired` field (Fresher: <= 1 year, Mid-level: 2-5 years, Senior: 5+ years).

---

### 5. VERIFICATION

- Verify that registering an HR user without an organization throws a proper validation error.
- Verify that a candidate can save their profile, and that their apply form is prefilled automatically with those details.
- Ensure the name **"HireIT"** is consistently rendered across the site.

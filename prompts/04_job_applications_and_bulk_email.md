Please implement two key features for our HireIT platform: 1) Grouping candidate applications by job on the HR dashboard, and 2) A simulated/dummy bulk email dispatch feature for HR to contact candidates matching a specific status.

Please execute these changes step-by-step:

---

### 1. APPLICATION AGGREGATION BY JOB (HR View)
- **Backend API:**
  - Create or update an endpoint (e.g., `GET /api/hr/jobs-with-applications`) that returns all jobs posted by the logged-in HR user's organization, with their nested list of active `applications` included.
- **Frontend UI:**
  - On the HR dashboard, replace the flat list of all applications with a "Job-Wise" view.
  - Group applications under their respective Job Posting (e.g., using an accordion, tabbed interface, or collapsible sections). Each section should display the Job Title, Department, and the total count of applicants.
  - Clicking on a job section must expand it to show the table of candidates who applied for that specific job, along with their details and current status.

---

### 2. DUMMY BULK EMAIL FEATURE
We want to allow HR to send a bulk email to all candidates of a specific status for a given job (e.g., emailing all "Interviewing" candidates about scheduling, or all "Rejected" candidates with a standard notice). Since we are not using a live SMTP server, we will simulate this behavior cleanly.

- **Database Update (Optional but recommended):**
  - Add an `EmailLog` model to `schema.prisma` to track simulated email dispatches:
    ```prisma
    model EmailLog {
      id          String   @id @default(uuid())
      jobId       String
      statusGroup String   // e.g., "INTERVIEWING", "REJECTED"
      subject     String
      body        String
      sentToCount Int
      createdAt   DateTime @default(now())
    }
    ```
- **Backend API:**
  - Create a POST `/api/hr/jobs/:jobId/bulk-email` endpoint (protected, HR only).
  - This endpoint should accept:
    - `status` (e.g., "ACCEPTED", "REJECTED", "INTERVIEWING")
    - `subject` (String)
    - `body` (String)
  - **Logic:**
    1. Fetch all applications associated with the `jobId` that match the specified `status`.
    2. Simulate sending the email by printing a clean, formatted debug block to the backend console log for each recipient (e.g., `console.log("[SIMULATED EMAIL] To: candidate@test.com | Subject: ...")`).
    3. Save a record of the transaction in the `EmailLog` database table.
    4. Return a JSON response confirming success, containing the count of simulated emails sent (e.g., `{ success: true, message: "Simulated emails successfully dispatched to 8 candidates." }`).

- **Frontend UI:**
  - In each expanded Job section on the HR dashboard, add a **"Send Bulk Email"** button.
  - Clicking this button opens a modal containing:
    - A dropdown to select target candidate status (e.g., All, Interviewing, Accepted, Rejected).
    - A text input for "Subject".
    - A textarea for the "Email Body" (allowing placeholder tokens like `{Candidate Name}` is a nice touch if feasible, but a simple standard text is sufficient).
  - Include a warning note in the modal: *"Note: This is a simulated system. Emails will be logged to the server console and the history log."*
  - Upon submission, trigger the API call and show a success notification displaying how many candidates received the mock email (e.g., *"Successfully simulated sending emails to 5 candidates"*).

---

### 3. VERIFICATION
- Test the accordion layout to verify applications are grouped correctly under their respective jobs.
- Trigger a bulk email on the frontend and verify that the backend console outputs the correct simulation logs and saves the transaction in the database.
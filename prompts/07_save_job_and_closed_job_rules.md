SAVE JOB FUNCTIONALTY & CLOSED JOB ENFORCEMENT
Please implement a "Save Job" feature for candidates and enforce strict business logic preventing applications to closed positions.
A. Save Job Feature (LinkedIn-style)
Database Schema Update:
Create a new join model SavedJob in schema.prisma to establish a many-to-many relationship between User (Candidate) and Job:
code
Prisma
model SavedJob {
  id        String   @id @default(uuid())
  userId    String
  jobId     String
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  job       Job      @relation(fields: [jobId], references: [id], onDelete: Cascade)

  @@unique([userId, jobId]) // Prevents saving the same job multiple times
}
Backend API:
Create the following protected endpoints (Candidate only):
POST /api/candidate/saved-jobs – Saves a job (expects { jobId } in the body).
DELETE /api/candidate/saved-jobs/:jobId – Removes a job from the candidate's saved list.
GET /api/candidate/saved-jobs – Retrieves a list of all jobs saved by the currently authenticated candidate.
Frontend UI:
On each Job Card and within the Job Details modal, add a "Save Job" toggle button (e.g., a bookmark outline icon that changes to a solid color when saved).
Add a "Saved Jobs" filter or sub-tab next to "Suggested Jobs" and "All Jobs" on the Candidate Dashboard. Clicking it should list only the jobs the candidate has bookmarked for later.
B. Closed Job Validation
Backend API Validation:
Update the application submission route (POST /api/applications).
Before processing an application, fetch the target Job details. If the job status is CLOSED, immediately halt the request and return a 400 Bad Request containing the message: "This job position has been closed and is no longer accepting applications."
Frontend UI Enforcements:
If a job listing has its status set to CLOSED:
Display a clear, red/gray visual tag on the job card reading "Closed".
Completely disable the "Apply Now" button on both the job card and the Job Details modal. Change the button text to read "Position Closed".
Ensure candidates can still "Save" a closed job to their list if they wish, but they cannot proceed to fill out or submit an application for it.
C. VERIFICATION
Verify that a candidate can toggle the "Save" bookmark on any job, and it correctly populates/depopulates their "Saved Jobs" tab in real-time.
Update a job's status to CLOSED via the database or HR dashboard, and verify that the candidate's application button turns into a disabled "Position Closed" element.
Use a tool like Postman to attempt a direct backend API POST to apply for a closed job, and confirm the API successfully blocks it with a 400 Bad Request.
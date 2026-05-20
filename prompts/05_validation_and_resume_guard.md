STRICT APPLICATION VALIDATION (Candidate Form & API)
Please implement strict validation on both the frontend and backend to ensure no incomplete applications can be submitted.
Frontend Form Validation:
On the "Apply for Job" modal/form, mark all fields as mandatory:
Full Name, Phone Number, Location, Years of Experience, Current CTC (LPA), Expected CTC (LPA), and Notice Period.
Resume Requirement Logic: The candidate must provide a resume, but they can choose either to upload a local file OR to paste a resume link.
Validate that at least one of these two options is provided before allowing submission. If both are empty, prevent submission and show an error message: "Please upload a resume file or provide a link to your resume."
Disable the "Submit" button or trigger inline validation errors with red visual cues if any required fields are empty or invalid.
Backend Validation (Express API):
In the POST /api/applications endpoint, enforce strict checks on the incoming request payload (e.g., using a Zod schema or manual validation middleware):
Return a 400 Bad Request response with structured, readable error messages if any of the mandatory fields (fullName, phone, location, yearsOfExperience, currentCtc, expectedCtc, noticePeriod) are missing or empty.
Check the payload and the uploaded file (via multer). If both req.file (uploaded resume) and req.body.resumeUrl (resume link) are empty/missing, reject the request with a 400 Bad Request stating that a resume is mandatory.
Verification:
Verify that attempting to submit the application form with any empty field triggers a validation error on the client side.
Verify that providing only a resume file (and no link) allows submission, providing only a resume link (and no file) allows submission, but providing neither blocks submission.

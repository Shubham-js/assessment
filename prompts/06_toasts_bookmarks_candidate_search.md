SUCCESS TOASTS, APPLICATION BOOKMARKING, AND HR CANDIDATE SEARCH
Please implement the following interactive features to improve the HR workflow and application management:
A. Success Toast Notifications (Frontend)
Integrate a toast notification system (such as react-hot-toast, react-toastify, or a lightweight custom React toast state).
When HR triggers a bulk email dispatch successfully, trigger a success toast that clearly states: "Emails successfully sent to [X] candidates!"
Use the toast system to handle other feedback loops as well (e.g., "Job posted successfully", "Application status updated", "Profile saved successfully").
B. Bookmarked Applications Section (HR Dashboard)
Database Schema Update:
Add an isBookmarked (Boolean, default: false) field to the Application model in schema.prisma.
Backend API:
Create a PATCH /api/applications/:id/bookmark endpoint (HR only) that toggles the isBookmarked status of a given application.
Frontend UI:
Add a clickable Star/Bookmark icon next to each candidate's name in the applications table.
At the very top of the HR Dashboard, create a dedicated "Bookmarked Applications" section.
This section should only render if there is at least one bookmarked application. It must group the bookmarked applications by the specific jobs they applied for, providing HR with a quick-access panel of top-priority candidates.
C. HR Candidate Search (Cross-Job Application Search)
We want to allow HR to search for a candidate by name, email, or phone number and view their entire history of applications across all jobs posted by the HR's specific organization.
Backend API:
Create a protected GET /api/hr/search-candidates endpoint (HR only).
This endpoint should accept a search query string (e.g., ?query=Rahul).
Security Rule: Ensure the database query strictly filters candidate applications where the associated Job.organization matches the logged-in HR's organization. HR must never see a candidate's applications for other companies.
Return the matching candidates' profiles, their contact details, and a list of all jobs they have applied to at this company, including the date and current status of each application.
Frontend UI:
Add a dedicated search input or a "Candidate Directory" tab in the HR section.
When HR types a query (Name, Email, or Phone), display a list of matching candidates.
Clicking on a candidate from the search results should expand to show their complete details (Location, Experience, CTC, Resume) and a clear timeline/list of all roles they have applied to within this organization and their respective application statuses.
D. VERIFICATION
Verify that toggle-bookmarking an application updates the state in the database and immediately reflects in the "Bookmarked Applications" section at the top.
Verify that the HR Candidate Search functions correctly and is isolated strictly to the HR user's registered organization.

**Frontend Form Validation Refinements:**

- Clearly mark all required input fields with a red asterisk (`*`) in their labels (e.g., *Full Name\*\*, *Phone Number\*\*, etc.).
- The form's "Submit" button must be programmatically disabled (`disabled` attribute applied in React) by default.
- The button must remain disabled and visually styled as unclickable (e.g., grayed out) until all mandatory fields contain valid values, and at least one resume option (either a valid uploaded file OR a pasted link) is populated.
- Dynamically enable the submit button only when the form's entire validation schema is satisfied.

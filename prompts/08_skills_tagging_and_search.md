Please implement a professional, optimized "Skills Tagging & Search" feature for HireIT. We are executing this from a Staff Engineer perspective—focusing on database indexing, case-insensitive query performance, strict API schema validation, and highly polished UI/UX interaction.

---

### 1. DATABASE SCHEMA & PERFORMANCE (Prisma + Postgres)
- **Schema Updates (`prisma/schema.prisma`):**
  - Add `skills String[]` (an array of strings) to both the `CandidateProfile` and `Application` models.
  - To support sub-millisecond lookups on array searches, write a custom SQL migration to apply a **PostgreSQL GIN (Generalized Inverted Index)** on the `skills` columns. 
    *(Prisma schema doesn't natively define GIN indexes easily without raw SQL, so write a raw migration statement or schema extension: `@@index([skills], type: Gin)`).*

- **Data Seeding:**
  - Update seed scripts to populate mock candidates with realistic skill sets (e.g., `["react", "node", "typescript"]`).

---

### 2. BACKEND API & DATA NORMALIZATION (Express)
- **Normalization Middleware / Logic:**
  - Create a utility function to sanitize and normalize skill arrays:
    - Trim whitespaces.
    - Convert to lowercase.
    - Filter out duplicates.
    - Limit the array to a maximum of 10 skills.
    - Limit individual skill names to a maximum of 30 characters.
  - Apply this normalization on POST/PUT `/api/candidate/profile` and POST `/api/applications`.

- **Optimized Search Endpoint (HR Only):**
  - Update the `GET /api/hr/search-candidates` endpoint.
  - If a skill-based search query is triggered, parse the query (e.g., splitting comma-separated inputs like `?skills=java,python`).
  - Perform a case-insensitive, array-overlap search using Prisma (e.g., using the `hasSome` filter on the array).
  - Ensure the query combines text searches (Name/Email) and skill searches logically so HR can search by skills, candidate name, or both simultaneously.

---

### 3. FRONTEND UI/UX: REUSABLE CHIP INPUT COMPONENT (React + Tailwind)
Build a highly polished, interactive `<SkillInput />` component used in both the Candidate Profile and the Job Application form.

- **Component Requirements:**
  - **Inputs:** A standard text input field.
  - **Interaction:** 
    - Pressing `Enter`, `Comma (,)`, or clicking an "Add" button converts the typed text into a "Skill Chip".
    - Prevent the creation of duplicate skills (e.g., if "React" already exists, do not add it again and show a temporary visual warning).
    - Limit input to a maximum of 10 chips. If the limit is reached, disable the input field and display a subtle notice: *"Maximum of 10 skills reached."*
  - **Visual Design:**
    - Render skills as elegant Tailwind "chips" (e.g., slate/indigo background, rounded-full, with clean spacing).
    - Each chip must contain a small "x" (remove) icon. Clicking it removes the skill.
    - Ensure smooth fade-in/fade-out transitions when chips are added or removed.
  - **Prefilling Logic:**
    - When a candidate applies for a job, pre-populate the application's `<SkillInput />` with the skills saved in their Candidate Profile. Allow them to add/remove skills specifically for that application before submitting.

---

### 4. HR DISPLAY ENHANCEMENTS
- On the HR Candidate Search interface, display matching candidates along with their skills rendered as non-editable, neatly organized chips.
- Highlight the skills that matched the HR user's search query to make scanning profiles efficient.

---

### 5. VERIFICATION
- Test that inputting malicious scripts (XSS payloads) or strings longer than 30 characters as skills is safely rejected/neutralized by the backend.
- Verify that searching for "java" correctly retrieves candidates who saved "Java" (case-insensitive search validation).
- Verify that the frontend UI strictly enforces the 10-skill maximum constraint.
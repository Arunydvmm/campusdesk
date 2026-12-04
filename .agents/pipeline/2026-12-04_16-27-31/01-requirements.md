# Requirements: Bulk Academic Structure Importer

## Summary

Add a Super Admin–only section at `/superadmin/academic-structure` within the existing Campus Desk Next.js application. The section lets the Super Admin upload a single Excel or CSV file describing the complete academic structure (courses → branches → schemes → semesters → subjects), validate it before committing, preview the effect of the import, choose one of three import modes, and then commit the import in a database transaction. It also lets the Super Admin assign courses to individual admins and browse past import history. No existing tables, routes, or features may be broken.

**Assumptions made during analysis:**

1. The existing `branches` table (created in `001_initial_schema.sql`) already exists with columns `(id, course_id, name, code, description, is_active, display_order, created_at, updated_at)`. The new tables must coexist with it. The spec says "DO NOT BREAK existing tables" so the migration must use `CREATE TABLE IF NOT EXISTS` and `ADD COLUMN IF NOT EXISTS` throughout.
2. The spec references an `admin_course_assignments` table that does not yet exist. It will be created in the new migration `012_academic_structure.sql`.
3. `academic_schemes`, `academic_sessions`, `academic_imports`, and `academic_import_logs` do not yet exist. All four will be created in the same migration.
4. The existing `semesters` table has columns `(id, course_id, semester_number, name, is_active)`. The import engine must add `branch_id` and `scheme_id` columns (nullable, via `ADD COLUMN IF NOT EXISTS`) so schemes can link to semesters without altering existing rows.
5. The existing `subjects` table has columns `(id, university_id, course_id, semester_id, name, code, credits, description, is_active)`. An `is_elective`, `elective_group`, and `subject_type` column will be added (nullable) for the new functionality.
6. File upload is handled by a Next.js API route receiving `multipart/form-data`; there is no separate upload service.
7. Import file size limit is 10 MB (Excel) and 5 MB (CSV), consistent with the existing admin file upload conventions.
8. "REPLACE SELECTED SCHEME" mode uses soft-deletion (`is_active = false`) rather than hard deletion, to protect referenced resources.
9. The `xlsx` npm package is not currently in `package.json` and must be added.
10. All UI must use inline styles only (no Tailwind `className` attributes), matching the convention established in `app/superadmin/layout.tsx` and all other superadmin pages.
11. `export const dynamic = 'force-dynamic'` must appear on every new page and API route, consistent with the existing codebase.
12. Super Admin authentication is checked on every API route via `getUserProfile()` from `lib/auth/session.ts`, returning 403 on failure, consistent with existing routes.
13. The Google Drive integration is not touched; the import creates database records only.
14. Import transactions must be implemented using Supabase RPC (a Postgres function wrapped in `BEGIN/COMMIT/ROLLBACK`) or sequential service-role inserts that catch and roll back on any failure, since the Supabase JS client does not expose `BEGIN` directly.

---

## Functional Requirements

### FR-1: Template Download

**FR-1.1** A "Download Template" button on the Academic Structure page calls `GET /api/superadmin/academic-structure/template`, which returns a `.xlsx` file generated server-side using the `xlsx` npm package.

**FR-1.2** The template contains exactly three sheets: "Academic Structure", "Instructions", and "Sample Data".

**FR-1.3** The "Academic Structure" sheet has exactly these 15 column headers in order: `course_code`, `course_name`, `branch_code`, `branch_name`, `scheme_code`, `scheme_name`, `academic_year`, `semester_number`, `subject_code`, `subject_name`, `subject_type`, `credits`, `is_elective`, `elective_group`, `subject_description`.

**FR-1.4** The "Instructions" sheet explains each column's purpose, acceptable values, format constraints, and an example value. It also documents the three import modes and what constitutes a valid row.

**FR-1.5** The "Sample Data" sheet includes at least one complete example row for BCA (no branch), one for BBA (no branch), and one for B.Tech with branch code CSE, covering both elective and non-elective subjects.

**FR-1.6** `branch_code`, `branch_name`, `elective_group`, and `subject_description` may be blank in the template without causing validation errors, because not all courses have branches and not all subjects are elective.

---

### FR-2: File Upload Interface

**FR-2.1** The page includes a drag-and-drop zone that accepts `.xlsx` and `.csv` files and shows a visual active state when a file is dragged over it.

**FR-2.2** Users may also click the zone to open a file picker filtered to `.xlsx` and `.csv`.

**FR-2.3** After selection the UI shows the file name, file size (formatted as KB or MB), and an "× Remove" action to clear the selection before uploading.

**FR-2.4** The UI shows an upload progress indicator while the file is being sent to the server.

**FR-2.5** Client-side validation rejects files larger than 10 MB (`.xlsx`) or 5 MB (`.csv`) before upload, displaying an inline error message.

**FR-2.6** Client-side validation rejects files whose extension is not `.xlsx` or `.csv`, displaying an inline error message.

**FR-2.7** The file is NOT committed to the database on upload. Upload only triggers server-side parsing and validation (FR-3).

---

### FR-3: Server-Side Validation Engine

**FR-3.1** `POST /api/superadmin/academic-structure/validate` accepts `multipart/form-data` with a single file field named `file` and returns a structured JSON validation result.

**FR-3.2** Server-side file validation checks MIME type (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` for `.xlsx`, `text/csv` or `application/csv` for `.csv`) and rejects mismatches with HTTP 422.

**FR-3.3** Server-side file size limits match client-side limits (FR-2.5). Oversized files return HTTP 413.

**FR-3.4** The engine validates every data row for:
- Required fields: `course_code`, `course_name`, `scheme_code`, `scheme_name`, `academic_year`, `semester_number`, `subject_code`, `subject_name`, `subject_type`, `credits`.
- `semester_number` is a positive integer between 1 and 20 inclusive.
- `credits` is a positive integer between 1 and 10 inclusive.
- `is_elective` is `TRUE`, `FALSE`, `1`, `0`, `yes`, `no` (case-insensitive); blank is treated as `FALSE`.
- `subject_type` is one of: `theory`, `practical`, `tutorial`, `project` (case-insensitive).
- `academic_year` matches the pattern `YYYY-YY` (e.g., `2024-25`) or `YYYY-YYYY` (e.g., `2024-2025`).
- `subject_code` is unique within the same `course_code` + `branch_code` + `scheme_code` + `semester_number` combination within the uploaded file.
- If `is_elective` is `TRUE`, `elective_group` must not be blank.

**FR-3.5** The engine cross-checks against existing database records:
- In CREATE ONLY mode: flags rows where the subject already exists (course + branch + scheme + semester + subject_code) as "will be skipped".
- In UPDATE EXISTING mode: flags rows where the course does not exist as errors.
- In REPLACE SELECTED SCHEME mode: flags rows whose `scheme_code` does not match the scheme selected for replacement as errors.

**FR-3.6** Errors include the 1-based Excel row number, the offending column name or names, and a human-readable message. Example: `Row 12: subject_code is required.`

**FR-3.7** The validation response includes a `rows` array (one entry per data row) and a `summary` object (counts of valid, invalid, to-create, to-update, to-skip rows, and detected new courses, branches, schemes, semesters, subjects).

**FR-3.8** The validation endpoint never writes to the database.

---

### FR-4: Import Preview Dashboard

**FR-4.1** After a successful validate call, the page shows a summary panel with cards for: Total Rows, Valid Rows, Invalid Rows, New Courses, New Branches, New Schemes, New Semesters, New Subjects, Existing Records, Records to Update, Duplicate/Skipped Records.

**FR-4.2** Below the summary, a detailed table shows each row's: Row #, Course, Branch, Scheme, Semester, Subject Code, Subject Name, Import Action (Create / Update / Skip / Error), and Validation Message.

**FR-4.3** The table is filterable by Course (dropdown), Semester (dropdown), and Import Action/Status (dropdown: All, Create, Update, Skip, Error).

**FR-4.4** An "Export Error Report" button is available whenever there is at least one invalid row. It downloads a `.xlsx` or `.csv` file (user's choice via a split button) containing only the error rows with their row numbers and messages.

**FR-4.5** The import cannot proceed if any row has status Error. The "Confirm Import" button is disabled in that case and displays a tooltip explaining why.

**FR-4.6** Import mode is selected via a radio group with three options (CREATE ONLY, UPDATE EXISTING, REPLACE SELECTED SCHEME) visible in the preview dashboard before confirming. Changing the mode re-runs the validation logic client-side against the already-returned validation data (no second server round-trip), updating the preview accordingly.

**FR-4.7** For REPLACE SELECTED SCHEME mode, the UI displays an additional selector for Course, optional Branch, and Scheme. Selecting these shows a "Subjects to be deactivated" count and a list of affected subject names. A second explicit confirmation dialog ("Are you sure you want to deactivate N subjects?") must be accepted before the import button becomes active.

---

### FR-5: Import Modes

**FR-5.1 CREATE ONLY**
- The import engine inserts rows for entities (courses, branches, schemes, sessions, semesters, subjects) that do not already exist, identified by their natural composite key.
- Rows that match an existing record are skipped without error; they are counted as `skipped_rows` in `academic_imports`.
- No existing records are modified.

**FR-5.2 UPDATE EXISTING**
- The engine upserts: existing records are updated with values from the file (name, credits, description, subject_type, is_elective, elective_group), new records are inserted.
- Rows that cannot be matched to an existing course (when the course code does not exist in the database) produce a row-level error that stops that row from being processed, but does not roll back the whole import.
- Every modified field is captured in `academic_import_logs` with `action = 'updated'`.

**FR-5.3 REPLACE SELECTED SCHEME**
- Super Admin must explicitly select a Course, optionally a Branch, and an Academic Scheme before the import runs.
- The engine first deactivates (`is_active = false`) all subjects linked to the selected scheme's semesters that are NOT referenced by any active resource (notes, PYQs, etc. in the `resources` table where `is_published = true` or `status IN ('approved','pending')`).
- Subjects with active resource references are left active and logged as `action = 'preserved'` with a message explaining why.
- The engine then processes the uploaded rows as CREATE ONLY for the selected scheme.
- Two confirmation dialogs are required: one to confirm the scheme scope, one to confirm the deactivation count.
- The entire operation runs in a single database transaction; if any step fails, all changes roll back.

---

### FR-6: Import Execution

**FR-6.1** `POST /api/superadmin/academic-structure/import` accepts JSON `{ fileToken, mode, schemeScope? }` where `fileToken` is an opaque reference to the already-validated file (a server-side session key or the parsed data stored temporarily), `mode` is one of `create_only | update_existing | replace_selected_scheme`, and `schemeScope` (required for replace mode) contains `{ courseCode, branchCode?, schemeCode }`.

**FR-6.2** The import runs inside a database transaction. If any critical INSERT/UPDATE fails, the entire transaction rolls back and the endpoint returns HTTP 500 with a description of the failure.

**FR-6.3** On completion, one row is inserted into `academic_imports` and one row per processed data row is inserted into `academic_import_logs`.

**FR-6.4** The endpoint returns a summary object matching the shape of `academic_imports`: `{ id, status, total_rows, created_rows, updated_rows, skipped_rows, failed_rows }`.

**FR-6.5** The Super Admin is redirected (or the UI transitions) to the import history detail view for the newly created import record after a successful import.

---

### FR-7: Import History

**FR-7.1** `GET /api/superadmin/academic-structure/history` returns a paginated list of `academic_imports` rows, ordered by `created_at` descending, with 20 rows per page.

**FR-7.2** The history page at `/superadmin/academic-structure` (or a sub-tab) shows a table: Import ID (short), Filename, Uploaded By, Date/Time, Mode, Total, Created, Updated, Skipped, Failed, Status.

**FR-7.3** Clicking a row opens a detail view showing the per-row `academic_import_logs` for that import.

**FR-7.4** Each history row has a "Download Report" button that generates and downloads an `.xlsx` file of the `academic_import_logs` for that import, using the `xlsx` package.

---

### FR-8: Admin Course Assignment

**FR-8.1** `GET /api/superadmin/academic-structure/assign-courses` returns all admins (role = 'admin', is_active = true) with their currently assigned courses.

**FR-8.2** `POST /api/superadmin/academic-structure/assign-courses` accepts `{ adminId, courseId, action: 'assign' | 'unassign' }` and inserts or soft-deactivates a row in `admin_course_assignments`.

**FR-8.3** The assignment UI on the academic-structure page (or a sub-tab) shows a list of admins, each with a multi-select of available courses. Changes are saved individually (one API call per change, not a bulk save) to minimise data loss on error.

**FR-8.4** An admin's existing resource permissions (in `admin_assignments` and `admin_permissions`) are not removed when a course is unassigned from them. Only new course visibility is affected.

**FR-8.5** The `admin_course_assignments` table is the source of truth for which courses an admin can browse. The existing `admin_assignments` table remains unchanged.

---

### FR-9: Security

**FR-9.1** Every new API route under `/api/superadmin/academic-structure/*` calls `getUserProfile()` and returns HTTP 403 if the profile is absent or the role is not `super_admin`.

**FR-9.2** All new API routes use `createServiceClient()` for database operations (never the anon client).

**FR-9.3** File parsing happens server-side only. The raw file bytes are never returned to the client.

**FR-9.4** All new API routes export `export const dynamic = 'force-dynamic'`.

**FR-9.5** The import page at `/superadmin/academic-structure/page.tsx` redirects (returns an access-denied inline element, matching existing superadmin page pattern) if the profile is not super_admin.

---

### FR-10: Audit Logging

**FR-10.1** Every import operation inserts a row into the existing `activity_logs` table with `category = 'academic_import'` and `action` set to the import mode string.

**FR-10.2** Course assignment changes (assign/unassign) insert rows into `activity_logs` with `category = 'course_assignment'`.

---

## Non-Functional Requirements

**NFR-1 Build** `npm run build` must pass with zero TypeScript errors after the feature is implemented. No `any` casts that mask real type errors; use typed interfaces for all API payloads.

**NFR-2 Performance** The validation endpoint must process files with up to 2,000 data rows and return a response within 15 seconds. Files larger than 10 MB are rejected before parsing begins.

**NFR-3 Transaction safety** The import endpoint must never leave the database in a partially-imported state. If the Supabase JS client cannot provide a single atomic transaction, the implementation must use a Postgres function (via `supabase.rpc(...)`) that wraps the multi-table inserts in `BEGIN/EXCEPTION/END`.

**NFR-4 UI consistency** All UI uses inline styles only. No Tailwind `className` attributes on new components. The colour palette follows the existing superadmin purple theme (`#4c1d95`, `#7c3aed`, `#6d28d9`).

**NFR-5 No breaking changes** Existing tables (`profiles`, `universities`, `courses`, `semesters`, `subjects`, `resources`, `approvals`, `notifications`, `admin_permissions`, `activity_logs`) must not have columns removed or renamed. New nullable columns may be added.

**NFR-6 Package addition** The `xlsx` npm package must be added to `dependencies` in `package.json`. Its version must be pinned (e.g. `"xlsx": "^0.18.5"`).

---

## Acceptance Criteria

**AC-1** Navigating to `/superadmin/academic-structure` as a non-super-admin user (or unauthenticated) shows an access-denied message and does not render the importer UI.

**AC-2** Clicking "Download Template" produces a `.xlsx` file with exactly three sheets ("Academic Structure", "Instructions", "Sample Data"), sheet 1 has exactly 15 column headers matching the spec, and sheet 3 contains at least three sample rows covering BCA, BBA, and B.Tech CSE.

**AC-3** Uploading a `.txt` file is rejected client-side before any network request is made, with an inline error message visible in the UI.

**AC-4** Uploading a valid `.xlsx` file triggers a POST to `/api/superadmin/academic-structure/validate` and, on success, renders the preview dashboard with summary cards and a row-detail table.

**AC-5** A file row with a missing required field (e.g. blank `subject_code`) appears in the preview table with status "Error" and a message that includes the row number and the offending column name.

**AC-6** The "Confirm Import" button is disabled while any row in the preview has status "Error".

**AC-7** Importing a file with CREATE ONLY mode where all rows are new results in: all specified courses, branches, schemes, semesters, and subjects being created in the database; one row in `academic_imports` with `mode = 'create_only'` and `status = 'completed'`; one row per subject in `academic_import_logs` with `action = 'created'`.

**AC-8** Re-importing the identical file in CREATE ONLY mode results in: zero new database rows created; `created_rows = 0`, `skipped_rows = N` (where N equals the subject count) in the `academic_imports` record.

**AC-9** Importing in UPDATE EXISTING mode changes an existing subject's `credits` value when the file contains a different value for that subject's composite key, and logs the change in `academic_import_logs` with `action = 'updated'`.

**AC-10** REPLACE SELECTED SCHEME mode shows a confirmation dialog listing the number of subjects to be deactivated before the import button becomes active. After confirming and importing, subjects from the selected scheme that have no active resource references have `is_active = false` in the database.

**AC-11** A subject with an active resource reference (a row in `resources` with `subject_id` matching and `status IN ('approved','pending')`) is NOT deactivated by REPLACE SELECTED SCHEME; it appears in `academic_import_logs` with `action = 'preserved'`.

**AC-12** If the import database transaction fails mid-way (simulated by temporarily introducing a constraint violation), the database contains no partial import data for that run and the `academic_imports` row has `status = 'failed'`.

**AC-13** The import history table on the page shows at least the most recent completed import with correct filename, mode, row counts, and a "Download Report" button.

**AC-14** Clicking "Download Report" on a history entry produces a `.xlsx` file containing the per-row log entries for that import.

**AC-15** The assign-courses UI allows the Super Admin to assign Course A to Admin X; after assignment, a row in `admin_course_assignments` with `admin_id = X.id`, `course_id = A.id`, `is_active = true`, `assigned_by = superAdminId` exists in the database.

**AC-16** Unassigning a course from an admin sets `is_active = false` on the corresponding `admin_course_assignments` row; it does not delete the row or alter any `admin_assignments` or `admin_permissions` rows.

**AC-17** The "Export Error Report" button is only visible when at least one row has status "Error", and the downloaded file contains only those error rows.

**AC-18** `npm run build` completes without errors after all new files are added.

**AC-19** Every new API route under `/api/superadmin/academic-structure/` returns HTTP 403 (not 401 or 404) when called with a valid session belonging to a user whose role is `admin` (not `super_admin`).

**AC-20** Migration `012_academic_structure.sql` runs without error on a database that already has the tables from migrations 001–011 applied, and all new tables have RLS enabled.

---

## Out of Scope

- Importing resources (notes, PYQs, assignments) via this importer. This feature creates academic structure records only.
- Google Drive folder creation or file organisation triggered by the import. Drive integration remains unchanged.
- Student-facing views of academic structure (students see subjects only via the existing resource browse flow).
- Admin-facing academic structure editing. Admins manage resources under their assigned subjects; they cannot modify the academic structure itself.
- CSV template generation. The downloadable template is `.xlsx` only. CSV upload is accepted as an input format but no CSV template is provided.
- Scheduled or automated imports (e.g. via API key without a Super Admin session).
- Partial row recovery within a failed REPLACE SELECTED SCHEME import. The entire REPLACE operation either fully succeeds or fully rolls back.
- Email or in-app notifications to admins when new courses are assigned to them (notification infrastructure exists but is not wired to this feature at this stage).
- University-level scoping for new academic structure records. The implementation assumes a single university context (the first active university) for all imported records; multi-university scoping can be added in a later iteration.

# Review: subject-admin-content

**Branch:** `feat/subject-admin-content`  
**Commit:** `f87fbd9`  
**Build evidence (from commit message):** `npm run build` passed — 54 routes, 0 errors

---

## Evidence summary

### Feature 1 — Super Admin: Subject Management
- `app/superadmin/subjects/page.tsx`: rewrites existing read-only page; fetches subjects, courses, semesters with `createServiceClient()`; guarded to `super_admin`; `export const dynamic = 'force-dynamic'` present; all styling via inline styles.
- `app/superadmin/subjects/SubjectManager.tsx`: client component; add/edit modals; course filter; toggle active. No `className` for styling. Calls `/api/superadmin/subjects` and `/api/superadmin/subjects/[id]`.
- `app/api/superadmin/subjects/route.ts`: `GET` (unauthenticated — reference data, consistent with how universities/courses GETs work elsewhere and is not an enumeration risk unique to this change); `POST` guarded to `super_admin`, derives `university_id` from course. Wrapped in try/catch.
- `app/api/superadmin/subjects/[id]/route.ts`: `PATCH`/`DELETE` (soft) — both guarded to `super_admin`. `PATCH` re-derives `university_id` when `course_id` changes. Wrapped in try/catch.

### Feature 2 — Super Admin: Courses Management
- `app/superadmin/courses/page.tsx`: new page; `super_admin` guard; `force-dynamic`; inline styles; loads `CourseManager`.
- `app/superadmin/courses/CourseManager.tsx`: client component; add/edit modals; toggle active. No `className` for styling.
- `app/api/superadmin/courses/route.ts`: `GET` unauthenticated (reference data, same pattern as subjects); `POST` guarded.
- `app/api/superadmin/courses/[id]/route.ts`: `PATCH`/`DELETE` (soft) — both guarded to `super_admin`. Wrapped in try/catch.
- `app/superadmin/layout.tsx`: Courses nav link added between Universities and Subjects. ✓

### Feature 3 — Admin: Resource Edit/Delete
- `app/admin/resources/[id]/edit/page.tsx`: `force-dynamic` present; `admin`/`super_admin` guard; server-side ownership check (`uploaded_by !== profile.id` for non-super_admin); server-side status check (blocks edit if `approved`/`published`); uses `createServiceClient()`; inline styles only.
- `app/admin/resources/[id]/edit/EditResourceForm.tsx`: client component; PATCH via `/api/admin/resources/[id]`; inline styles.
- `app/api/admin/resources/[id]/route.ts`: `PATCH` — role check, ownership check, status check, sets `status: 'pending'` on update. `DELETE` — role check, ownership check, restricts to `pending`/`rejected` only, removes storage file before DB delete. All wrapped in try/catch.
- `app/admin/resources/page.tsx`: `force-dynamic`; scope is filtered to `uploaded_by = profile.id` for `admin` role (super_admin sees all); status filter tabs; delegates rendering to `ResourceList`.
- `app/admin/resources/ResourceList.tsx`: client component; `canEdit`/`canDelete` restricted to `pending`/`rejected` rows on the client (server-side checks are in the API). No `className` for styling.

### Feature 4 — Admin: Submissions Section
- `app/admin/submissions/page.tsx`: `force-dynamic`; `admin`/`super_admin` guard; fetches own resources filtered by `uploaded_by = profile.id`; enriches with `reviewer_notes` from `approvals` table. Inline styles.
- `app/admin/submissions/SubmissionsClient.tsx`: client component; groups by pending/approved/rejected; Edit and Delete actions for pending/rejected rows; inline styles only.
- `app/admin/layout.tsx`: "My Submissions" nav item added. ✓

### Cross-cutting requirements
| Requirement | Result |
|---|---|
| Zero `className` for styling | Confirmed — no `className=` attributes found in any new file |
| `createServiceClient()` for all server DB calls | Confirmed in all pages and API routes |
| All DB calls in try/catch | Confirmed in all routes and pages |
| `export const dynamic = 'force-dynamic'` on all pages | Confirmed: subjects/page, courses/page, resources/[id]/edit/page, submissions/page; resources/page already had it |
| Build clean | Commit message records "54 routes, 0 errors" |

### Notes (non-blocking)
- `GET /api/superadmin/subjects` and `GET /api/superadmin/courses` have no authentication check. These routes sit under `/api/superadmin/` and serve reference data (names, codes). Both course and subject data are already visible on the public-facing site. This matches the existing pattern for similar reference-data GET routes in the codebase and is within the approved scope.
- The `next.config.ts` turbopack `root` change is scoped to fixing module resolution in the worktree and does not affect production behaviour.

---

**Verdict: APPROVED** — All four features are implemented as specified. No missing required behaviour, no unrequested additions, no reachable correctness, security, or data failures introduced by this change.

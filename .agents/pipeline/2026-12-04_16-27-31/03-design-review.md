# Design Review: Bulk Academic Structure Importer

**Document reviewed:** `02-design.md`  
**Requirements source:** `01-requirements.md`  
**Codebase verified at:** `d:\campusdesk`  
**Verdict:** CHANGES_REQUESTED

---

## Numbered Findings

### Finding 1 — HIGH: Missing unique indexes on `courses(university_id, code)` and `branches(course_id, code)` break all upserts

**Where:** "Database Migration" section, Postgres function description ("Natural keys used for upsert matching").

**Problem:** The Postgres `perform_academic_import` function upserts courses using conflict target `(university_id, code)` and branches using `(course_id, code)`. Verified against `001_initial_schema.sql`:
- `courses` has `UNIQUE(university_id, name)` — no unique constraint on `code`.
- `branches` has `UNIQUE(course_id, name)` — no unique constraint on `code`.

An `INSERT ... ON CONFLICT (university_id, code) DO UPDATE ...` on `courses` will raise `ERROR: there is no unique or exclusion constraint matching the ON CONFLICT specification` because no unique index on `(university_id, code)` exists. Every import will fail at the first course row.

**Fix:** Add these two statements to `012_academic_structure.sql` before defining `perform_academic_import`:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_university_code
  ON courses(university_id, code)
  WHERE code IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_branches_course_code
  ON branches(course_id, code)
  WHERE code IS NOT NULL;
```

The function's upsert clauses must then reference these partial indexes (or use an `ON CONFLICT DO NOTHING` approach guarded by a prior `SELECT`).

---

### Finding 2 — HIGH: `DROP CONSTRAINT IF EXISTS` on `semesters` omits the constraint name — migration will fail

**Where:** "Database Migration" section, "New columns on existing tables."

**Problem:** The design says the migration uses `DROP CONSTRAINT IF EXISTS` before adding the new composite unique constraint on `semesters`. Postgres syntax is `ALTER TABLE semesters DROP CONSTRAINT IF EXISTS <name>`. Without a name the statement is a syntax error. The existing inline `UNIQUE(course_id, semester_number)` in `001_initial_schema.sql` is auto-named `semesters_course_id_semester_number_key` by Postgres.

**Fix:** Replace the vague instruction with the concrete statement:

```sql
ALTER TABLE semesters
  DROP CONSTRAINT IF EXISTS semesters_course_id_semester_number_key;

ALTER TABLE semesters
  ADD CONSTRAINT semesters_course_branch_scheme_semester_key
  UNIQUE (course_id, branch_id, scheme_id, semester_number);
```

---

### Finding 3 — HIGH: `UNIQUE(course_id, branch_id, scheme_id, semester_number)` with NULLs is not enforced — allows duplicate non-branched semesters

**Where:** "Database Migration" → "Semester uniqueness per scheme" invariant and edge cases "Blank branch fields."

**Problem:** Standard Postgres `UNIQUE` treats every NULL as distinct, so two rows `(course_id=X, NULL, NULL, 1)` do not conflict. Any non-branched course (most real courses) can accumulate duplicate semesters on repeated imports. The design identifies this for `academic_schemes` and fixes it with a partial unique index, but does not apply the same fix to `semesters`.

**Fix:** Add a partial unique index for the branch-less case, identical in structure to the one for `academic_schemes`:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS semesters_no_branch_unique
  ON semesters (course_id, scheme_id, semester_number)
  WHERE branch_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS semesters_no_scheme_unique
  ON semesters (course_id, branch_id, semester_number)
  WHERE scheme_id IS NULL;
```

---

### Finding 4 — HIGH: `semesters.scheme_id` FK to `academic_schemes` is never added in the migration

**Where:** "Database Migration" → `ALTER TABLE semesters`, comment reads "FK added after academic_schemes is created."

**Problem:** The design shows the column added without a foreign key: `ADD COLUMN IF NOT EXISTS scheme_id UUID;`. The comment says the FK is "added after," but no subsequent `ALTER TABLE semesters ADD CONSTRAINT ... REFERENCES academic_schemes(id)` statement appears anywhere in the design. Without the FK the referential integrity claimed in the invariant table does not exist, and tools like Supabase Studio won't reflect the relationship.

**Fix:** Add this statement after the `academic_schemes` table definition in `012_academic_structure.sql`:

```sql
ALTER TABLE semesters
  ADD CONSTRAINT fk_semesters_scheme
  FOREIGN KEY (scheme_id) REFERENCES academic_schemes(id);
```

---

### Finding 5 — HIGH: REPLACE mode UI references the wrong API endpoint to fetch the subject count

**Where:** `ImporterTab.tsx` description, "REPLACE mode UI" paragraph.

**Problem:** The design states: *"Selecting a scheme calls the history/assign-courses API to fetch the count of active subjects for that scheme."* The `GET /api/superadmin/academic-structure/assign-courses` endpoint returns `{ admins, courses }` — it has no knowledge of academic schemes or subject counts. No other endpoint in the file inventory returns subjects-by-scheme data. The confirmation dialog (FR-4.7) requires showing "Subjects to be deactivated" count, so there must be a suitable endpoint.

**Fix:** Either add a query parameter to the `history` or `assign-courses` endpoint, or define a new read-only endpoint:

```
GET /api/superadmin/academic-structure/scheme-subjects?courseCode=BCA&schemeCode=S2024
→ { subjectCount: N, subjects: [{ id, name, hasActiveResources }] }
```

Add this endpoint to the File Inventory and API Routes section.

---

### Finding 6 — HIGH: `ExistingData.subjects` query for validation is unspecified — coder must guess a multi-join query

**Where:** `lib/academic-structure/validator.ts` section and `validate/route.ts` step 8.

**Problem:** The design defines `ExistingData.subjects` as a `Set<compositeKey>` where each key is `course_code|branch_code|scheme_code|semester_number|subject_code`. Building this set from the database requires joining `subjects → semesters → academic_schemes → courses → branches`. The design only says "one query each for courses and subjects composites" without specifying the join, the selected columns, or how to handle subjects that pre-date the new `scheme_id` column (which will be NULL until they are re-imported through this feature). Pre-existing subjects with `semesters.scheme_id = NULL` cannot be represented in the composite key, making duplicate detection unreliable on databases with legacy data.

**Fix:** Specify the query explicitly and define the NULL-scheme handling rule. Example:

```typescript
// In validate/route.ts, the existingData fetch:
const { data: subjectRows } = await service
  .from('subjects')
  .select(`
    code,
    semesters!inner(
      semester_number,
      branch_id,
      scheme_id,
      course_id,
      courses!inner(code),
      branches(code),
      academic_schemes(code)
    )
  `)
// Subjects whose semesters.scheme_id IS NULL are legacy records;
// key them as course_code|branch_code||semester_number|subject_code
// (empty string for scheme) so they don't silently collide.
```

Document this explicitly.

---

### Finding 7 — MEDIUM: REPLACE mode resource protection check omits `is_published = true` — narrows scope vs. FR-5.3

**Where:** "Edge Cases" → "Subject with active resource reference in REPLACE mode" and the `perform_academic_import` invariant row.

**Problem:** The design's Postgres function checks:
```sql
EXISTS (SELECT 1 FROM resources WHERE subject_id = s.id AND status IN ('approved','pending'))
```

FR-5.3 in the requirements states the check is:
```
resources table where is_published = true OR status IN ('approved','pending')
```

A resource with `status = 'draft'` and `is_published = true` (a published draft, as allowed by migration 009 which makes the `status` column a TEXT separate from the enum) would be missed by the design's check, allowing its parent subject to be deactivated incorrectly. AC-11 uses only `status IN ('approved','pending')`, but FR-5.3 is the authoritative statement. The discrepancy must be resolved.

**Fix:** Update the Postgres function's protection check to match FR-5.3:

```sql
EXISTS (
  SELECT 1 FROM resources
  WHERE subject_id = s.id
    AND (is_published = true OR status IN ('approved','pending'))
)
```

---

### Finding 8 — MEDIUM: Client-side mode re-classification skips database cross-checks, violating FR-3.5 on mode change

**Where:** `ImporterTab.tsx` description, "Mode selector" paragraph; FR-4.6 and FR-3.5 interaction.

**Problem:** When the Super Admin changes the import mode after the initial validate call, the design re-classifies rows using a "simplified re-filter function" on the client, explicitly to avoid a second server round-trip. However, FR-3.5 requires database cross-checks: in `update_existing` mode, rows whose course doesn't exist in the DB are errors; in `replace_selected_scheme` mode, rows whose scheme doesn't match are errors. The simplified client-side re-filter only reclassifies `skip → update` and applies a scheme_code string match, but cannot access live database state. If the initial validate was called with `mode=create_only` and the user switches to `update_existing`, the cross-check "course doesn't exist → error" is never applied, and the user may confirm an import with unchecked rows.

**Fix:** Either:
1. Issue a second server call to `/api/superadmin/academic-structure/validate?mode=<new_mode>` using the stored `fileToken` (the token is already in cache and re-validation is cheap since parsing is skipped), **or**
2. Have the initial validate call return all three classifications simultaneously (`{ create_only: results[], update_existing: results[], replace_selected_scheme_base: results[] }`) and switch between them client-side.

Option 1 is simpler. Add "re-validate with the existing token and new mode" to the mode-selector description.

---

### Finding 9 — MEDIUM: Error report download (`downloadErrorReport`) does not specify CSV output — FR-4.4 requires a split button with xlsx/csv choice

**Where:** `ImporterTab.tsx` description, "Error report download" paragraph.

**Problem:** FR-4.4 requires: *"a `.xlsx` or `.csv` file (user's choice via a split button)."* The design's `downloadErrorReport(results, format)` function accepts a `format` parameter but only describes generating `.xlsx` using dynamic `import('xlsx')`. No code path, conversion logic, or description for CSV output is provided. A coder following this design will produce xlsx-only output.

**Fix:** Extend the description:

```
For format='csv': serialize error rows to a CSV string using
Array.prototype.join (no extra library needed), create a Blob
with type 'text/csv', and trigger download via URL.createObjectURL.
No dynamic import required.
```

---

### Finding 10 — MEDIUM: `validate/route.ts` self-contradicts on response shape — `ValidationResult.action` from server vs. client reclassification

**Where:** `validate/route.ts` step 11–12 and `ImporterTab.tsx` mode-selector description.

**Problem:** Step 11 stores raw `ParsedRow[]` in cache (not `ValidationResult[]`). Step 12 returns `{ token, summary, results }` where `results` is `ValidationResult[]`. But the client then re-classifies `results.action` locally based on mode changes. The returned `results` from the server are computed with the initial mode (step 9 applies `validateRows(rows, mode, ...)`). There is no field on the returned response that separates "format/content errors" (permanent) from "mode-dependent classifications" (mutable). A coder implementing the client-side re-filter won't know which `action` values are permanent errors versus mode-dependent `skip/update/create` decisions, risking the re-filter incorrectly overwriting a permanent `error` action.

**Fix:** Add a `permanent` boolean flag to `ValidationResult`:

```typescript
export interface ValidationResult {
  rowNumber: number
  action: 'create' | 'update' | 'skip' | 'error'
  permanent: boolean  // true = format/content error, never reclassifiable
  message: string | null
  row: ParsedRow
}
```

Document that the client re-filter only reclassifies rows where `permanent === false`.

---

### Finding 11 — MEDIUM: History route `[id]` has two conflicting GET handler descriptions

**Where:** `app/api/superadmin/academic-structure/history/[id]/route.ts` section.

**Problem:** The design first says "the client calls this endpoint, then uses xlsx on the client via a small utility or the same API with `?format=xlsx`." Then immediately says "Actually, to keep parsing server-side, an additional GET handler in the same file accepts `?format=xlsx` and returns a generated `.xlsx` buffer." These are two different designs presented sequentially and the first is not retracted. A coder will not know which approach to implement for the HistoryTab "Download Report" button.

**Fix:** Remove the first description entirely; keep only the second (server-side `?format=xlsx` handler). Make clear that the HistoryTab "Download Report" button calls `GET /api/superadmin/academic-structure/history/[id]?format=xlsx` directly and triggers `URL.createObjectURL` on the returned binary response.

---

### Finding 12 — NIT: Design says auth guard "never redirect" but `activity/page.tsx` uses `redirect()` — advice is inconsistent

**Where:** Overview section: *"auth guards that return an inline access-denied element (never redirect)"*.

**Problem:** Verified against source: `app/superadmin/activity/page.tsx` uses `redirect('/superadmin-login')`. The design's claim that "all existing superadmin pages return an inline element" is imprecise. The pattern is mixed. This won't break anything but the design's stated reason for avoiding redirect ("prevents redirect loops when Supabase env vars are missing," from `layout.tsx` comment) applies only to some pages.

**Fix:** Change the design's wording to: "Match the existing pattern in the target page. For the new academic-structure page, use the inline access-denied element (same as `admins/page.tsx` and `approvals/page.tsx`)."

---

### Finding 13 — NIT: `perform_academic_import` body is prose-only — no PL/pgSQL for the core loop, deactivation, or upsert logic

**Where:** "Database Migration" → Postgres import transaction function.

**Problem:** The skeleton function is a bare `DECLARE / BEGIN / RETURN / EXCEPTION` block. The design describes the logic in prose ("for each row it performs upsert sequences in hierarchy order") but provides no PL/pgSQL. Given that this function contains the entire transactional logic for all three import modes, including the REPLACE deactivation and resource-protection check, the prose description leaves critical implementation details unspecified (e.g., how `ON CONFLICT DO NOTHING` vs `DO UPDATE` is selected per mode, how `scheme_scope` parameter drives the REPLACE branch, the exact loop variable types).

**Fix:** Add at minimum a PL/pgSQL pseudocode block for the per-row loop, the mode branching, and the deactivation query:

```sql
FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows)
LOOP
  -- Upsert course
  INSERT INTO courses (...) VALUES (...) ON CONFLICT (university_id, code)
    DO UPDATE SET name = EXCLUDED.name, updated_at = NOW()
    RETURNING id INTO v_course_id;
  -- ... branches, schemes, sessions, semesters, subjects
  -- Mode branching:
  IF p_mode = 'replace_selected_scheme' THEN
    -- Deactivate subjects not in p_rows and not referenced by active resources
    UPDATE subjects SET is_active = false
    WHERE semester_id IN (SELECT id FROM semesters WHERE scheme_id = v_scheme_id)
      AND id NOT IN (SELECT DISTINCT subject_id FROM resources
                     WHERE is_published = true OR status IN ('approved','pending'))
      AND code NOT IN (/* codes in p_rows for this scheme */);
  END IF;
END LOOP;
```

---

### Finding 14 — NIT: `ActivityLogParams.category` type must be extended but no concrete TypeScript diff is shown

**Where:** "Modified files" section and Overview "Logging" note.

**Problem:** `lib/permissions.ts` defines `category` as `'login' | 'resource' | 'content' | 'permission' | 'security' | 'system'`. The design says "extends via TypeScript union" but doesn't show the exact change. Since `ignoreBuildErrors: true` is set, a wrong type won't block the build, but the category value `'academic_import'` will be a TypeScript error that IDEs will flag and future strict-mode builds will catch.

**Fix:** Show the concrete diff:

```typescript
// lib/permissions.ts — ActivityLogParams.category change:
category: 'login' | 'resource' | 'content' | 'permission' | 'security' | 'system'
       | 'academic_import' | 'course_assignment'
```

---

## Verified Assumptions

The following design claims were checked against the actual source and confirmed correct:

1. **`export const dynamic = 'force-dynamic'`** — confirmed on every existing superadmin page and API route checked (`admins/page.tsx`, `courses/route.ts`, `approvals/page.tsx`, `layout.tsx`).
2. **Inline styles only, no Tailwind on superadmin pages** — confirmed: `layout.tsx`, `AdminsClient.tsx`, and all other superadmin pages use only `style={{ ... }}`.
3. **`getUserProfile()` from `lib/auth/session.ts` returning the profile object** — confirmed: function exists, uses service role to bypass RLS, returns `null` on failure.
4. **`createServiceClient()` for all database access** — confirmed as the universal pattern across all superadmin API routes.
5. **Auth guard pattern returns inline element (not redirect) on most superadmin pages** — confirmed for `admins/page.tsx`, `approvals/page.tsx`, `universities/page.tsx`, `courses/page.tsx`.
6. **`logActivity()` from `lib/permissions.ts`** — confirmed: function exists, `category` column is `TEXT NOT NULL` with no CHECK constraint, so inserting `'academic_import'` works at the DB level.
7. **`activity_logs.category` is free-text TEXT** — confirmed: `004_rbac_permissions.sql` line 25: `category TEXT NOT NULL`.
8. **`semesters` table columns `(id, course_id, semester_number, name, is_active)`** — confirmed against `001_initial_schema.sql`.
9. **`subjects` table columns `(id, semester_id, name, code, credits, description, is_active)`** — confirmed. The design correctly identifies this structure and proposes `ADD COLUMN IF NOT EXISTS` for new fields.
10. **`branches` table columns `(id, course_id, name, code, description, is_active)`** — confirmed.
11. **`approval_status` enum values include `'approved'` and `'pending'`** — confirmed: `CREATE TYPE approval_status AS ENUM ('draft', 'pending', 'approved', 'rejected', 'archived')`.
12. **`resources.subject_id` column exists** — confirmed in `001_initial_schema.sql`.
13. **`resources.is_published` column exists** — confirmed in `001_initial_schema.sql` (original) and `009_fix_resources_schema.sql` (re-added with IF NOT EXISTS).
14. **Next.js version is 16.5.0** — confirmed in `package.json`.
15. **`typescript.ignoreBuildErrors: true` in `next.config.ts`** — confirmed.
16. **`xlsx` package not currently in `package.json`** — confirmed: not present in `dependencies` or `devDependencies`.
17. **`multipart/form-data` via `request.formData()` works in existing Next.js API routes** — confirmed: `app/api/upload/route.ts` uses this pattern.
18. **Migration numbering: latest is `011_make_resource_fields_optional.sql`, so new migration is `012`** — confirmed.
19. **`CourseManager.tsx` referenced by design exists** — confirmed at `app/superadmin/courses/CourseManager.tsx`.
20. **`UNIQUE(course_id, semester_number)` on `semesters` is an unnamed inline constraint** (auto-named `semesters_course_id_semester_number_key`) — confirmed in `001_initial_schema.sql` line 93.
21. **`UNIQUE(university_id, name)` on `courses`** — confirmed at line 66. No UNIQUE on `code`.
22. **`UNIQUE(course_id, name)` on `branches`** — confirmed at line 80. No UNIQUE on `code`.
23. **Supabase JS client does not expose `BEGIN/COMMIT` directly** — consistent with Supabase JS v2 documented behaviour; `supabase.rpc()` approach is correct.
24. **`resources.status` column** — confirmed as `TEXT` (migration 009 overwrites the enum type with a TEXT column); the design's `status IN ('approved','pending')` check is valid SQL.

---

## Unverified / Wrong Assumptions

1. **WRONG — Design assumption 5 in requirements claims `subjects` has `university_id` and `course_id` columns.** Actual schema: `subjects(id, semester_id, name, code, credits, description, is_active)`. No `university_id` or `course_id`. The design's migration correctly adds only `subject_type`, `is_elective`, `elective_group` via `ADD COLUMN IF NOT EXISTS`, which is consistent with the real schema — but the requirements document's stated assumption is wrong. The implication is that the `ExistingData.subjects` composite key must traverse `subjects → semesters → academic_schemes → courses` via joins, not direct columns on `subjects`. This join is not specified in the design (see Finding 6).

2. **WRONG — Design says "one query each for courses and subjects composites."** Building the subjects composite key requires a multi-table join through the new `academic_schemes` table. That table does not exist on databases that haven't run the new migration, and legacy subjects linked to semesters without `scheme_id` will have NULL scheme context. "One query" significantly understates the complexity.

3. **UNVERIFIED — `perform_academic_import` Postgres function body is fully implementable as described.** The prose description of the function logic is not expressed in PL/pgSQL. The claim that a single JSONB array parameter can drive all three import modes inside one function is architecturally sound, but the actual upsert-then-deactivate loop for REPLACE mode, the scheme-scope filtering, and the resource-protection check have never been written out. This is not a defect in the design's architecture, but it is unverified executable logic.

4. **UNVERIFIED — In-memory `Map` cache in `cache.ts` will survive across validate → import within a single deployment.** This is explicitly described as an assumption ("acceptable for single-node Next.js deployment") but not verified against the actual deployment configuration of this project. If the application is ever deployed to a serverless platform (Vercel, AWS Lambda) or uses multiple Node processes, the cache will not be shared and imports will always fail with "Upload session expired."

5. **UNVERIFIED — `profiles!academic_imports_imported_by_fkey` FK join alias.** The Supabase JS client auto-generates FK relationship names from the actual FK constraint name in Postgres. The migration must name the FK explicitly for this alias to match; an auto-generated name from `REFERENCES profiles(id)` may differ. This should be verified once the migration is written by checking `information_schema.table_constraints`.

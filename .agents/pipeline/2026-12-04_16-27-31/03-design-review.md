# Design Review: Bulk Academic Structure Importer
**Document reviewed:** `02-design.md`
**Requirements reference:** `01-requirements.md`
**Reviewer:** Design Review Agent (fresh read + source verification)

---

## Findings

### 1. HIGH — `subjects` table is missing `NOT NULL` on `code`, but the design's import function relies on `UNIQUE(semester_id, code)` for ON CONFLICT

**Where:** Migration section — `perform_academic_import` subject insert, and the existing schema.

**Problem:** The FIXED schema (`001_initial_schema_FIXED.sql`, verified) defines `subjects.code TEXT` (nullable, no `NOT NULL`). The existing `UNIQUE(semester_id, code)` constraint exists, but Postgres treats NULLs as distinct in unique constraints — so `ON CONFLICT (semester_id, code) DO NOTHING` will never fire when `code IS NULL`. Every row without a subject code would insert a fresh duplicate row rather than conflict-and-skip. The design does not add `NOT NULL` on `code`, nor does it add a partial unique index for the NULL case (unlike the analogous treatment it gives to `courses.code` and `branches.code`).

Additionally, the `subjects` table in the FIXED schema has `university_id` and `course_id` as `NOT NULL` columns (`university_id UUID NOT NULL REFERENCES universities(id)`, `course_id UUID NOT NULL REFERENCES courses(id)`). The migration adds `subject_type`, `is_elective`, `elective_group` columns but does **not** address these NOT NULL constraints. The import function inserts into `subjects` with only `(semester_id, name, code, credits, description, subject_type, is_elective, elective_group, is_active)` — omitting `university_id` and `course_id`. This will cause a NOT NULL constraint violation on every subject insert.

**Concrete fix:**
```sql
-- In 012_academic_structure.sql, after adding new subject columns:
ALTER TABLE subjects
  ALTER COLUMN university_id DROP NOT NULL,
  ALTER COLUMN course_id DROP NOT NULL;
-- OR, pass university_id and course_id into the INSERT in perform_academic_import:
INSERT INTO subjects (semester_id, name, code, credits, description,
  subject_type, is_elective, elective_group, is_active,
  university_id, course_id)
VALUES (
  v_semester_id, v_row->>'subject_name', v_row->>'subject_code',
  (v_row->>'credits')::INT, v_row->>'subject_description',
  lower(v_row->>'subject_type'), (v_row->>'is_elective')::BOOLEAN,
  NULLIF(v_row->>'elective_group',''), true,
  p_university_id, v_course_id   -- add these
)
```
The design must pick one approach and state it explicitly. The second (passing the IDs) is preferred to avoid breaking existing queries that rely on these columns being populated.

---

### 2. HIGH — `validate/route.ts` sends mode and schemeScope as query params, but `ImporterTab` POSTs them in a JSON body

**Where:** `validate/route.ts` step 8: `Read mode from query param ?mode=create_only`; `ImporterTab` section: "POST to `/api/superadmin/academic-structure/validate?mode=${mode}`" and separately "POST with Content-Type: application/json body `{ fileToken, mode, schemeScope? }`."

**Problem:** The initial upload path appends `?mode=...` as a query string on a `multipart/form-data` POST. The re-validation path uses a JSON body. The route description says `mode` comes from a query param `?mode=create_only` and `schemeScope` from `?schemeScope=<json>`. These two code paths are inconsistent within the same route: the first path reads query params; the second reads from the JSON body. The design does not explain how the route differentiates these two paths other than checking `Content-Type`. This needs to be explicit.

**Concrete fix:** State precisely in the route spec:
- If `Content-Type` starts with `multipart/form-data`: read `mode` from `URL.searchParams.get('mode')`, read `schemeScope` from `URL.searchParams.get('schemeScope')` (JSON-parse it).
- If `Content-Type` is `application/json`: read `{ fileToken, mode, schemeScope }` from `await request.json()`, retrieve cached rows via `getValidatedRows(fileToken)`, skip steps 2–7.

Document the exact branching logic in the route spec so the implementer does not have to infer it.

---

### 3. HIGH — `academic_schemes` has conflicting uniqueness: a partial index AND a standard UNIQUE constraint on the same columns, causing a guaranteed error

**Where:** Migration section, `academic_schemes` table definition.

**Problem:** The design adds:
```sql
CREATE UNIQUE INDEX IF NOT EXISTS academic_schemes_no_branch_unique
  ON academic_schemes (course_id, code)
  WHERE branch_id IS NULL;

ALTER TABLE academic_schemes
  ADD CONSTRAINT academic_schemes_course_branch_code_key
  UNIQUE (course_id, branch_id, code);
```
The standard `UNIQUE(course_id, branch_id, code)` constraint already covers the case where `branch_id IS NOT NULL`. But it also applies when `branch_id IS NULL` (treating each NULL as distinct from other NULLs). This means a row with `branch_id = NULL` could bypass the standard constraint (since NULL ≠ NULL) but would be caught by the partial index — so the two are not actually in conflict. **However**, because Postgres's standard UNIQUE constraint treats `(course_id, NULL, code)` rows as distinct, you can still insert two rows for the same `(course_id, NULL, code)` using the standard constraint alone. The partial index correctly prevents this — but the design's note says "this constraint has NULL-distinct behaviour so the partial index above is the enforceable guard" and yet still adds the standard constraint, creating a redundant, misleading structure where the standard constraint does not fully enforce what the design intends.

More critically: the design does NOT specify the `ON CONFLICT` target for scheme inserts in the Postgres function. The function does a plain `SELECT … INSERT` (no ON CONFLICT clause) for schemes. If two concurrent requests race to insert the same scheme, the second will violate the partial index and throw an unhandled constraint error inside the per-row `EXCEPTION` block — which is acceptable, but the design should state this explicitly rather than leaving it to the reader to deduce.

**Concrete fix:** Remove the standard `UNIQUE(course_id, branch_id, code)` constraint on `academic_schemes` entirely. Use only the two partial unique indexes (one for `WHERE branch_id IS NULL`, one for `WHERE branch_id IS NOT NULL`):
```sql
CREATE UNIQUE INDEX IF NOT EXISTS academic_schemes_no_branch_unique
  ON academic_schemes (course_id, code)
  WHERE branch_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS academic_schemes_with_branch_unique
  ON academic_schemes (course_id, branch_id, code)
  WHERE branch_id IS NOT NULL;
```
Document in the Postgres function that scheme inserts use SELECT-first (no ON CONFLICT) and that any constraint error is caught by the per-row EXCEPTION block.

---

### 4. HIGH — `semesters_no_scheme_unique` partial index covers only `WHERE scheme_id IS NULL`, leaving the common post-migration case (branch_id IS NULL AND scheme_id IS NOT NULL) entirely uncovered

**Where:** Migration section, partial unique index definitions for semesters.

**Problem:** The design adds:
```sql
CREATE UNIQUE INDEX semesters_no_branch_unique
  ON semesters (course_id, scheme_id, semester_number)
  WHERE branch_id IS NULL;

CREATE UNIQUE INDEX semesters_no_scheme_unique
  ON semesters (course_id, branch_id, semester_number)
  WHERE scheme_id IS NULL;
```
And the standard `UNIQUE(course_id, branch_id, scheme_id, semester_number)` (which cannot enforce NULLs). For branch-less, scheme-linked semesters (the main new use case: `branch_id IS NULL, scheme_id IS NOT NULL`), the first index (`semesters_no_branch_unique`) applies — good. For branch-linked, scheme-linked semesters (`branch_id IS NOT NULL, scheme_id IS NOT NULL`), neither partial index applies and the standard constraint's NULL-distinctness is irrelevant (no NULLs). That case is correctly handled by the standard constraint. But **for branch-linked, scheme-less semesters** (`branch_id IS NOT NULL, scheme_id IS NULL`), neither index applies if `branch_id IS NOT NULL`. The `semesters_no_scheme_unique` index only covers `WHERE scheme_id IS NULL` with no branch constraint — this would match rows where `branch_id IS NOT NULL AND scheme_id IS NULL`, which could lead to: same `(course_id, branch_id, semester_number)` inserting twice because the index includes NULL `branch_id` rows too. The index definition is `ON semesters (course_id, branch_id, semester_number) WHERE scheme_id IS NULL` — this correctly includes non-null `branch_id`. That part is fine.

The actual gap: for the **fully non-null** case `(course_id IS NOT NULL, branch_id IS NOT NULL, scheme_id IS NOT NULL)`, the standard `UNIQUE(course_id, branch_id, scheme_id, semester_number)` enforces uniqueness correctly (all columns non-NULL). The indexes cover the NULL gaps. This seems sufficient. However, the design **does not cover the case where both `branch_id` and `scheme_id` are NULL** (a semester with no branch and no scheme, i.e., a legacy semester). For that case, `semesters_no_branch_unique` requires `scheme_id IS NOT NULL` (it filters on `branch_id IS NULL` but selects `scheme_id` as a column, so it only works when `scheme_id IS NOT NULL`). The `semesters_no_scheme_unique` requires `scheme_id IS NULL` and indexes on `branch_id`. When both are NULL, neither partial index enforces uniqueness by `(course_id, semester_number)` alone.

The original `UNIQUE(course_id, semester_number)` is being dropped, so legacy semesters created before the migration (where both columns are NULL) would have no uniqueness guard after migration.

**Concrete fix:** Add a third partial index covering the fully-legacy case:
```sql
CREATE UNIQUE INDEX IF NOT EXISTS semesters_no_branch_no_scheme_unique
  ON semesters (course_id, semester_number)
  WHERE branch_id IS NULL AND scheme_id IS NULL;
```

---

### 5. MEDIUM — `validate/route.ts` fetches ALL courses and subjects across ALL universities with no university scope filter during validation

**Where:** `validate/route.ts` step 9: `SELECT id, code FROM courses WHERE code IS NOT NULL`.

**Problem:** The design fetches all courses and subjects from the entire database to build `ExistingData`, regardless of university. The import function uses `p_university_id` to scope inserts, but the validation cross-check uses a university-agnostic `courses` map. This means a `course_code` from a different university would appear as "already exists" during validation, potentially suppressing what should be a "create" action — or worse, the import function inserts a new row under the correct university while the validator predicted "skip". The inconsistency between the validation scope and the import scope produces misleading preview data.

**Concrete fix:** Add `university_id` to the `ExistingData.courses` fetch and filter by the same university used for the import:
```typescript
// Fetch the university_id first (same logic as the import route)
const { data: uni } = await service
  .from('universities')
  .select('id')
  .eq('is_active', true)
  .order('created_at')
  .limit(1)
  .single()
const universityId = uni?.id

const { data: courseRows } = await service
  .from('courses')
  .select('id, code')
  .eq('university_id', universityId)
  .not('code', 'is', null)
```

---

### 6. MEDIUM — `perform_academic_import` does not update `academic_imports` row counts — that update happens in the API route after the RPC, but the RPC return value schema is not checked against what the route expects

**Where:** `import/route.ts` steps 5–6; Postgres function RETURN clause.

**Problem:** The function returns `jsonb_build_object('created', v_created, 'updated', v_updated, 'skipped', v_skipped, 'failed', v_failed)`. The route then does "update `academic_imports` with `status = 'completed'` and counts." But the route code is not shown — only the description. The key names returned by the RPC (`created`, `updated`, `skipped`, `failed`) must be mapped to the column names (`created_rows`, `updated_rows`, `skipped_rows`, `failed_rows`). Without the mapping shown, the implementer may write `result.created_rows` (undefined) instead of `result.created`. The design gives column names and RPC keys different names with no mapping shown.

Additionally, if the RPC fails mid-import (the outer `EXCEPTION … RAISE` fires), Postgres rolls back all changes inside the function — including the `academic_import_logs` inserts. But the `academic_imports` row was inserted **before** the RPC call in the application layer, outside the transaction. It will remain with `status = 'processing'` permanently if the error-handling update also fails. The design acknowledges this is "logged via `console.error`" but does not specify what `status` the row is set to on RPC failure.

**Concrete fix:** Show the exact mapping in the route:
```typescript
const result = rpcData as { created: number; updated: number; skipped: number; failed: number }
await service.from('academic_imports').update({
  status: 'completed',
  created_rows: result.created,
  updated_rows: result.updated,
  skipped_rows: result.skipped,
  failed_rows:  result.failed,
  total_rows:   rows.length,
}).eq('id', importId)
```
And specify that on RPC error the status update sets `status = 'failed'`, `failed_rows = rows.length`.

---

### 7. MEDIUM — `scheme-subjects/route.ts` has an unspecified join for filtering schemes by course code

**Where:** `scheme-subjects/route.ts` pseudocode.

**Problem:** The design shows:
```typescript
const { data: scheme } = await service
  .from('academic_schemes')
  .select('id')
  .eq('code', schemeCode)
  .eq('courses.code', courseCode)  // via join
```
Supabase JS does not support `.eq('courses.code', courseCode)` as a filter on a joined table in a `.from('academic_schemes')` query. This is not valid Supabase JS syntax. The correct approach is either a nested select with `.select('id, courses!inner(code)')` combined with a manual filter in JS, or a direct query:
```typescript
// Get course_id first
const { data: course } = await service
  .from('courses')
  .select('id')
  .eq('code', courseCode)
  .single()
// Then filter schemes by course_id
const { data: scheme } = await service
  .from('academic_schemes')
  .select('id')
  .eq('course_id', course.id)
  .eq('code', schemeCode)
```
The comment `// via join` is a placeholder, not a valid implementation. If handed to a developer as written, this code will not compile/run correctly.

**Concrete fix:** Replace the pseudocode with a valid two-step query as shown above, or use the Supabase `.eq()` with a proper nested-select filter pattern.

---

### 8. MEDIUM — In-memory cache (`lib/academic-structure/cache.ts`) uses `setTimeout` for expiry but Next.js App Router may kill the timer before it fires

**Where:** `lib/academic-structure/cache.ts` design section.

**Problem:** The design acknowledges the multi-process limitation but presents `setTimeout` cleanup as the expiry mechanism. In Next.js App Router (Node.js runtime), route handlers run in a shared Node process — but `setTimeout` registered in a module-level `Map` can be garbage-collected or simply never fire if the process is restarted by hot-reload or a crash. The `expiresAt` timestamp stored alongside each entry is not checked on `getValidatedRows`, meaning a stale entry could be returned after the timer was lost.

**Concrete fix:** Add an active expiry check in `getValidatedRows`:
```typescript
export function getValidatedRows(token: string): ParsedRow[] | null {
  const entry = cache.get(token)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    cache.delete(token)
    return null
  }
  return entry.rows
}
```
The design should state this guard is required (not just the `setTimeout` cleanup), to ensure correctness even when the timer is lost.

---

### 9. MEDIUM — `ValidationResult.action` type uses `'create' | 'update' | 'skip' | 'error'`, but `permanent = true` errors and `permanent = false` errors both map to `action = 'error'` — the client "Confirm Import" check is unambiguous, but the display logic conflates two distinct things

**Where:** `types.ts` `ValidationResult` interface; `ImporterTab` "Confirm Import button" section.

**Problem:** The requirement (FR-4.5, AC-6) says: "The import cannot proceed if any row has status Error." The design implements this as "Disabled if any row has `action === 'error'` (regardless of `permanent` value)." This is correct for the button, but the design also says the client re-filter "only reclassifies rows where `permanent === false`." This creates a subtle bug: after a mode change triggers a re-validation server call, a row that was `action='error', permanent=false` (e.g. "course does not exist in UPDATE EXISTING mode") in the old mode may become `action='skip', permanent=false` in CREATE ONLY mode. If the second server call succeeds, the results are replaced. But if the second server call is in-flight and the user clicks the mode radio rapidly, the client may display stale `permanent=false` errors from the old mode while the new mode's response is pending. The design does not specify how to handle this race (disable mode selector while re-validation is in flight? debounce?).

**Concrete fix:** Specify that the mode selector is disabled (or shows a spinner) while a re-validation request is in-flight. Add a `revalidating: boolean` state to `ImporterTab` that blocks the Confirm Import button and disables the mode radio group until the response arrives.

---

### 10. MEDIUM — `assign-courses/route.ts` GET returns admin course assignments fetched "in application code (not SQL join)" but the design does not specify the query or how `assignedCourses` is built

**Where:** `assign-courses/route.ts` GET description.

**Problem:** The design says "The join is done in application code (not SQL join)" but does not show the queries. There are two separate tables to query: `profiles` (for admins) and `admin_course_assignments` (for assignments). Without the query structure, the implementer must guess how to fetch and merge them. Specifically: does the route return only `is_active = true` assignments? What shape is `Course` in the returned array — just `{ id, name }`, or does it include `code`? How large could this list be — is pagination needed?

**Concrete fix:** Specify the two queries:
```typescript
const { data: admins } = await service
  .from('profiles')
  .select('id, full_name, email')
  .eq('role', 'admin')
  .eq('is_active', true)

const { data: assignments } = await service
  .from('admin_course_assignments')
  .select('admin_id, course_id, is_active, courses(id, name, code)')
  .eq('is_active', true)

const { data: courses } = await service
  .from('courses')
  .select('id, name, code')
  .eq('is_active', true)
```
Specify the shape of `Course` in `types.ts` and state whether the endpoint paginates.

---

### 11. MEDIUM — The `ValidationSummary` counts for `newCourses`, `newBranches`, `newSchemes`, `newSemesters`, `newSubjects` are described as "tracking unique codes" but the logic to populate these counts is not specified

**Where:** `validate/route.ts` step 12: "Build `ValidationSummary` by counting `result.action` values and tracking unique course/branch/scheme/semester/subject codes."

**Problem:** "Tracking unique codes" is not an algorithm — it's a description of a goal. For `newCourses`: does this count rows whose `course_code` is not in `existingData.courses`? For `newSubjects`: only rows where `action === 'create'`? For `newSemesters`: unique `(course_code, branch_code, scheme_code, semester_number)` tuples not found in the DB? None of these are defined. The implementer will produce different counts depending on interpretation. This directly affects AC-7 ("one row per subject in `academic_import_logs` with `action = 'created'`") and the preview dashboard's summary cards (FR-4.1).

**Concrete fix:** Define each count explicitly in the route spec:
- `newCourses`: count of distinct `course_code` values in valid rows where `course_code` is not a key in `existingData.courses`.
- `newBranches`: count of distinct `(course_code, branch_code)` pairs in valid rows where `branch_code` is non-null and the pair has no match in a pre-fetched branches set.
- `newSchemes`: count of distinct `(course_code, branch_code, scheme_code)` tuples where the scheme doesn't exist in the DB.
- `newSemesters`: count of distinct `(course_code, branch_code, scheme_code, semester_number)` tuples not found in DB.
- `newSubjects`: count of rows where `action === 'create'` after all validation.

---

### 12. NIT — `logActivity()` call in `import/route.ts` is after the RPC but its parameters reference `importId` which is set in a prior step — the design should show the full call signature

**Where:** `import/route.ts` step 8: `Call logActivity() with category: 'academic_import', action: mode, resourceId: importId`.

**Problem:** The `ActivityLogParams` interface (verified in `lib/permissions.ts`) uses `resourceId?: string` and `adminId?: string`. The design doesn't show how `profile.id` is passed as `adminId` or `profile.full_name` as `adminName`. These are optional so it won't break, but the audit log will have no identity on the academic import rows. Per FR-10.1 and the existing convention (other callers pass `adminId` and `adminName`), the call should include them.

**Concrete fix:**
```typescript
await logActivity({
  adminId:      profile.id,
  adminName:    profile.full_name ?? profile.email,
  action:       mode,
  category:     'academic_import',
  resourceId:   importId,
  resourceType: 'academic_import',
})
```

---

### 13. NIT — `generateTemplate()` populates the Instructions sheet and Sample Data sheet with content described only as prose ("explains every column", "three rows") — no concrete cell values or column widths are specified

**Where:** `lib/academic-structure/excel.ts` `generateTemplate()` description.

**Problem:** The requirement (FR-1.4, FR-1.5, AC-2) is specific: sheet 3 must have at least one row for BCA (no branch), one for BBA (no branch), one for B.Tech with branch code CSE, covering both elective and non-elective subjects. The design acknowledges this but leaves the actual content ("illustrative examples") to the implementer. The implementer may satisfy AC-2's check for "at least three sample rows" but miss FR-1.5's requirement to cover "both elective and non-elective subjects." This isn't a blocker but it should be pinned.

**Concrete fix:** Add a data table with at least four explicit sample rows in the `generateTemplate()` section showing the exact values to use for the sample rows (one per course type, one elective variant), so AC-2 can be verified deterministically.

---

### 14. NIT — `HistoryTab` "Load more" button description says it fetches `history?page=N` but no state management strategy for appending pages is described

**Where:** `HistoryTab.tsx` description.

**Problem:** The component receives SSR props (first page). On "Load more", it fetches page 2 and presumably appends to the list. The design doesn't specify whether the existing rows are replaced, appended, or whether the URL state is updated. For a history table with potentially hundreds of import records, the approach matters for memory and usability. This is a NIT because it's an implementation detail, but incomplete state management specs often lead to regressions.

**Concrete fix:** Specify: "Append fetched rows to the existing list. Maintain a `currentPage` state starting at 1 (SSR data). Hide the Load More button when the fetched `total` equals the current list length."

---

## Verified Assumptions

The following claims in the design were checked against the actual source and are correct:

1. **`export const dynamic = 'force-dynamic'` on all superadmin pages** — Confirmed in `admins/page.tsx`, `approvals/page.tsx`, `layout.tsx`.
2. **Inline styles only, no Tailwind on superadmin pages** — Confirmed in `admins/page.tsx`, `approvals/page.tsx`, `courses/CourseManager.tsx`.
3. **Auth guard pattern: return inline element (not redirect)** — Confirmed in `admins/page.tsx` (returns inline `<div>` with 🔒) and `approvals/page.tsx` (returns inline `<div>`). The design correctly identifies this pattern and states it applies to the new page.
4. **`getUserProfile()` from `lib/auth/session.ts`, checks `profile.role === 'super_admin'`** — Confirmed in `lib/auth/session.ts`. The function exists, uses `createServiceClient()`, and returns the profile object with a `role` field.
5. **`createServiceClient()` for all database access** — Confirmed in `lib/supabase/server.ts`. The function exists and uses the service role key.
6. **`logActivity()` from `lib/permissions.ts` with `category` as a union type** — Confirmed. The existing union is `'login' | 'resource' | 'content' | 'permission' | 'security' | 'system'`. The design's extension is correct.
7. **`semesters` table has `UNIQUE(course_id, semester_number)`** — Confirmed in `001_initial_schema_FIXED.sql` line 83: `UNIQUE(course_id, semester_number)`. Constraint name used by design (`semesters_course_id_semester_number_key`) is the auto-generated Postgres name for this constraint — correct.
8. **`courses` table has `UNIQUE(university_id, name)` but no unique constraint on `code`** — Confirmed in `001_initial_schema_FIXED.sql`: `UNIQUE(university_id, name)` only; `code TEXT` is nullable with no uniqueness guard.
9. **`branches` table has `UNIQUE(course_id, name)` but no unique constraint on `code`** — Confirmed in `001_initial_schema.sql`: `UNIQUE(course_id, name)` only.
10. **`subjects` table has `UNIQUE(semester_id, code)`** — Confirmed in `001_initial_schema_FIXED.sql` line 101.
11. **`xlsx` is not in `package.json`** — Confirmed. `package.json` dependencies verified; `xlsx` is absent.
12. **`resources` table has `is_published` and `status` columns** — Confirmed in `009_fix_resources_schema.sql` which adds `is_published BOOLEAN` and `status TEXT`. The Postgres function's resource-protection check (`is_published = true OR status IN ('approved','pending')`) is consistent with the actual schema.
13. **`file.arrayBuffer()` pattern used for file parsing** — Confirmed in `app/api/upload/route.ts`: `const arrayBuffer = await file.arrayBuffer(); const buffer = Buffer.from(arrayBuffer)`. The design copies this exact pattern.
14. **`typescript.ignoreBuildErrors: true` in `next.config.ts`** — Confirmed in `next.config.ts`.
15. **Migration number 012 is correct** — The existing migrations go up to `011_make_resource_fields_optional.sql`. The next migration is correctly numbered `012_academic_structure.sql`.
16. **`activity_logs` table has `category TEXT NOT NULL`** — Confirmed in `008_complete_setup.sql`: `category TEXT NOT NULL`. The design's extension via TypeScript type union is the right approach; the DB column is plain TEXT, so no Postgres enum change is needed.
17. **`subjects` table has `university_id` and `course_id` columns** — Confirmed in `001_initial_schema_FIXED.sql`. Both are `NOT NULL`. This is the basis for Finding #1.

---

## Unverified / Wrong Assumptions

1. **WRONG: Design assumes `subjects.code` is `NOT NULL`** — The actual schema (`001_initial_schema_FIXED.sql`) defines `code TEXT` (nullable, no NOT NULL). The design's `ON CONFLICT (semester_id, code) DO NOTHING` will silently fail to deduplicate NULL-code subjects. See Finding #1.
2. **WRONG: Design assumes the import INSERT into `subjects` can omit `university_id` and `course_id`** — Both are `NOT NULL` in the actual FIXED schema. Every subject INSERT in `perform_academic_import` omits these columns, which will produce a constraint violation. See Finding #1.
3. **UNVERIFIED: The design claims `approvals/page.tsx` uses the same auth guard pattern** — Technically confirmed in source, but the two pages differ: `admins/page.tsx` returns a detailed block with a lock emoji and sign-in link; `approvals/page.tsx` returns a minimal inline `<div>` with just a link. The design says "same pattern" — it is the same in concept (inline return, no redirect) but visually different. The implementer should know which variant to follow for the new page.
4. **UNVERIFIED: The `resources` table's `subject_id` FK is the right column to check for resource-protection in REPLACE mode** — The design uses `resources.subject_id` to identify subject-linked resources. The FIXED schema confirms this column exists, but migration 011 makes it nullable (`ALTER COLUMN subject_id DROP NOT NULL`). A resource with `subject_id = NULL` would not be caught by the protection check. Whether this matters depends on application usage, but the design does not acknowledge this gap.
5. **UNVERIFIED: `supabase.rpc()` returns the JSONB return value in `data` directly** — The Supabase JS client returns RPC results in `{ data, error }` where `data` is the return value of the Postgres function. For a `RETURNS JSONB` function, `data` will be the parsed JSON object. The design's route code accesses the return value implicitly ("On success: update academic_imports with counts"). The exact access pattern (`rpcData as { created: number; ... }`) is not shown, leaving a type-safety gap. See Finding #6.

---

## Verdict

**HIGH findings:** 4 (Findings 1, 2, 3, 4)
**MEDIUM findings:** 7 (Findings 5, 6, 7, 8, 9, 10, 11)
**NIT findings:** 3 (Findings 12, 13, 14)

> **CHANGES_REQUESTED**

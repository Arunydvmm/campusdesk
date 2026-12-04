# Technical Design: Bulk Academic Structure Importer

## Overview

This feature adds a Super Admin–only section at `/superadmin/academic-structure` within the existing Next.js 16 / Supabase application. It follows every pattern already established in the codebase: `export const dynamic = 'force-dynamic'` on all pages and API routes, inline styles only (no Tailwind), `createServiceClient()` for all database access, `getUserProfile()` for auth guards, and `try/catch` around every Supabase call. For the new academic-structure page, the auth guard returns an inline access-denied element (the same pattern as `admins/page.tsx` and `approvals/page.tsx`) rather than calling `redirect()`.

The feature is split into five layers: a database migration, a set of server-side library modules (validation engine, import engine, Excel utilities), seven API route handlers, one server component page, and three client components. All new code lives under `app/superadmin/academic-structure/`, `app/api/superadmin/academic-structure/`, and `lib/academic-structure/`. The `xlsx` npm package (version `^0.18.5`) is added to `package.json` dependencies.

The key architectural constraint is that the Supabase JS client does not expose `BEGIN/COMMIT/ROLLBACK` directly. The import transaction is therefore handled with a Postgres function (`perform_academic_import`) called via `supabase.rpc(...)`, which wraps all multi-table inserts in `BEGIN/EXCEPTION/END`. This matches NFR-3 from the requirements.

---

## Technology Stack (locked)

- **Runtime**: Next.js 16.5.0 App Router, Node.js (server-side only for all sensitive operations)
- **Database**: Supabase Postgres via `createServiceClient()` (service role)
- **Excel parsing and generation**: `xlsx` ^0.18.5 (SheetJS)
- **Language**: TypeScript (`typescript.ignoreBuildErrors: true` in `next.config.ts`, but all code must be properly typed)
- **Styling**: Inline styles, purple superadmin theme (`#4c1d95`, `#7c3aed`, `#6d28d9`)
- **Auth**: `getUserProfile()` from `lib/auth/session.ts`, `profile.role === 'super_admin'` check
- **File handling**: `multipart/form-data` via `request.formData()` (same pattern as `app/api/upload/route.ts`)
- **Logging**: `logActivity()` from `lib/permissions.ts` with `category` extended to `'academic_import' | 'course_assignment'`

---

## Database Migration: `supabase/migrations/012_academic_structure.sql`

The migration uses `CREATE TABLE IF NOT EXISTS` and `ADD COLUMN IF NOT EXISTS` throughout to be idempotent against the existing schema.

### New columns on existing tables

```sql
ALTER TABLE semesters
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id),
  ADD COLUMN IF NOT EXISTS scheme_id UUID;

-- Add FK to academic_schemes after that table is created (shown below)

ALTER TABLE subjects
  ADD COLUMN IF NOT EXISTS subject_type  TEXT,
  ADD COLUMN IF NOT EXISTS is_elective   BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS elective_group TEXT;
```

### Unique index additions on existing tables (required for ON CONFLICT upserts)

The existing `courses` table has `UNIQUE(university_id, name)` but no constraint on `code`. The existing `branches` table has `UNIQUE(course_id, name)` but no constraint on `code`. The import function uses `ON CONFLICT (university_id, code)` and `ON CONFLICT (course_id, code)` respectively. Without unique indexes those `ON CONFLICT` clauses raise a Postgres error. The migration adds partial unique indexes (partial because `code` is nullable):

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_university_code
  ON courses(university_id, code)
  WHERE code IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_branches_course_code
  ON branches(course_id, code)
  WHERE code IS NOT NULL;
```

The Postgres function's course and branch upserts must handle the case where `code IS NULL` by falling back to `ON CONFLICT (university_id, name)` and `ON CONFLICT (course_id, name)` respectively. This is handled via two-step logic inside the function: attempt a `SELECT` by code first; if not found, `INSERT ... ON CONFLICT (university_id, name) DO UPDATE`.

### Semester unique constraint replacement

The existing `UNIQUE(course_id, semester_number)` from migration 001 has the auto-generated name `semesters_course_id_semester_number_key`. The constraint must be dropped and replaced because the same semester number must be allowed under different branches or schemes:

```sql
ALTER TABLE semesters
  DROP CONSTRAINT IF EXISTS semesters_course_id_semester_number_key;

ALTER TABLE semesters
  ADD CONSTRAINT semesters_course_branch_scheme_semester_key
  UNIQUE (course_id, branch_id, scheme_id, semester_number);
```

However, Postgres treats NULLs as distinct in standard `UNIQUE` constraints, so two rows `(course_id=X, NULL, NULL, 1)` do not conflict. For courses without branches or schemes, the standard constraint is insufficient. The migration therefore adds partial unique indexes:

```sql
-- For non-branched courses (branch_id IS NULL, scheme_id present)
CREATE UNIQUE INDEX IF NOT EXISTS semesters_no_branch_unique
  ON semesters (course_id, scheme_id, semester_number)
  WHERE branch_id IS NULL;

-- For semesters not yet linked to a scheme (scheme_id IS NULL, legacy rows)
CREATE UNIQUE INDEX IF NOT EXISTS semesters_no_scheme_unique
  ON semesters (course_id, branch_id, semester_number)
  WHERE scheme_id IS NULL;
```

Before dropping the original constraint, the migration checks for data violations and raises a `NOTICE` if any exist:

```sql
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM semesters
    GROUP BY course_id, branch_id, scheme_id, semester_number
    HAVING COUNT(*) > 1
  ) THEN
    RAISE NOTICE 'WARNING: Duplicate semesters detected. Review before applying new constraint.';
  END IF;
END $$;
```

### New tables

**`academic_schemes`**
```sql
CREATE TABLE IF NOT EXISTS academic_schemes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id   UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  branch_id   UUID REFERENCES branches(id),
  name        TEXT NOT NULL,
  code        TEXT NOT NULL,
  description TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partial unique index for branch-less courses:
CREATE UNIQUE INDEX IF NOT EXISTS academic_schemes_no_branch_unique
  ON academic_schemes (course_id, code)
  WHERE branch_id IS NULL;

-- Standard unique for branched courses:
ALTER TABLE academic_schemes
  ADD CONSTRAINT academic_schemes_course_branch_code_key
  UNIQUE (course_id, branch_id, code);
-- Note: this constraint has NULL-distinct behaviour so the partial index above
-- is the enforceable guard for the branch-less case.
```

**Add FK from `semesters` to `academic_schemes`** (after `academic_schemes` is created):

```sql
ALTER TABLE semesters
  ADD CONSTRAINT fk_semesters_scheme
  FOREIGN KEY (scheme_id) REFERENCES academic_schemes(id);
```

**`academic_sessions`**
```sql
CREATE TABLE IF NOT EXISTS academic_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id     UUID NOT NULL REFERENCES academic_schemes(id) ON DELETE CASCADE,
  academic_year TEXT NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(scheme_id, academic_year)
);
```

**`academic_imports`**
```sql
CREATE TABLE IF NOT EXISTS academic_imports (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename     TEXT NOT NULL,
  imported_by  UUID REFERENCES profiles(id),
  mode         TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'processing',
  total_rows   INTEGER NOT NULL DEFAULT 0,
  created_rows INTEGER NOT NULL DEFAULT 0,
  updated_rows INTEGER NOT NULL DEFAULT 0,
  skipped_rows INTEGER NOT NULL DEFAULT 0,
  failed_rows  INTEGER NOT NULL DEFAULT 0,
  scheme_scope JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT academic_imports_imported_by_fkey
    FOREIGN KEY (imported_by) REFERENCES profiles(id)
);
```

The FK constraint is named explicitly (`academic_imports_imported_by_fkey`) so that the Supabase JS client can resolve the join alias `profiles!academic_imports_imported_by_fkey(full_name, email)` reliably.

**`academic_import_logs`**
```sql
CREATE TABLE IF NOT EXISTS academic_import_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id    UUID NOT NULL REFERENCES academic_imports(id) ON DELETE CASCADE,
  row_number   INTEGER,
  course_code  TEXT,
  subject_code TEXT,
  action       TEXT,
  status       TEXT,
  message      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**`admin_course_assignments`**
```sql
CREATE TABLE IF NOT EXISTS admin_course_assignments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  course_id   UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES profiles(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(admin_id, course_id)
);
```

### RLS policies

All five new tables get `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`. The service role bypass pattern used throughout the codebase:

```sql
CREATE POLICY "service_all_<table>" ON <table>
  FOR ALL TO service_role USING (true) WITH CHECK (true);
```

`academic_imports` and `academic_import_logs` additionally get a policy allowing authenticated users with `role = 'super_admin'` to `SELECT` (via a join through `profiles`). `admin_course_assignments` additionally allows admins to `SELECT` their own rows.

### Postgres import transaction function

This function contains the entire transactional import logic. It is called via `service.rpc('perform_academic_import', {...})` from the import API route.

```sql
CREATE OR REPLACE FUNCTION perform_academic_import(
  p_import_id    UUID,
  p_rows         JSONB,
  p_mode         TEXT,
  p_scheme_scope JSONB,
  p_university_id UUID
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_row           JSONB;
  v_course_id     UUID;
  v_branch_id     UUID;
  v_scheme_id     UUID;
  v_session_id    UUID;
  v_semester_id   UUID;
  v_subject_id    UUID;
  v_created       INT := 0;
  v_updated       INT := 0;
  v_skipped       INT := 0;
  v_failed        INT := 0;
  v_logs          JSONB := '[]'::JSONB;
  v_row_num       INT;
  v_course_code   TEXT;
  v_subject_code  TEXT;
  v_scheme_code   TEXT;
BEGIN
  -- ── REPLACE mode: deactivate subjects for selected scheme ──────────────────
  IF p_mode = 'replace_selected_scheme' AND p_scheme_scope IS NOT NULL THEN
    -- Find the scheme being replaced
    SELECT s.id INTO v_scheme_id
    FROM academic_schemes s
    JOIN courses c ON c.id = s.course_id
    WHERE c.code = p_scheme_scope->>'courseCode'
      AND s.code = p_scheme_scope->>'schemeCode'
      AND (
        (p_scheme_scope->>'branchCode' IS NULL AND s.branch_id IS NULL)
        OR EXISTS (
          SELECT 1 FROM branches b
          WHERE b.id = s.branch_id
            AND b.code = p_scheme_scope->>'branchCode'
        )
      );

    IF v_scheme_id IS NOT NULL THEN
      -- Deactivate subjects that have no active resource references
      -- Protection check: is_published=true OR status IN ('approved','pending') per FR-5.3
      UPDATE subjects sub
      SET is_active = false
      FROM semesters sem
      WHERE sem.scheme_id = v_scheme_id
        AND sub.semester_id = sem.id
        AND sub.is_active = true
        AND NOT EXISTS (
          SELECT 1 FROM resources r
          WHERE r.subject_id = sub.id
            AND (r.is_published = true OR r.status IN ('approved', 'pending'))
        );

      -- Log preserved subjects (those with active resource references)
      INSERT INTO academic_import_logs (import_id, row_number, course_code, subject_code, action, status, message)
      SELECT
        p_import_id,
        0,
        p_scheme_scope->>'courseCode',
        sub.code,
        'preserved',
        'success',
        'Subject preserved: has active resource references'
      FROM subjects sub
      JOIN semesters sem ON sem.id = sub.semester_id
      WHERE sem.scheme_id = v_scheme_id
        AND sub.is_active = true
        AND EXISTS (
          SELECT 1 FROM resources r
          WHERE r.subject_id = sub.id
            AND (r.is_published = true OR r.status IN ('approved', 'pending'))
        );
    END IF;
  END IF;

  -- ── Per-row import loop ────────────────────────────────────────────────────
  FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows)
  LOOP
    v_row_num     := (v_row->>'rowNumber')::INT;
    v_course_code := v_row->>'course_code';
    v_subject_code := v_row->>'subject_code';
    v_scheme_code  := v_row->>'scheme_code';

    BEGIN
      -- ── 1. Course ──────────────────────────────────────────────────────────
      IF v_row->>'course_code' IS NOT NULL THEN
        -- Try by code first (uses partial unique index idx_courses_university_code)
        SELECT id INTO v_course_id FROM courses
        WHERE university_id = p_university_id AND code = v_row->>'course_code';

        IF v_course_id IS NULL THEN
          INSERT INTO courses (university_id, name, code, is_active)
          VALUES (p_university_id, v_row->>'course_name', v_row->>'course_code', true)
          ON CONFLICT (university_id, name)
            DO UPDATE SET code = EXCLUDED.code, updated_at = NOW()
          RETURNING id INTO v_course_id;
        ELSIF p_mode = 'update_existing' THEN
          UPDATE courses SET name = v_row->>'course_name', updated_at = NOW()
          WHERE id = v_course_id;
        END IF;
      END IF;

      -- ── 2. Branch (optional) ───────────────────────────────────────────────
      v_branch_id := NULL;
      IF v_row->>'branch_code' IS NOT NULL AND v_row->>'branch_code' != '' THEN
        SELECT id INTO v_branch_id FROM branches
        WHERE course_id = v_course_id AND code = v_row->>'branch_code';

        IF v_branch_id IS NULL THEN
          INSERT INTO branches (course_id, name, code, is_active)
          VALUES (v_course_id, v_row->>'branch_name', v_row->>'branch_code', true)
          ON CONFLICT (course_id, name) DO UPDATE SET code = EXCLUDED.code, updated_at = NOW()
          RETURNING id INTO v_branch_id;
        ELSIF p_mode = 'update_existing' THEN
          UPDATE branches SET name = v_row->>'branch_name', updated_at = NOW()
          WHERE id = v_branch_id;
        END IF;
      END IF;

      -- ── 3. Academic Scheme ─────────────────────────────────────────────────
      SELECT id INTO v_scheme_id FROM academic_schemes
      WHERE course_id = v_course_id
        AND code = v_row->>'scheme_code'
        AND (branch_id = v_branch_id OR (branch_id IS NULL AND v_branch_id IS NULL));

      IF v_scheme_id IS NULL THEN
        INSERT INTO academic_schemes (course_id, branch_id, name, code, is_active)
        VALUES (v_course_id, v_branch_id, v_row->>'scheme_name', v_row->>'scheme_code', true)
        RETURNING id INTO v_scheme_id;
      ELSIF p_mode = 'update_existing' THEN
        UPDATE academic_schemes SET name = v_row->>'scheme_name', updated_at = NOW()
        WHERE id = v_scheme_id;
      END IF;

      -- ── 4. Academic Session ────────────────────────────────────────────────
      INSERT INTO academic_sessions (scheme_id, academic_year, is_active)
      VALUES (v_scheme_id, v_row->>'academic_year', true)
      ON CONFLICT (scheme_id, academic_year) DO NOTHING
      RETURNING id INTO v_session_id;

      IF v_session_id IS NULL THEN
        SELECT id INTO v_session_id FROM academic_sessions
        WHERE scheme_id = v_scheme_id AND academic_year = v_row->>'academic_year';
      END IF;

      -- ── 5. Semester ────────────────────────────────────────────────────────
      SELECT id INTO v_semester_id FROM semesters
      WHERE course_id = v_course_id
        AND scheme_id = v_scheme_id
        AND semester_number = (v_row->>'semester_number')::INT
        AND (branch_id = v_branch_id OR (branch_id IS NULL AND v_branch_id IS NULL));

      IF v_semester_id IS NULL THEN
        INSERT INTO semesters (course_id, branch_id, scheme_id, semester_number, name, is_active)
        VALUES (
          v_course_id, v_branch_id, v_scheme_id,
          (v_row->>'semester_number')::INT,
          'Semester ' || v_row->>'semester_number',
          true
        )
        RETURNING id INTO v_semester_id;
      ELSIF p_mode = 'update_existing' THEN
        UPDATE semesters SET updated_at = NOW() WHERE id = v_semester_id;
      END IF;

      -- ── 6. Subject ─────────────────────────────────────────────────────────
      SELECT id INTO v_subject_id FROM subjects
      WHERE semester_id = v_semester_id AND code = v_row->>'subject_code';

      IF v_subject_id IS NULL THEN
        -- CREATE ONLY or first insert in UPDATE/REPLACE
        IF p_mode = 'create_only' OR p_mode = 'replace_selected_scheme' OR p_mode = 'update_existing' THEN
          INSERT INTO subjects (
            semester_id, name, code, credits, description, subject_type,
            is_elective, elective_group, is_active
          ) VALUES (
            v_semester_id,
            v_row->>'subject_name',
            v_row->>'subject_code',
            (v_row->>'credits')::INT,
            v_row->>'subject_description',
            lower(v_row->>'subject_type'),
            (v_row->>'is_elective')::BOOLEAN,
            NULLIF(v_row->>'elective_group', ''),
            true
          )
          ON CONFLICT (semester_id, code) DO NOTHING
          RETURNING id INTO v_subject_id;

          IF v_subject_id IS NOT NULL THEN
            v_created := v_created + 1;
            v_logs := v_logs || jsonb_build_object(
              'import_id', p_import_id, 'row_number', v_row_num,
              'course_code', v_course_code, 'subject_code', v_subject_code,
              'action', 'created', 'status', 'success', 'message', null
            );
          ELSE
            -- ON CONFLICT DO NOTHING hit: subject exists (race condition)
            v_skipped := v_skipped + 1;
            v_logs := v_logs || jsonb_build_object(
              'import_id', p_import_id, 'row_number', v_row_num,
              'course_code', v_course_code, 'subject_code', v_subject_code,
              'action', 'skipped', 'status', 'success', 'message', 'Already exists'
            );
          END IF;
        END IF;

      ELSE
        -- Subject exists
        IF p_mode = 'create_only' THEN
          v_skipped := v_skipped + 1;
          v_logs := v_logs || jsonb_build_object(
            'import_id', p_import_id, 'row_number', v_row_num,
            'course_code', v_course_code, 'subject_code', v_subject_code,
            'action', 'skipped', 'status', 'success', 'message', 'Already exists, skipped'
          );
        ELSIF p_mode = 'update_existing' OR p_mode = 'replace_selected_scheme' THEN
          UPDATE subjects SET
            name          = v_row->>'subject_name',
            credits       = (v_row->>'credits')::INT,
            description   = v_row->>'subject_description',
            subject_type  = lower(v_row->>'subject_type'),
            is_elective   = (v_row->>'is_elective')::BOOLEAN,
            elective_group = NULLIF(v_row->>'elective_group', ''),
            is_active      = true,
            updated_at     = NOW()
          WHERE id = v_subject_id;

          v_updated := v_updated + 1;
          v_logs := v_logs || jsonb_build_object(
            'import_id', p_import_id, 'row_number', v_row_num,
            'course_code', v_course_code, 'subject_code', v_subject_code,
            'action', 'updated', 'status', 'success', 'message', null
          );
        END IF;
      END IF;

    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
      v_logs := v_logs || jsonb_build_object(
        'import_id', p_import_id, 'row_number', v_row_num,
        'course_code', v_course_code, 'subject_code', v_subject_code,
        'action', 'error', 'status', 'error', 'message', SQLERRM
      );
    END;
  END LOOP;

  -- ── Bulk insert logs ───────────────────────────────────────────────────────
  INSERT INTO academic_import_logs (import_id, row_number, course_code, subject_code, action, status, message)
  SELECT
    (l->>'import_id')::UUID,
    (l->>'row_number')::INT,
    l->>'course_code',
    l->>'subject_code',
    l->>'action',
    l->>'status',
    l->>'message'
  FROM jsonb_array_elements(v_logs) AS l;

  RETURN jsonb_build_object(
    'created', v_created,
    'updated', v_updated,
    'skipped', v_skipped,
    'failed',  v_failed
  );

EXCEPTION WHEN OTHERS THEN
  RAISE;  -- propagates to caller, Postgres auto-rolls back
END;
$$;
```

The `university_id` is passed in as `p_university_id` from the API route (fetched once before the RPC call: `SELECT id FROM universities WHERE is_active = TRUE ORDER BY created_at LIMIT 1`).

---

## Library Modules

### `lib/academic-structure/types.ts`

Defines all shared TypeScript interfaces:

```typescript
export interface ParsedRow {
  rowNumber: number
  course_code: string; course_name: string
  branch_code: string | null; branch_name: string | null
  scheme_code: string; scheme_name: string
  academic_year: string
  semester_number: number
  subject_code: string; subject_name: string
  subject_type: 'theory' | 'practical' | 'tutorial' | 'project'
  credits: number
  is_elective: boolean
  elective_group: string | null
  subject_description: string | null
}

export interface ValidationResult {
  rowNumber: number
  action: 'create' | 'update' | 'skip' | 'error'
  permanent: boolean  // true = format/content error, never reclassifiable by mode change
  message: string | null
  row: ParsedRow
}

export interface ValidationSummary {
  totalRows: number; validRows: number; invalidRows: number
  newCourses: number; newBranches: number; newSchemes: number
  newSemesters: number; newSubjects: number
  existingRecords: number; toUpdate: number; toSkip: number
}

export interface ValidationResponse {
  token: string
  summary: ValidationSummary
  results: ValidationResult[]
}

export type ImportMode = 'create_only' | 'update_existing' | 'replace_selected_scheme'

export interface SchemeScope {
  courseCode: string
  branchCode?: string
  schemeCode: string
}

export interface ImportRequest {
  fileToken: string
  mode: ImportMode
  schemeScope?: SchemeScope
}

export interface ImportSummary {
  id: string; status: string
  total_rows: number; created_rows: number
  updated_rows: number; skipped_rows: number; failed_rows: number
}

export interface SchemeSubjectsResponse {
  subjectCount: number
  subjects: Array<{ id: string; name: string; hasActiveResources: boolean }>
}
```

The `permanent` field on `ValidationResult` is the key: `permanent = true` for all format-and-content validation errors (required field missing, invalid type, out-of-range value, duplicate-within-file, elective-group missing). `permanent = false` for mode-dependent classifications (`skip`, `update`, `create` assigned based on database cross-checks). The client re-filter may only reclassify rows where `permanent === false`.

### `lib/academic-structure/excel.ts`

Handles template generation and file parsing using the `xlsx` package. No React, no browser APIs — pure Node.

**`generateTemplate(): Buffer`**

Creates a workbook with three sheets. Sheet 1 ("Academic Structure") has the 15 column headers. Sheet 2 ("Instructions") is a two-column table: column name in A, description + accepted values in B. Sheet 3 ("Sample Data") has three rows: BCA Semester 1 Theory subject, BBA Semester 1 Theory subject, B.Tech CSE Semester 1 Theory subject and one elective. Returns the workbook as a `Buffer` via `XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })`.

**`parseFile(buffer: Buffer, mimeType: string): ParsedRow[]`**

Reads the buffer with `XLSX.read(buffer, { type: 'buffer' })`. For `.xlsx`, reads sheet index 0; for CSV, reads the single sheet. Skips the header row (index 0). For each subsequent row, maps cells to the 15 column positions by column index (not by name) so that extra columns are ignored. Trims all string values after extraction. Returns raw string values; numeric coercion and boolean parsing happen in the validation engine.

Error condition: if the workbook contains no sheets or sheet 0 has no rows beyond the header, returns an empty array (the validation engine treats this as an error).

**`generateLogsWorkbook(logs: AcademicImportLog[]): Buffer`**

Builds a workbook with one sheet ("Import Logs") containing all log entries for a given import. Columns: Row #, Course Code, Subject Code, Action, Status, Message. Returns a buffer. Used by the `history/[id]` route for the Download Report feature.

### `lib/academic-structure/validator.ts`

**`validateRows(rows: ParsedRow[], mode: ImportMode, existingData: ExistingData, schemeScope?: SchemeScope): ValidationResult[]`**

`ExistingData` is:
```typescript
interface ExistingData {
  courses: Map<string, string>  // code → id
  subjects: Set<string>         // composite key strings
}
```

**Building `ExistingData.subjects`**: The subjects composite key is `course_code|branch_code|scheme_code|semester_number|subject_code`. Subjects that pre-date the scheme migration (`semesters.scheme_id IS NULL`) are keyed with an empty string for the scheme segment: `course_code|branch_code||semester_number|subject_code`. This prevents them from silently colliding with new subjects that do have a scheme. The query to build this set:

```typescript
// In validate/route.ts, the existingData fetch:
const { data: subjectRows } = await service
  .from('subjects')
  .select(`
    code,
    semesters!inner (
      semester_number,
      branch_id,
      scheme_id,
      courses!inner ( code ),
      branches ( code ),
      academic_schemes ( code )
    )
  `)

// Building the Set:
const subjects = new Set<string>()
for (const sub of subjectRows ?? []) {
  const sem = sub.semesters as any
  const courseCode  = sem.courses?.code    ?? ''
  const branchCode  = sem.branches?.code   ?? ''
  const schemeCode  = sem.academic_schemes?.code ?? ''  // empty string for NULL scheme
  const semNum      = sem.semester_number  ?? ''
  subjects.add(`${courseCode}|${branchCode}|${schemeCode}|${semNum}|${sub.code}`)
}
```

Validation rules applied in order for each row:

1. **Required field check**: `course_code`, `course_name`, `scheme_code`, `scheme_name`, `academic_year`, `semester_number`, `subject_code`, `subject_name`, `subject_type`, `credits`. Any blank → `action = 'error'`, `permanent = true`, message lists all missing fields.
2. **Type coercions**: `semester_number` parsed as integer (NaN → error, `permanent = true`, "must be a positive integer 1–20"); `credits` parsed as integer (NaN → error, `permanent = true`, "must be a positive integer 1–10").
3. **Range checks**: `semester_number` 1–20; `credits` 1–10. Violation → error, `permanent = true`.
4. **Enum check**: `subject_type` case-insensitive match against `['theory','practical','tutorial','project']`. Invalid → error, `permanent = true`.
5. **`academic_year` regex**: `/^\d{4}-(\d{2}|\d{4})$/`. Mismatch → error, `permanent = true`.
6. **`is_elective` normalisation**: `'true'/'1'/'yes'` → `true`, `'false'/'0'/'no'/''` → `false`. Anything else → error, `permanent = true`.
7. **Elective group constraint**: if `is_elective === true` and `elective_group` is blank → error, `permanent = true`.
8. **Within-file duplicate check**: composite key already seen → error, `permanent = true`, "Duplicate subject_code within the same scheme and semester in this file."
9. **Mode-specific database cross-checks** (`permanent = false` for all):
   - `create_only`: subject key exists in `existingData.subjects` → `action = 'skip'`, "Already exists, will be skipped."
   - `update_existing`: `course_code` not in `existingData.courses` → `action = 'error'`, `permanent = false`, "Course does not exist in database (required for UPDATE EXISTING mode)."
   - `replace_selected_scheme`: `scheme_code !== schemeScope.schemeCode` → `action = 'error'`, `permanent = false`, "Scheme code does not match selected scheme."

Returns `ValidationResult[]`.

### `lib/academic-structure/cache.ts`

Simple server-side in-memory cache (`Map`) keyed by `fileToken` (`crypto.randomUUID()`) holding `ParsedRow[]`. Entries expire after 15 minutes via a `setTimeout` cleanup registered on insert. The cache lives in module scope, persisting across requests within a single Node process.

```typescript
const cache = new Map<string, { rows: ParsedRow[]; expiresAt: number }>()

export function storeValidatedRows(rows: ParsedRow[]): string { ... }
export function getValidatedRows(token: string): ParsedRow[] | null { ... }
```

**Deployment note**: This cache is only valid within a single Node process. On serverless platforms (Vercel, AWS Lambda) with multiple instances, the token will be unknown to other instances. This is an accepted constraint of the current single-node deployment. If the application is later moved to a multi-process environment, replace the in-memory cache with a Supabase-backed temporary table or Redis.

---

## API Routes

All routes share this boilerplate guard:

```typescript
export const dynamic = 'force-dynamic'

const profile = await getUserProfile() as any
if (!profile || profile.role !== 'super_admin') {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}
const service = createServiceClient()
```

### `app/api/superadmin/academic-structure/template/route.ts` — GET

Calls `generateTemplate()` from `lib/academic-structure/excel.ts`. Returns the buffer as a `Response` with headers:

```
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="academic_structure_template.xlsx"
```

Error: if `generateTemplate()` throws → HTTP 500 `{ error: 'Failed to generate template' }`.

### `app/api/superadmin/academic-structure/validate/route.ts` — POST

Accepts `multipart/form-data`. Steps:

1. `const formData = await request.formData()` — if throws → 500.
2. `const file = formData.get('file') as File | null` — if null → 400 `{ error: 'No file provided' }`.
3. MIME check: accept `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `text/csv`, `application/csv`. Mismatch → 422 `{ error: 'Invalid file type' }`.
4. Size check: `.xlsx` > 10 MB → 413; `.csv` > 5 MB → 413.
5. `const buffer = Buffer.from(await file.arrayBuffer())`.
6. `parseFile(buffer, file.type)` — if throws (malformed file) → 422 `{ error: 'File could not be parsed. Ensure it is a valid .xlsx or .csv file.' }`.
7. If parsed rows array is empty → 422 `{ error: 'File contains no data rows.' }`.
8. Read `mode` from query param `?mode=create_only` (default: `create_only`). Read `schemeScope` from query param `?schemeScope=<json>` if present.
9. Fetch `existingData` from database:
   - `courses`: `SELECT id, code FROM courses WHERE code IS NOT NULL` → build `Map<code, id>`.
   - `subjects`: execute the nested join query described in `validator.ts` above → build `Set<compositeKey>`.
   - Both in a try/catch; DB error → 500 `{ error: 'Failed to load existing data: <msg>' }`.
10. `const results = validateRows(rows, mode, existingData, schemeScope)`.
11. `const token = storeValidatedRows(rows)` — stores raw `ParsedRow[]`.
12. Build `ValidationSummary` by counting `result.action` values and tracking unique course/branch/scheme/semester/subject codes.
13. Return 200: `{ token, summary, results }`.

No database writes in this handler.

### `app/api/superadmin/academic-structure/import/route.ts` — POST

Accepts JSON body `{ fileToken, mode, schemeScope? }`.

1. Validate body: `fileToken` (string, required), `mode` (enum, required), `schemeScope` required when mode is `replace_selected_scheme`. Missing/invalid → 400.
2. `const rows = getValidatedRows(fileToken)` — if null → 400 `{ error: 'Upload session expired. Please re-upload the file.' }`.
3. Fetch university: `SELECT id FROM universities WHERE is_active = TRUE ORDER BY created_at LIMIT 1`. If none → 400 `{ error: 'No active university found.' }`.
4. Insert `academic_imports` row with `status = 'processing'`. Try/catch → 500 on failure.
5. Call `service.rpc('perform_academic_import', { p_import_id, p_rows: rows, p_mode: mode, p_scheme_scope: schemeScope ?? null, p_university_id })`. Try/catch.
6. On success: update `academic_imports` with `status = 'completed'` and counts. Return 200 `{ id, status, total_rows, created_rows, updated_rows, skipped_rows, failed_rows }`.
7. On RPC error: update `academic_imports` with `status = 'failed'`, `failed_rows = rows.length`. Return 500 `{ error: rpcError.message }`. The Postgres function's `RAISE` automatically rolls back all changes inside it.
8. Call `logActivity()` with `category: 'academic_import'`, `action: mode`, `resourceId: importId`.

### `app/api/superadmin/academic-structure/scheme-subjects/route.ts` — GET

New endpoint. Query params: `courseCode` (required), `schemeCode` (required), `branchCode` (optional).

Fetches the scheme, finds all semesters linked to it, then all subjects in those semesters, and checks each for active resource references:

```typescript
const { data: scheme } = await service
  .from('academic_schemes')
  .select('id')
  .eq('code', schemeCode)
  .eq('courses.code', courseCode)  // via join
  ...

// Then fetch subjects with resource-reference check:
const { data: subjects } = await service
  .from('subjects')
  .select('id, name, code, semester_id')
  .in('semester_id', semesterIds)
  .eq('is_active', true)

// For each subject, check resources:
const hasActiveResources = await service
  .from('resources')
  .select('id', { count: 'exact', head: true })
  .eq('subject_id', subject.id)
  .or('is_published.eq.true,status.in.(approved,pending)')
```

Returns `{ subjectCount: number, subjects: Array<{ id, name, hasActiveResources }> }`.

Error: missing `courseCode` or `schemeCode` → 400. DB error → 500.

### `app/api/superadmin/academic-structure/history/route.ts` — GET

Query params: `page` (integer ≥ 1, default 1), `limit` (integer 1–100, default 20).

```typescript
const { data, count } = await service
  .from('academic_imports')
  .select('*, profiles!academic_imports_imported_by_fkey(full_name, email)', { count: 'exact' })
  .order('created_at', { ascending: false })
  .range((page - 1) * limit, page * limit - 1)
```

Try/catch; DB error → 500. Returns `{ data, total: count, page, limit }`.

### `app/api/superadmin/academic-structure/history/[id]/route.ts` — GET

This endpoint serves two purposes controlled by the `?format` query parameter:

- **Without `?format=xlsx`** (default): returns `academic_import_logs` as JSON for the inline detail table.
- **With `?format=xlsx`**: generates and returns a `.xlsx` file of the logs as a binary response.

```typescript
const { data: logs } = await service
  .from('academic_import_logs')
  .select('*')
  .eq('import_id', params.id)
  .order('row_number')

if (format === 'xlsx') {
  const buffer = generateLogsWorkbook(logs)
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="import_${params.id}.xlsx"`,
    }
  })
}
return NextResponse.json(logs ?? [])
```

The `HistoryTab` "Download Report" button calls `GET /api/superadmin/academic-structure/history/[id]?format=xlsx` and triggers `URL.createObjectURL` on the returned binary response (via `response.blob()`). No client-side xlsx parsing needed.

### `app/api/superadmin/academic-structure/assign-courses/route.ts` — GET + POST

**GET**: Returns all active admins with their assigned courses. The join is done in application code (not SQL join) to merge `admin_course_assignments` into the admin list.

Returns 200 `{ admins: Array<{id, full_name, email, assignedCourses: Course[]}>, courses: Course[] }`.

**POST**: Accepts `{ adminId: string, courseId: string, action: 'assign' | 'unassign' }`.

For `assign`:
```typescript
await service.from('admin_course_assignments').upsert(
  { admin_id: adminId, course_id: courseId, assigned_by: profile.id, is_active: true },
  { onConflict: 'admin_id,course_id' }
)
```

For `unassign`: update matching row to `is_active = false`.

Both paths call `logActivity()` with `category: 'course_assignment'`. Returns 200 `{ success: true }`.

---

## Page and Client Components

### `app/superadmin/academic-structure/page.tsx` — Server Component

```typescript
export const dynamic = 'force-dynamic'
```

Auth guard: `getUserProfile()` → if not super_admin, return the inline access-denied element (same pattern as `app/superadmin/admins/page.tsx`, not `redirect()`). Fetches initial data server-side:

- History rows (first page): direct DB query.
- All courses for filter dropdowns: DB query.
- All admins + assignments: DB query.

Passes data as props to `<AcademicStructureClient>`.

### `app/superadmin/academic-structure/AcademicStructureClient.tsx` — Client Component

Manages a tab state (`'importer' | 'history' | 'assign-courses'`) and renders one of:

- `<ImporterTab>` — drag-and-drop upload → validation → preview → confirm
- `<HistoryTab>` — import history table + detail view
- `<AssignCoursesTab>` — admin-course assignment

The tab strip uses inline styles following `CourseManager.tsx`. No Radix tabs.

### `app/superadmin/academic-structure/ImporterTab.tsx` — Client Component

**State machine**: `'idle' | 'uploading' | 'validating' | 'preview' | 'importing' | 'done'`

**Drag-and-drop zone**: `onDragOver`/`onDrop` on a `<div>`. On drop, reads `event.dataTransfer.files[0]`. A hidden `<input type="file" accept=".xlsx,.csv">` is triggered by clicking the zone. After file selection:

1. Client-side checks (extension, size). Fail → set inline error string, stay `idle`.
2. Pass → `uploading` state, build `FormData`, POST to `/api/superadmin/academic-structure/validate?mode=${mode}`.
3. Use `XMLHttpRequest` for upload progress events. Update `uploadProgress` (0–100) to drive the progress bar.
4. Response → parse JSON, set state to `preview` with `{ token, summary, results }`.

**Mode selector**: Three `<button>` elements styled as radio-style toggle. When mode changes after the initial validate call, the client issues a **second server call** to `/api/superadmin/academic-structure/validate` using the existing `fileToken` via a `POST` with `Content-Type: application/json` body `{ fileToken, mode, schemeScope? }`. The validate endpoint accepts both `multipart/form-data` (for initial upload) and `JSON` (for re-validation using an existing token). This ensures FR-3.5 database cross-checks are applied for the new mode without re-uploading the file.

The re-validation path in the validate route: if request `Content-Type` is `application/json`, read `{ fileToken, mode, schemeScope }` from the body, call `getValidatedRows(fileToken)` to retrieve cached rows, skip file parsing steps 2–7, and proceed from step 8 (fetch `existingData`) onwards.

**Preview table**: A filtered `<table>` with columns: Row #, Course, Branch, Scheme, Semester, Subject Code, Subject Name, Action badge (colour-coded), Message. Three `<select>` dropdowns filter by course, semester, and action. Renders at most 500 rows at a time; a "Show all" toggle handles larger files.

**REPLACE mode UI**: When `replace_selected_scheme` is selected, a secondary form with three `<select>` elements (Course → Branch → Scheme) appears. Selecting a scheme calls `GET /api/superadmin/academic-structure/scheme-subjects?courseCode=X&schemeCode=Y` to fetch `{ subjectCount, subjects }`. This count and list populate the confirmation dialog.

**Confirm Import button**: Disabled if any row has `action === 'error'` (regardless of `permanent` value). Tooltip via `title` attribute and `cursor: not-allowed; opacity: 0.6` when disabled. For REPLACE mode, the button opens a two-step confirmation modal (overlay `<div>`) showing the deactivated subject count and requiring explicit "Yes, deactivate N subjects" confirmation. Clicking confirm → POST `/api/superadmin/academic-structure/import`.

**Error report download**: Client-side `downloadErrorReport(results, format)` function. For `format = 'xlsx'`: dynamically imports `xlsx` (`import('xlsx')` to avoid adding to initial bundle), builds a workbook from error rows, triggers download via `URL.createObjectURL`. For `format = 'csv'`: serializes error rows using `Array.prototype.join` with commas (no extra library), creates a `Blob` with `type: 'text/csv;charset=utf-8'`, and triggers download via `URL.createObjectURL`. The UI shows a split button ("Export Errors ▾") that expands to two options: "as .xlsx" and "as .csv".

**Client re-filter rule**: When results come back from the server, any further UI-only reclassification (e.g. for display purposes before mode-change re-validation completes) only touches rows where `permanent === false`. Rows with `permanent === true` are always shown as errors regardless of mode.

### `app/superadmin/academic-structure/HistoryTab.tsx` — Client Component

Displays the history table from initial SSR props. "Load more" button fetches the next page via `/api/superadmin/academic-structure/history?page=N`. Clicking a row expands an inline detail section showing `academic_import_logs` for that import, fetched lazily from `GET /api/superadmin/academic-structure/history/[id]`. "Download Report" button calls `GET /api/superadmin/academic-structure/history/[id]?format=xlsx` and triggers `URL.createObjectURL` on the returned `blob()`.

### `app/superadmin/academic-structure/AssignCoursesTab.tsx` — Client Component

Two-panel layout: left panel lists admins, right panel (shown on admin selection) shows available courses with toggle buttons. Each toggle calls POST `/api/superadmin/academic-structure/assign-courses` immediately. Inline flash messages per-row on success/error, following the `PermissionsClient.tsx` pattern.

---

## Navigation

`app/superadmin/layout.tsx` gains one entry in `navItems`:

```typescript
{ href: '/superadmin/academic-structure', label: '📥 Academic Structure' },
```

This is the only change to the layout file.

---

## Modified Files

```
package.json                       — add "xlsx": "^0.18.5" to dependencies
app/superadmin/layout.tsx          — add Academic Structure nav item
lib/permissions.ts                 — extend ActivityLogParams.category union type
types/database.ts                  — add 5 new table types
```

The concrete change to `lib/permissions.ts` is on the `category` field of `ActivityLogParams`:

```typescript
// Before:
category: 'login' | 'resource' | 'content' | 'permission' | 'security' | 'system'

// After:
category: 'login' | 'resource' | 'content' | 'permission' | 'security' | 'system'
        | 'academic_import' | 'course_assignment'
```

---

## Error Handling — Concrete per Operation

| Operation | Failure condition | Recoverable? | Caller receives | Logged? |
|---|---|---|---|---|
| `generateTemplate()` | xlsx internal error | No | HTTP 500 `{ error: 'Failed to generate template' }` | No |
| `parseFile()` | Malformed binary / wrong format | No | HTTP 422 `{ error: 'File could not be parsed…' }` | No |
| `parseFile()` — zero rows | Empty data | No | HTTP 422 `{ error: 'File contains no data rows.' }` | No |
| DB fetch in validate | Supabase error | No | HTTP 500 `{ error: 'Failed to load existing data: <msg>' }` | Yes via `console.error` |
| `perform_academic_import` RPC | Any DB constraint / exception | No (full rollback) | HTTP 500 `{ error: rpcError.message }` | Yes via `activity_logs` |
| `academic_imports` insert before RPC | Supabase error | No | HTTP 500 | Yes via `console.error` |
| `academic_imports` status update (after RPC) | Supabase error | Yes (import already committed) | Logged, response still 200 | Yes |
| `assign-courses` upsert | Supabase error | No | HTTP 500 `{ error: dbErr.message }` | Yes via `activity_logs` |
| Cache token expired/missing | 15-min TTL exceeded | No | HTTP 400 `{ error: 'Upload session expired. Please re-upload the file.' }` | No |
| File MIME mismatch | Wrong type | No | HTTP 422 | No |
| File size exceeded | >10 MB xlsx / >5 MB csv | No | HTTP 413 | No |
| Auth check fails | No session / role ≠ super_admin | N/A | HTTP 403 | No |
| `scheme-subjects` missing params | `courseCode` or `schemeCode` absent | No | HTTP 400 `{ error: '...' }` | No |
| Re-validate with expired token | fileToken absent from cache | No | HTTP 400 `{ error: 'Upload session expired. Please re-upload.' }` | No |

All `catch` blocks use the pattern `catch (e: any) { return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 }) }`, matching the existing convention.

---

## Input Validation Rules

### File upload (server-side)
- `file` field: required; null → HTTP 400
- MIME type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` or `text/csv` or `application/csv`; mismatch → HTTP 422
- Size: `.xlsx` ≤ 10 MB; `.csv` ≤ 5 MB; exceeded → HTTP 413

### Row-level (validation engine)
| Field | Type | Required | Constraint | Failure behaviour | Permanent? |
|---|---|---|---|---|---|
| `course_code` | string | Yes | Non-blank | `action = 'error'` | Yes |
| `course_name` | string | Yes | Non-blank | `action = 'error'` | Yes |
| `branch_code` | string | No | May be blank | Stored as null | — |
| `branch_name` | string | No | May be blank | Stored as null | — |
| `scheme_code` | string | Yes | Non-blank | `action = 'error'` | Yes |
| `scheme_name` | string | Yes | Non-blank | `action = 'error'` | Yes |
| `academic_year` | string | Yes | `/^\d{4}-(\d{2}|\d{4})$/` | `action = 'error'` | Yes |
| `semester_number` | integer | Yes | 1–20 | `action = 'error'` | Yes |
| `subject_code` | string | Yes | Non-blank | `action = 'error'` | Yes |
| `subject_name` | string | Yes | Non-blank | `action = 'error'` | Yes |
| `subject_type` | enum | Yes | `theory\|practical\|tutorial\|project` | `action = 'error'` | Yes |
| `credits` | integer | Yes | 1–10 | `action = 'error'` | Yes |
| `is_elective` | boolean-like | No | `true/false/1/0/yes/no` | Blank → `false`; invalid → error | Yes |
| `elective_group` | string | Conditional | Required if `is_elective = true` | `action = 'error'` | Yes |
| `subject_description` | string | No | May be blank | Stored as null | — |

### Import request body
- `fileToken`: string, required, must exist in cache → 400
- `mode`: one of `create_only | update_existing | replace_selected_scheme` → 400
- `schemeScope.courseCode`: string, required when mode is `replace_selected_scheme` → 400
- `schemeScope.schemeCode`: string, required when mode is `replace_selected_scheme` → 400

### Assign-courses request body
- `adminId`: string UUID, required → 400
- `courseId`: string UUID, required → 400
- `action`: `'assign' | 'unassign'`, required → 400

---

## Invariant Ownership

| Invariant | Enforced by | Reason |
|---|---|---|
| Subject uniqueness within scheme/semester | Postgres `UNIQUE(semester_id, code)` | DB is the authority; application checks first for friendly errors |
| Super Admin–only access | Every API route handler | Routes use `getUserProfile()` before any DB call |
| Import atomicity | Postgres function `perform_academic_import` with `EXCEPTION` block | Supabase JS cannot issue raw `BEGIN/COMMIT` |
| Composite scheme uniqueness | Partial unique index + `UNIQUE(course_id, branch_id, code)` on `academic_schemes` | Natural key enforced at DB level; partial index handles NULL branch_id |
| Semester uniqueness per scheme | Partial unique indexes (`semesters_no_branch_unique`, `semesters_no_scheme_unique`) | Standard UNIQUE treats NULLs as distinct; partial indexes close that gap |
| Course upsert uniqueness | Partial unique index `idx_courses_university_code WHERE code IS NOT NULL` | Required for `ON CONFLICT (university_id, code)` to work |
| Branch upsert uniqueness | Partial unique index `idx_branches_course_code WHERE code IS NOT NULL` | Required for `ON CONFLICT (course_id, code)` to work |
| `is_elective → elective_group` consistency | Validation engine | Business rule; enforced before writes |
| Protected subjects (REPLACE mode) | `perform_academic_import` PL/pgSQL | Must be atomic with deactivation; checks `is_published = true OR status IN ('approved','pending')` per FR-5.3 |
| Permanent validation errors not reclassifiable | Client-side code (re-filter guard on `permanent` flag) | Format/content errors are not mode-dependent |

---

## Testability

**Unit-testable** (pure functions, no DB):
- `lib/academic-structure/validator.ts` — `validateRows()` takes plain objects, returns plain objects; can be tested with Jest and mocked `ExistingData`.
- `lib/academic-structure/excel.ts` — `parseFile()` can be tested by passing a pre-built xlsx buffer; `generateTemplate()` can be tested by parsing its own output and asserting sheet/column counts; `generateLogsWorkbook()` can be tested similarly.
- `lib/academic-structure/cache.ts` — pure in-memory operations.

**Integration-testable** (needs Supabase test instance):
- `perform_academic_import` Postgres function — test with a seeded database via `supabase start`.
- API routes — test with `fetch` against a running Next.js dev server and seeded Supabase.

**Hard to unit-test** (browser interactions):
- Drag-and-drop zone — requires browser environment; test with Playwright or Cypress.
- `XMLHttpRequest` progress tracking — mock in Jest or test only the callback logic.

---

## File Inventory

### New files
```
supabase/migrations/012_academic_structure.sql
lib/academic-structure/types.ts
lib/academic-structure/excel.ts
lib/academic-structure/validator.ts
lib/academic-structure/cache.ts
app/api/superadmin/academic-structure/template/route.ts
app/api/superadmin/academic-structure/validate/route.ts
app/api/superadmin/academic-structure/import/route.ts
app/api/superadmin/academic-structure/scheme-subjects/route.ts
app/api/superadmin/academic-structure/history/route.ts
app/api/superadmin/academic-structure/history/[id]/route.ts
app/api/superadmin/academic-structure/assign-courses/route.ts
app/superadmin/academic-structure/page.tsx
app/superadmin/academic-structure/AcademicStructureClient.tsx
app/superadmin/academic-structure/ImporterTab.tsx
app/superadmin/academic-structure/HistoryTab.tsx
app/superadmin/academic-structure/AssignCoursesTab.tsx
```

### Modified files
```
package.json                       — add "xlsx": "^0.18.5" to dependencies
app/superadmin/layout.tsx          — add Academic Structure nav item
lib/permissions.ts                 — extend ActivityLogParams.category union type
types/database.ts                  — add 5 new table types
```

---

## Edge Cases

**Duplicate file re-import (CREATE ONLY)**: The natural-key upsert in the Postgres function uses `INSERT ... ON CONFLICT DO NOTHING` for create-only mode. All rows resolve to `action = 'skipped'`. The `academic_imports` row records `created_rows = 0, skipped_rows = N`. This satisfies AC-8.

**Subject with active resource reference in REPLACE mode**: The Postgres function checks `EXISTS (SELECT 1 FROM resources WHERE subject_id = s.id AND (is_published = true OR status IN ('approved','pending')))` before marking a subject inactive, matching FR-5.3 exactly. If the check is true, the subject is left active and logged as `action = 'preserved'`. This satisfies AC-11.

**Blank branch fields for courses without branches**: `branch_code` and `branch_name` are nullable. The hierarchy lookup uses `branch_id = NULL` for scheme and semester lookups when no branch is provided. The partial unique index on `academic_schemes (course_id, code) WHERE branch_id IS NULL` enforces uniqueness for branch-less courses.

**Cache expiry during import**: If the user waits more than 15 minutes between validating and confirming, the token is gone. The import endpoint returns HTTP 400 with a clear message. The UI shows this error and returns to `idle` state.

**Malformed `academic_year` in CSV**: CSV values may come with surrounding whitespace or quotes. `parseFile()` trims all string values after extraction. The regex validator then applies.

**Large files (up to 2,000 rows)**: The validation engine iterates once; the DB cross-check fetches all existing course codes and subject composite keys in two bulk queries (not per-row). The Postgres function processes rows in a single function call. This avoids N+1 patterns and meets the 15-second NFR-2 target.

**Concurrent imports**: `ON CONFLICT DO NOTHING` / `ON CONFLICT DO UPDATE` in the Postgres function handles concurrent inserts for subjects; course/branch upserts are idempotent (`DO UPDATE SET name = EXCLUDED.name`).

**Legacy subjects without scheme_id**: Subjects inserted before this migration have `semesters.scheme_id = NULL`. The validator keys them with an empty scheme segment in the composite key string. This prevents false-positive duplicate detection against newly-imported subjects that have an explicit scheme.

**Course code is NULL**: Some existing `courses` rows may have `code = NULL`. The partial unique index `WHERE code IS NOT NULL` ensures `ON CONFLICT (university_id, code)` only applies to rows where code is provided. For NULL-code courses, the function falls back to `ON CONFLICT (university_id, name)`.

---

## Review Findings — Responses

### Finding 1 (HIGH): Missing unique indexes on courses and branches
**Addressed.** Added `idx_courses_university_code ON courses(university_id, code) WHERE code IS NOT NULL` and `idx_branches_course_code ON branches(course_id, code) WHERE code IS NOT NULL` to the migration. The function's course/branch upsert logic is redesigned to use a SELECT-first approach for NULL-code rows, with explicit fallback to the name-based conflict target.

### Finding 2 (HIGH): DROP CONSTRAINT without name
**Addressed.** The migration now explicitly names the constraint: `DROP CONSTRAINT IF EXISTS semesters_course_id_semester_number_key` followed by `ADD CONSTRAINT semesters_course_branch_scheme_semester_key UNIQUE (course_id, branch_id, scheme_id, semester_number)`.

### Finding 3 (HIGH): NULL uniqueness in semesters UNIQUE constraint
**Addressed.** Added two partial unique indexes: `semesters_no_branch_unique ON semesters(course_id, scheme_id, semester_number) WHERE branch_id IS NULL` and `semesters_no_scheme_unique ON semesters(course_id, branch_id, semester_number) WHERE scheme_id IS NULL`. These enforce uniqueness for the NULL-column cases that the standard UNIQUE constraint cannot cover.

### Finding 4 (HIGH): semesters.scheme_id FK never added
**Addressed.** Added `ALTER TABLE semesters ADD CONSTRAINT fk_semesters_scheme FOREIGN KEY (scheme_id) REFERENCES academic_schemes(id)` explicitly in the migration, after the `academic_schemes` table definition.

### Finding 5 (HIGH): REPLACE mode UI uses wrong endpoint for subject count
**Addressed.** Added a new endpoint `GET /api/superadmin/academic-structure/scheme-subjects` returning `{ subjectCount, subjects: [{id, name, hasActiveResources}] }`. Added to File Inventory. The `ImporterTab` REPLACE mode UI now calls this endpoint when a scheme is selected.

### Finding 6 (HIGH): ExistingData.subjects query unspecified
**Addressed.** The validator design now specifies the exact Supabase nested-select query (`subjects` → `semesters!inner` → `courses!inner` + `branches` + `academic_schemes`) and the NULL-scheme handling rule (empty string for the scheme segment of legacy subjects). The query is reproduced in both the `validator.ts` and `validate/route.ts` sections.

### Finding 7 (MEDIUM): REPLACE mode resource protection check too narrow
**Addressed.** The Postgres function's deactivation check now matches FR-5.3: `is_published = true OR status IN ('approved', 'pending')`. Both the PL/pgSQL block and the Edge Cases section reflect this.

### Finding 8 (MEDIUM): Client-side mode reclassification skips DB cross-checks
**Addressed.** The mode-change handler now issues a second server call to `/api/superadmin/academic-structure/validate` using the existing `fileToken` in a JSON body. The validate endpoint accepts both `multipart/form-data` (initial upload) and `application/json` (re-validation with token + new mode), skipping file parsing for the token-based path.

### Finding 9 (MEDIUM): Error report download missing CSV path
**Addressed.** The `downloadErrorReport(results, format)` function now has two described paths: `format='xlsx'` uses dynamic `import('xlsx')`, and `format='csv'` uses `Array.prototype.join` → `Blob('text/csv;charset=utf-8')` → `URL.createObjectURL`. The UI shows a split button with both options.

### Finding 10 (MEDIUM): ValidationResult.action conflates permanent errors with mode-dependent classifications
**Addressed.** Added `permanent: boolean` field to `ValidationResult` in `types.ts`. Validation rules section now explicitly marks each error type as `permanent = true` (format/content) or `permanent = false` (mode-dependent). The client re-filter guard rule is documented: only reclassify rows where `permanent === false`.

### Finding 11 (MEDIUM): History [id] route has two contradictory descriptions
**Addressed.** The first (client-side xlsx) description is removed. The design now describes only the server-side `?format=xlsx` path. The HistoryTab section explicitly states the button calls `GET .../history/[id]?format=xlsx` and uses `response.blob()` + `URL.createObjectURL`.

### Finding 12 (NIT): Auth guard pattern claim imprecise
**Addressed.** The Overview now says "For the new academic-structure page, the auth guard returns an inline access-denied element (the same pattern as `admins/page.tsx` and `approvals/page.tsx`) rather than calling `redirect()`." The blanket claim about all existing pages is removed.

### Finding 13 (NIT): perform_academic_import function body prose-only
**Addressed.** The full PL/pgSQL function body is now provided, including: the REPLACE-mode deactivation block with the resource-protection check, the per-row loop using `jsonb_array_elements`, the per-entity upsert logic with mode branching, the inner `EXCEPTION` block per row for per-row error isolation (so a single bad row doesn't abort the whole import), and the bulk log insert at the end.

### Finding 14 (NIT): ActivityLogParams.category extension not shown as a diff
**Addressed.** The Modified Files section now shows the exact before/after for the `category` field in `lib/permissions.ts`.

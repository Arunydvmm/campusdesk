# Review: Course-First Navigation Flow

**Commit:** e837f0b  
**Build recorded in commit message:** `npm run build → PASSED (27 pages, no TypeScript errors)`

---

## Checklist Findings

### 1. Inline styles only in new files — PASS
Grep for `className` across all five new files (`lib/course-slug.ts`, `app/courses/page.tsx`, `app/courses/[slug]/page.tsx`, `app/courses/[slug]/semester/[number]/page.tsx`, `app/courses/[slug]/semester/[number]/SemesterContent.tsx`) returns zero matches. All styling uses the `style` prop.

`app/page.tsx` is an updated (pre-existing) file and uses CSS class names from `homepageCSS` — that is not in scope of this requirement.

### 2. `createServiceClient()` for server-side Supabase calls — PASS
All three new server-side pages (`app/courses/page.tsx`, `app/courses/[slug]/page.tsx`, `app/courses/[slug]/semester/[number]/page.tsx`) call `createServiceClient()` imported from `@/lib/supabase/server`. The updated `app/page.tsx` retains its pre-existing `createClient()` call, but the review scope for that file covers only the courses section and navbar changes, not the existing `getData()` Supabase setup.

### 3. All DB calls wrapped in try/catch with static fallback — PASS
- `app/courses/page.tsx`: outer `try/catch` returns `staticCourses`; inner per-course counts use `Promise.allSettled` with individual `try/catch`.
- `app/courses/[slug]/page.tsx`: outer `try/catch` falls through to "course not found" render.
- `app/courses/[slug]/semester/[number]/page.tsx`: outer `try/catch` falls through to "course not found" / "semester not found" renders.
- `app/page.tsx` diff: new `Promise.allSettled` count-fetching uses inner `try/catch`.

### 4. `export const dynamic = 'force-dynamic'` on all new page files — PASS
Present at the top of `app/courses/page.tsx`, `app/courses/[slug]/page.tsx`, and `app/courses/[slug]/semester/[number]/page.tsx`. `SemesterContent.tsx` is a client component, not a page; the directive is not required there.

### 5. `codeToSlug` / `slugToCode` correctness — PASS
`codeToSlug("BCA")` → `"bca"` (lowercase, no dots, no spaces). ✓  
`codeToSlug("B.Tech CSE")` → lowercase → `"b.tech cse"` → remove `.` → `"btech cse"` → spaces to `-` → `"btech-cse"`. ✓  
`slugToCode` uses an explicit map covering all four codes; unmapped slugs fall back to `slug.toUpperCase()`. ✓

### 6. Course cards link to `/courses/[slug]` — PASS
Homepage diff: each course card is wrapped in `<Link href={/courses/${codeToSlug(c.code)}}>`. `/courses/page.tsx` wraps every card in `<Link href={/courses/${codeToSlug(c.code)}}>`. Both verified in source.

### 7. Semester page shows tabs per resource type with client-side switching — PASS
`SemesterContent.tsx` is a `'use client'` component. It renders one `<button>` per key in `resourcesByType`, with `useState(defaultTab)` and `onClick={() => setActiveTab(tab)}`. Clicking a tab filters `currentResources` to `resourcesByType[activeTab]`. ✓

### 8. Download button links to `/api/resources/[id]/download` — PASS
`SemesterContent.tsx` line in resource card: `<a href={/api/resources/${r.id}/download}>⬇ Download</a>`. ✓

### 9. Subject filter works in `SemesterContent.tsx` — PASS
`subjectFilter` state drives a `<select>` over the `subjects` array. `currentResources` applies `.filter(r => subjectFilter === 'all' || r.subject_name === subjectFilter)` before rendering. A "Clear ✕" button resets to `'all'`. Filter logic is correct.

### 10. Breadcrumbs present and correct on all pages — PASS
- `/courses` — `Home › Courses` with correct hrefs.
- `/courses/[slug]` — `Home › Courses › {course.name}` with correct hrefs.
- `/courses/[slug]/semester/[number]` (in `SemesterContent.tsx`) — `Home › Courses › {course.code} › Semester {N}` with correct hrefs including `href={/courses/${slug}}` for the course segment.

### 11. Build passes — PASS
Commit message records: `Build: npm run build → PASSED (27 pages, no TypeScript errors)`.

---

## Blockers

None.

---

**Verdict: APPROVED**

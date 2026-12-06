<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## DB-outage fallback (catalog manifest)

Public pages survive a Supabase outage via a JSON catalog mirrored to GitHub:

- `lib/manifest.ts` — types + `getManifest()` (cached fetch of the manifest URL) + filter/shape helpers.
- `lib/manifest-sync.ts` — `buildManifest()` snapshots published+approved resources + taxonomy; `syncManifestToGitHub()` pushes it via the GitHub Contents API; `scheduleManifestSync()` runs post-response via Next `after()`.
- Sync triggers: resource upload/edit/delete, publish/unpublish, approvals (API routes + server actions), plus `GET /api/cron/sync-manifest` (protect with `CRON_SECRET`; add a Vercel cron in `vercel.json`).
- Fallbacks wired into: homepage, `/notes`, `/pyqs`, `/syllabus`, `ResourceTypePage` (solved-papers/study-material/lab-manuals), `/search`, `/courses` + slug + semester pages, `/resources/[id]` (detail + related + metadata), and `/api/resources/[id]/download` (redirects to file_url — Drive links work with DB down).
- contact/privacy/terms already fall back to hardcoded content when `cms_content` is unreachable.

Required env vars (Vercel):
- `MANIFEST_GITHUB_TOKEN` — fine-grained PAT, Contents: Read & Write on the manifest repo
- `MANIFEST_GITHUB_REPO` — `owner/repo`
- `MANIFEST_GITHUB_BRANCH` (default `main`), `MANIFEST_GITHUB_PATH` (default `catalog/manifest.json`)
- `MANIFEST_URL` optional override; `CRON_SECRET` for the cron endpoint

Note: the manifest repo can be the same public repo — it only contains public catalog metadata. For private repos, `MANIFEST_URL`/token auth on raw fetch may not work; keep the repo public or use `MANIFEST_URL` pointing at a public raw file.

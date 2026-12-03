# 🚀 Quick Deploy Guide

## ONE COMMAND TO FIX & DEPLOY:

```cmd
fix-and-deploy.bat
```

That's it! This will:
1. Add required `export const dynamic = 'force-dynamic'` to all pages
2. Commit and push to GitHub  
3. Trigger Vercel auto-deployment

---

## THEN: Add Supabase API Keys to Vercel

### Get Your Keys:
1. https://dgqjupwvmpjcwmhwuvvk.supabase.co
2. Settings → API → "Project API keys" section
3. Copy both JWT tokens (starting with `eyJhbGci...`):
   - `anon` `public` 
   - `service_role` `secret` (click Reveal)

### Add to Vercel:
Vercel Project → Settings → Environment Variables:

```
NEXT_PUBLIC_SUPABASE_URL = https://dgqjupwvmpjcwmhwuvvk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJhbGci... (anon key)
SUPABASE_SERVICE_ROLE_KEY = eyJhbGci... (service_role key)
NEXTAUTH_SECRET = campusdesk-production-secret-key-123456789
NODE_ENV = production
```

Vercel will auto-redeploy after you save these.

---

## FINALLY: Create Super Admin

1. Sign up on your deployed site
2. Supabase → Table Editor → `profiles` table
3. Find your row, change `role` from `student` to `super_admin`
4. Save

## ✅ DONE! Your site is live! 🎉

See `DEPLOY_INSTRUCTIONS.md` for detailed troubleshooting.

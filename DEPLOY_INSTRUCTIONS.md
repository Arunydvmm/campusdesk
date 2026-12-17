# 🚀 CampusDeskAKTU Deployment Instructions

## Current Status
✅ Database: Fully set up in Supabase (14 tables, RLS policies, seed data)
✅ Code: 85+ files, 20,000+ lines completed
✅ GitHub: Latest code pushed
⚠️ Vercel Build: Failing due to Next.js 16 prerendering requirements

## 🔧 Fix & Deploy (DO THIS NOW)

### Step 1: Run the Fix Script

Open Command Prompt in `d:\campusdesk` and run:

```cmd
fix-and-deploy.bat
```

This will:
- Add `export const dynamic = 'force-dynamic'` to all pages
- Commit and push to GitHub
- Trigger Vercel auto-deployment

### Step 2: Get Supabase API Keys

While the build runs, get your **Legacy API Keys**:

1. Go to: https://dgqjupwvmpjcwmhwuvvk.supabase.co
2. Click **Settings** (⚙️ icon, bottom left sidebar)
3. Click **API** in the left menu
4. Find the **"Project API keys"** section (scroll down if needed)
5. You'll see two JWT tokens (very long strings starting with `eyJhbGci...`):
   - **`anon` `public`** - visible immediately
   - **`service_role` `secret`** - click **"Reveal"** button to show

📋 **Copy both keys** - you'll need them in Step 3!

### Step 3: Add Environment Variables to Vercel

Once the build succeeds:

1. Go to your Vercel project: https://vercel.com/dashboard
2. Select `campusdesk` project
3. Go to **Settings** → **Environment Variables**
4. Add these 5 variables:

```
NEXT_PUBLIC_SUPABASE_URL
Value: https://dgqjupwvmpjcwmhwuvvk.supabase.co

NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: eyJhbGci... (paste the anon public key from Step 2)

SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGci... (paste the service_role secret key from Step 2)

NEXTAUTH_SECRET
Value: campusdesk-production-secret-key-123456789

NODE_ENV
Value: production
```

5. Click **Save** for each variable
6. Vercel will **auto-redeploy** with the new environment variables

### Step 4: Create Your Super Admin Account

After deployment succeeds:

1. Go to your deployed site (Vercel will show the URL)
2. Click **Sign Up** and create an account
3. Go to Supabase Dashboard → **Table Editor**
4. Find the **`profiles`** table
5. Find your user row (by email)
6. Click the **`role`** cell
7. Change from `student` to `super_admin`
8. Click **Save**

### Step 5: Test Your Site! 🎉

You should now be able to:
- ✅ Log in as Super Admin
- ✅ Access all three portals (Student, Admin, Super Admin)
- ✅ Upload resources
- ✅ Manage approvals
- ✅ View analytics
- ✅ Manage CMS content

---

## 📊 What's Been Built

### Three Complete Portals:
1. **Student Portal** (`/student`)
   - Browse resources (Notes, PYQs, Syllabus)
   - Bookmark & download
   - Submit queries
   - View notifications

2. **Admin Portal** (`/admin`)
   - Upload resources
   - Manage own uploads
   - View statistics

3. **Super Admin Portal** (`/super-admin`)
   - Approve/reject resources
   - Manage universities, courses, subjects
   - View analytics & reports
   - CMS management

### Database (Supabase):
- 14 tables with relationships
- 50+ RLS policies
- Seed data: AKTU, 4 courses, 26 semesters, 16 subjects, 6 resource types

### Features:
- ✅ Authentication (Sign up, Sign in, Sign out)
- ✅ Role-based access (Student, Admin, Super Admin)
- ✅ Resource upload with approval workflow
- ✅ Dynamic academic structure (University → Course → Semester → Subject)
- ✅ Search & filtering
- ✅ Bookmarks & downloads tracking
- ✅ Query/support system
- ✅ Notifications
- ✅ Analytics dashboard
- ✅ CMS for homepage

---

## 🐛 Troubleshooting

### Build Still Failing?
Check the Vercel build logs. Common issues:
- Missing environment variables
- API keys not added yet
- Syntax errors in page files

### Can't Find Legacy API Keys?
In Supabase dashboard:
1. Go to Settings → API
2. Look for section "Configuration" or "Project API keys"
3. NOT the "Publishable/Secret keys" (those are different!)
4. The keys you need start with `eyJhbGci...` and are very long

### Site Deployed But Can't Log In?
1. Check browser console for errors
2. Verify environment variables are set correctly in Vercel
3. Make sure Supabase URL and keys match exactly
4. Try redeploying after adding variables

### "Unauthorized" Errors?
- RLS policies are enabled - this is correct!
- Make sure you're logged in
- Check your profile role in Supabase Table Editor

---

## 🎯 Next Steps (Optional)

After basic deployment works:

1. **Google Drive Integration** (optional)
   - Set up Google Cloud project
   - Enable Drive API
   - Add credentials to Vercel

2. **Custom Domain**
   - Add your domain in Vercel settings
   - Configure DNS records

3. **Email Configuration**
   - Set up SMTP for password resets
   - Configure in Supabase Auth settings

4. **Performance Optimization**
   - Add caching
   - Optimize images
   - Set up CDN

---

## 📞 Support

If you encounter issues:
1. Check Vercel build logs
2. Check browser console for errors
3. Verify all environment variables are set
4. Make sure database migrations were run successfully

---

**Let's get it deployed! Run `fix-and-deploy.bat` now!** 🚀

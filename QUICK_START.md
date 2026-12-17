# 🚀 CampusDeskAKTU - Quick Start Checklist

Follow these steps in order to get CampusDeskAKTU running locally.

---

## ✅ Prerequisites Check

Before starting, verify you have installed:
- [ ] Node.js (v18 or later) - `node --version`
- [ ] npm - `npm --version`
- [ ] Git - `git --version`

---

## 📦 Step 1: Install Dependencies (5 minutes)

```bash
cd d:\campusdesk
npm install
```

**Expected Result**: All packages installed without errors.

**If errors occur**: Delete `node_modules` and `package-lock.json`, then run `npm install` again.

---

## 🗄️ Step 2: Set Up Supabase (15-20 minutes)

### A. Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in
3. Click **"New Project"**
4. Enter:
   - Name: `campusdesk`
   - Database Password: (create strong password - SAVE IT!)
   - Region: (closest to you)
5. Wait ~2 minutes for provisioning

### B. Get Credentials

1. In Supabase dashboard, go to **Settings** → **API**
2. Copy these values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **Anon public key**: `eyJ...`
   - **Service role key**: `eyJ...` (keep secret!)

### C. Run Migrations

**Option 1: Using Supabase CLI** (Recommended)
```bash
npm install -g supabase
supabase login
supabase link --project-ref your-project-ref
supabase db push
```

**Option 2: Manual (if CLI fails)**
1. Open Supabase dashboard → **SQL Editor**
2. Copy content from `supabase/migrations/001_initial_schema.sql`
3. Paste and click **"Run"**
4. Repeat for `002_row_level_security.sql`
5. Repeat for `003_seed_data.sql`

### D. Verify Setup

1. Go to **Table Editor** in Supabase
2. You should see 35+ tables (profiles, universities, courses, resources, etc.)

---

## 🗂️ Step 3: Set Up Google Drive API (20-30 minutes)

### Method A: Service Account (Recommended)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create new project: "CampusDeskAKTU"
3. Enable **Google Drive API**
4. Go to **APIs & Services** → **Credentials**
5. Click **Create Credentials** → **Service Account**
6. Fill details, grant **Editor** role
7. Create and download JSON key
8. Extract `client_email` and `private_key` from JSON

### Method B: OAuth2 (Alternative)

1. In Google Cloud Console, go to **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Application type: **Web application**
4. Add redirect URI: `http://localhost:3000/api/auth/callback/google`
5. Copy **Client ID** and **Client Secret**
6. Use [OAuth2 Playground](https://developers.google.com/oauthplayground) to get refresh token

### Create Root Folder

1. Go to [Google Drive](https://drive.google.com)
2. Create folder: "CampusDeskAKTU"
3. Right-click → **Share**
4. If service account: Share with `service-account-email@project.iam.gserviceaccount.com`
5. Grant **Editor** permission
6. Copy folder ID from URL: `https://drive.google.com/drive/folders/FOLDER_ID_HERE`

---

## ⚙️ Step 4: Configure Environment (5 minutes)

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Google Drive (Service Account method)
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
GOOGLE_DRIVE_ROOT_FOLDER_ID=your-folder-id-here

# OR Google Drive (OAuth2 method)
GOOGLE_DRIVE_CLIENT_ID=your-client-id
GOOGLE_DRIVE_CLIENT_SECRET=your-client-secret
GOOGLE_DRIVE_REFRESH_TOKEN=your-refresh-token
GOOGLE_DRIVE_ROOT_FOLDER_ID=your-folder-id-here

# App URLs
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# Generate this with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
NEXTAUTH_SECRET=your-generated-secret-here
NEXTAUTH_URL=http://localhost:3000
```

---

## 🎨 Step 5: Install shadcn/ui (10 minutes)

```bash
npx shadcn-ui@latest init
```

Configuration:
- TypeScript: **Yes**
- Style: **Default**
- Base color: **Slate**
- CSS variables: **Yes**

Install components:
```bash
npx shadcn-ui@latest add button card input label textarea select dialog dropdown-menu table tabs toast badge form alert skeleton pagination popover sheet checkbox radio-group calendar
```

---

## 👤 Step 6: Create Super Admin Account (5 minutes)

### In Supabase Dashboard:

1. Go to **Authentication** → **Users**
2. Click **"Add User"**
3. Enter:
   - Email: `admin@campusdesk.com` (or your email)
   - Password: (create strong password)
4. Click **"Create User"**
5. Copy the user ID
6. Go to **Table Editor** → **profiles**
7. Click **"Insert" → "Insert row"**
8. Enter:
   - `id`: (paste user ID)
   - `email`: `admin@campusdesk.com`
   - `full_name`: `Super Admin`
   - `role`: `super_admin`
   - `is_active`: `true`
9. Click **"Save"**

---

## 🚀 Step 7: Start Development Server (1 minute)

```bash
npm run dev
```

Visit: **http://localhost:3000**

---

## ✅ Verification Checklist

### Database
- [ ] 35+ tables visible in Supabase Table Editor
- [ ] Universities table has AKTU entry
- [ ] Resource types table has 9 types (Notes, PYQs, etc.)
- [ ] Website settings table has entries

### Authentication
- [ ] Can sign in at http://localhost:3000/sign-in
- [ ] Super Admin account works
- [ ] Redirects to /super-admin after login

### Google Drive
- [ ] "CampusDeskAKTU" folder exists in Google Drive
- [ ] Folder is shared with service account (if applicable)
- [ ] Folder ID is in .env.local

---

## 🐛 Common Issues

### "Database connection failed"
✅ **Fix**: Check Supabase URL and keys in `.env.local`

### "Module not found"
✅ **Fix**: Run `npm install` again

### "Port 3000 already in use"
✅ **Fix**: Run `npm run dev -- -p 3001`

### "RLS policy prevents access"
✅ **Fix**: Verify user role in profiles table is `super_admin`

### "Google Drive upload failed"
✅ **Fix**: 
- Verify Drive API is enabled
- Check credentials in `.env.local`
- Ensure folder is shared with service account

---

## 🎯 What's Next?

After successful setup:

1. ✅ You have a working development environment
2. ✅ Database is fully configured
3. ✅ Super Admin account is ready

**Now you can**:
- Start building features (see [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md))
- Add more admin users
- Configure the website through CMS
- Upload resources
- Test the approval workflow

---

## 📚 Additional Resources

- **[SETUP_GUIDE.md](docs/SETUP_GUIDE.md)** - Detailed setup instructions
- **[DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md)** - Implementation plan
- **[PROJECT_STATUS.md](docs/PROJECT_STATUS.md)** - Current status
- **[README.md](README.md)** - Project overview

---

## 🆘 Need Help?

1. Check documentation in `/docs` folder
2. Review Supabase dashboard logs
3. Check browser console for errors
4. Verify all environment variables are set
5. Ensure all migrations ran successfully

---

**Ready to build! 🚀**

**Estimated setup time**: 60-70 minutes total
**Current progress**: Foundation phase (60% complete)
**Next step**: Continue Phase 1 implementation

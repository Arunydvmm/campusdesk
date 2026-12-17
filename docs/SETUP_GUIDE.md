# CampusDeskAKTU - Complete Setup Guide

This guide will help you set up CampusDeskAKTU for local development.

---

## Prerequisites

Ensure you have the following installed:

- **Node.js** (v18 or later) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js) or **yarn**
- **Git** - [Download](https://git-scm.com/)
- **A code editor** (VS Code recommended)

---

## 1. Install Dependencies

Navigate to the project directory and install all required packages:

```bash
cd d:\campusdesk
npm install
```

This will install all dependencies listed in `package.json`.

### Additional Dependencies to Install

If not already in package.json, install these manually:

```bash
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs
npm install zod lucide-react recharts framer-motion
npm install date-fns clsx tailwind-merge class-variance-authority
npm install googleapis pdfjs-dist
npm install react-hook-form @hookform/resolvers
npm install sonner
npm install --save-dev supabase
```

---

## 2. Set Up Supabase

### Create a Supabase Project

1. Go to [supabase.com](https://supabase.com/)
2. Sign up or log in
3. Click "New Project"
4. Fill in:
   - Project name: `campusdesk`
   - Database password: (create a strong password - save it!)
   - Region: (choose closest to your location)
5. Wait for project to be provisioned (~2 minutes)

### Get Supabase Credentials

1. In your Supabase project dashboard, go to **Settings** > **API**
2. Copy the following:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **Anon public key** (starts with `eyJ...`)
   - **Service role key** (starts with `eyJ...` - keep this secret!)

### Run Database Migrations

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Link your project:
```bash
supabase login
supabase link --project-ref your-project-ref
```
(Find your project ref in Supabase dashboard URL)

3. Run migrations:
```bash
supabase db push
```

Alternatively, run migrations manually in Supabase SQL Editor:
1. Go to **SQL Editor** in Supabase dashboard
2. Copy content from `supabase/migrations/001_initial_schema.sql`
3. Paste and click "Run"
4. Repeat for `002_row_level_security.sql`
5. Repeat for `003_seed_data.sql`

### Configure Authentication

1. In Supabase dashboard, go to **Authentication** > **Providers**
2. Enable **Email** provider
3. Configure email templates if desired
4. For social logins (optional):
   - Enable Google, GitHub, etc.
   - Add OAuth credentials

---

## 3. Set Up Google Drive API

### Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project: "CampusDeskAKTU"
3. Enable **Google Drive API**:
   - Search for "Google Drive API"
   - Click "Enable"

### Create OAuth2 Credentials

**Option A: Service Account (Recommended for production)**

1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **Service Account**
3. Fill in service account details
4. Click "Create and Continue"
5. Grant role: **Editor** (or specific Drive roles)
6. Click "Done"
7. Click on the created service account
8. Go to **Keys** tab
9. Click **Add Key** > **Create New Key**
10. Choose **JSON** format
11. Save the downloaded JSON file securely
12. Extract from JSON:
    - `client_email`
    - `private_key`

**Option B: OAuth2 Client (For development)**

1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. Application type: **Web application**
4. Name: "CampusDeskAKTU"
5. Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
6. Click "Create"
7. Copy **Client ID** and **Client Secret**

### Get Refresh Token (OAuth2 method)

1. Use OAuth2 Playground: https://developers.google.com/oauthplayground/
2. Click the gear icon (settings)
3. Check "Use your own OAuth credentials"
4. Enter your Client ID and Client Secret
5. In "Step 1", select: `https://www.googleapis.com/auth/drive.file`
6. Click "Authorize APIs"
7. Sign in with Google account
8. Click "Exchange authorization code for tokens"
9. Copy the **Refresh Token**

### Create Root Folder in Google Drive

1. Go to [Google Drive](https://drive.google.com/)
2. Create a folder: "CampusDeskAKTU"
3. Right-click folder > "Share"
4. If using service account: Share with service account email
5. Grant "Editor" permission
6. Copy the folder ID from URL:
   - URL: `https://drive.google.com/drive/folders/FOLDER_ID`
   - Copy `FOLDER_ID`

---

## 4. Configure Environment Variables

Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your credentials:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Google Drive API Configuration (OAuth2 method)
GOOGLE_DRIVE_CLIENT_ID=your-client-id
GOOGLE_DRIVE_CLIENT_SECRET=your-client-secret
GOOGLE_DRIVE_REFRESH_TOKEN=your-refresh-token
GOOGLE_DRIVE_ROOT_FOLDER_ID=your-root-folder-id

# OR Google Drive API Configuration (Service Account method)
GOOGLE_SERVICE_ACCOUNT_EMAIL=service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
GOOGLE_DRIVE_ROOT_FOLDER_ID=your-root-folder-id

# Application URLs
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# Session Secret (generate a random string)
NEXTAUTH_SECRET=your-random-secret-string
NEXTAUTH_URL=http://localhost:3000
```

**Generate NEXTAUTH_SECRET:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 5. Create Super Admin Account

After running migrations and starting the app:

### Method A: Through Supabase Dashboard

1. Go to **Authentication** > **Users** in Supabase
2. Click "Add User"
3. Enter email and password
4. Create user
5. Go to **Table Editor** > `profiles`
6. Find the new user
7. Set `role` to `'super_admin'`
8. Set `is_active` to `true`

### Method B: Through SQL

Run this in Supabase SQL Editor:

```sql
-- Create auth user
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@campusdesk.com',
  crypt('YourStrongPassword123!', gen_salt('bf')),
  NOW(),
  NOW(),
  NOW()
) RETURNING id;

-- Use the returned ID in the next query
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  role,
  is_active
) VALUES (
  'USER_ID_FROM_ABOVE',
  'admin@campusdesk.com',
  'Super Admin',
  'super_admin',
  true
);
```

---

## 6. Run the Development Server

Start the Next.js development server:

```bash
npm run dev
```

The application should now be running at: **http://localhost:3000**

---

## 7. Verify Setup

### Check Database

1. Open Supabase dashboard
2. Go to **Table Editor**
3. Verify tables exist:
   - profiles
   - universities
   - courses
   - resources
   - etc.

### Check Authentication

1. Go to http://localhost:3000
2. Try signing in with Super Admin credentials
3. Should redirect to Super Admin dashboard

### Check Google Drive

1. Sign in as Super Admin
2. Try uploading a test resource
3. Check if file appears in Google Drive folder

---

## 8. Install shadcn/ui Components

The project uses shadcn/ui for UI components. Install them as needed:

```bash
npx shadcn-ui@latest init
```

Configuration:
- TypeScript: Yes
- Style: Default
- Base color: Slate
- Global CSS: `app/globals.css`
- CSS variables: Yes
- Tailwind config: `tailwind.config.ts`
- Components: `@/components`
- Utils: `@/lib/utils`

Add components:
```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card
npx shadcn-ui@latest add input
npx shadcn-ui@latest add label
npx shadcn-ui@latest add textarea
npx shadcn-ui@latest add select
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add table
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add form
npx shadcn-ui@latest add alert
npx shadcn-ui@latest add skeleton
npx shadcn-ui@latest add pagination
npx shadcn-ui@latest add popover
npx shadcn-ui@latest add sheet
npx shadcn-ui@latest add checkbox
npx shadcn-ui@latest add radio-group
npx shadcn-ui@latest add calendar
```

---

## 9. Project Structure Overview

```
campusdesk/
├── app/                      # Next.js App Router
│   ├── (public)/            # Public pages
│   ├── admin/               # Admin portal
│   ├── super-admin/         # Super Admin portal
│   ├── student/             # Student dashboard
│   ├── api/                 # API routes
│   └── layout.tsx           # Root layout
├── components/              # React components
│   ├── ui/                  # shadcn/ui components
│   ├── public/              # Public website components
│   ├── admin/               # Admin portal components
│   ├── super-admin/         # Super Admin components
│   └── student/             # Student dashboard components
├── lib/                     # Library code
│   ├── supabase/           # Supabase clients
│   ├── google-drive/       # Google Drive integration
│   ├── auth/               # Authentication utilities
│   └── validations/        # Zod schemas
├── services/                # Business logic services
├── hooks/                   # Custom React hooks
├── types/                   # TypeScript types
├── utils/                   # Utility functions
├── supabase/               # Supabase migrations
│   └── migrations/         # SQL migration files
├── public/                 # Static assets
└── docs/                   # Documentation
```

---

## 10. Common Issues & Troubleshooting

### Issue: "Database connection failed"
- **Solution**: Check Supabase URL and keys in `.env.local`
- Verify Supabase project is active

### Issue: "Google Drive upload failed"
- **Solution**: 
  - Verify Google Drive API is enabled
  - Check credentials in `.env.local`
  - Ensure root folder exists and is shared with service account
  - Check folder ID is correct

### Issue: "Module not found"
- **Solution**: Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then reinstall

### Issue: "RLS policy prevents access"
- **Solution**: 
  - Verify user role is set correctly in profiles table
  - Check RLS policies in Supabase
  - Ensure user is authenticated

### Issue: "Port 3000 already in use"
- **Solution**: 
  - Kill process using port 3000
  - Or run on different port: `npm run dev -- -p 3001`

---

## 11. Next Steps

After setup is complete:

1. ✅ Verify all systems are working
2. 📚 Read `DEVELOPMENT_ROADMAP.md` for implementation status
3. 👨‍💻 Begin development following the roadmap phases
4. 🧪 Test features as you build them
5. 📝 Update documentation as needed

---

## 12. Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Google Drive API Documentation](https://developers.google.com/drive)
- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

---

## Support

For issues or questions during development, refer to:
- Project documentation in `/docs`
- Code comments
- Supabase dashboard logs
- Browser developer console

---

**Happy Coding! 🚀**

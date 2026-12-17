# 🔐 Environment Variables Guide

## Required Variables for Vercel Deployment

Add these in **Vercel Dashboard → Project Settings → Environment Variables**

### 1. Supabase Configuration

```bash
# Your Supabase Project URL
NEXT_PUBLIC_SUPABASE_URL=https://dgqjupwvmpjcwmhwuvvk.supabase.co

# Supabase Anon Key (JWT token starting with eyJhbGci...)
# Get from: Supabase Dashboard → Settings → API → Project API keys → anon/public
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...

# Supabase Service Role Key (JWT token starting with eyJhbGci...)
# Get from: Supabase Dashboard → Settings → API → Project API keys → service_role (click Reveal)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
```

### 2. Authentication

```bash
# Secret key for NextAuth (any random string, 32+ characters recommended)
NEXTAUTH_SECRET=campusdesk-production-secret-key-123456789

# Node environment
NODE_ENV=production
```

### 3. Super Admin Auto-Creation (Optional but Recommended)

```bash
# Super Admin Email
SUPER_ADMIN_EMAIL=admin@campusdesk.com

# Super Admin Password (use a strong password!)
SUPER_ADMIN_PASSWORD=YourStrongPassword123!

# Super Admin Name (optional, defaults to "Super Administrator")
SUPER_ADMIN_NAME=CampusDeskAKTU Administrator
```

---

## 🎯 Auto-Create Super Admin

### Method 1: Using Vercel Serverless Function (Automatic)

After adding the environment variables above, the super admin will be created automatically on first deployment.

### Method 2: Manual Script (If needed)

If the automatic creation fails, run this locally:

```bash
# Install tsx if not already installed
npm install -g tsx

# Set environment variables in .env.local
# Then run:
npm run create-superadmin
```

---

## 🔑 Access URLs

After deployment:

| Role | URL | Credentials |
|------|-----|-------------|
| **Super Admin** | `/superadmin` | Use SUPER_ADMIN_EMAIL & SUPER_ADMIN_PASSWORD |
| **Admin** | `/admin` | Create via Super Admin panel |
| **Student** | `/student` | Sign up at `/sign-up` |

---

## 📋 Complete Environment Variables Checklist

Copy this to Vercel:

```bash
# === REQUIRED ===
NEXT_PUBLIC_SUPABASE_URL=https://dgqjupwvmpjcwmhwuvvk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
NEXTAUTH_SECRET=campusdesk-production-secret-key-123456789
NODE_ENV=production

# === SUPER ADMIN (Recommended) ===
SUPER_ADMIN_EMAIL=admin@campusdesk.com
SUPER_ADMIN_PASSWORD=ChangeThisToAStrongPassword123!
SUPER_ADMIN_NAME=CampusDeskAKTU Administrator
```

---

## 🔒 Security Best Practices

1. **Never commit** `.env` files to Git
2. Use **strong passwords** (16+ characters, mixed case, numbers, symbols)
3. **Change default passwords** immediately after first login
4. Keep **service role key secret** - it has full database access
5. Rotate keys periodically

---

## ⚠️ Important Notes

### Finding Supabase API Keys

The keys you need are **JWT tokens** (long strings ~500 characters starting with `eyJhbGci...`)

**✅ CORRECT Keys Location:**
- Supabase Dashboard → Settings (⚙️) → API
- Look for **"Project API keys"** section
- Two keys: `anon public` and `service_role secret`

**❌ WRONG Keys (Don't use these):**
- `sb_publishable_...` (Vercel integration key)
- `sb_secret_...` (Vercel integration key)
- These are for Vercel's Supabase integration, not direct API access

### Super Admin Password Change

To change the super admin password later:

1. **In Vercel:**
   - Go to Environment Variables
   - Update `SUPER_ADMIN_PASSWORD`
   - Redeploy

2. **In Supabase:**
   - Go to Authentication → Users
   - Find the super admin user
   - Click "..." → Reset Password
   - Or use SQL: `UPDATE auth.users SET encrypted_password = crypt('newpassword', gen_salt('bf')) WHERE email = 'admin@campusdesk.com';`

---

## 🧪 Testing

After deployment:

1. Visit `/superadmin`
2. Login with SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD
3. You should see the Super Admin Dashboard
4. Create test admin and student accounts

---

## 🆘 Troubleshooting

### "Invalid credentials" error
- Check SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD are correct
- Ensure user was created (check Supabase → Authentication → Users)
- Try resetting password in Supabase dashboard

### Super admin redirected to student dashboard
- Check `profiles` table - role should be `super_admin` not `student`
- Run: `UPDATE profiles SET role = 'super_admin' WHERE email = 'your-email@example.com';`

### Environment variables not working
- Make sure you selected **Production, Preview, Development** when adding
- Redeploy after adding variables
- Check Vercel logs for errors

---

## 📞 Need Help?

Check:
1. Vercel deployment logs
2. Supabase logs (Logs Explorer)
3. Browser console for frontend errors
4. Network tab for API failures

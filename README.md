# 🎓 CampusDeskAKTU

**Your Complete Academic Resource Hub for AKTU Students**

CampusDeskAKTU is a comprehensive, production-ready platform providing academic resources including notes, previous year questions, solved papers, assignments, practicals, lab manuals, and university updates for AKTU students.

---

## ✨ Features

### 🌐 Public Website
- Browse and download academic resources without registration
- Dynamic course, semester, and subject pages
- Global resource search
- Latest AKTU updates and announcements
- Responsive design for all devices
- SEO-optimized content

### 👨‍🎓 Student Dashboard
- Optional registration for personalized features
- Bookmark favorite resources
- Track download history
- Submit and track support queries
- Receive notifications
- Manage profile

### 👨‍💼 Admin Portal
- Upload academic resources (Notes, PYQs, Solved Papers, etc.)
- Submit content for approval
- Track submission status
- View rejection reasons and resubmit
- Manage assigned student queries
- Reply to students with internal notes
- View limited analytics
- Category-based access control

### 🔐 Super Admin Portal
- **Complete Platform Control**
- Approve/reject all admin submissions
- Publish/unpublish resources
- Manage dynamic academic structure (Universities, Courses, Branches, Semesters, Subjects, Units)
- Create and manage admin accounts with granular permissions
- Full CMS for website management
- Advertisement management with analytics
- Student and query management
- Comprehensive analytics and reporting
- Audit logs and monitoring
- Google Drive sync management

### 📂 Key Capabilities

- **Dynamic Academic Structure**: No hardcoding - manage all courses, semesters, and subjects through the database
- **Strict Approval Workflow**: NO admin changes go live without Super Admin approval
- **Google Drive Integration**: Automatic folder creation, PDF storage, versioning, and sync
- **Version Control**: Complete history for all resources and CMS content
- **Role-Based Access Control**: Enforced at database level with Row Level Security
- **Complete CMS**: Manage website content, images, navigation without code changes
- **Advertisement System**: Schedule and track ads with performance analytics
- **Query Management**: Comprehensive support ticket system with assignments and escalation
- **Real-time Notifications**: For approvals, rejections, queries, and updates
- **Analytics Dashboard**: Detailed insights for admins and super admins
- **Audit Logging**: Track all sensitive operations

---

## 🛠️ Technology Stack

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui**
- **Lucide React** (Icons)
- **Framer Motion** (Animations)
- **Recharts** (Analytics)

### Backend
- **Next.js Server Actions**
- **Next.js Route Handlers**
- **Supabase PostgreSQL**
- **Supabase Authentication**
- **Row Level Security (RLS)**

### Integrations
- **Google Drive API** (File Storage)
- **PDF.js** (PDF Preview)

### Additional
- **Zod** (Validation)
- **React Hook Form**
- **date-fns** (Date utilities)

---

## 📋 Requirements

- Node.js 18+ 
- npm or yarn
- Supabase account
- Google Cloud account (for Drive API)
- Git

---

## 🚀 Quick Start

### 1. Clone Repository
```bash
git clone <repository-url>
cd campusdesk
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Environment Variables
```bash
cp .env.example .env.local
```
Edit `.env.local` with your credentials. See [Setup Guide](docs/SETUP_GUIDE.md) for details.

### 4. Set Up Supabase
1. Create Supabase project
2. Run database migrations from `supabase/migrations/`
3. Add credentials to `.env.local`

### 5. Set Up Google Drive API
1. Create Google Cloud project
2. Enable Google Drive API
3. Create service account or OAuth2 credentials
4. Add credentials to `.env.local`

### 6. Run Development Server
```bash
npm run dev
```

Visit **http://localhost:3000**

---

## 📚 Documentation

- **[Setup Guide](docs/SETUP_GUIDE.md)** - Complete setup instructions
- **[Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)** - Implementation status and task breakdown
- **[Database Schema](supabase/migrations/)** - SQL migrations and schema documentation

---

## 🏗️ Project Structure

```
campusdesk/
├── app/                     # Next.js App Router
│   ├── (public)/           # Public pages (no auth required)
│   ├── admin/              # Admin portal
│   ├── super-admin/        # Super Admin portal
│   ├── student/            # Student dashboard
│   └── api/                # API routes
├── components/             # React components
│   ├── ui/                 # shadcn/ui components
│   ├── public/             # Public site components
│   ├── admin/              # Admin portal components
│   ├── super-admin/        # Super Admin components
│   └── student/            # Student components
├── lib/                    # Core library code
│   ├── supabase/          # Supabase clients
│   ├── google-drive/      # Google Drive integration
│   ├── auth/              # Authentication utilities
│   └── validations/       # Zod schemas
├── services/              # Business logic
├── hooks/                 # Custom React hooks
├── types/                 # TypeScript definitions
├── utils/                 # Utility functions
├── supabase/             # Database
│   └── migrations/       # SQL migrations
└── docs/                 # Documentation
```

---

## 🔐 User Roles

### Public Users
- Browse all published resources
- Search and filter content
- Download PDFs
- View AKTU updates
- Submit queries

### Students (Authenticated)
- All public user features
- Bookmark resources
- Track downloads
- Manage queries
- Receive notifications

### Admins
- Upload resources
- Submit content changes
- Track approvals
- Manage assigned queries
- View submission analytics
- **Cannot** publish directly
- **Cannot** bypass approval workflow

### Super Admins
- Complete platform authority
- Approve/reject submissions
- Manage admins and permissions
- Configure academic structure
- Manage website CMS
- Manage advertisements
- Access all analytics and audit logs

---

## 🔒 Security Features

- **Row Level Security (RLS)**: Database-level access control
- **Server-side Authorization**: Never trust frontend
- **Category-based Permissions**: Admins restricted to assigned categories
- **Approval Workflow**: Prevents unauthorized publishing
- **Audit Logging**: Track sensitive operations
- **Secure File Storage**: Google Drive with controlled access
- **Input Validation**: Zod schemas for all forms
- **SQL Injection Prevention**: Parameterized queries
- **XSS Protection**: Sanitized outputs

---

## 🎨 Design Principles

- **Premium Academic Platform**: Not a generic dashboard
- **Responsive Design**: Desktop, tablet, and mobile optimized
- **Accessibility**: WCAG compliant components
- **Performance**: Optimized images, code splitting, caching
- **User Experience**: Clear navigation, loading states, error handling
- **Consistency**: Shared design system across all portals

---

## 📊 Database

### Core Tables (35+ total)
- **Authentication**: profiles, roles, permissions
- **Academic**: universities, courses, branches, semesters, subjects, units
- **Resources**: resources, versions, files, types
- **Approval**: approval_requests, history, revisions
- **Google Drive**: folders, file_mappings, sync_jobs
- **CMS**: website_settings, pages, sections, media, navigation
- **Ads**: advertisements, placements, analytics
- **Support**: queries, messages, assignments
- **User Features**: bookmarks, notifications, audit_logs

---

## 🔄 Approval Workflow

1. **Admin Submission**: Admin uploads resource or content change
2. **Pending State**: Content saved as pending revision (not public)
3. **Notification**: Super Admin receives approval request
4. **Review**: Super Admin reviews submission
5. **Decision**:
   - **Approve**: Content goes live
   - **Reject**: Content stays unpublished, admin notified
   - **Request Modification**: Admin can edit and resubmit
6. **History**: All actions logged with timestamps and notes

---

## 🗂️ Google Drive Integration

### Automatic Folder Structure
```
CampusDeskAKTU/
└── Resources/
    └── BCA/
        └── Semester 1/
            └── Mathematics/
                ├── Notes/
                ├── PYQs/
                ├── Solved Papers/
                └── Assignments/
```

- Dynamically generated from database structure
- Automatic folder creation on upload
- File versioning support
- Sync job monitoring
- Error handling and retries

---

## 📈 Analytics

### Admin Dashboard
- My submissions count
- Approval statistics
- Assigned queries
- Resolution metrics

### Super Admin Dashboard
- Total resources
- Total downloads
- Active students
- Query statistics
- Popular courses/subjects
- Advertisement CTR
- Drive storage usage
- Admin performance
- Downloadable reports

---

## 🧪 Testing

```bash
# TypeScript check
npm run type-check

# Linting
npm run lint

# Build
npm run build
```

---

## 🚢 Deployment

### Recommended: Vercel

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Environment Variables (Production)
- Supabase production credentials
- Google Drive production account
- Secure NEXTAUTH_SECRET
- Production URLs

See [Setup Guide](docs/SETUP_GUIDE.md) for detailed deployment instructions.

---

## 🤝 Contributing

1. Follow the development roadmap
2. Maintain code quality standards
3. Write meaningful commit messages
4. Test before committing
5. Update documentation

---

## 📝 Development Status

**Current Phase**: Foundation (Phase 1)

**Progress**: ~5% Complete

See [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md) for detailed status.

### Completed
- ✅ Database schema (35+ tables)
- ✅ Row Level Security policies
- ✅ Seed data
- ✅ Project structure
- ✅ Documentation

### In Progress
- 🔄 Core library files
- 🔄 Authentication implementation
- 🔄 UI components setup

### Pending
- ⏳ Admin portal
- ⏳ Super Admin portal
- ⏳ Google Drive integration
- ⏳ Public website
- ⏳ Student dashboard
- ⏳ CMS system
- ⏳ Advertisement management
- ⏳ Query system
- ⏳ Notifications
- ⏳ Analytics

---

## 🎯 Key Differentiators

✨ **Dynamic Academic Structure** - Add universities, courses, semesters without code changes

🔒 **Strict Approval Workflow** - Database-enforced content approval

📁 **Automatic Drive Organization** - Folder structure mirrors academic hierarchy

🎨 **Full Website CMS** - Super Admin controls all website content

📊 **Comprehensive Analytics** - Track usage, performance, and engagement

🔐 **Enterprise-grade Security** - RLS, audit logs, role-based access

📱 **Fully Responsive** - Optimized for all devices

⚡ **High Performance** - Optimized images, caching, code splitting

---

## 📞 Support

For setup issues or questions:
1. Check [Setup Guide](docs/SETUP_GUIDE.md)
2. Review [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
3. Check Supabase dashboard logs
4. Review browser console for errors

---

## 📄 License

[Add your license here]

---

## 🙏 Acknowledgments

Built with:
- Next.js
- Supabase
- shadcn/ui
- Google Drive API
- And many other amazing open-source projects

---

**CampusDeskAKTU** - Empowering Academic Excellence 🎓


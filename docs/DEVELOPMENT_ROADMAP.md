# CampusDeskAKTU - Complete Development Roadmap

## Project Status: FOUNDATION PHASE STARTED

This document tracks the complete implementation of CampusDeskAKTU - a production-ready AKTU student resource and university management platform.

---

## ✅ COMPLETED

### Foundation & Setup
- [x] Next.js project initialized with TypeScript
- [x] Project structure created
- [x] Environment variables template (.env.example)
- [x] Complete database schema designed (001_initial_schema.sql)
  - 35+ tables covering all requirements
  - Authentication & roles
  - Dynamic academic structure
  - Resources & versioning
  - Approval workflow
  - Google Drive integration
  - Website CMS
  - Advertisements
  - Student queries
  - Notifications & audit logs
- [x] Row Level Security policies (002_row_level_security.sql)
  - Comprehensive RLS for all tables
  - Role-based access control
  - Helper functions for permissions
- [x] Seed data with examples (003_seed_data.sql)
  - AKTU university
  - BCA, B.Tech, MCA courses
  - Branches, semesters, subjects
  - Resource types
  - Website settings
  - Navigation menus

---

## 🔄 IN PROGRESS

### Phase 1: Foundation, Database, Authentication & RBAC

#### Supabase Setup
- [ ] Create Supabase project
- [ ] Run database migrations
- [ ] Configure authentication providers
- [ ] Test RLS policies
- [ ] Create service role for backend operations

#### Core Library Files
- [ ] `lib/supabase/client.ts` - Browser client
- [ ] `lib/supabase/server.ts` - Server client
- [ ] `lib/supabase/middleware.ts` - Auth middleware
- [ ] `lib/auth/session.ts` - Session management
- [ ] `lib/auth/permissions.ts` - Permission checks
- [ ] `lib/validations/schemas.ts` - Zod validation schemas

#### Type Definitions
- [ ] `types/database.ts` - Supabase generated types
- [ ] `types/auth.ts` - Auth types
- [ ] `types/resources.ts` - Resource types
- [ ] `types/approval.ts` - Approval workflow types
- [ ] `types/cms.ts` - CMS types

---

## 📋 PENDING

### Phase 1 (Continued)

#### shadcn/ui Components Setup
- [ ] Install and configure shadcn/ui
- [ ] Add required components:
  - button, card, input, label, textarea
  - select, checkbox, radio-group
  - dialog, dropdown-menu, sheet
  - table, tabs, toast, badge
  - form, alert, skeleton
  - pagination, calendar, popover

#### Authentication Implementation
- [ ] Sign up page
- [ ] Sign in page
- [ ] Password reset flow
- [ ] Email verification
- [ ] Protected route middleware
- [ ] Role-based redirects

#### Utility Functions
- [ ] `utils/cn.ts` - Class name merger
- [ ] `utils/format.ts` - Date, number formatting
- [ ] `utils/validation.ts` - Validation helpers
- [ ] `utils/file.ts` - File handling utilities

---

### Phase 2: Admin Portal, Super Admin Portal & Approval Workflow

#### Admin Portal (`app/admin/`)
- [ ] Layout with navigation
- [ ] Dashboard
  - Submission statistics
  - Pending approvals count
  - Rejected submissions
  - Assigned queries
- [ ] Resource Management
  - Upload resources form
  - Multi-file support
  - Metadata fields (dynamic academic structure)
  - File validation
  - Preview before submission
  - Edit draft resources
  - View submission history
  - Track approval status
  - View rejection reasons
  - Resubmit rejected resources
- [ ] Query Management
  - View assigned queries
  - Reply to students
  - Add internal notes
  - Change query status
  - Escalate queries
  - Query history
- [ ] Profile Management
- [ ] Notifications center

#### Super Admin Portal (`app/super-admin/`)
- [ ] Layout with advanced navigation
- [ ] Dashboard
  - Complete platform statistics
  - Resource analytics
  - User analytics
  - Query statistics
  - Advertisement analytics
  - Drive storage usage
- [ ] Academic Structure Management
  - Universities CRUD
  - Courses CRUD
  - Branches CRUD
  - Semesters CRUD
  - Subjects CRUD
  - Units CRUD
  - Resource types CRUD
  - Academic years management
- [ ] Approval Management
  - Pending approvals queue
  - Review interface
  - Approve/reject/request modification
  - Reviewer notes
  - Approval history
  - Bulk operations
- [ ] Resource Management
  - View all resources
  - Edit any resource
  - Publish/unpublish
  - Delete resources
  - Version history
  - Rollback functionality
- [ ] Admin User Management
  - Create admin accounts
  - Assign permissions
  - Category-based access control
  - Suspend/reactivate admins
  - View admin activity
- [ ] Student Management
  - View all students
  - Manage accounts
  - View activity
- [ ] Query Management
  - View all queries
  - Assign/reassign queries
  - Reply to queries
  - Escalation handling
  - Query analytics

#### Approval Workflow System
- [ ] Server Actions for approvals
  - Submit for approval
  - Review submission
  - Approve with notes
  - Reject with reasons
  - Request modifications
- [ ] Versioning system
  - Save pending revisions
  - Compare versions
  - Publish approved version
  - Rollback capability
- [ ] Notification triggers
  - New approval request
  - Approval granted
  - Rejection notification
  - Modification requested
- [ ] Audit logging
  - All approval actions
  - Reviewer information
  - Timestamps
  - Change history

---

### Phase 3: Google Drive Integration & Resource Library

#### Google Drive Service
- [ ] `services/google-drive.ts`
  - OAuth2 authentication
  - Service account setup
  - Folder creation
  - File upload
  - File retrieval
  - File deletion
  - Sharing permissions
  - Error handling
  - Retry logic

#### Automatic Folder Structure
- [ ] Dynamic folder generation
  - Read academic structure from database
  - Generate folder hierarchy
  - Cache folder IDs
  - Handle folder creation on-demand
- [ ] Folder mapping service
  - Store folder paths
  - Map to academic entities
  - Sync folder structure

#### Upload System
- [ ] Admin upload interface
  - File selection
  - Progress indicators
  - Metadata form
  - Preview
  - Multi-file upload
- [ ] Upload processing
  - Validate file (type, size)
  - Generate unique resource ID
  - Determine target folder
  - Upload to staging area
  - Store Drive file ID
  - Create approval request
- [ ] Post-approval processing
  - Move to published folder
  - Update file permissions
  - Update resource status
  - Trigger notifications

#### Resource Library
- [ ] Public resource pages
  - Notes page
  - PYQs page
  - Solved papers page
  - Assignments page
  - Practicals page
  - Lab manuals page
  - Syllabus page
- [ ] Resource listing
  - Dynamic filters
  - Search functionality
  - Sorting options
  - Pagination
  - Loading states
- [ ] Resource detail page
  - Resource information
  - PDF preview (PDF.js)
  - Download button
  - Related resources
  - Breadcrumbs
- [ ] Download system
  - Secure download endpoint
  - Access validation
  - Download logging
  - Analytics tracking

#### Background Sync Jobs
- [ ] Sync job processor
  - Queue system
  - Job status tracking
  - Error handling
  - Retry mechanism
- [ ] Monitoring dashboard
  - View active jobs
  - View failed jobs
  - Retry failed jobs
  - Sync status

---

### Phase 4: Public Website, CMS, Advertisements & SEO

#### Public Website (`app/(public)/`)
- [ ] Homepage
  - Hero section (CMS-driven)
  - Global search
  - Course shortcuts
  - Latest AKTU updates
  - Recently uploaded resources
  - Popular notes
  - Popular PYQs
  - Important announcements
  - Academic categories
  - Important links
  - Advertisement placements
  - Professional footer
- [ ] Dynamic course pages
  - Course overview
  - Semesters list
  - Resource categories
- [ ] Dynamic semester pages
  - Subjects list
  - Resource types
  - Quick access
- [ ] Dynamic subject pages
  - Units
  - Available resources
  - Resource breakdown
- [ ] AKTU updates page
  - Announcements
  - Examination schedules
  - Important notices
- [ ] About page (CMS-driven)
- [ ] Contact page (CMS-driven)

#### Website CMS (Super Admin)
- [ ] CMS Dashboard
- [ ] Website Settings
  - Site name, tagline
  - Logo upload
  - Favicon upload
  - Contact information
  - Social links
  - Theme colors
  - Maintenance mode
- [ ] Homepage Manager
  - Hero section editor
  - Section management
  - Add/edit/remove sections
  - Reorder sections
  - Section visibility
  - Preview changes
  - Save drafts
  - Publish changes
- [ ] Page Editor
  - About page
  - Contact page
  - Custom pages
  - Content blocks
  - Rich text editor
  - Image upload
  - SEO settings
- [ ] Media Library
  - Upload images
  - Organize media
  - Replace images
  - Delete unused media
  - Image optimization
- [ ] Navigation Manager
  - Header menu
  - Footer menu
  - Add/edit/remove items
  - Reorder items
  - Icons
- [ ] Banner Manager
  - Announcement banners
  - Popups
  - Schedule display
  - Dismiss behavior
- [ ] Revision History
  - View all changes
  - Restore previous versions
  - Compare versions

#### Advertisement Management (Super Admin Only)
- [ ] Advertisement Dashboard
  - Active ads
  - Scheduled ads
  - Expired ads
  - Performance metrics
- [ ] Create Advertisement
  - Ad details
  - Image upload (desktop/mobile)
  - Destination URL
  - Placement selection
  - Priority
  - Scheduling
  - Activation
- [ ] Ad Placements
  - Homepage top
  - Homepage sidebar
  - Homepage bottom
  - Resource sidebar
  - Resource bottom
  - In-content
- [ ] Analytics
  - Impressions tracking
  - Click tracking
  - CTR calculation
  - Performance reports
- [ ] Public ad display
  - Placement components
  - Responsive display
  - Click handling
  - Impression logging
  - Sponsored label

#### SEO Implementation
- [ ] Dynamic metadata
  - Page titles
  - Meta descriptions
  - Open Graph tags
  - Twitter cards
- [ ] Sitemap generation
  - Dynamic routes
  - Resource pages
  - Update frequency
- [ ] Robots.txt
- [ ] Canonical URLs
- [ ] Structured data (JSON-LD)
  - Organization
  - Educational content
  - Breadcrumbs

---

### Phase 5: Student Features, Queries, Notifications & Analytics

#### Student Dashboard (`app/student/`)
- [ ] Layout
- [ ] Dashboard home
  - Quick stats
  - Recent activity
  - Bookmarked resources
  - Query status
- [ ] Profile Management
  - Edit profile
  - Change password
  - Preferences
- [ ] Bookmarks
  - View bookmarks
  - Remove bookmarks
  - Quick access
- [ ] Download History
  - Recently downloaded
  - Date filters
  - Re-download
- [ ] Query Management
  - Submit new query
  - View submitted queries
  - Query details
  - Chat interface
  - Attachments
  - Status tracking
- [ ] Notifications
  - View notifications
  - Mark as read
  - Filter by type

#### Query System
- [ ] Public query form (unauthenticated)
- [ ] Student query form (authenticated)
- [ ] Query categories
- [ ] File attachments
- [ ] Query number generation
- [ ] Admin assignment logic
- [ ] Query chat interface
- [ ] Internal notes (admin-only)
- [ ] Status transitions
- [ ] Escalation workflow
- [ ] Email notifications
- [ ] Query analytics

#### Notification System
- [ ] Notification service
  - Create notification
  - Send to user(s)
  - Mark as read
  - Delete notifications
- [ ] Notification types
  - Approval requests
  - Approval decisions
  - Query assignments
  - Query replies
  - Query status changes
  - Announcements
  - System notifications
- [ ] Notification UI
  - Bell icon with count
  - Dropdown menu
  - Notification list
  - Mark all as read
  - Real-time updates (polling)
- [ ] Email notifications
  - Email templates
  - Send via Supabase
  - Unsubscribe option

#### Analytics & Reporting
- [ ] Admin Analytics
  - My submissions
  - Approval rate
  - Pending approvals
  - Assigned queries
  - Query resolution time
- [ ] Super Admin Analytics
  - Total resources
  - Total downloads
  - Total students
  - Total queries
  - Popular subjects
  - Popular courses
  - Popular resources
  - Resource type breakdown
  - Query category breakdown
  - Admin performance
  - Advertisement performance
  - Drive storage usage
- [ ] Charts (Recharts)
  - Line charts
  - Bar charts
  - Pie charts
  - Area charts
- [ ] Export functionality
  - CSV export
  - PDF reports

---

## 🚀 DEPLOYMENT & TESTING

### Testing
- [ ] TypeScript compilation
- [ ] ESLint checks
- [ ] Build verification
- [ ] Database migration testing
- [ ] Authentication testing
  - Sign up
  - Sign in
  - Sign out
  - Password reset
- [ ] Role-based access testing
  - Public access
  - Student access
  - Admin access
  - Super Admin access
- [ ] Approval workflow testing
  - Submit for approval
  - Approve
  - Reject
  - Modify
- [ ] Google Drive testing
  - Folder creation
  - File upload
  - File download
  - Sync jobs
- [ ] CMS testing
  - Edit content
  - Preview
  - Publish
- [ ] Query system testing
  - Submit query
  - Assign query
  - Reply to query
  - Resolve query
- [ ] Mobile responsiveness
  - Homepage
  - Admin portal
  - Super Admin portal
  - Student dashboard
  - Resource pages

### Documentation
- [ ] README.md
  - Project overview
  - Features list
  - Technology stack
- [ ] SETUP.md
  - Prerequisites
  - Local development setup
  - Supabase setup
  - Google Drive API setup
  - Environment variables
  - Running locally
- [ ] DEPLOYMENT.md
  - Vercel deployment
  - Environment variables
  - Domain setup
  - Database migrations
- [ ] API_DOCUMENTATION.md
  - Server Actions
  - Route Handlers
  - Webhooks
- [ ] USER_MANUAL.md
  - Admin guide
  - Super Admin guide
  - Student guide

### Deployment
- [ ] Environment setup
  - Production Supabase project
  - Google Drive production account
  - Environment variables
- [ ] Vercel deployment
  - Connect repository
  - Configure build settings
  - Add environment variables
  - Deploy
- [ ] Domain configuration
- [ ] SSL certificate
- [ ] Database migration (production)
- [ ] Seed production data
- [ ] Create Super Admin account
- [ ] Performance optimization
  - Image optimization
  - Code splitting
  - Caching strategy
- [ ] Monitoring setup
  - Error tracking
  - Performance monitoring
  - Analytics

---

## 📦 DEPENDENCIES TO INSTALL

### Core Dependencies
```json
{
  "@supabase/supabase-js": "^2.38.0",
  "@supabase/auth-helpers-nextjs": "^0.8.7",
  "zod": "^3.22.4",
  "lucide-react": "^0.294.0",
  "recharts": "^2.10.3",
  "framer-motion": "^10.16.16",
  "date-fns": "^2.30.0",
  "clsx": "^2.0.0",
  "tailwind-merge": "^2.1.0",
  "class-variance-authority": "^0.7.0",
  "googleapis": "^128.0.0",
  "pdfjs-dist": "^3.11.174",
  "react-hook-form": "^7.49.2",
  "@hookform/resolvers": "^3.3.2",
  "sonner": "^1.2.0"
}
```

### Dev Dependencies
```json
{
  "supabase": "^1.123.4"
}
```

---

## 🎯 CRITICAL REMINDERS

1. **NO HARDCODING**: Academic structure must be 100% dynamic from database
2. **APPROVAL WORKFLOW**: Strictly enforce - no admin changes go live without Super Admin approval
3. **GOOGLE DRIVE SECURITY**: Never expose credentials in frontend or repository
4. **RLS ENFORCEMENT**: Never trust frontend permissions - always enforce server-side
5. **ADMIN PERMISSIONS**: Category-based access control for admins
6. **VERSION CONTROL**: Maintain version history for all resources and CMS content
7. **AUDIT LOGGING**: Log all sensitive operations
8. **ERROR HANDLING**: Comprehensive error handling and user feedback
9. **RESPONSIVE DESIGN**: Test on desktop, tablet, and mobile
10. **ACCESSIBILITY**: Follow WCAG guidelines

---

## 📞 NEXT STEPS

1. Install remaining npm dependencies
2. Set up Supabase project and run migrations
3. Configure Google Drive API credentials
4. Begin Phase 1 implementation: Core library files and authentication
5. Build shadcn/ui component library
6. Implement authentication flows
7. Continue through each phase systematically

---

## 📝 NOTES

- This is a HEAVY, production-ready application
- Estimated development time: 60-80 hours for complete implementation
- Must be tested thoroughly before production deployment
- Requires external services: Supabase (PostgreSQL, Auth) and Google Drive API
- Performance optimization should be ongoing throughout development

---

**Last Updated**: Phase 1 Foundation Started
**Progress**: ~5% Complete (Database schema designed, project initialized)

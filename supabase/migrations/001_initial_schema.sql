-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- AUTHENTICATION & ROLES
-- =====================================================

-- User roles enum
CREATE TYPE user_role AS ENUM ('student', 'admin', 'super_admin');

-- User profiles table
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    role user_role DEFAULT 'student',
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin permissions and category assignments
CREATE TABLE admin_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    semester_id UUID REFERENCES semesters(id) ON DELETE CASCADE,
    resource_type_id UUID REFERENCES resource_types(id) ON DELETE CASCADE,
    can_manage_updates BOOLEAN DEFAULT false,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ACADEMIC STRUCTURE (Dynamic - No Hardcoding)
-- =====================================================

-- Universities
CREATE TABLE universities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    short_name TEXT,
    description TEXT,
    logo_url TEXT,
    website TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Courses (e.g., BCA, B.Tech, MCA)
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    university_id UUID NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT,
    duration_years INTEGER,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(university_id, name)
);

-- Branches (e.g., Computer Science, Electronics)
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(course_id, name)
);

-- Semesters
CREATE TABLE semesters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    semester_number INTEGER NOT NULL,
    name TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(course_id, semester_number)
);

-- Subjects
CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    semester_id UUID NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    credits INTEGER,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(semester_id, code)
);

-- Units within subjects
CREATE TABLE units (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    unit_number INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(subject_id, unit_number)
);

-- Resource types (dynamic - Notes, PYQs, etc.)
CREATE TABLE resource_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Academic years
CREATE TABLE academic_years (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    year TEXT NOT NULL UNIQUE,
    start_date DATE,
    end_date DATE,
    is_current BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- RESOURCES & CONTENT
-- =====================================================

-- Resource approval status
CREATE TYPE approval_status AS ENUM ('draft', 'pending', 'approved', 'rejected', 'archived');

-- Main resources table
CREATE TABLE resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    
    -- Academic classification
    university_id UUID REFERENCES universities(id),
    course_id UUID REFERENCES courses(id),
    branch_id UUID REFERENCES branches(id),
    semester_id UUID REFERENCES semesters(id),
    subject_id UUID REFERENCES subjects(id),
    unit_id UUID REFERENCES units(id),
    academic_year_id UUID REFERENCES academic_years(id),
    resource_type_id UUID NOT NULL REFERENCES resource_types(id),
    
    -- Content
    tags TEXT[],
    file_url TEXT,
    file_size BIGINT,
    file_type TEXT,
    page_count INTEGER,
    
    -- Status and visibility
    status approval_status DEFAULT 'draft',
    is_published BOOLEAN DEFAULT false,
    published_at TIMESTAMPTZ,
    
    -- Metadata
    view_count INTEGER DEFAULT 0,
    download_count INTEGER DEFAULT 0,
    
    -- Ownership
    created_by UUID NOT NULL REFERENCES profiles(id),
    updated_by UUID REFERENCES profiles(id),
    published_by UUID REFERENCES profiles(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Resource versions (for version control and rollback)
CREATE TABLE resource_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    
    -- Versioned fields
    title TEXT NOT NULL,
    description TEXT,
    file_url TEXT,
    file_size BIGINT,
    tags TEXT[],
    
    -- Version metadata
    change_description TEXT,
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(resource_id, version_number)
);

-- Resource files mapping (for multi-file resources)
CREATE TABLE resource_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_size BIGINT,
    file_type TEXT,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- APPROVAL WORKFLOW
-- =====================================================

-- Approval request types
CREATE TYPE approval_entity_type AS ENUM ('resource', 'website_content', 'announcement', 'media');

-- Approval actions
CREATE TYPE approval_action AS ENUM ('approved', 'rejected', 'modification_requested');

-- Approval requests
CREATE TABLE approval_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type approval_entity_type NOT NULL,
    entity_id UUID NOT NULL,
    
    -- Request details
    requested_by UUID NOT NULL REFERENCES profiles(id),
    requested_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Review details
    reviewed_by UUID REFERENCES profiles(id),
    reviewed_at TIMESTAMPTZ,
    action approval_action,
    reviewer_notes TEXT,
    
    -- Status
    status approval_status DEFAULT 'pending',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Approval history (audit trail)
CREATE TABLE approval_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    approval_request_id UUID NOT NULL REFERENCES approval_requests(id) ON DELETE CASCADE,
    action approval_action NOT NULL,
    performed_by UUID NOT NULL REFERENCES profiles(id),
    notes TEXT,
    performed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Content revisions (pending changes)
CREATE TABLE content_revisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type approval_entity_type NOT NULL,
    entity_id UUID,  -- NULL for new entities
    
    -- Revision data (JSONB for flexibility)
    revision_data JSONB NOT NULL,
    
    -- Approval linkage
    approval_request_id UUID REFERENCES approval_requests(id),
    
    -- Metadata
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- GOOGLE DRIVE INTEGRATION
-- =====================================================

-- Drive folder mappings
CREATE TABLE drive_folders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    folder_name TEXT NOT NULL,
    folder_path TEXT NOT NULL UNIQUE,
    drive_folder_id TEXT UNIQUE,
    
    -- Academic mapping
    university_id UUID REFERENCES universities(id),
    course_id UUID REFERENCES courses(id),
    branch_id UUID REFERENCES branches(id),
    semester_id UUID REFERENCES semesters(id),
    subject_id UUID REFERENCES subjects(id),
    resource_type_id UUID REFERENCES resource_types(id),
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    last_synced_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Drive file mappings
CREATE TABLE drive_file_mappings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    drive_file_id TEXT NOT NULL UNIQUE,
    drive_folder_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT,
    file_size BIGINT,
    
    -- Sync status
    sync_status TEXT DEFAULT 'synced',
    last_synced_at TIMESTAMPTZ DEFAULT NOW(),
    error_message TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Drive sync jobs
CREATE TABLE drive_sync_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_type TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    
    -- Job details
    entity_type TEXT,
    entity_id UUID,
    drive_folder_id TEXT,
    drive_file_id TEXT,
    
    -- Result
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- WEBSITE CMS
-- =====================================================

-- Website settings
CREATE TABLE website_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES profiles(id),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Website pages
CREATE TABLE website_pages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    content JSONB,  -- Structured content blocks
    seo_title TEXT,
    seo_description TEXT,
    is_published BOOLEAN DEFAULT false,
    created_by UUID REFERENCES profiles(id),
    updated_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Website sections (homepage, etc.)
CREATE TABLE website_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    page_slug TEXT NOT NULL,
    section_type TEXT NOT NULL,
    section_data JSONB NOT NULL,
    display_order INTEGER DEFAULT 0,
    is_visible BOOLEAN DEFAULT true,
    created_by UUID REFERENCES profiles(id),
    updated_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Media library
CREATE TABLE media_library (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT,
    alt_text TEXT,
    title TEXT,
    uploaded_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Navigation menus
CREATE TABLE navigation_menus (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    menu_location TEXT NOT NULL,
    item_data JSONB NOT NULL,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ADVERTISEMENTS
-- =====================================================

-- Advertisement placements
CREATE TYPE ad_placement AS ENUM ('homepage_top', 'homepage_sidebar', 'homepage_bottom', 'resource_sidebar', 'resource_bottom', 'in_content');

-- Advertisements
CREATE TABLE advertisements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    
    -- Ad content
    image_url TEXT NOT NULL,
    mobile_image_url TEXT,
    destination_url TEXT NOT NULL,
    
    -- Placement and scheduling
    placement ad_placement NOT NULL,
    priority INTEGER DEFAULT 0,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Analytics
    impressions INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Advertisement analytics
CREATE TABLE ad_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    advertisement_id UUID NOT NULL REFERENCES advertisements(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,  -- 'impression' or 'click'
    user_id UUID REFERENCES profiles(id),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- STUDENT SUPPORT & QUERIES
-- =====================================================

-- Query status
CREATE TYPE query_status AS ENUM ('open', 'assigned', 'in_progress', 'waiting_student', 'escalated', 'resolved', 'closed');

-- Query categories
CREATE TABLE query_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Student queries
CREATE TABLE student_queries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    query_number TEXT NOT NULL UNIQUE,
    
    -- Query details
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    category_id UUID REFERENCES query_categories(id),
    
    -- Status
    status query_status DEFAULT 'open',
    priority TEXT DEFAULT 'normal',
    
    -- Assignment
    submitted_by UUID NOT NULL REFERENCES profiles(id),
    assigned_to UUID REFERENCES profiles(id),
    escalated_to UUID REFERENCES profiles(id),
    
    -- Timestamps
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    assigned_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Query messages
CREATE TABLE query_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    query_id UUID NOT NULL REFERENCES student_queries(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT false,  -- Internal notes visible only to admins
    
    -- Attachments
    attachments JSONB,
    
    -- Author
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Query assignments history
CREATE TABLE query_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    query_id UUID NOT NULL REFERENCES student_queries(id) ON DELETE CASCADE,
    assigned_to UUID NOT NULL REFERENCES profiles(id),
    assigned_by UUID NOT NULL REFERENCES profiles(id),
    notes TEXT,
    assigned_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- STUDENT FEATURES
-- =====================================================

-- Student bookmarks
CREATE TABLE bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, resource_id)
);

-- Download logs
CREATE TABLE download_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id),
    ip_address INET,
    user_agent TEXT,
    downloaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- User activity tracking
CREATE TABLE user_activity (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id),
    activity_type TEXT NOT NULL,
    entity_type TEXT,
    entity_id UUID,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- NOTIFICATIONS
-- =====================================================

-- Notification types
CREATE TYPE notification_type AS ENUM ('approval_request', 'approval_decision', 'query_assigned', 'query_reply', 'query_status', 'announcement', 'system');

-- Notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    
    -- Linkage
    entity_type TEXT,
    entity_id UUID,
    
    -- Status
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- AUDIT LOGS
-- =====================================================

-- Audit logs for sensitive operations
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id),
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Authentication & Roles
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_admin_assignments_admin ON admin_assignments(admin_id);

-- Academic Structure
CREATE INDEX idx_courses_university ON courses(university_id);
CREATE INDEX idx_branches_course ON branches(course_id);
CREATE INDEX idx_semesters_course ON semesters(course_id);
CREATE INDEX idx_subjects_semester ON subjects(semester_id);
CREATE INDEX idx_units_subject ON units(subject_id);

-- Resources
CREATE INDEX idx_resources_status ON resources(status);
CREATE INDEX idx_resources_published ON resources(is_published);
CREATE INDEX idx_resources_course ON resources(course_id);
CREATE INDEX idx_resources_semester ON resources(semester_id);
CREATE INDEX idx_resources_subject ON resources(subject_id);
CREATE INDEX idx_resources_type ON resources(resource_type_id);
CREATE INDEX idx_resources_created_by ON resources(created_by);

-- Approval Workflow
CREATE INDEX idx_approval_requests_status ON approval_requests(status);
CREATE INDEX idx_approval_requests_entity ON approval_requests(entity_type, entity_id);
CREATE INDEX idx_approval_requests_requested_by ON approval_requests(requested_by);

-- Google Drive
CREATE INDEX idx_drive_folders_path ON drive_folders(folder_path);
CREATE INDEX idx_drive_file_mappings_resource ON drive_file_mappings(resource_id);
CREATE INDEX idx_drive_file_mappings_drive_id ON drive_file_mappings(drive_file_id);

-- Student Queries
CREATE INDEX idx_queries_status ON student_queries(status);
CREATE INDEX idx_queries_submitted_by ON student_queries(submitted_by);
CREATE INDEX idx_queries_assigned_to ON student_queries(assigned_to);
CREATE INDEX idx_query_messages_query ON query_messages(query_id);

-- Notifications
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read);

-- Bookmarks
CREATE INDEX idx_bookmarks_user ON bookmarks(user_id);
CREATE INDEX idx_bookmarks_resource ON bookmarks(resource_id);

-- Analytics
CREATE INDEX idx_download_logs_resource ON download_logs(resource_id);
CREATE INDEX idx_ad_analytics_ad ON ad_analytics(advertisement_id);
CREATE INDEX idx_ad_analytics_created ON ad_analytics(created_at);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_universities_updated_at BEFORE UPDATE ON universities
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_branches_updated_at BEFORE UPDATE ON branches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_semesters_updated_at BEFORE UPDATE ON semesters
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON subjects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_resources_updated_at BEFORE UPDATE ON resources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_queries_updated_at BEFORE UPDATE ON student_queries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to increment download count
CREATE OR REPLACE FUNCTION increment_download_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE resources
    SET download_count = download_count + 1
    WHERE id = NEW.resource_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_increment_download_count
    AFTER INSERT ON download_logs
    FOR EACH ROW EXECUTE FUNCTION increment_download_count();

-- Function to generate query number
CREATE OR REPLACE FUNCTION generate_query_number()
RETURNS TRIGGER AS $$
BEGIN
    NEW.query_number := 'Q' || LPAD(NEXTVAL('query_number_seq')::TEXT, 6, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE query_number_seq START 1;

CREATE TRIGGER trigger_generate_query_number
    BEFORE INSERT ON student_queries
    FOR EACH ROW EXECUTE FUNCTION generate_query_number();

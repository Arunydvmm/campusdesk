-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES - FIXED
-- Matches the actual tables in 001_initial_schema_FIXED.sql
-- =====================================================

-- Enable Row Level Security on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_content ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- HELPER FUNCTIONS FOR RLS
-- =====================================================

-- Get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
    SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Check if user is super admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role = 'super_admin' AND is_active = true
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- Check if user is admin (any admin, including super_admin)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'super_admin') 
        AND is_active = true
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- Check if user is student
CREATE OR REPLACE FUNCTION is_student()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role = 'student' AND is_active = true
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- =====================================================
-- PROFILES RLS POLICIES
-- =====================================================

-- Users can read their own profile
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

-- Users can update their own profile (but not role)
CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id AND
        role = (SELECT role FROM profiles WHERE id = auth.uid())
    );

-- Super admins can view all profiles
CREATE POLICY "Super admins can view all profiles"
    ON profiles FOR SELECT
    USING (is_super_admin());

-- Super admins can manage all profiles
CREATE POLICY "Super admins can manage profiles"
    ON profiles FOR ALL
    USING (is_super_admin());

-- =====================================================
-- ACADEMIC STRUCTURE RLS (Public Read, Admin Write)
-- =====================================================

-- Universities: Everyone can read active ones
CREATE POLICY "Everyone can view active universities"
    ON universities FOR SELECT
    USING (is_active = true);

-- Only super admins can modify universities
CREATE POLICY "Super admins can manage universities"
    ON universities FOR ALL
    USING (is_super_admin());

-- Courses: Everyone can read active ones
CREATE POLICY "Everyone can view active courses"
    ON courses FOR SELECT
    USING (is_active = true);

CREATE POLICY "Super admins can manage courses"
    ON courses FOR ALL
    USING (is_super_admin());

-- Semesters: Everyone can read active ones
CREATE POLICY "Everyone can view active semesters"
    ON semesters FOR SELECT
    USING (is_active = true);

CREATE POLICY "Super admins can manage semesters"
    ON semesters FOR ALL
    USING (is_super_admin());

-- Subjects: Everyone can read active ones
CREATE POLICY "Everyone can view active subjects"
    ON subjects FOR SELECT
    USING (is_active = true);

CREATE POLICY "Super admins can manage subjects"
    ON subjects FOR ALL
    USING (is_super_admin());

-- Resource Types: Everyone can read active ones
CREATE POLICY "Everyone can view active resource types"
    ON resource_types FOR SELECT
    USING (is_active = true);

CREATE POLICY "Super admins can manage resource types"
    ON resource_types FOR ALL
    USING (is_super_admin());

-- =====================================================
-- RESOURCES RLS POLICIES
-- =====================================================

-- Everyone can view published resources
CREATE POLICY "Everyone can view published resources"
    ON resources FOR SELECT
    USING (status = 'published');

-- Admins can view their own uploaded resources
CREATE POLICY "Admins can view own resources"
    ON resources FOR SELECT
    USING (
        is_admin() AND uploaded_by = auth.uid()
    );

-- Admins can insert resources (creates approval request)
CREATE POLICY "Admins can upload resources"
    ON resources FOR INSERT
    WITH CHECK (
        is_admin() AND uploaded_by = auth.uid()
    );

-- Super admins can view all resources
CREATE POLICY "Super admins can view all resources"
    ON resources FOR SELECT
    USING (is_super_admin());

-- Super admins can manage all resources
CREATE POLICY "Super admins can manage resources"
    ON resources FOR ALL
    USING (is_super_admin());

-- =====================================================
-- APPROVALS RLS POLICIES (Workflow Protection)
-- =====================================================

-- Admins can view their own approval requests
CREATE POLICY "Admins can view own approvals"
    ON approvals FOR SELECT
    USING (requested_by = auth.uid());

-- Admins can create approval requests
CREATE POLICY "Admins can create approvals"
    ON approvals FOR INSERT
    WITH CHECK (
        is_admin() AND requested_by = auth.uid()
    );

-- Super admins can view all approvals
CREATE POLICY "Super admins can view all approvals"
    ON approvals FOR SELECT
    USING (is_super_admin());

-- Super admins can update approvals (approve/reject)
CREATE POLICY "Super admins can update approvals"
    ON approvals FOR UPDATE
    USING (is_super_admin());

-- =====================================================
-- BOOKMARKS RLS POLICIES
-- =====================================================

-- Users can view their own bookmarks
CREATE POLICY "Users can view own bookmarks"
    ON bookmarks FOR SELECT
    USING (user_id = auth.uid());

-- Users can create their own bookmarks
CREATE POLICY "Users can create own bookmarks"
    ON bookmarks FOR INSERT
    WITH CHECK (user_id = auth.uid());

-- Users can delete their own bookmarks
CREATE POLICY "Users can delete own bookmarks"
    ON bookmarks FOR DELETE
    USING (user_id = auth.uid());

-- =====================================================
-- DOWNLOADS RLS POLICIES
-- =====================================================

-- Users can view their own downloads
CREATE POLICY "Users can view own downloads"
    ON downloads FOR SELECT
    USING (user_id = auth.uid());

-- Anyone can create download records (tracking)
CREATE POLICY "Anyone can create download records"
    ON downloads FOR INSERT
    WITH CHECK (true);

-- Super admins can view all downloads
CREATE POLICY "Super admins can view all downloads"
    ON downloads FOR SELECT
    USING (is_super_admin());

-- =====================================================
-- QUERIES RLS POLICIES
-- =====================================================

-- Users can view their own queries
CREATE POLICY "Users can view own queries"
    ON queries FOR SELECT
    USING (user_id = auth.uid());

-- Users can create queries
CREATE POLICY "Users can create queries"
    ON queries FOR INSERT
    WITH CHECK (user_id = auth.uid());

-- Users can update their own queries
CREATE POLICY "Users can update own queries"
    ON queries FOR UPDATE
    USING (user_id = auth.uid());

-- Admins can view all queries
CREATE POLICY "Admins can view all queries"
    ON queries FOR SELECT
    USING (is_admin());

-- Admins can update query status
CREATE POLICY "Admins can update query status"
    ON queries FOR UPDATE
    USING (is_admin());

-- =====================================================
-- QUERY RESPONSES RLS POLICIES
-- =====================================================

-- Users can view responses to their queries
CREATE POLICY "Users can view own query responses"
    ON query_responses FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM queries
            WHERE queries.id = query_responses.query_id
            AND queries.user_id = auth.uid()
        )
    );

-- Admins can view all query responses
CREATE POLICY "Admins can view all responses"
    ON query_responses FOR SELECT
    USING (is_admin());

-- Admins can create query responses
CREATE POLICY "Admins can create responses"
    ON query_responses FOR INSERT
    WITH CHECK (is_admin() AND responder_id = auth.uid());

-- =====================================================
-- NOTIFICATIONS RLS POLICIES
-- =====================================================

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
    ON notifications FOR SELECT
    USING (user_id = auth.uid());

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
    ON notifications FOR UPDATE
    USING (user_id = auth.uid());

-- System can create notifications for any user
CREATE POLICY "System can create notifications"
    ON notifications FOR INSERT
    WITH CHECK (true);

-- Admins can create notifications
CREATE POLICY "Admins can create notifications"
    ON notifications FOR INSERT
    WITH CHECK (is_admin());

-- =====================================================
-- CMS CONTENT RLS POLICIES
-- =====================================================

-- Everyone can view published CMS content
CREATE POLICY "Everyone can view published CMS content"
    ON cms_content FOR SELECT
    USING (is_published = true);

-- Super admins can view all CMS content
CREATE POLICY "Super admins can view all CMS content"
    ON cms_content FOR SELECT
    USING (is_super_admin());

-- Super admins can manage CMS content
CREATE POLICY "Super admins can manage CMS content"
    ON cms_content FOR ALL
    USING (is_super_admin());

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant select on all tables to authenticated users
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;

-- Grant appropriate permissions to anon users (limited)
GRANT SELECT ON universities, courses, semesters, subjects, resource_types, resources TO anon;

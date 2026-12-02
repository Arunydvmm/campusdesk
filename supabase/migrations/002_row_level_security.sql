-- Enable Row Level Security on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE drive_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE drive_file_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE drive_sync_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE navigation_menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertisements ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE download_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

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

-- Check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- Check if admin has access to course
CREATE OR REPLACE FUNCTION admin_has_course_access(course_uuid UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM admin_assignments
        WHERE admin_id = auth.uid() 
        AND (course_id = course_uuid OR course_id IS NULL)
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- =====================================================
-- PROFILES RLS POLICIES
-- =====================================================

-- Users can read their own profile
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

-- Users can update their own profile (limited fields)
CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id AND
        role = (SELECT role FROM profiles WHERE id = auth.uid())  -- Cannot change own role
    );

-- Super admins can view all profiles
CREATE POLICY "Super admins can view all profiles"
    ON profiles FOR SELECT
    USING (is_super_admin());

-- Super admins can manage all profiles
CREATE POLICY "Super admins can manage profiles"
    ON profiles FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

-- =====================================================
-- ACADEMIC STRUCTURE RLS (Public Read, Admin Write)
-- =====================================================

-- Public read for active academic structures
CREATE POLICY "Public can view active universities"
    ON universities FOR SELECT
    USING (is_active = true);

CREATE POLICY "Public can view active courses"
    ON courses FOR SELECT
    USING (is_active = true);

CREATE POLICY "Public can view active branches"
    ON branches FOR SELECT
    USING (is_active = true);

CREATE POLICY "Public can view active semesters"
    ON semesters FOR SELECT
    USING (is_active = true);

CREATE POLICY "Public can view active subjects"
    ON subjects FOR SELECT
    USING (is_active = true);

CREATE POLICY "Public can view active units"
    ON units FOR SELECT
    USING (is_active = true);

CREATE POLICY "Public can view active resource types"
    ON resource_types FOR SELECT
    USING (is_active = true);

CREATE POLICY "Public can view academic years"
    ON academic_years FOR SELECT
    USING (true);

-- Super admins can manage academic structures
CREATE POLICY "Super admins can manage universities"
    ON universities FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage courses"
    ON courses FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage branches"
    ON branches FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage semesters"
    ON semesters FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage subjects"
    ON subjects FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage units"
    ON units FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage resource types"
    ON resource_types FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage academic years"
    ON academic_years FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

-- =====================================================
-- RESOURCES RLS POLICIES
-- =====================================================

-- Public can view published resources
CREATE POLICY "Public can view published resources"
    ON resources FOR SELECT
    USING (is_published = true AND status = 'approved');

-- Authenticated users can view published resources
CREATE POLICY "Users can view published resources"
    ON resources FOR SELECT
    USING (auth.role() = 'authenticated' AND is_published = true AND status = 'approved');

-- Admins can view their own resources (all statuses)
CREATE POLICY "Admins can view own resources"
    ON resources FOR SELECT
    USING (is_admin() AND created_by = auth.uid());

-- Admins can create resources
CREATE POLICY "Admins can create resources"
    ON resources FOR INSERT
    WITH CHECK (
        is_admin() AND 
        created_by = auth.uid() AND
        status IN ('draft', 'pending')
    );

-- Admins can update their own unpublished resources
CREATE POLICY "Admins can update own unpublished resources"
    ON resources FOR UPDATE
    USING (
        is_admin() AND 
        created_by = auth.uid() AND
        is_published = false
    )
    WITH CHECK (
        is_admin() AND 
        created_by = auth.uid() AND
        is_published = false
    );

-- Super admins can view all resources
CREATE POLICY "Super admins can view all resources"
    ON resources FOR SELECT
    USING (is_super_admin());

-- Super admins can manage all resources
CREATE POLICY "Super admins can manage resources"
    ON resources FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

-- =====================================================
-- APPROVAL WORKFLOW RLS
-- =====================================================

-- Admins can view their own approval requests
CREATE POLICY "Admins can view own approval requests"
    ON approval_requests FOR SELECT
    USING (is_admin() AND requested_by = auth.uid());

-- Admins can create approval requests
CREATE POLICY "Admins can create approval requests"
    ON approval_requests FOR INSERT
    WITH CHECK (is_admin() AND requested_by = auth.uid());

-- Super admins can view all approval requests
CREATE POLICY "Super admins can view all approval requests"
    ON approval_requests FOR SELECT
    USING (is_super_admin());

-- Super admins can manage approval requests
CREATE POLICY "Super admins can manage approval requests"
    ON approval_requests FOR UPDATE
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

-- Approval history is viewable by involved parties
CREATE POLICY "Users can view related approval history"
    ON approval_history FOR SELECT
    USING (
        auth.uid() IN (
            SELECT requested_by FROM approval_requests WHERE id = approval_request_id
            UNION
            SELECT reviewed_by FROM approval_requests WHERE id = approval_request_id
        )
        OR is_super_admin()
    );

-- =====================================================
-- GOOGLE DRIVE RLS
-- =====================================================

-- Only admins and super admins can view drive mappings
CREATE POLICY "Admins can view drive folders"
    ON drive_folders FOR SELECT
    USING (is_admin() OR is_super_admin());

CREATE POLICY "Admins can view drive file mappings"
    ON drive_file_mappings FOR SELECT
    USING (is_admin() OR is_super_admin());

-- Super admins can manage drive configurations
CREATE POLICY "Super admins can manage drive folders"
    ON drive_folders FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage drive sync jobs"
    ON drive_sync_jobs FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

-- =====================================================
-- WEBSITE CMS RLS
-- =====================================================

-- Public can read published website content
CREATE POLICY "Public can view website settings"
    ON website_settings FOR SELECT
    USING (true);

CREATE POLICY "Public can view published pages"
    ON website_pages FOR SELECT
    USING (is_published = true);

CREATE POLICY "Public can view visible sections"
    ON website_sections FOR SELECT
    USING (is_visible = true);

CREATE POLICY "Public can view navigation menus"
    ON navigation_menus FOR SELECT
    USING (is_active = true);

-- Admins can view all CMS content
CREATE POLICY "Admins can view CMS content"
    ON website_pages FOR SELECT
    USING (is_admin() OR is_super_admin());

-- Super admins can manage CMS
CREATE POLICY "Super admins can manage website settings"
    ON website_settings FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage website pages"
    ON website_pages FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage website sections"
    ON website_sections FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage media library"
    ON media_library FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

CREATE POLICY "Super admins can manage navigation"
    ON navigation_menus FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

-- =====================================================
-- ADVERTISEMENTS RLS
-- =====================================================

-- Public can view active advertisements
CREATE POLICY "Public can view active ads"
    ON advertisements FOR SELECT
    USING (
        is_active = true AND
        (start_date IS NULL OR start_date <= NOW()) AND
        (end_date IS NULL OR end_date >= NOW())
    );

-- Only super admins can manage advertisements
CREATE POLICY "Super admins can manage advertisements"
    ON advertisements FOR ALL
    USING (is_super_admin())
    WITH CHECK (is_super_admin());

-- =====================================================
-- STUDENT QUERIES RLS
-- =====================================================

-- Students can view their own queries
CREATE POLICY "Students can view own queries"
    ON student_queries FOR SELECT
    USING (submitted_by = auth.uid());

-- Students can create queries
CREATE POLICY "Students can create queries"
    ON student_queries FOR INSERT
    WITH CHECK (submitted_by = auth.uid());

-- Admins can view assigned queries
CREATE POLICY "Admins can view assigned queries"
    ON student_queries FOR SELECT
    USING (
        is_admin() AND 
        (assigned_to = auth.uid() OR escalated_to = auth.uid())
    );

-- Super admins can view all queries
CREATE POLICY "Super admins can view all queries"
    ON student_queries FOR SELECT
    USING (is_super_admin());

-- Super admins and assigned admins can update queries
CREATE POLICY "Staff can update queries"
    ON student_queries FOR UPDATE
    USING (
        is_super_admin() OR 
        (is_admin() AND assigned_to = auth.uid())
    );

-- Query messages viewable by involved parties
CREATE POLICY "Users can view query messages"
    ON query_messages FOR SELECT
    USING (
        auth.uid() IN (
            SELECT submitted_by FROM student_queries WHERE id = query_id
            UNION
            SELECT assigned_to FROM student_queries WHERE id = query_id
        )
        OR is_super_admin()
        OR (is_admin() AND NOT is_internal)
    );

-- Users can add messages to their queries
CREATE POLICY "Users can add query messages"
    ON query_messages FOR INSERT
    WITH CHECK (
        created_by = auth.uid() AND
        (
            auth.uid() IN (
                SELECT submitted_by FROM student_queries WHERE id = query_id
                UNION
                SELECT assigned_to FROM student_queries WHERE id = query_id
            )
            OR is_super_admin()
        )
    );

-- =====================================================
-- BOOKMARKS RLS
-- =====================================================

-- Users can manage their own bookmarks
CREATE POLICY "Users can view own bookmarks"
    ON bookmarks FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Users can create bookmarks"
    ON bookmarks FOR INSERT
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own bookmarks"
    ON bookmarks FOR DELETE
    USING (user_id = auth.uid());

-- =====================================================
-- NOTIFICATIONS RLS
-- =====================================================

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
    ON notifications FOR SELECT
    USING (user_id = auth.uid());

-- Users can mark their notifications as read
CREATE POLICY "Users can update own notifications"
    ON notifications FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- System can create notifications (service role)
CREATE POLICY "Service role can create notifications"
    ON notifications FOR INSERT
    WITH CHECK (true);

-- =====================================================
-- AUDIT LOGS RLS
-- =====================================================

-- Only super admins can view audit logs
CREATE POLICY "Super admins can view audit logs"
    ON audit_logs FOR SELECT
    USING (is_super_admin());

-- System can create audit logs (service role)
CREATE POLICY "Service role can create audit logs"
    ON audit_logs FOR INSERT
    WITH CHECK (true);

-- =====================================================
-- DOWNLOAD LOGS RLS
-- =====================================================

-- Users can view their own download history
CREATE POLICY "Users can view own download logs"
    ON download_logs FOR SELECT
    USING (user_id = auth.uid());

-- System can create download logs
CREATE POLICY "System can create download logs"
    ON download_logs FOR INSERT
    WITH CHECK (true);

-- Super admins can view all download logs
CREATE POLICY "Super admins can view all download logs"
    ON download_logs FOR SELECT
    USING (is_super_admin());

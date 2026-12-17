-- =====================================================
-- SEED DATA FOR CAMPUSDESK
-- =====================================================
-- This seed data provides initial examples that can be edited
-- None of this is hardcoded into the application logic

-- =====================================================
-- UNIVERSITIES
-- =====================================================

INSERT INTO universities (id, name, short_name, description, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'Dr. A.P.J. Abdul Kalam Technical University', 'AKTU', 'Technical University of Uttar Pradesh', true, 1);

-- =====================================================
-- COURSES
-- =====================================================

INSERT INTO courses (id, university_id, name, code, duration_years, description, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 'Bachelor of Computer Applications', 'BCA', 3, 'Three-year undergraduate program in Computer Applications', true, 1),
('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', 'Bachelor of Technology', 'B.Tech', 4, 'Four-year undergraduate program in Engineering', true, 2),
('550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', 'Master of Computer Applications', 'MCA', 2, 'Two-year postgraduate program in Computer Applications', true, 3);

-- =====================================================
-- BRANCHES (For B.Tech)
-- =====================================================

INSERT INTO branches (id, course_id, name, code, description, is_active, display_order) VALUES
-- B.Tech branches
('550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440002', 'Computer Science and Engineering', 'CSE', 'Computer Science and Engineering', true, 1),
('550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440002', 'Information Technology', 'IT', 'Information Technology', true, 2),
('550e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440002', 'Electronics and Communication Engineering', 'ECE', 'Electronics and Communication Engineering', true, 3),
('550e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440002', 'Mechanical Engineering', 'ME', 'Mechanical Engineering', true, 4),
('550e8400-e29b-41d4-a716-446655440014', '550e8400-e29b-41d4-a716-446655440002', 'Civil Engineering', 'CE', 'Civil Engineering', true, 5),
('550e8400-e29b-41d4-a716-446655440015', '550e8400-e29b-41d4-a716-446655440002', 'Electrical Engineering', 'EE', 'Electrical Engineering', true, 6);

-- =====================================================
-- SEMESTERS (BCA as example)
-- =====================================================

INSERT INTO semesters (id, course_id, semester_number, name, is_active, display_order) VALUES
-- BCA Semesters
('550e8400-e29b-41d4-a716-446655440020', '550e8400-e29b-41d4-a716-446655440001', 1, 'Semester 1', true, 1),
('550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440001', 2, 'Semester 2', true, 2),
('550e8400-e29b-41d4-a716-446655440022', '550e8400-e29b-41d4-a716-446655440001', 3, 'Semester 3', true, 3),
('550e8400-e29b-41d4-a716-446655440023', '550e8400-e29b-41d4-a716-446655440001', 4, 'Semester 4', true, 4),
('550e8400-e29b-41d4-a716-446655440024', '550e8400-e29b-41d4-a716-446655440001', 5, 'Semester 5', true, 5),
('550e8400-e29b-41d4-a716-446655440025', '550e8400-e29b-41d4-a716-446655440001', 6, 'Semester 6', true, 6);

-- B.Tech Semesters (8 semesters)
INSERT INTO semesters (course_id, semester_number, name, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440002', 1, 'Semester 1', true, 1),
('550e8400-e29b-41d4-a716-446655440002', 2, 'Semester 2', true, 2),
('550e8400-e29b-41d4-a716-446655440002', 3, 'Semester 3', true, 3),
('550e8400-e29b-41d4-a716-446655440002', 4, 'Semester 4', true, 4),
('550e8400-e29b-41d4-a716-446655440002', 5, 'Semester 5', true, 5),
('550e8400-e29b-41d4-a716-446655440002', 6, 'Semester 6', true, 6),
('550e8400-e29b-41d4-a716-446655440002', 7, 'Semester 7', true, 7),
('550e8400-e29b-41d4-a716-446655440002', 8, 'Semester 8', true, 8);

-- MCA Semesters (4 semesters)
INSERT INTO semesters (course_id, semester_number, name, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440003', 1, 'Semester 1', true, 1),
('550e8400-e29b-41d4-a716-446655440003', 2, 'Semester 2', true, 2),
('550e8400-e29b-41d4-a716-446655440003', 3, 'Semester 3', true, 3),
('550e8400-e29b-41d4-a716-446655440003', 4, 'Semester 4', true, 4);

-- =====================================================
-- SUBJECTS (BCA Semester 1 as example)
-- =====================================================

INSERT INTO subjects (id, semester_id, name, code, credits, description, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440020', 'Mathematics-I', 'BCA101', 4, 'Foundation Mathematics', true, 1),
('550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440020', 'Computer Fundamentals', 'BCA102', 4, 'Introduction to Computer Science', true, 2),
('550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440020', 'Programming in C', 'BCA103', 4, 'C Programming Language', true, 3),
('550e8400-e29b-41d4-a716-446655440033', '550e8400-e29b-41d4-a716-446655440020', 'Digital Electronics', 'BCA104', 4, 'Digital Logic and Electronics', true, 4),
('550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440020', 'Communication Skills', 'BCA105', 2, 'English and Communication', true, 5);

-- BCA Semester 2 subjects
INSERT INTO subjects (semester_id, name, code, credits, description, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440021', 'Mathematics-II', 'BCA201', 4, 'Advanced Mathematics', true, 1),
('550e8400-e29b-41d4-a716-446655440021', 'Data Structures', 'BCA202', 4, 'Data Structures and Algorithms', true, 2),
('550e8400-e29b-41d4-a716-446655440021', 'Object Oriented Programming', 'BCA203', 4, 'OOP Concepts using C++', true, 3),
('550e8400-e29b-41d4-a716-446655440021', 'Database Management Systems', 'BCA204', 4, 'Introduction to DBMS', true, 4),
('550e8400-e29b-41d4-a716-446655440021', 'Operating Systems', 'BCA205', 4, 'OS Concepts and Linux', true, 5);

-- =====================================================
-- UNITS (For Mathematics-I as example)
-- =====================================================

INSERT INTO units (id, subject_id, unit_number, name, description, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440040', '550e8400-e29b-41d4-a716-446655440030', 1, 'Differential Calculus', 'Limits, Continuity, Differentiation', true, 1),
('550e8400-e29b-41d4-a716-446655440041', '550e8400-e29b-41d4-a716-446655440030', 2, 'Integral Calculus', 'Integration techniques and applications', true, 2),
('550e8400-e29b-41d4-a716-446655440042', '550e8400-e29b-41d4-a716-446655440030', 3, 'Matrices and Determinants', 'Linear Algebra basics', true, 3),
('550e8400-e29b-41d4-a716-446655440043', '550e8400-e29b-41d4-a716-446655440030', 4, 'Differential Equations', 'First and second order differential equations', true, 4),
('550e8400-e29b-41d4-a716-446655440044', '550e8400-e29b-41d4-a716-446655440030', 5, 'Vector Calculus', 'Gradient, Divergence, Curl', true, 5);

-- =====================================================
-- RESOURCE TYPES
-- =====================================================

INSERT INTO resource_types (id, name, slug, description, icon, is_active, display_order) VALUES
('550e8400-e29b-41d4-a716-446655440050', 'Notes', 'notes', 'Study notes and lecture materials', 'BookOpen', true, 1),
('550e8400-e29b-41d4-a716-446655440051', 'Previous Year Questions', 'pyqs', 'Previous year question papers', 'FileQuestion', true, 2),
('550e8400-e29b-41d4-a716-446655440052', 'Solved Papers', 'solved-papers', 'Solved question papers with answers', 'CheckCircle', true, 3),
('550e8400-e29b-41d4-a716-446655440053', 'Model Papers', 'model-papers', 'Model question papers for practice', 'FileText', true, 4),
('550e8400-e29b-41d4-a716-446655440054', 'Syllabus', 'syllabus', 'Course syllabus and curriculum', 'BookMarked', true, 5),
('550e8400-e29b-41d4-a716-446655440055', 'Assignments', 'assignments', 'Practice assignments and homework', 'ClipboardList', true, 6),
('550e8400-e29b-41d4-a716-446655440056', 'Practical Files', 'practical-files', 'Lab practical files and experiments', 'FlaskConical', true, 7),
('550e8400-e29b-41d4-a716-446655440057', 'Lab Manuals', 'lab-manuals', 'Laboratory manuals and guides', 'Microscope', true, 8),
('550e8400-e29b-41d4-a716-446655440058', 'Reference Materials', 'reference-materials', 'Additional reference books and materials', 'Library', true, 9);

-- =====================================================
-- ACADEMIC YEARS
-- =====================================================

INSERT INTO academic_years (id, year, start_date, end_date, is_current) VALUES
('550e8400-e29b-41d4-a716-446655440060', '2023-2024', '2023-07-01', '2024-06-30', false),
('550e8400-e29b-41d4-a716-446655440061', '2024-2025', '2024-07-01', '2025-06-30', true),
('550e8400-e29b-41d4-a716-446655440062', '2025-2026', '2025-07-01', '2026-06-30', false);

-- =====================================================
-- QUERY CATEGORIES
-- =====================================================

INSERT INTO query_categories (name, description, is_active, display_order) VALUES
('Academic Questions', 'Questions related to academic content', true, 1),
('Resource Issues', 'Issues with notes, PDFs, or other resources', true, 2),
('Examination Queries', 'Queries about examinations and schedules', true, 3),
('Account Issues', 'Problems with user accounts', true, 4),
('Technical Support', 'Technical problems with the website', true, 5),
('Suggestions', 'Suggestions for improvement', true, 6),
('General Query', 'General questions and inquiries', true, 7);

-- =====================================================
-- WEBSITE SETTINGS (CMS)
-- =====================================================

INSERT INTO website_settings (key, value, description) VALUES
('site_name', '{"value": "CampusDeskAKTU"}', 'Website name'),
('site_tagline', '{"value": "Your Complete Academic Resource Hub"}', 'Website tagline'),
('site_description', '{"value": "CampusDeskAKTU provides comprehensive academic resources for AKTU students including notes, previous year questions, solved papers, and more."}', 'Website description'),
('contact_email', '{"value": "support@campusdeskaktu.com"}', 'Contact email address'),
('social_links', '{"facebook": "", "twitter": "", "instagram": "", "linkedin": ""}', 'Social media links'),
('hero_title', '{"value": "Excel in Your Academics"}', 'Homepage hero title'),
('hero_subtitle', '{"value": "Access quality notes, PYQs, solved papers, and resources for AKTU courses"}', 'Homepage hero subtitle'),
('theme_colors', '{"primary": "#3b82f6", "secondary": "#8b5cf6", "accent": "#10b981"}', 'Theme color scheme'),
('show_announcements', '{"value": true}', 'Show announcements banner'),
('maintenance_mode', '{"value": false}', 'Website maintenance mode');

-- =====================================================
-- WEBSITE PAGES
-- =====================================================

INSERT INTO website_pages (slug, title, seo_title, seo_description, is_published, content) VALUES
('about', 'About CampusDeskAKTU', 'About Us - CampusDeskAKTU', 'Learn about CampusDeskAKTU - your complete academic resource platform for AKTU students', true, 
'{"sections": [{"type": "hero", "title": "About CampusDeskAKTU", "content": "CampusDeskAKTU is a comprehensive academic resource platform designed specifically for AKTU students."}, {"type": "text", "content": "We provide quality study materials, previous year questions, solved papers, and all the resources you need to excel in your academics."}]}'),

('contact', 'Contact Us', 'Contact Us - CampusDeskAKTU', 'Get in touch with CampusDeskAKTU team for support and inquiries', true,
'{"sections": [{"type": "hero", "title": "Contact Us", "content": "Have questions? We are here to help!"}, {"type": "contact_form", "email": "support@campusdeskaktu.com"}]}');

-- =====================================================
-- NAVIGATION MENUS
-- =====================================================

INSERT INTO navigation_menus (menu_location, item_data, display_order, is_active) VALUES
('header', '{"label": "Home", "url": "/", "icon": "Home"}', 1, true),
('header', '{"label": "Notes", "url": "/notes", "icon": "BookOpen"}', 2, true),
('header', '{"label": "PYQs", "url": "/pyqs", "icon": "FileQuestion"}', 3, true),
('header', '{"label": "Solved Papers", "url": "/solved-papers", "icon": "CheckCircle"}', 4, true),
('header', '{"label": "Syllabus", "url": "/syllabus", "icon": "BookMarked"}', 5, true),
('header', '{"label": "About", "url": "/about", "icon": "Info"}', 6, true),
('header', '{"label": "Contact", "url": "/contact", "icon": "Mail"}', 7, true),

('footer', '{"label": "About Us", "url": "/about"}', 1, true),
('footer', '{"label": "Contact", "url": "/contact"}', 2, true),
('footer', '{"label": "Privacy Policy", "url": "/privacy"}', 3, true),
('footer', '{"label": "Terms of Service", "url": "/terms"}', 4, true);

-- =====================================================
-- NOTES
-- =====================================================
-- Database is ready to receive resources through the approval workflow
-- Initial resources will be added by admins through the admin portal
-- and published after Super Admin approval

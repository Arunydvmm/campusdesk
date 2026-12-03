-- =====================================================
-- SEED DATA FOR CAMPUSDESK - FIXED
-- Matches the actual tables in 001_initial_schema_FIXED.sql
-- =====================================================

-- =====================================================
-- 1. UNIVERSITIES
-- =====================================================

INSERT INTO universities (id, name, short_name, description, website_url, is_active, display_order) VALUES
(
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Dr. A.P.J. Abdul Kalam Technical University',
    'AKTU',
    'Formerly known as Uttar Pradesh Technical University (UPTU), AKTU is a public collegiate university in Lucknow, Uttar Pradesh, India.',
    'https://aktu.ac.in',
    true,
    1
);

-- =====================================================
-- 2. COURSES
-- =====================================================

INSERT INTO courses (id, university_id, name, short_name, code, duration_years, description, is_active, display_order) VALUES
-- BCA
(
    'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Bachelor of Computer Applications',
    'BCA',
    'BCA',
    3,
    'Undergraduate degree course in computer applications',
    true,
    1
),
-- B.Tech CSE
(
    'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Bachelor of Technology - Computer Science',
    'B.Tech CSE',
    'BTECHCSE',
    4,
    'Undergraduate engineering degree in computer science',
    true,
    2
),
-- B.Tech IT
(
    'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Bachelor of Technology - Information Technology',
    'B.Tech IT',
    'BTECHIT',
    4,
    'Undergraduate engineering degree in information technology',
    true,
    3
),
-- MCA
(
    'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Master of Computer Applications',
    'MCA',
    'MCA',
    2,
    'Postgraduate degree course in computer applications',
    true,
    4
);

-- =====================================================
-- 3. SEMESTERS
-- =====================================================

-- BCA Semesters (6 semesters)
INSERT INTO semesters (id, course_id, semester_number, name, is_active, display_order) VALUES
('c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 1, 'BCA Semester 1', true, 1),
('c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 2, 'BCA Semester 2', true, 2),
('c3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 3, 'BCA Semester 3', true, 3),
('c4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 4, 'BCA Semester 4', true, 4),
('c5eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 5, 'BCA Semester 5', true, 5),
('c6eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 6, 'BCA Semester 6', true, 6);

-- B.Tech CSE Semesters (8 semesters)
INSERT INTO semesters (id, course_id, semester_number, name, is_active, display_order) VALUES
('d1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 1, 'B.Tech Semester 1', true, 1),
('d2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 2, 'B.Tech Semester 2', true, 2),
('d3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 3, 'B.Tech Semester 3', true, 3),
('d4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 4, 'B.Tech Semester 4', true, 4),
('d5eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 5, 'B.Tech Semester 5', true, 5),
('d6eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 6, 'B.Tech Semester 6', true, 6),
('d7eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 7, 'B.Tech Semester 7', true, 7),
('d8eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 8, 'B.Tech Semester 8', true, 8);

-- B.Tech IT Semesters (8 semesters)
INSERT INTO semesters (id, course_id, semester_number, name, is_active, display_order) VALUES
('e1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 1, 'B.Tech IT Semester 1', true, 1),
('e2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 2, 'B.Tech IT Semester 2', true, 2),
('e3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 3, 'B.Tech IT Semester 3', true, 3),
('e4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 4, 'B.Tech IT Semester 4', true, 4),
('e5eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 5, 'B.Tech IT Semester 5', true, 5),
('e6eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 6, 'B.Tech IT Semester 6', true, 6),
('e7eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 7, 'B.Tech IT Semester 7', true, 7),
('e8eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 8, 'B.Tech IT Semester 8', true, 8);

-- MCA Semesters (4 semesters)
INSERT INTO semesters (id, course_id, semester_number, name, is_active, display_order) VALUES
('f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 1, 'MCA Semester 1', true, 1),
('f2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 2, 'MCA Semester 2', true, 2),
('f3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 3, 'MCA Semester 3', true, 3),
('f4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 4, 'MCA Semester 4', true, 4);

-- =====================================================
-- 4. SUBJECTS (Sample subjects for each course)
-- =====================================================

-- BCA Semester 1 Subjects
INSERT INTO subjects (university_id, course_id, semester_id, name, code, description, credits, is_active, display_order) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Programming in C', 'BCA101', 'Introduction to C programming language', 4, true, 1),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Computer Fundamentals', 'BCA102', 'Basic concepts of computers and IT', 4, true, 2),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Mathematics I', 'BCA103', 'Algebra and calculus for computing', 4, true, 3),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Digital Electronics', 'BCA104', 'Digital logic and circuits', 4, true, 4);

-- BCA Semester 2 Subjects
INSERT INTO subjects (university_id, course_id, semester_id, name, code, description, credits, is_active, display_order) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Data Structures', 'BCA201', 'Arrays, linked lists, trees, and graphs', 4, true, 1),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Database Management Systems', 'BCA202', 'Introduction to databases and SQL', 4, true, 2),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Object Oriented Programming', 'BCA203', 'OOP concepts using C++/Java', 4, true, 3),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Web Technologies', 'BCA204', 'HTML, CSS, JavaScript basics', 4, true, 4);

-- B.Tech CSE Semester 1 Subjects
INSERT INTO subjects (university_id, course_id, semester_id, name, code, description, credits, is_active, display_order) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Engineering Mathematics I', 'CS101', 'Differential calculus and linear algebra', 4, true, 1),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Engineering Physics', 'CS102', 'Physics for engineers', 4, true, 2),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Programming for Problem Solving', 'CS103', 'C programming fundamentals', 4, true, 3),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Engineering Chemistry', 'CS104', 'Chemistry for engineers', 4, true, 4);

-- MCA Semester 1 Subjects
INSERT INTO subjects (university_id, course_id, semester_id, name, code, description, credits, is_active, display_order) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Advanced Programming', 'MCA101', 'Advanced concepts in programming', 4, true, 1),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Computer Organization', 'MCA102', 'Architecture and organization', 4, true, 2),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Software Engineering', 'MCA103', 'SDLC and development methodologies', 4, true, 3),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Database Systems', 'MCA104', 'Advanced database concepts', 4, true, 4);

-- =====================================================
-- 5. RESOURCE TYPES
-- =====================================================

INSERT INTO resource_types (id, name, description, icon, slug, is_active, display_order) VALUES
(
    '11111111-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Notes',
    'Study notes and lecture materials',
    'FileText',
    'notes',
    true,
    1
),
(
    '22222222-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Previous Year Questions',
    'Previous year examination question papers',
    'FileQuestion',
    'pyqs',
    true,
    2
),
(
    '33333333-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Solved Papers',
    'Solved question papers with answers',
    'FileCheck',
    'solved-papers',
    true,
    3
),
(
    '44444444-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Syllabus',
    'Course syllabus documents',
    'BookOpen',
    'syllabus',
    true,
    4
),
(
    '55555555-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Assignments',
    'Assignments and practice problems',
    'PenTool',
    'assignments',
    true,
    5
),
(
    '66666666-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Reference Books',
    'Recommended reference books and materials',
    'Book',
    'reference-books',
    true,
    6
);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Count records to verify
SELECT 'Universities' as table_name, COUNT(*) as count FROM universities
UNION ALL
SELECT 'Courses', COUNT(*) FROM courses
UNION ALL
SELECT 'Semesters', COUNT(*) FROM semesters
UNION ALL
SELECT 'Subjects', COUNT(*) FROM subjects
UNION ALL
SELECT 'Resource Types', COUNT(*) FROM resource_types;

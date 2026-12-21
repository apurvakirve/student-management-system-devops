-- Sample Seed Data for Student Management System
-- Run this in Supabase Dashboard -> SQL Editor AFTER running phase2 - phase6 SQL scripts.
-- Safe to re-run (uses ON CONFLICT DO NOTHING).

-- Drop leftover Phase 2 FK on students.id (Phase 3 uses nullable profile_id instead)
ALTER TABLE public.students DROP CONSTRAINT IF EXISTS students_id_fkey;

-- 1. Sample Students
INSERT INTO public.students (id, student_code, prn, first_name, middle_name, last_name, email, department, semester, admission_year, status)
VALUES
  (gen_random_uuid(), 'PRN2024001', 'PRN2024001', 'Aarav', 'Ramesh', 'Sharma', 'aarav.sharma@sms.edu', 'Computer Science', 4, 2024, 'active'),
  (gen_random_uuid(), 'PRN2024002', 'PRN2024002', 'Priya', 'Suresh', 'Patil', 'priya.patil@sms.edu', 'Computer Science', 4, 2024, 'active'),
  (gen_random_uuid(), 'PRN2024003', 'PRN2024003', 'Rohan', 'Anil', 'Kulkarni', 'rohan.kulkarni@sms.edu', 'Information Technology', 6, 2023, 'active'),
  (gen_random_uuid(), 'PRN2024004', 'PRN2024004', 'Sneha', 'Vikram', 'Deshmukh', 'sneha.deshmukh@sms.edu', 'Electronics', 2, 2025, 'active'),
  (gen_random_uuid(), 'PRN2023005', 'PRN2023005', 'Karan', 'Manoj', 'Joshi', 'karan.joshi@sms.edu', 'Mechanical', 6, 2023, 'inactive')
ON CONFLICT (prn) DO NOTHING;

-- 2. Sample Courses
INSERT INTO public.courses (course_code, course_name, department, semester, credits, description)
VALUES
  ('CS401', 'Operating Systems', 'Computer Science', 4, 4, 'Processes, threads, scheduling, memory management, and file systems.'),
  ('CS402', 'Database Management Systems', 'Computer Science', 4, 4, 'Relational algebra, SQL, normalization, transactions, and indexing.'),
  ('IT601', 'Cloud Computing & DevOps', 'Information Technology', 6, 3, 'Containers, CI/CD pipelines, Kubernetes, and cloud architecture.'),
  ('EC201', 'Digital Electronics', 'Electronics', 2, 4, 'Logic gates, combinational and sequential circuits.')
ON CONFLICT (course_code) DO NOTHING;

-- 3. Sample Enrolments (linking sample students to sample courses)
INSERT INTO public.course_enrolments (student_id, course_id, academic_year, semester)
SELECT s.id, c.id, '2025-26', 4
FROM public.students s, public.courses c
WHERE s.prn = 'PRN2024001' AND c.course_code IN ('CS401', 'CS402')
ON CONFLICT DO NOTHING;

INSERT INTO public.course_enrolments (student_id, course_id, academic_year, semester)
SELECT s.id, c.id, '2025-26', 4
FROM public.students s, public.courses c
WHERE s.prn = 'PRN2024002' AND c.course_code IN ('CS401', 'CS402')
ON CONFLICT DO NOTHING;

INSERT INTO public.course_enrolments (student_id, course_id, academic_year, semester)
SELECT s.id, c.id, '2025-26', 6
FROM public.students s, public.courses c
WHERE s.prn = 'PRN2024003' AND c.course_code = 'IT601'
ON CONFLICT DO NOTHING;

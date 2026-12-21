-- Phase 9: Account provisioning, first-login password changes, and RLS alignment.
-- Run after phases 2-8. Review and back up existing student data before applying.

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS prn TEXT,
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS middle_name TEXT,
  ADD COLUMN IF NOT EXISTS last_name TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS semester INTEGER,
  ADD COLUMN IF NOT EXISTS admission_year INTEGER,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.students ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- Carry Phase 2 account links and names forward before removing its id-to-profile FK.
DO $$
DECLARE
  student_code_exists BOOLEAN;
  enrollment_year_exists BOOLEAN;
  student_id_attnum SMALLINT;
  legacy_fk RECORD;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'student_code'
  ) INTO student_code_exists;

  IF student_code_exists THEN
    EXECUTE 'UPDATE public.students SET prn = COALESCE(prn, student_code)';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'enrollment_year'
  ) INTO enrollment_year_exists;

  IF enrollment_year_exists THEN
    EXECUTE 'UPDATE public.students SET admission_year = COALESCE(admission_year, enrollment_year)';
  END IF;

  UPDATE public.students AS s
  SET profile_id = COALESCE(s.profile_id, p.id),
      email = COALESCE(NULLIF(s.email, ''), p.email),
      first_name = COALESCE(NULLIF(s.first_name, ''), split_part(trim(p.full_name), ' ', 1)),
      last_name = COALESCE(
        NULLIF(s.last_name, ''),
        CASE
          WHEN position(' ' IN trim(p.full_name)) = 0 THEN trim(p.full_name)
          ELSE reverse(split_part(reverse(trim(p.full_name)), ' ', 1))
        END
      ),
      admission_year = COALESCE(s.admission_year, EXTRACT(YEAR FROM s.created_at)::INTEGER)
  FROM public.profiles AS p
  WHERE p.id = s.id;

  SELECT attnum INTO student_id_attnum
  FROM pg_attribute
  WHERE attrelid = 'public.students'::regclass
    AND attname = 'id'
    AND NOT attisdropped;

  FOR legacy_fk IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.students'::regclass
      AND confrelid = 'public.profiles'::regclass
      AND contype = 'f'
      AND student_id_attnum = ANY(conkey)
  LOOP
    EXECUTE format('ALTER TABLE public.students DROP CONSTRAINT %I', legacy_fk.conname);
  END LOOP;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'student_code'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.students ALTER COLUMN student_code DROP NOT NULL;
  END IF;
END;
$$;

DO $$
DECLARE
  missing_count BIGINT;
BEGIN
  SELECT count(*) INTO missing_count
  FROM public.students
  WHERE prn IS NULL OR trim(prn) = ''
     OR first_name IS NULL OR trim(first_name) = ''
     OR last_name IS NULL OR trim(last_name) = ''
     OR email IS NULL OR trim(email) = ''
     OR department IS NULL OR trim(department) = ''
     OR semester IS NULL OR semester NOT BETWEEN 1 AND 8
     OR admission_year IS NULL OR admission_year NOT BETWEEN 2000 AND 2100
     OR status NOT IN ('active', 'inactive', 'graduated', 'suspended');

  IF missing_count > 0 THEN
    RAISE EXCEPTION
      'Phase 9 migration stopped: % student rows have missing or invalid Phase 3 registration fields. Correct those rows and rerun.',
      missing_count;
  END IF;

  IF EXISTS (SELECT prn FROM public.students GROUP BY prn HAVING count(*) > 1)
     OR EXISTS (SELECT email FROM public.students GROUP BY email HAVING count(*) > 1)
     OR EXISTS (SELECT profile_id FROM public.students WHERE profile_id IS NOT NULL GROUP BY profile_id HAVING count(*) > 1) THEN
    RAISE EXCEPTION
      'Phase 9 migration stopped: duplicate student PRN, email, or profile link exists. Resolve duplicates and rerun.';
  END IF;
END;
$$;

ALTER TABLE public.students
  ALTER COLUMN prn SET NOT NULL,
  ALTER COLUMN first_name SET NOT NULL,
  ALTER COLUMN last_name SET NOT NULL,
  ALTER COLUMN email SET NOT NULL,
  ALTER COLUMN department SET NOT NULL,
  ALTER COLUMN semester SET NOT NULL,
  ALTER COLUMN admission_year SET NOT NULL,
  ALTER COLUMN status SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_students_profile_id_unique ON public.students(profile_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_students_prn_unique ON public.students(prn);
CREATE UNIQUE INDEX IF NOT EXISTS idx_students_email_unique ON public.students(email);

CREATE OR REPLACE FUNCTION public.current_profile_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.current_student_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT id FROM public.students WHERE profile_id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.faculty_has_course(target_course_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.faculty_courses
    WHERE course_id = target_course_id AND faculty_id = auth.uid()
  )
$$;

CREATE OR REPLACE FUNCTION public.faculty_can_view_student(target_student_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.course_enrolments e
    JOIN public.faculty_courses fc ON fc.course_id = e.course_id
    WHERE e.student_id = target_student_id AND fc.faculty_id = auth.uid()
  )
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_personal_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_enrolments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Profiles are visible to their owner" ON public.profiles;
DROP POLICY IF EXISTS "Admins can manage profiles" ON public.profiles;
CREATE POLICY "Profiles are visible to their owner"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.current_profile_role() = 'admin');
CREATE POLICY "Admins can manage profiles"
  ON public.profiles FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Students can view own student record" ON public.students;
DROP POLICY IF EXISTS "Students can view own registration" ON public.students;
DROP POLICY IF EXISTS "Admins can manage students" ON public.students;
DROP POLICY IF EXISTS "Faculty can view enrolled students" ON public.students;
CREATE POLICY "Students can view own registration"
  ON public.students FOR SELECT
  USING (profile_id = auth.uid());
CREATE POLICY "Admins can manage students"
  ON public.students FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');
CREATE POLICY "Faculty can view enrolled students"
  ON public.students FOR SELECT
  USING (
    public.current_profile_role() = 'faculty'
    AND public.faculty_can_view_student(students.id)
  );

DROP POLICY IF EXISTS "Users can view own faculty record" ON public.faculty;
DROP POLICY IF EXISTS "Faculty can view own faculty record" ON public.faculty;
DROP POLICY IF EXISTS "Admins can manage faculty" ON public.faculty;
CREATE POLICY "Faculty can view own faculty record"
  ON public.faculty FOR SELECT
  USING (id = auth.uid());
CREATE POLICY "Admins can manage faculty"
  ON public.faculty FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Students can view own personal details" ON public.student_personal_details;
DROP POLICY IF EXISTS "Students can manage own personal details" ON public.student_personal_details;
DROP POLICY IF EXISTS "Admins can manage personal details" ON public.student_personal_details;
CREATE POLICY "Students can manage own personal details"
  ON public.student_personal_details FOR ALL
  USING (student_id = public.current_student_id())
  WITH CHECK (student_id = public.current_student_id());
CREATE POLICY "Admins can manage personal details"
  ON public.student_personal_details FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Students can view own documents" ON public.student_documents;
DROP POLICY IF EXISTS "Students can manage own documents" ON public.student_documents;
DROP POLICY IF EXISTS "Admins can manage student documents" ON public.student_documents;
CREATE POLICY "Students can manage own documents"
  ON public.student_documents FOR ALL
  USING (student_id = public.current_student_id())
  WITH CHECK (student_id = public.current_student_id());
CREATE POLICY "Admins can manage student documents"
  ON public.student_documents FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Authenticated users can view active courses" ON public.courses;
DROP POLICY IF EXISTS "Admins can manage courses" ON public.courses;
DROP POLICY IF EXISTS "Faculty can view assigned courses" ON public.courses;
CREATE POLICY "Users can view available courses"
  ON public.courses FOR SELECT
  USING (
    status = 'active'
    OR public.current_profile_role() = 'admin'
    OR public.faculty_has_course(courses.id)
  );
CREATE POLICY "Admins can manage courses"
  ON public.courses FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Faculty can view own course assignments" ON public.faculty_courses;
DROP POLICY IF EXISTS "Admins can manage faculty course assignments" ON public.faculty_courses;
CREATE POLICY "Faculty can view own course assignments"
  ON public.faculty_courses FOR SELECT
  USING (faculty_id = auth.uid() OR public.current_profile_role() = 'admin');
CREATE POLICY "Admins can manage faculty course assignments"
  ON public.faculty_courses FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Students can view own enrolments" ON public.course_enrolments;
DROP POLICY IF EXISTS "Admins can manage enrolments" ON public.course_enrolments;
DROP POLICY IF EXISTS "Faculty can view assigned course enrolments" ON public.course_enrolments;
CREATE POLICY "Students can view own enrolments"
  ON public.course_enrolments FOR SELECT
  USING (
    student_id = public.current_student_id()
  );
CREATE POLICY "Faculty can view assigned course enrolments"
  ON public.course_enrolments FOR SELECT
  USING (
    public.faculty_has_course(course_enrolments.course_id)
  );
CREATE POLICY "Admins can manage enrolments"
  ON public.course_enrolments FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Students can view own academic records" ON public.academic_records;
DROP POLICY IF EXISTS "Admins can manage academic records" ON public.academic_records;
DROP POLICY IF EXISTS "Faculty can manage assigned academic records" ON public.academic_records;
CREATE POLICY "Students can view own academic records"
  ON public.academic_records FOR SELECT
  USING (
    student_id = public.current_student_id()
  );
CREATE POLICY "Faculty can manage assigned academic records"
  ON public.academic_records FOR ALL
  USING (public.faculty_has_course(course_id))
  WITH CHECK (public.faculty_has_course(course_id));
CREATE POLICY "Admins can manage academic records"
  ON public.academic_records FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Students can view own attendance" ON public.attendance;
DROP POLICY IF EXISTS "Admins can manage attendance" ON public.attendance;
DROP POLICY IF EXISTS "Faculty can manage assigned attendance" ON public.attendance;
CREATE POLICY "Students can view own attendance"
  ON public.attendance FOR SELECT
  USING (
    student_id = public.current_student_id()
  );
CREATE POLICY "Faculty can manage assigned attendance"
  ON public.attendance FOR ALL
  USING (public.faculty_has_course(course_id))
  WITH CHECK (public.faculty_has_course(course_id));
CREATE POLICY "Admins can manage attendance"
  ON public.attendance FOR ALL
  USING (public.current_profile_role() = 'admin')
  WITH CHECK (public.current_profile_role() = 'admin');

DROP POLICY IF EXISTS "Authenticated users can view announcements" ON public.announcements;
DROP POLICY IF EXISTS "Users can view targeted announcements" ON public.announcements;
DROP POLICY IF EXISTS "Staff can manage announcements" ON public.announcements;
CREATE POLICY "Users can view targeted announcements"
  ON public.announcements FOR SELECT
  USING (
    target_role = 'all'
    OR target_role = public.current_profile_role()
  );
CREATE POLICY "Staff can manage announcements"
  ON public.announcements FOR ALL
  USING (public.current_profile_role() IN ('admin', 'faculty'))
  WITH CHECK (public.current_profile_role() IN ('admin', 'faculty'));

-- Storage operations are scoped to students/<student UUID>/... and the student-documents bucket.
DROP POLICY IF EXISTS "Users can read own student files" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload own student files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own student files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own student files" ON storage.objects;
CREATE POLICY "Users can read own student files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'student-documents'
    AND (
      public.current_profile_role() = 'admin'
      OR public.current_student_id()::TEXT = (storage.foldername(name))[2]
    )
  );
CREATE POLICY "Users can upload own student files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'student-documents'
    AND (
      public.current_profile_role() = 'admin'
      OR public.current_student_id()::TEXT = (storage.foldername(name))[2]
    )
  );
CREATE POLICY "Users can update own student files"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'student-documents'
    AND (
      public.current_profile_role() = 'admin'
      OR public.current_student_id()::TEXT = (storage.foldername(name))[2]
    )
  )
  WITH CHECK (
    bucket_id = 'student-documents'
    AND (
      public.current_profile_role() = 'admin'
      OR public.current_student_id()::TEXT = (storage.foldername(name))[2]
    )
  );
CREATE POLICY "Users can delete own student files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'student-documents'
    AND (
      public.current_profile_role() = 'admin'
      OR EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id::TEXT = (storage.foldername(name))[2] AND s.profile_id = auth.uid()
      )
    )
  );

COMMIT;

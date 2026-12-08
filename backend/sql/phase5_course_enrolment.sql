-- Phase 5: Course Enrolment Management
-- Run this script in your Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.course_enrolments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  academic_year TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled', 'completed', 'dropped', 'cancelled')),
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id, semester, academic_year)
);

CREATE INDEX IF NOT EXISTS idx_enrolments_student_id ON public.course_enrolments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrolments_course_id ON public.course_enrolments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrolments_semester ON public.course_enrolments(semester);
CREATE INDEX IF NOT EXISTS idx_enrolments_academic_year ON public.course_enrolments(academic_year);

ALTER TABLE public.course_enrolments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own enrolments"
  ON public.course_enrolments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = course_enrolments.student_id
        AND s.profile_id = auth.uid()
    )
  );

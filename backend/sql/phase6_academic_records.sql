-- Phase 6: Academic Records Management
-- Run this script in your Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.academic_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  academic_year TEXT NOT NULL,
  internal_marks NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (internal_marks >= 0),
  max_internal_marks NUMERIC(5, 2) NOT NULL DEFAULT 40 CHECK (max_internal_marks > 0),
  external_marks NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (external_marks >= 0),
  max_external_marks NUMERIC(5, 2) NOT NULL DEFAULT 60 CHECK (max_external_marks > 0),
  total_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  max_total_marks NUMERIC(6, 2) NOT NULL DEFAULT 100,
  percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
  grade TEXT NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_internal_within_max CHECK (internal_marks <= max_internal_marks),
  CONSTRAINT chk_external_within_max CHECK (external_marks <= max_external_marks),
  UNIQUE (student_id, course_id, semester, academic_year)
);

CREATE INDEX IF NOT EXISTS idx_academic_records_student_id ON public.academic_records(student_id);
CREATE INDEX IF NOT EXISTS idx_academic_records_course_id ON public.academic_records(course_id);
CREATE INDEX IF NOT EXISTS idx_academic_records_semester ON public.academic_records(semester);

ALTER TABLE public.academic_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own academic records"
  ON public.academic_records FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = academic_records.student_id
        AND s.profile_id = auth.uid()
    )
  );

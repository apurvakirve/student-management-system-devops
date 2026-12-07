-- Phase 2: Authentication and Role-Based Access Control (RBAC)
-- Run this script in your Supabase Dashboard -> SQL Editor

-- 1. Profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'faculty', 'student')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Students table (student-specific information)
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_code TEXT UNIQUE NOT NULL,
  department TEXT,
  enrollment_year INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Faculty table (faculty-specific information & assigned courses)
CREATE TABLE IF NOT EXISTS public.faculty (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  faculty_code TEXT UNIQUE NOT NULL,
  department TEXT,
  assigned_courses TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies: users can read their own profile/record
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Students can view own student record"
  ON public.students FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Faculty can view own faculty record"
  ON public.faculty FOR SELECT
  USING (auth.uid() = id);

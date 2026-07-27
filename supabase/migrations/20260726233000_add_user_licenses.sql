-- Migration: add user_licenses table
CREATE TABLE IF NOT EXISTS public.user_licenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null unique,
  email text,
  status text not null default 'active' check (status in ('active', 'expired', 'trial', 'blocked')),
  role text not null default 'user' check (role in ('admin', 'user')),
  expires_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
ALTER TABLE public.user_licenses ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own license
CREATE POLICY "Users can read own license" 
ON public.user_licenses 
FOR SELECT 
USING (auth.uid() = user_id);

-- Allow admins to read all licenses
CREATE POLICY "Admins can read all licenses" 
ON public.user_licenses 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.user_licenses ul 
    WHERE ul.user_id = auth.uid() AND ul.role = 'admin'
  )
);

-- Allow admins to insert/update licenses
CREATE POLICY "Admins can insert licenses" 
ON public.user_licenses 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_licenses ul 
    WHERE ul.user_id = auth.uid() AND ul.role = 'admin'
  )
);

CREATE POLICY "Admins can update licenses" 
ON public.user_licenses 
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.user_licenses ul 
    WHERE ul.user_id = auth.uid() AND ul.role = 'admin'
  )
);

CREATE POLICY "Admins can delete licenses" 
ON public.user_licenses 
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.user_licenses ul 
    WHERE ul.user_id = auth.uid() AND ul.role = 'admin'
  )
);

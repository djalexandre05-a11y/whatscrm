-- Fix user_meta_accounts RLS policies
DROP POLICY IF EXISTS "Allow select on user_meta_accounts" ON public.user_meta_accounts;
DROP POLICY IF EXISTS "Allow insert on user_meta_accounts" ON public.user_meta_accounts;
DROP POLICY IF EXISTS "Allow update on user_meta_accounts" ON public.user_meta_accounts;
DROP POLICY IF EXISTS "Allow delete on user_meta_accounts" ON public.user_meta_accounts;

CREATE POLICY "Users can manage their own meta accounts" ON public.user_meta_accounts
  FOR ALL USING (auth.uid() = user_id);

-- Add user_id to crm_contacts and crm_columns
ALTER TABLE public.crm_contacts ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.crm_columns ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Update RLS for crm_contacts
DROP POLICY IF EXISTS "Enable full access to crm_contacts" ON public.crm_contacts;
CREATE POLICY "Users can manage their own crm_contacts" ON public.crm_contacts
  FOR ALL USING (auth.uid() = user_id);

-- Update RLS for crm_columns
DROP POLICY IF EXISTS "Enable full access to crm_columns" ON public.crm_columns;
CREATE POLICY "Users can manage their own crm_columns" ON public.crm_columns
  FOR ALL USING (auth.uid() = user_id);

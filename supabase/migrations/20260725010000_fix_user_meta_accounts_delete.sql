-- Fix user_meta_accounts policies to allow delete/manage by phone_number_id or session
DROP POLICY IF EXISTS "Users can manage their own accounts" ON public.user_meta_accounts;

CREATE POLICY "Allow select on user_meta_accounts" ON public.user_meta_accounts FOR SELECT USING (true);
CREATE POLICY "Allow insert on user_meta_accounts" ON public.user_meta_accounts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update on user_meta_accounts" ON public.user_meta_accounts FOR UPDATE USING (true);
CREATE POLICY "Allow delete on user_meta_accounts" ON public.user_meta_accounts FOR DELETE USING (true);

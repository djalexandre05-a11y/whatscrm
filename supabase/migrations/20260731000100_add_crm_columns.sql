CREATE TABLE public.crm_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  color text NOT NULL,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

GRANT ALL ON public.crm_columns TO anon, authenticated, service_role;
ALTER TABLE public.crm_columns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable full access to crm_columns" ON public.crm_columns FOR ALL USING (true);
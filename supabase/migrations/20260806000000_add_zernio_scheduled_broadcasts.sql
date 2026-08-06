CREATE TABLE IF NOT EXISTS public.zernio_scheduled_broadcasts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key text NOT NULL,
  profile_id text NOT NULL,
  account_id text NOT NULL,
  name text,
  pending_recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  sent_recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  failed_recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  template_name text,
  template_language text,
  template_mappings jsonb,
  template_components jsonb,
  message text,
  header_media jsonb,
  attachment_url text,
  attachment_type text,
  interval_seconds integer DEFAULT 2,
  scheduled_at timestamptz NOT NULL,
  status text DEFAULT 'scheduled', -- 'scheduled', 'processing', 'completed', 'failed', 'cancelled'
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.zernio_scheduled_broadcasts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own scheduled broadcasts" 
  ON public.zernio_scheduled_broadcasts 
  FOR ALL 
  USING (auth.uid() = user_id);

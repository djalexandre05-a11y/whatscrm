CREATE TABLE public.crm_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id text NOT NULL,
  phone text NOT NULL,
  name text,
  stage text DEFAULT 'novos',
  unread_count integer DEFAULT 0,
  last_message_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  profile_picture_url text
);

CREATE UNIQUE INDEX crm_contacts_account_phone_idx ON public.crm_contacts (account_id, phone);
GRANT ALL ON public.crm_contacts TO service_role;
ALTER TABLE public.crm_contacts ENABLE ROW LEVEL SECURITY;
-- Add registration and webhook fields to user_meta_accounts
ALTER TABLE public.user_meta_accounts
ADD COLUMN verify_token text,
ADD COLUMN registered_at timestamp with time zone,
ADD COLUMN subscribed_apps_at timestamp with time zone,
ADD COLUMN last_registration_error text;

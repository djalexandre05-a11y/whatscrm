-- Adiciona as colunas necessárias na tabela flows para compatibilidade com o novo motor
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS phone_number_id TEXT DEFAULT 'default';
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT false;
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS trigger_keywords TEXT[] DEFAULT '{}';
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS cooldown_hours INTEGER DEFAULT 24;
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS steps JSONB DEFAULT '[]'::jsonb;

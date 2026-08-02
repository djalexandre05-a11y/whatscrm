-- Adiciona as colunas necessárias na tabela flows para compatibilidade com o novo motor
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS phone_number_id TEXT DEFAULT 'default';
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT false;
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS trigger_keywords TEXT[] DEFAULT '{}';
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS cooldown_hours INTEGER DEFAULT 24;
ALTER TABLE public.flows ADD COLUMN IF NOT EXISTS steps JSONB DEFAULT '[]'::jsonb;

-- Remove a restrição antiga no trigger_type que bloqueava 'any_message' e 'first_message'
ALTER TABLE public.flows DROP CONSTRAINT IF EXISTS flows_trigger_type_check;

-- Libera permissões de RLS para que as Server Functions e a API possam gerenciar os fluxos sem bloqueio
ALTER TABLE public.flows DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.flow_executions DISABLE ROW LEVEL SECURITY;

GRANT ALL ON public.flows TO anon, authenticated, service_role;
GRANT ALL ON public.flow_executions TO anon, authenticated, service_role;

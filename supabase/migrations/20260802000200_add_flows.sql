-- Tabela de Fluxos
CREATE TABLE IF NOT EXISTS public.flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  phone_number_id TEXT NOT NULL,
  name TEXT NOT NULL,
  active BOOLEAN DEFAULT false,
  trigger_type TEXT NOT NULL, -- 'any_message' | 'keyword' | 'first_message'
  trigger_keywords TEXT[] DEFAULT '{}',
  cooldown_hours INTEGER DEFAULT 24, -- evita responder o mesmo contato várias vezes seguidas
  steps JSONB NOT NULL DEFAULT '[]', -- array de ações
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de histórico de execuções (para o cooldown)
CREATE TABLE IF NOT EXISTS public.flow_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flow_id UUID REFERENCES public.flows(id) ON DELETE CASCADE NOT NULL,
  phone_number TEXT NOT NULL,
  executed_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flow_executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their flows" ON public.flows FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users view their executions" ON public.flow_executions FOR ALL USING (
  EXISTS (SELECT 1 FROM public.flows f WHERE f.id = flow_id AND f.user_id = auth.uid())
);

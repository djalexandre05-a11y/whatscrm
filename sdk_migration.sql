-- =====================================================
-- SDK API Keys — Migration
-- Execute no Supabase: SQL Editor → New Query → Run
-- =====================================================

CREATE TABLE IF NOT EXISTS sdk_api_keys (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  key_hash    TEXT        NOT NULL UNIQUE,   -- SHA-256 hex da chave gerada
  key_prefix  TEXT        NOT NULL,          -- Primeiros 10 chars para exibição (ex: zf_abc12345)
  last_used_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT now()      NOT NULL
);

-- Row Level Security
ALTER TABLE sdk_api_keys ENABLE ROW LEVEL SECURITY;

-- Usuário autenticado vê e gerencia apenas suas próprias chaves
CREATE POLICY "sdk_api_keys_owner_select"
  ON sdk_api_keys FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "sdk_api_keys_owner_insert"
  ON sdk_api_keys FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "sdk_api_keys_owner_delete"
  ON sdk_api_keys FOR DELETE
  USING (auth.uid() = user_id);

-- Service role bypassa RLS (necessário para validar key no webhook/endpoint público)
-- Nenhuma policy extra necessária; service role ignora RLS por padrão.

-- Índice para lookup rápido por hash (endpoint público chama isso a cada request)
CREATE INDEX IF NOT EXISTS sdk_api_keys_hash_idx ON sdk_api_keys (key_hash);

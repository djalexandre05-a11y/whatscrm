import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface Operator {
  user_id: string;
  email: string;
  role: 'admin' | 'operator';
}

// Lista os membros da instância (via RPC list_operators) para o seletor de
// atribuição de conversas.
export function useOperators() {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.rpc('list_operators');
      if (!cancelled) {
        setOperators((data ?? []) as Operator[]);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { operators, loading };
}

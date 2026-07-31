export interface Contact {
  id: string;
  user_id?: string;
  name?: string | null;
  phone?: string | null;
  tags?: string[] | null;
  custom_fields?: Record<string, string> | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

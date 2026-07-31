export interface Template {
  id: string;
  user_id?: string;
  name: string;
  language?: string;
  category?: string;
  body?: string;
  status?: string;
  meta_template_id?: string | null;
  meta_template_status?: string | null;
  submitted_at?: string | null;
  approved_at?: string | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

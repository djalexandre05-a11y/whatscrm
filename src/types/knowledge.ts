export interface KnowledgeBase {
  id: string;
  user_id?: string;
  name: string;
  source_type: "text" | "url" | "pdf";
  content?: string | null;
  status?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

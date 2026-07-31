export interface AudienceFilter {
  all?: boolean;
  tag_ids?: string[];
  custom_fields?: Record<string, string>;
  [key: string]: unknown;
}

export type VariableSource = {
  type?: string;
  value?: string;
  [key: string]: unknown;
};

export interface Campaign {
  id: string;
  user_id?: string;
  name: string;
  template_id: string;
  audience_filter: AudienceFilter;
  variable_mapping: Record<string, VariableSource>;
  scheduled_at: string | null;
  status?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface FollowUpRule {
  id: string;
  user_id?: string;
  name?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

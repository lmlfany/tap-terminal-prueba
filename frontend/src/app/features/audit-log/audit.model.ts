export interface AuditLog {
  id: string;
  model: string;
  model_id: string;
  model_code: string | null;
  action: 'created' | 'updated' | 'deleted';
  changed_fields: string[];
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  user: string | null;
  created_at: string;
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
}

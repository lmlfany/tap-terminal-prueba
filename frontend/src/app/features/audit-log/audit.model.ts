/** Acciones que registra la bitácora. */
export type AuditAction = 'created' | 'updated' | 'deleted' | 'password_reset';

/** Etiquetas de las acciones. */
export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  created: 'Alta',
  updated: 'Actualización',
  deleted: 'Baja',
  password_reset: 'Recuperación de contraseña',
};

export const AUDIT_MODEL_LABELS: Partial<Record<string, string>> = {
  Product: 'Productos',
  User: 'Usuarios',
  Profile: 'Perfiles',
};

/** Etiqueta de la acción, o la clave si no tiene. */
export function auditActionLabel(action: string): string {
  return (AUDIT_ACTION_LABELS as Partial<Record<string, string>>)[action] ?? action;
}

/** Etiqueta del módulo, o el nombre del modelo si no tiene. */
export function auditModelLabel(model: string): string {
  return AUDIT_MODEL_LABELS[model] ?? model;
}

export interface AuditLog {
  id: string;
  model: string;
  model_id: string;
  model_code: string | null;
  action: AuditAction;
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

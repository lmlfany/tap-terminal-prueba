export interface Section {
  key: string;
  name: string;
}

export interface Profile {
  id: string;
  code: string;
  name: string;
  sections: Section[];
  created_at: string;
}

/** Descripción de cada sección en los modales. */
export const SECTION_DESCRIPTIONS: Record<string, string> = {
  productos: 'Catálogo, consulta y administración de productos.',
  usuarios: 'Directorio y gestión de cuentas.',
  perfiles: 'Configuración de perfiles y accesos.',
  bitacora: 'Consulta del historial de movimientos.',
};

export interface ProfilePayload {
  name: string;
  sections: string[];
}

/** Sección de la app */
export interface SectionLink {
  section: string;
  label: string;
  path: string;
  icon: string;
  description: string;
}

export const SECTION_LINKS: SectionLink[] = [
  {
    section: 'productos',
    label: 'Productos',
    path: '/productos',
    icon: 'inventory_2',
    description: 'Catálogo, precios y exportaciones.',
  },
  {
    section: 'usuarios',
    label: 'Usuarios',
    path: '/usuarios',
    icon: 'group',
    description: 'Cuentas, fotos y perfiles asignados.',
  },
  {
    section: 'perfiles',
    label: 'Perfiles',
    path: '/perfiles',
    icon: 'verified_user',
    description: 'Roles y secciones a las que dan acceso.',
  },
  {
    section: 'bitacora',
    label: 'Bitácora',
    path: '/bitacora',
    icon: 'schedule',
    description: 'Historial de cambios con su antes y después.',
  },
];

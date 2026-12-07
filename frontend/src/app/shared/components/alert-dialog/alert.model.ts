export type AlertTheme = 'green' | 'red' | 'yellow';

/** Nombres de Material Icons que usa el modal. */
export type AlertIcon = 'check_circle' | 'delete' | 'warning' | 'error' | 'info' | 'logout' | 'mail';

/** Datos del registro afectado; si se mandan, el modal usa el diseño de confirmación detallada. */
export interface AlertDetail {
  /** Módulo, ej. "Productos". */
  eyebrow: string;
  subtitle: string;
  code: string;
  name: string;
  /** Línea secundaria del registro, ej. el precio. */
  meta?: string;
  warningTitle: string;
  warningText: string;
}

export interface AlertOptions {
  title: string;
  text?: string;
  icon?: AlertIcon;
  theme?: AlertTheme;
  /** Color del botón principal; por defecto el mismo que `theme`. */
  buttonTheme?: AlertTheme;
  /** Texto del botón principal. */
  textButton?: string;
  /** Si se manda, aparece un segundo botón que solo cierra (ej. "Cancelar"). */
  textButton2?: string;
  /** Se ejecuta al presionar el botón principal; si es async, el botón espera. */
  onConfirm?: () => unknown | Promise<unknown>;
  /** No cerrar al confirmar (ej. cuando onConfirm abre otro modal). */
  skipClose?: boolean;
  detail?: AlertDetail;
}

/** Lo que recibe el modal: las opciones ya con sus valores por defecto. */
export type AlertData = AlertOptions & Required<Pick<AlertOptions, 'icon' | 'theme' | 'textButton'>>;

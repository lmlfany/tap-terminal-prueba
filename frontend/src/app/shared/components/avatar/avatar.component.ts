import { Component, computed, input, signal } from '@angular/core';

/** Foto de perfil; muestra las iniciales si no hay foto o si no carga. */
@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.component.html',
  styleUrl: './avatar.component.scss',
})
export class AvatarComponent {
  readonly src = input<string | null>(null);
  readonly name = input.required<string>();

  /** URL que falló al cargar (ej. archivo que ya no existe en el servidor). */
  private readonly failedSrc = signal<string | null>(null);

  readonly showImage = computed(() => !!this.src() && this.src() !== this.failedSrc());

  /** Primeras letras de hasta dos palabras, ej. "Amanda Vásquez" → "AV". */
  readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join(''),
  );

  onError(): void {
    this.failedSrc.set(this.src());
  }
}

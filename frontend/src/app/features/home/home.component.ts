import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { SECTION_LINKS } from '../../core/navigation';
import { AuthService } from '../../core/services/auth.service';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { ProductsService } from '../products/products.service';
import { ProfilesService } from '../profiles/profiles.service';
import { UsersService } from '../users/users.service';

interface StatItem {
  section: string;
  label: string;
  hint: string;
}

const STATS: StatItem[] = [
  { section: 'productos', label: 'Productos registrados', hint: 'Catálogo' },
  { section: 'usuarios', label: 'Usuarios registrados', hint: 'Equipo de trabajo' },
  { section: 'perfiles', label: 'Perfiles registrados', hint: 'Niveles de acceso' },
];

/** Inicio: totales y accesos rápidos, solo de las secciones permitidas. */
@Component({
  selector: 'app-home',
  imports: [StatCardComponent, RouterLink, MatIconModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  host: { class: 'page' },
})
export class HomeComponent {
  private readonly auth = inject(AuthService);
  private readonly products = inject(ProductsService);
  private readonly users = inject(UsersService);
  private readonly profiles = inject(ProfilesService);

  readonly stats = computed(() => STATS.filter((s) => this.auth.hasSection(s.section)));
  readonly shortcuts = computed(() => SECTION_LINKS.filter((l) => this.auth.hasSection(l.section)));

  /** Total por sección: sin clave = cargando, null = error. */
  readonly counts = signal<Partial<Record<string, number | null>>>({});

  constructor() {
    const sources: Record<string, Observable<unknown[]>> = {
      productos: this.products.list(),
      usuarios: this.users.list(),
      perfiles: this.profiles.list(),
    };

    // Solo se piden las secciones permitidas; las demás darían 403.
    for (const { section } of this.stats()) {
      sources[section].subscribe({
        next: (rows) => this.setCount(section, rows.length),
        error: () => this.setCount(section, null),
      });
    }
  }

  private setCount(section: string, value: number | null): void {
    this.counts.update((counts) => ({ ...counts, [section]: value }));
  }
}

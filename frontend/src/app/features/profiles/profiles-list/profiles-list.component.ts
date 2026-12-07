import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { finalize, firstValueFrom } from 'rxjs';
import { AlertService } from '../../../shared/services/alert.service';
import { saveBlob } from '../../../shared/utils/download';
import { matchesSearch } from '../../../shared/utils/search';
import { ProfileDetailComponent } from '../profile-detail/profile-detail.component';
import { ProfileFormComponent } from '../profile-form/profile-form.component';
import { Profile } from '../profile.model';
import { ProfilesService } from '../profiles.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { TableSkeletonComponent } from '../../../shared/components/table-skeleton/table-skeleton.component';
import { PagerComponent } from '../../../shared/components/pager/pager.component';
import { paginate } from '../../../shared/utils/paginate';
import { TableSort, dateValue } from '../../../shared/utils/sort';

type SortKey = 'code' | 'name' | 'created_at';
@Component({
  selector: 'app-profiles-list',
  imports: [StatCardComponent, TableSkeletonComponent, PagerComponent],
  templateUrl: './profiles-list.component.html',
  host: { class: 'page' },
})
export class ProfilesListComponent {
  private readonly service = inject(ProfilesService);
  private readonly dialog = inject(MatDialog);
  private readonly alert = inject(AlertService);

  readonly page = signal(1);
  readonly profiles = signal<Profile[]>([]);
  readonly loading = signal(true);
  readonly downloading = signal<'pdf' | 'excel' | null>(null);
  readonly search = signal('');

  /** Filtra en el navegador por nombre o código. */
  readonly filtered = computed(() =>
    this.profiles().filter((p) => matchesSearch(this.search(), p.name, p.code)),
  );

  readonly sort = new TableSort<Profile, SortKey>({
    code: (p) => p.code,
    name: (p) => p.name,
    created_at: (p) => dateValue(p.created_at),
  });

  readonly sorted = computed(() => this.sort.apply(this.filtered()));
  readonly paged = computed(() => paginate(this.sorted(), this.page()));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.list().subscribe({
      next: (data) => {
        this.profiles.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onSearch(term: string): void {
    this.search.set(term);
    this.page.set(1);
  }

  sortBy(key: SortKey): void {
    this.sort.toggle(key);
    this.page.set(1);
  }

  openForm(profile?: Profile): void {
    this.dialog
      .open(ProfileFormComponent, { data: profile ?? null })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.alert.showAlert({ title: profile ? 'Perfil actualizado' : 'Perfil creado' });
          this.load();
        }
      });
  }

  openDetail(profile: Profile): void {
    this.dialog.open(ProfileDetailComponent, { data: profile });
  }

  remove(profile: Profile): void {
    this.alert.showAlert({
      icon: 'delete',
      theme: 'red',
      title: 'Eliminar perfil',
      textButton: 'Eliminar perfil',
      textButton2: 'Cancelar',
      detail: {
        eyebrow: 'Perfiles',
        subtitle: 'Revisa el impacto antes de eliminar este perfil de acceso.',
        code: profile.code,
        name: profile.name,
        meta: `Acceso a ${profile.sections.map((s) => s.name).join(' · ') || 'ninguna sección'}`,
        warningTitle: 'Esta acción no se puede deshacer.',
        warningText: 'Si el perfil tiene usuarios asignados no se podrá eliminar; primero quítalo de esos usuarios.',
      },
      onConfirm: async () => {
        try {
          await firstValueFrom(this.service.delete(profile.id));
        } catch (err) {
          // 409: el perfil tiene usuarios asignados; 403/5xx ya los avisa el interceptor.
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.alert.showAlert({
              icon: 'warning',
              theme: 'yellow',
              title: 'No se puede eliminar',
              text: err.error?.message ?? 'El perfil tiene usuarios asignados.',
            });
          }
          return;
        }
        this.alert.showAlert({ title: 'Perfil eliminado' });
        this.load();
      },
    });
  }

  download(format: 'pdf' | 'excel'): void {
    this.downloading.set(format);
    this.service
      .export(format)
      .pipe(finalize(() => this.downloading.set(null)))
      .subscribe((res) => saveBlob(res, format === 'pdf' ? 'perfiles.pdf' : 'perfiles.xlsx'));
  }
}

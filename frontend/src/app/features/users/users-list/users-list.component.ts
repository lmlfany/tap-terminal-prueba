import { Component, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AlertService } from '../../../shared/services/alert.service';
import { saveBlob } from '../../../shared/utils/download';
import { matchesSearch } from '../../../shared/utils/search';
import { UserDetailComponent } from '../user-detail/user-detail.component';
import { UserFormComponent } from '../user-form/user-form.component';
import { UserItem } from '../user.model';
import { UsersService } from '../users.service';
import { finalize, firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { TableSkeletonComponent } from '../../../shared/components/table-skeleton/table-skeleton.component';
import { PagerComponent } from '../../../shared/components/pager/pager.component';
import { paginate } from '../../../shared/utils/paginate';
import { TableSort, dateValue } from '../../../shared/utils/sort';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';

type SortKey = 'code' | 'email' | 'name' | 'created_at';

@Component({
  selector: 'app-users-list',
  imports: [StatCardComponent, TableSkeletonComponent, PagerComponent, AvatarComponent],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.scss',
  host: { class: 'page' },
})
export class UsersListComponent {
  private readonly service = inject(UsersService);
  private readonly dialog = inject(MatDialog);
  private readonly alert = inject(AlertService);

  readonly users = signal<UserItem[]>([]);
  readonly loading = signal(true);
  readonly downloading = signal<'pdf' | 'excel' | null>(null);
  readonly search = signal('');
  readonly page = signal(1);

  readonly sort = new TableSort<UserItem, SortKey>({
    code: (u) => u.code,
    email: (u) => u.email,
    name: (u) => u.name,
    created_at: (u) => dateValue(u.created_at),
  });

  /** Filtra en el navegador por nombre, correo, código o perfil. */
  readonly filtered = computed(() =>
    this.users().filter((u) =>
      matchesSearch(this.search(), u.name, u.email, u.code, ...(u.profiles ?? []).map((p) => p.name)),
    ),
  );

  /** Lista filtrada y ordenada (antes de paginar). */
  readonly sorted = computed(() => this.sort.apply(this.filtered()));

  /** Solo la página actual. */
  readonly paged = computed(() => paginate(this.sorted(), this.page()));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.list().subscribe({
      next: (data) => {
        this.users.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Al buscar se regresa a la primera página. */
  onSearch(term: string): void {
    this.search.set(term);
    this.page.set(1);
  }

  /** Al ordenar se regresa a la primera página. */
  sortBy(key: SortKey): void {
    this.sort.toggle(key);
    this.page.set(1);
  }

  openForm(user?: UserItem): void {
    this.dialog
      .open(UserFormComponent, { data: user?.id ?? null })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.alert.showAlert(
            user
              ? { title: 'Usuario actualizado' }
              : { title: 'Usuario creado', text: 'Se enviaron sus credenciales por correo.' },
          );
          this.load();
        }
      });
  }

  openDetail(user: UserItem): void {
    this.dialog.open(UserDetailComponent, { data: user.id });
  }

  remove(user: UserItem): void {
    this.alert.showAlert({
      icon: 'delete',
      theme: 'red',
      title: 'Eliminar usuario',
      textButton: 'Eliminar usuario',
      textButton2: 'Cancelar',
      detail: {
        eyebrow: 'Usuarios',
        subtitle: 'Confirma que deseas eliminar esta cuenta.',
        code: user.code,
        name: user.name,
        meta: user.email,
        warningTitle: 'Esta acción no se puede deshacer.',
        warningText: 'La persona ya no podrá iniciar sesión. Su historial de movimientos se conservará en la bitácora.',
      },
      onConfirm: async () => {
        try {
          await firstValueFrom(this.service.delete(user.id));
        } catch (err) {
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.alert.showAlert({
              icon: 'warning',
              theme: 'yellow',
              title: 'No se puede eliminar',
              text: err.error?.message ?? 'El usuario no se puede eliminar ',
            });
          }
          return;
        }
        this.alert.showAlert({ title: 'Usuario eliminado' });
        this.load();
      },
    });
  }


  download(format: 'pdf' | 'excel'): void {
    this.downloading.set(format);
    this.service
      .export(format)
      .pipe(finalize(() => this.downloading.set(null)))
      .subscribe((res) => saveBlob(res, format === 'pdf' ? 'usuarios.pdf' : 'usuarios.xlsx'));
  }
}

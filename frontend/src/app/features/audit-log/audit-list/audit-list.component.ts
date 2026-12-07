import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { AuditChangesComponent } from '../audit-changes/audit-changes.component';
import { AuditLog } from '../audit.model';
import { AuditService } from '../audit.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';

@Component({
  selector: 'app-audit-list',
  imports: [FormsModule, StatCardComponent],
  templateUrl: './audit-list.component.html',
  host: { class: 'page' },
})
export class AuditListComponent {
  private readonly service = inject(AuditService);
  private readonly dialog = inject(MatDialog);

  readonly logs = signal<AuditLog[]>([]);
  readonly loading = signal(true);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly total = signal(0);
  model = '';

  readonly actionLabels: Record<AuditLog['action'], string> = {
    created: 'Alta',
    updated: 'Cambio',
    deleted: 'Baja',
  };

  constructor() {
    this.load();
  }

  load(page = 1): void {
    this.loading.set(true);
    this.service.list(this.model, page).subscribe({
      next: (res) => {
        this.logs.set(res.data);
        this.page.set(res.meta.current_page);
        this.lastPage.set(res.meta.last_page);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openChanges(log: AuditLog): void {
    this.dialog.open(AuditChangesComponent, { data: log });
  }
}

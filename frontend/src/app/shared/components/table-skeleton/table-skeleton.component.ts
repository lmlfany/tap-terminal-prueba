import { Component, computed, input } from '@angular/core';
import { SkeletonComponent } from '../skeleton/skeleton.component';

/** Tabla de carga con el mismo estilo que los listados. */
@Component({
  selector: 'app-table-skeleton',
  imports: [SkeletonComponent],
  template: `
    <div class="table-wrap" role="status" aria-label="Cargando información">
      <table class="table">
        <thead>
          <tr>
            @for (c of cols(); track c) {
              <th><app-skeleton width="70px" height="12px" /></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (r of rowList(); track r) {
            <tr>
              @for (c of cols(); track c) {
                <td><app-skeleton [width]="c === 0 ? '72px' : widths[(r + c) % widths.length]" height="14px" /></td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TableSkeletonComponent {
  readonly rows = input(5);
  readonly columns = input(5);

  readonly rowList = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
  readonly cols = computed(() => Array.from({ length: this.columns() }, (_, i) => i));
  readonly widths = ['60%', '80%', '45%', '70%'];
}

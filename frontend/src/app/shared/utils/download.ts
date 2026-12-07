import { HttpResponse } from '@angular/common/http';

/** Descarga un archivo (PDF/Excel) usando el nombre que manda el backend. */
export function saveBlob(res: HttpResponse<Blob>, fallbackName: string): void {
  const header = res.headers.get('Content-Disposition') ?? '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;

  const url = URL.createObjectURL(res.body as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

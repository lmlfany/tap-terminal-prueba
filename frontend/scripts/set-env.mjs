// Genera environment.ts con API_URL antes del build (Vercel); sin la variable no cambia nada.
import { writeFileSync } from 'node:fs';

const apiUrl = process.env.API_URL;

if (!apiUrl) {
  console.log('[set-env] API_URL no definida: se usa environment.ts del repo.');
  process.exit(0);
}

writeFileSync(
  'src/environments/environment.ts',
  `export const environment = {\n  apiUrl: '${apiUrl}',\n};\n`,
);
console.log(`[set-env] environment.ts generado con apiUrl=${apiUrl}`);

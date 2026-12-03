import { mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '.data');

// Limpia el almacén ANTES de cargar el backend: al importar `server.js` se
// validan los datos guardados. Así una ejecución anterior fallida no impide
// arrancar con un almacén coherente.
await rm(dataDir, { recursive: true, force: true });
await mkdir(dataDir, { recursive: true });

await import('../backend/src/server.js');

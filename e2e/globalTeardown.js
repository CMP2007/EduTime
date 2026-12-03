import { rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '.data');

export default async function globalTeardown() {
  await rm(dataDir, { recursive: true, force: true });
}

import { defineConfig } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const configDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(configDir, '..');
const dataDir = join(configDir, '.data');

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: 'list',
  globalSetup: './globalSetup.js',
  globalTeardown: './globalTeardown.js',
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  // `@playwright/test@1.58.2` no admite webServer por proyecto, así que van en
  // la raíz. `startBackend.js` limpia e2e/.data antes de cargar el backend.
  webServer: [
    {
      name: 'backend',
      command: 'node e2e/startBackend.js',
      url: 'http://127.0.0.1:3101/api/themes',
      cwd: repoRoot,
      env: {
        ...process.env,
        PORT: '3101',
        HOST: '127.0.0.1',
        STUDYTRACK_DATA_DIR: dataDir,
      },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      name: 'frontend',
      command: 'npm run dev --workspace frontend -- --port 5174 --strictPort',
      url: 'http://localhost:5174',
      cwd: repoRoot,
      env: {
        ...process.env,
        VITE_PROXY_TARGET: 'http://127.0.0.1:3101',
      },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});

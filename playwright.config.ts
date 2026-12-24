import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: process.env.APP_URL,
    actionTimeout: 10_000,
    screenshot: 'only-on-failure',
    // For machines that already have a browser. Otherwise run: npx playwright install chromium
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
});

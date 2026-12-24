import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5317',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'npm --prefix server run demo',
      env: { DEMO_PORT: '5300' },
      url: 'http://127.0.0.1:5300/api/health',
      timeout: 120000,
      reuseExistingServer: false,
    },
    {
      command: 'npm --prefix client run dev -- --port 5317 --mode demo',
      env: { API_PROXY_TARGET: 'http://127.0.0.1:5300' },
      url: 'http://127.0.0.1:5317',
      timeout: 60000,
      reuseExistingServer: false,
    },
  ],
});

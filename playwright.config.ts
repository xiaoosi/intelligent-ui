import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  use: { trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command:
        'pnpm --filter @intelligent-ui/website exec vite preview --host 127.0.0.1 --port 4194 --strictPort',
      url: 'http://127.0.0.1:4194',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm exec vite demo --host 127.0.0.1 --port 4176 --strictPort',
      url: 'http://127.0.0.1:4176',
      reuseExistingServer: !process.env.CI,
    },
  ],
});

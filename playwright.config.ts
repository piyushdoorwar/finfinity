import { defineConfig, devices } from '@playwright/test';

// Without the GPU, headless Chromium draws the game in software at about 10 fps on a busy machine,
// and clicks land too late to hit a moving fish. CI has no GPU, so it keeps the defaults.
const launchOptions = process.env.CI ? {} : { args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] };

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173', trace: 'off', launchOptions },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});

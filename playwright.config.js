import { defineConfig, devices } from '@playwright/test';

const PORT = 8123;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'de-CH',
    // Stops smooth scrolling and the 3D loop, so nothing moves while a test looks at it.
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1`,
    port: PORT,
    stderr: 'ignore',
  },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
  ],
});

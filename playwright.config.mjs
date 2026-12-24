import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// The tests only read, but they use the database from .env.local. These services stay off, so a
// test run is never counted as a visitor and sends nothing.
const SERVICES_OFF = {
  NEXT_PUBLIC_PUSHER_KEY: '',
  PUSHER_SECRET: '',
  RESEND_API_KEY: '',
  META_PIXEL_ID: '',
  META_CONVERSIONS_API_ACCESS_TOKEN: '',
};

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 20_000 },
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    channel: 'chrome', // The installed Chrome, so there is no browser to download.
    // Keeps the browser away from tracking scripts and every other outside address.
    launchOptions: { args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] },
  },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `${baseURL}/api/store-path/products`,
    env: { ...SERVICES_OFF, NEXTAUTH_URL: baseURL },
    timeout: 90_000,
    reuseExistingServer: false,
  },
});

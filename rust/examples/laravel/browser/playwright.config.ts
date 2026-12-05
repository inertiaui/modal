import { randomBytes } from 'node:crypto'

import { defineConfig, devices } from '@playwright/test'

// Runs the example app with the Vue bundle that frontend/build.mjs built. The tests fail when the app
// logs a warning or an error it doesn't expect, which server-errors.ts reads from storage/logs.
const url = 'http://127.0.0.1:8124'
const app = 'cargo run --locked --quiet --'

export default defineConfig({
    testDir: '.',
    outputDir: 'test-results',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    globalTeardown: './server-errors.ts',
    reporter: process.env.CI ? [['github'], ['list']] : 'list',
    use: {
        baseURL: url,
        trace: 'retain-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: {
        command: `rm -rf storage/logs && ${app} serve --host 127.0.0.1 --port 8124`,
        cwd: '..',
        url: `${url}/issues`,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
        env: {
            APP_ENV: 'local',
            APP_KEY: `base64:${randomBytes(32).toString('base64')}`,
            APP_URL: url,
            LOG_CHANNEL: 'stderr,daily',
            LOG_DAILY_LEVEL: 'warn',
        },
    },
})

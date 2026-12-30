import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './e2e',
	globalSetup: './e2e/global-setup.ts',
	fullyParallel: true,
	workers: process.env.CI ? 2 : 4,
	timeout: 25_000,
	expect: { timeout: 5_000 },
	outputDir: '.playwright/results',
	reporter: [['list'], ['html', { outputFolder: '.playwright/report', open: 'never' }]],
	use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
	projects: [
		{ name: 'desktop', testIgnore: /samples\.spec\.ts/, use: { browserName: 'chromium', viewport: { width: 1440, height: 1000 } } },
		{ name: 'samples', testMatch: /samples\.spec\.ts/ },
	],
});

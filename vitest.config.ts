import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: { include: ['web/**/*.test.ts', 'shared/**/*.test.ts', 'scripts/**/*.test.ts', 'server/**/*.test.ts'] },
});

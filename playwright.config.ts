import { defineConfig, devices } from '@playwright/test';

// 测试对象为 npm run build 生成的 dist，通过 scripts/serve.mjs 提供（真实 404 状态码、无尾斜杠 301）。
export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4393', ...devices['Desktop Chrome'] },
  webServer: {
    command: 'node scripts/serve.mjs',
    env: { PORT: '4393' },
    url: 'http://localhost:4393/',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});

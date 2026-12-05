import { defineConfig } from 'vitest/config'

// Tests always run against the narra_test database. These values override .env because
// dotenv never replaces variables that are already set.
export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://narra:narra@127.0.0.1:5434/narra_test',
      JWT_SECRET: 'test-secret-0123456789abcdef',
      CORS_ORIGIN: 'http://localhost:5173',
    },
    // Test files share one database and reset it, so they must not run in parallel.
    fileParallelism: false,
  },
})

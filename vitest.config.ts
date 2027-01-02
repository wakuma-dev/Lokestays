import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: [
      "src/**/*.{test,spec}.{ts,tsx}",
      "workers/**/*.{test,spec}.{ts,tsx}",
      "scripts/**/*.test.mjs",
    ],
    exclude: [
      "e2e/**",
      "node_modules/**",
      "dist/**",
    ],
    testTimeout: 10_000,
    hookTimeout: 10_000,
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/**/__fixtures__/**",
        "src/**/__mocks__/**",
        "src/test/**",
        "src/**/index.ts",
        "src/**/types.ts",
      ],

      thresholds: {
        lines: 80,
        branches: 75,
        functions: 80,
      },
    },
  },
});
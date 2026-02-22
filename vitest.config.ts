import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@core": resolve(__dirname, "src/core"),
      "@adapters": resolve(__dirname, "src/adapters"),
      "@plugins": resolve(__dirname, "src/plugins"),
      "@features": resolve(__dirname, "src/features"),
      "@shared": resolve(__dirname, "src/shared"),
      "@app": resolve(__dirname, "src/app"),
    },
  },
  test: {
    environment: "happy-dom",
    include: ["src/**/__tests__/**/*.test.ts"],
    coverage: {
      provider: "v8",
    },
  },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import cesium from "vite-plugin-cesium";
import { resolve } from "path";

export default defineConfig({
  plugins: [react(), cesium()],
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
});

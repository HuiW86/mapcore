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
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "cesium-map-skeleton",
    },
    rollupOptions: {
      external: [
        "react",
        "react-dom",
        "cesium",
        "resium",
        "zustand",
        "react-router-dom",
      ],
    },
  },
});

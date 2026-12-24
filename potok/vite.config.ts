import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: "web",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true, target: ["es2022", "safari16"] },
  server: { proxy: Object.fromEntries(["/api", "/media", "/connect", "/auth", "/_threads"].map((p) => [p, "http://127.0.0.1:8080"])) },
  test: { root: ".", include: ["tests/**/*.test.ts"], testTimeout: 15_000 },
});

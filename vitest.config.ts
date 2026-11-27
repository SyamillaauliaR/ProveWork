import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // use-stick-to-bottom reads ResizeObserver at mount time; inlining it keeps it
    // in the jsdom realm where src/test/setup.ts stubs the observers.
    server: { deps: { inline: [/use-stick-to-bottom/] } },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});

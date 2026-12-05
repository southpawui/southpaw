import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    // GEO-977: 15s, not 5s, so a loaded machine doesn't time out tests that are only slow
    testTimeout: 15000,
    include: ["src/**/*.test.{ts,tsx}"],
  },
});

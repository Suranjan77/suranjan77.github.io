import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    // Pure logic tests run on node; component tests opt into jsdom with a
    // `// @vitest-environment jsdom` docblock per file.
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    // Playwright specs live in e2e/ and e2e-play/; the relay has its own tests.
    exclude: ["**/node_modules/**", "e2e/**", "e2e-play/**", "relay/**"],
  },
});

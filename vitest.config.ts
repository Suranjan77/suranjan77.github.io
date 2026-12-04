import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    // Every test is pure logic: the quiz engine and data, the curriculum graph,
    // the viz kit maths and each lesson's model. No DOM.
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Playwright specs live in e2e/ and e2e-play/; the relay has its own tests.
    exclude: ["**/node_modules/**", "e2e/**", "e2e-play/**", "relay/**"],
  },
});

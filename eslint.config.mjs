import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "scratch/**",
    "scripts/data/.venv/**",
    "_temp/**",
    // three.js, copied unchanged for the standalone sketch.
    "sketches/lowest-point/vendor/**",
    // Python for the Workbench, copied unchanged from Pyodide.
    "public/bench/python/**",
  ]),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "react-hooks/exhaustive-deps": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    // New code (everything except the classroom quiz) keeps hook dependencies honest:
    // the canvas and animation code relies on correct effect cleanup.
    files: ["src/app/(site)/**", "src/components/**", "src/content/**", "src/viz/**", "src/features/lesson/**"],
    rules: {
      "react-hooks/exhaustive-deps": "warn",
    },
  },
]);

export default eslintConfig;

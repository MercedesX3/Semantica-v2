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
  ]),
  {
    // The 3D world is driven by a frame loop: camera, uniforms and the signals
    // ref are written every frame by design, so React never re-renders for them.
    files: ["components/world/**", "components/home/**", "components/explore/**"],
    rules: { "react-hooks/immutability": "off", "react-hooks/preserve-manual-memoization": "off" },
  },
]);

export default eslintConfig;

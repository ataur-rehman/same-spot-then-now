// ESLint flat config — root of the Same Spot, Then & Now monorepo.
// Workspace packages (frontend/, infra/) may extend/override this.
import js from "@eslint/js";

export default [
  js.configs.recommended,
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "build/**",
      "frontend/dist/**",
      "infra/dist/**",
      "infra/cdk.out/**",
      "cdk.out/**",
      "**/*.zip",
    ],
  },
  {
    files: ["**/*.js", "**/*.jsx"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
];

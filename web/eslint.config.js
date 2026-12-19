import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["public/sw.js"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    files: ["src/**/*.ts", "scripts/**/*.mjs"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      // A88: innerHTML/outerHTML/document.write proibidos - dado do
      // usuário entra só por textContent/createElement.
      "no-restricted-properties": ["error",
        { property: "innerHTML", message: "Use textContent/createElement (A88)." },
        { property: "outerHTML", message: "Use textContent/createElement (A88)." }],
      "no-restricted-syntax": ["error",
        { selector: "CallExpression[callee.object.name='document'][callee.property.name='write']",
          message: "document.write proibido (A88)." }],
    },
  },
);

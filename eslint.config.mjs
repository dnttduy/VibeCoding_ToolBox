import tseslint from "typescript-eslint";
export default [
  { ignores: ["**/.next/**", "**/out/**", "**/next-env.d.ts", "**/generated.json"] },
  ...tseslint.configs.recommended,
  { files: ["**/*.mjs"], rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
];

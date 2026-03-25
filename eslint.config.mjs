import nextConfig from "eslint-config-next";

const eslintConfig = [
  ...nextConfig,
  {
    // Ignore auto-generated files (Prisma client output, node_modules)
    ignores: ["node_modules/**", "src/generated/**"],
  },
];

export default eslintConfig;

import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  root: import.meta.dirname,
  resolve: {
    alias: {
      "@nexus/shared": resolve(import.meta.dirname, "../../../libs/shared/src/index.ts"),
      "@nexus/filters": resolve(import.meta.dirname, "../../../libs/filters/src/index.ts"),
    },
  },
  test: {
    include: ["src/**/*.spec.ts"],
  },
});

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/application/**/*.test.ts"],
    globalSetup: "tests/application/global-setup.ts",
  },
});

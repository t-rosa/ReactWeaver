import { paraglideVitePlugin } from "@inlang/paraglide-js";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    paraglideVitePlugin({
      project: "./src/lib/i18n/project.inlang",
      outdir: "./src/lib/i18n/paraglide",
      strategy: ["cookie", "baseLocale"],
      emitTsDeclarations: true,
    }),
    react(),
  ],
  test: {
    include: ["tests/oracles/**/*.oracle*.test.{ts,tsx}"],
    environment: "jsdom",
  },
});

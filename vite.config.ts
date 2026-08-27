import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  css: {
    modules: {
      /*
       * Readable names in devtools and the elements panel. The hash suffix is
       * kept so two files sharing a class name can never collide.
       */
      generateScopedName: "[name]__[local]___[hash:base64:4]",
    },
  },
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});

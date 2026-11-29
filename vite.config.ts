import { defineConfig } from "vite";
import { cp } from "node:fs/promises";
import path from "node:path";

export default defineConfig({
  plugins: [{
    name: "third-party-notices",
    apply: "build",
    async writeBundle(options) {
      await cp(new URL("./third-party-notices", import.meta.url),
        path.join(options.dir!, "third-party-notices"), { recursive: true });
    },
  }],
  server: {
    host: "127.0.0.1",
    port: 4173,
  },
});

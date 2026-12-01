import { fileURLToPath } from "node:url";

import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  // 站点发布在仓库 Pages 项目路径下
  base: "/TimeLines/",
  plugins: [vue()],
  server: { port: 4321 },
  preview: { port: 4321 },
  build: {
    // 直接输出到部署产物 _dist/
    outDir: fileURLToPath(new URL("../_dist", import.meta.url)),
    emptyOutDir: true,
    assetsDir: "assets",
  },
});

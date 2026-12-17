import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "niz-x87ec-web",
    compatibilityDate: "2026-09-21",
    domains: ["key.wenyuanw.me"],
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: "single-page-application",
    },
  },
});

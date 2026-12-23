import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: "https://stage4theatre.com",
  integrations: [sitemap()],
  // Nothing on this site keeps per-visitor state, and leaving this on makes
  // the adapter provision a KV namespace on every deploy.
  session: {},
  // Event posters are resized during the build and ship as static files. The
  // adapter's default would resize them on request instead, through a
  // Cloudflare Images binding that bills for it.
  adapter: cloudflare({ imageService: "compile" }),
});

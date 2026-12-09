import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;

// Gives `next dev` the local D1/R2 bindings from wrangler.jsonc.
// No-ops during `next build` / production.
initOpenNextCloudflareForDev();

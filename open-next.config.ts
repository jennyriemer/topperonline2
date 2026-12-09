import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default OpenNext cache. Incremental-cache R2 is intentionally not enabled;
// the STORAGE bucket is for application files and nothing writes to it yet.
export default defineCloudflareConfig();

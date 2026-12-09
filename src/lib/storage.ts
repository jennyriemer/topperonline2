import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { R2Bucket } from "@cloudflare/workers-types";

/**
 * R2 bucket bound as `STORAGE` (`topperonline2-storage`).
 * Nothing in the app stores files yet. Call this from a route handler or
 * Server Action when a feature needs object storage.
 */
export function getStorage(): R2Bucket {
  const bucket = getCloudflareContext().env.STORAGE;
  if (!bucket) {
    throw new Error('R2 binding "STORAGE" is missing. Check wrangler.jsonc.');
  }
  return bucket;
}

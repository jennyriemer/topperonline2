// Wrangler writes binding names into cloudflare-env.d.ts (`wrangler types
// --include-runtime false`). That file names D1Database, R2Bucket, and Fetcher,
// which live in @cloudflare/workers-types. Importing the full runtime as
// globals would replace the DOM lib and make Response.json() return unknown.
// These aliases make the generated binding types resolve without that.
import type {
  D1Database as D1DatabaseType,
  D1PreparedStatement as D1PreparedStatementType,
  Fetcher as FetcherType,
  R2Bucket as R2BucketType,
} from "@cloudflare/workers-types";

declare global {
  type D1Database = D1DatabaseType;
  type D1PreparedStatement = D1PreparedStatementType;
  type R2Bucket = R2BucketType;
  type Fetcher = FetcherType;
}

export {};

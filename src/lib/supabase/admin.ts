/**
 * Server-only Supabase client, authenticated with the service_role key.
 *
 * WHY service_role and not the anon key: Row Level Security on the
 * Suburban Toppers database is set up for staff/customer logins (see the
 * `current_staff_level()` / `current_client_id()` policies), but this app
 * doesn't have Supabase Auth wired in yet — there's no session to check RLS
 * against. Until real auth lands, the app's own backend (this file) acts as
 * the trusted intermediary: it holds the service_role key (which bypasses
 * RLS entirely) and is the ONLY thing allowed to query these tables.
 *
 * DO NOT:
 *   - import this file from a "use client" component
 *   - import this file from anything that ships to the browser
 *   - add a NEXT_PUBLIC_ prefix to SUPABASE_SERVICE_ROLE_KEY
 *
 * Only import this from Server Components, Route Handlers (src/app/api/...),
 * and Server Actions.
 *
 * Env vars are read with dynamic `process.env[name]` access (not
 * `process.env.NEXT_PUBLIC_*` dot access) so Next.js does not inline them at
 * build time. On Workers they come from `wrangler secret put` / `.dev.vars`
 * at request time. The client is created on first use, inside a request.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function envVar(name: string): string | undefined {
  const value = process.env[name];
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

let client: SupabaseClient | undefined;
let clientKey = "";
let warned = false;

function getClient(): SupabaseClient {
  const url = envVar("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = envVar("SUPABASE_SERVICE_ROLE_KEY");
  const key = `${url ?? ""}|${serviceRoleKey ?? ""}`;
  if (client && clientKey === key) return client;

  if (!warned) {
    warned = true;
    if (!url) {
      console.warn(
        "[supabase] NEXT_PUBLIC_SUPABASE_URL is not set.\n" +
          "The app will use mock / empty data. To enable Supabase, set it with\n" +
          "`wrangler secret put NEXT_PUBLIC_SUPABASE_URL` (and in .env.local for next dev).\n" +
          "Get it from: Supabase Dashboard -> Project Settings -> API"
      );
    }
    if (!serviceRoleKey) {
      console.warn(
        "[supabase] SUPABASE_SERVICE_ROLE_KEY is not set.\n" +
          "Get it from: Supabase Dashboard -> Project Settings -> API -> " +
          "'service_role' secret key. Server-side data fetches will fail until it's set."
      );
    }
  }

  clientKey = key;
  client = createClient(
    url || "https://placeholder.supabase.co",
    serviceRoleKey || "MISSING_SERVICE_ROLE_KEY",
    {
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
  return client;
}

// Proxy so existing `supabaseAdmin.rpc(...)` call sites stay the same while
// the real client is created on first use (when Workers env is populated).
export const supabaseAdmin: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const real = getClient();
    const value = Reflect.get(real, prop, real) as unknown;
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(real) : value;
  },
});

export function isSupabaseConfigured(): boolean {
  return !!(envVar("NEXT_PUBLIC_SUPABASE_URL") && envVar("SUPABASE_SERVICE_ROLE_KEY"));
}

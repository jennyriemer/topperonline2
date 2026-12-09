/**
 * D1 data layer for Toppers Online.
 *
 * Leads, messages, and the agent audit log live in the `DB` binding
 * (database `topperonline2-db`). Schema and the demo seed are applied from
 * `migrations/` — this module does not create tables or write a sqlite file.
 *
 * Queries are async. Call them from route handlers and other request-time
 * server code. `getCloudflareContext()` reads the binding for the current
 * request (local D1 under `next dev` / `wrangler dev` / preview).
 */

import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";

function database(): D1Database {
  const binding = getCloudflareContext().env.DB;
  if (!binding) {
    throw new Error(
      'D1 binding "DB" is missing. Check wrangler.jsonc and apply migrations (npm run db:migrate:local).'
    );
  }
  return binding;
}

function statement(sql: string, params: unknown[]): D1PreparedStatement {
  const prepared = database().prepare(sql);
  return params.length > 0 ? prepared.bind(...params) : prepared;
}

async function all<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  const { results } = await statement(sql, params).all<T>();
  return results;
}

async function first<T>(sql: string, ...params: unknown[]): Promise<T | undefined> {
  const row = await statement(sql, params).first<T>();
  return row ?? undefined;
}

// ---------------------------------------------------------------------------
// Row types (DB-shaped; API layer maps to camelCase)
// ---------------------------------------------------------------------------

export interface LeadRow {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  source: string;
  vehicle: string;
  interest: string;
  stage: string;
  ai_handled: number;
  estimated_value: number;
  last_contact_at: string;
  created_at: string;
}

export interface LeadMessageRow {
  id: number;
  lead_id: string;
  sender: "ai" | "customer" | "system" | "staff";
  body: string;
  created_at: string;
}

export interface AgentActionRow {
  id: number;
  agent: string;
  action: string;
  subject_id: string | null;
  detail: string;
  tier: "auto" | "notify" | "approve";
  created_at: string;
}

// ---------------------------------------------------------------------------
// Lead queries
// ---------------------------------------------------------------------------

export async function listLeads(): Promise<LeadRow[]> {
  return all<LeadRow>("SELECT * FROM leads ORDER BY created_at DESC");
}

export async function getLead(id: string): Promise<LeadRow | undefined> {
  return first<LeadRow>("SELECT * FROM leads WHERE id = ?", id);
}

export async function getLeadMessages(leadId: string): Promise<LeadMessageRow[]> {
  return all<LeadMessageRow>(
    "SELECT * FROM lead_messages WHERE lead_id = ? ORDER BY id ASC",
    leadId
  );
}

let leadCounter = 0;

export async function createLead(input: {
  firstName: string;
  lastName: string;
  phone?: string;
  email?: string;
  source?: string;
  vehicle?: string;
  interest?: string;
  estimatedValue?: number;
}): Promise<LeadRow> {
  // Generate next L-XXXX id
  const maxRow = await first<{ id: string }>(
    "SELECT id FROM leads WHERE id LIKE 'L-%' ORDER BY CAST(SUBSTR(id, 3) AS INTEGER) DESC LIMIT 1"
  );
  const maxNum = maxRow ? parseInt(maxRow.id.slice(2), 10) : 2000;
  const id = `L-${Math.max(maxNum + 1, 2000 + ++leadCounter)}`;

  await statement(
    `INSERT INTO leads (id, first_name, last_name, phone, email, source, vehicle, interest, estimated_value)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.firstName,
      input.lastName,
      input.phone ?? "",
      input.email ?? "",
      input.source ?? "website",
      input.vehicle ?? "",
      input.interest ?? "",
      input.estimatedValue ?? 0,
    ]
  ).run();

  await addLeadMessage(
    id,
    "system",
    `Lead created from ${(input.source ?? "website").replace(/_/g, " ")}`
  );
  const created = await getLead(id);
  if (!created) throw new Error(`Failed to read lead ${id} after insert`);
  return created;
}

export async function updateLeadStage(id: string, stage: string): Promise<LeadRow | undefined> {
  await statement(
    "UPDATE leads SET stage = ?, last_contact_at = datetime('now') WHERE id = ?",
    [stage, id]
  ).run();
  return getLead(id);
}

export async function addLeadMessage(
  leadId: string,
  sender: LeadMessageRow["sender"],
  body: string
): Promise<LeadMessageRow> {
  const inserted = await statement(
    "INSERT INTO lead_messages (lead_id, sender, body) VALUES (?, ?, ?)",
    [leadId, sender, body]
  ).run();
  await statement(
    "UPDATE leads SET last_contact_at = datetime('now') WHERE id = ?",
    [leadId]
  ).run();
  const row = await first<LeadMessageRow>(
    "SELECT * FROM lead_messages WHERE id = ?",
    inserted.meta.last_row_id
  );
  if (!row) throw new Error("Failed to read inserted lead message");
  return row;
}

// ---------------------------------------------------------------------------
// Agent audit log
// ---------------------------------------------------------------------------

export async function logAgentAction(input: {
  agent: string;
  action: string;
  subjectId?: string;
  detail?: string;
  tier?: "auto" | "notify" | "approve";
}): Promise<void> {
  await statement(
    "INSERT INTO agent_actions (agent, action, subject_id, detail, tier) VALUES (?, ?, ?, ?, ?)",
    [input.agent, input.action, input.subjectId ?? null, input.detail ?? "", input.tier ?? "auto"]
  ).run();
}

export async function listAgentActions(limit = 50): Promise<AgentActionRow[]> {
  return all<AgentActionRow>(
    "SELECT * FROM agent_actions ORDER BY id DESC LIMIT ?",
    limit
  );
}

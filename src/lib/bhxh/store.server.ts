// Loads the BHXH data snapshot from Lovable Cloud, runs one core API call against it and saves
// the changes atomically. A save only succeeds when nobody else saved since the snapshot was
// read; otherwise the whole call is re-run on fresh data.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { callApi } from "./bhxhCore.server.js";
import { runInContext, type BhxhChanges, type BhxhState } from "./gasShim.server";

export type BhxhRpcResult = { ok: true; json: string | null } | { ok: false; error: string };

const MAX_ATTEMPTS = 4;

async function loadSnapshot(): Promise<{ version: number; state: BhxhState }> {
  const { data, error } = await supabaseAdmin.rpc("bhxh_load");
  if (error) {
    console.error("[BHXH] load failed:", error.message);
    throw new Error("Không đọc được dữ liệu từ máy chủ.");
  }
  const snap = (data ?? {}) as {
    version?: number;
    sheets?: Array<{ name: string; rows: unknown[][] }>;
    properties?: Record<string, string>;
  };
  const state: BhxhState = { sheets: {}, sheetOrder: [], properties: snap.properties ?? {} };
  for (const s of snap.sheets ?? []) {
    state.sheets[s.name] = Array.isArray(s.rows) ? s.rows : [];
    state.sheetOrder.push(s.name);
  }
  return { version: Number(snap.version ?? 0), state };
}

async function saveChanges(expected: number, changes: BhxhChanges): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc("bhxh_save", {
    p_expected: expected,
    // JSON round trip drops undefined and turns any stray Date into text before it is stored.
    p_sheets: JSON.parse(JSON.stringify(changes.sheets)) as Json,
    p_deleted_sheets: changes.deletedSheets,
    p_order: changes.order,
    p_props: changes.properties,
    p_deleted_props: changes.deletedProperties,
  });
  if (error) {
    console.error("[BHXH] save failed:", error.message);
    throw new Error("Không lưu được dữ liệu lên máy chủ.");
  }
  return data === true;
}

function errorMessage(e: unknown): string {
  return e instanceof Error && e.message ? e.message : "Lỗi máy chủ.";
}

function mustPersist(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { bhxhPersist?: unknown }).bhxhPersist === true;
}

export async function runBhxhApi(
  user: { email: string; name: string },
  fn: string,
  args: unknown[],
): Promise<BhxhRpcResult> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const snap = await loadSnapshot();
    const out = runInContext(user, snap.state, () => callApi(fn, args));

    if (!out.ok) {
      // A refused call changes nothing, except when the core asks to keep what it wrote
      // (the "chờ duyệt" row for a first-time visitor).
      if (mustPersist(out.error) && out.changes) {
        if (!(await saveChanges(snap.version, out.changes))) continue;
      }
      return { ok: false, error: errorMessage(out.error) };
    }

    if (out.changes && !(await saveChanges(snap.version, out.changes))) continue;
    const json = out.result === undefined ? null : JSON.stringify(out.result);
    return { ok: true, json: json ?? null };
  }
  return {
    ok: false,
    error: "Dữ liệu vừa được người khác thay đổi cùng lúc. Vui lòng thử lại.",
  };
}

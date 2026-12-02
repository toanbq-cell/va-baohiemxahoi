import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runBhxhApi } from "./bhxh/store.server";

const rpcInput = z.object({
  fn: z.string().min(1).max(64),
  args: z.array(z.unknown()).max(16),
});

/**
 * Single entry point for every BHXH operation. The caller is identified only by the verified
 * sign-in token; role and permission checks happen in the core against the "Phân quyền" list.
 */
export const bhxhRpc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => rpcInput.parse(d))
  .handler(async ({ data, context }) => {
    const claims = context.claims as Record<string, unknown>;
    const email = typeof claims["email"] === "string" ? claims["email"].toLowerCase().trim() : "";
    if (!email) {
      return { ok: false as const, error: "Không xác định được email đăng nhập." };
    }
    const meta = (claims["user_metadata"] ?? {}) as Record<string, unknown>;
    const rawName = meta["full_name"] ?? meta["name"];
    const name = typeof rawName === "string" ? rawName.slice(0, 120) : "";
    return runBhxhApi({ email, name }, data.fn, data.args);
  });

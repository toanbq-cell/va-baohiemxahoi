import { describe, expect, it } from "vitest";
import { callApi } from "@/lib/bhxh/bhxhCore.server.js";
import { runInContext, type BhxhState } from "@/lib/bhxh/gasShim.server";

const SUPER_DEV = "toanbq@vaschools.edu.vn";
const ADMIN = "phuongtt@vaschools.edu.vn";

function freshState(): BhxhState {
  return {
    sheets: {},
    sheetOrder: [],
    properties: {
      ownerEmail: SUPER_DEV,
      allowedDomains: "vaschools.edu.vn,hcm.vaschools.edu.vn,dautuviendong.com",
    },
  };
}

function call(state: BhxhState, email: string, fn: string, ...args: unknown[]) {
  return runInContext({ email, name: "" }, state, () => callApi(fn, args));
}

function message(out: ReturnType<typeof call>): string {
  return out.ok ? "" : out.error instanceof Error ? out.error.message : String(out.error);
}

type PqRow = { email: string; vaiTro: string; trangThai: string };
function permissionList(state: BhxhState): PqRow[] {
  const out = call(state, SUPER_DEV, "apiPhanQuyen");
  if (!out.ok) throw out.error;
  return out.result as PqRow[];
}

/** Structure created by the Super Dev's first call, then the Admin is invited. */
function seededState(): BhxhState {
  const state = freshState();
  const boot = call(state, SUPER_DEV, "apiBootstrap");
  if (!boot.ok) throw boot.error;
  const invite = call(state, SUPER_DEV, "apiSavePQ", {
    email: ADMIN,
    hoTen: "",
    vaiTro: "Admin",
    trangThai: "Hoạt động",
  });
  if (!invite.ok) throw invite.error;
  return state;
}

describe("BHXH access rules", () => {
  it("gives the Super Dev and the invited Admin the Admin role", () => {
    const state = seededState();
    for (const email of [SUPER_DEV, ADMIN]) {
      const out = call(state, email, "apiBootstrap");
      expect(out.ok).toBe(true);
      if (out.ok) expect((out.result as { user: { role: string } }).user.role).toBe("Admin");
    }
  });

  it("refuses an email outside the allowed domains without adding it to any list", () => {
    const state = seededState();
    const out = call(state, "someone@gmail.com", "apiBootstrap");
    expect(out.ok).toBe(false);
    expect(message(out)).toContain("không thuộc tên miền được phép");
    expect(out.changes).toBeNull();
    expect(permissionList(state).some((r) => r.email === "someone@gmail.com")).toBe(false);
  });

  it.each(["a@vaschools.edu.vn", "b@hcm.vaschools.edu.vn", "c@dautuviendong.com"])(
    "puts uninvited %s on the pending list and keeps it out until approved",
    (email) => {
      const state = seededState();
      const first = call(state, email, "apiBootstrap");
      expect(first.ok).toBe(false);
      expect(message(first)).toContain("chờ duyệt");
      // the pending row must be saved even though the call was refused
      expect(first.ok ? false : (first.error as { bhxhPersist?: boolean }).bhxhPersist).toBe(true);
      expect(first.changes).not.toBeNull();

      const again = call(state, email, "apiBootstrap");
      expect(again.ok).toBe(false);
      expect(message(again)).toContain("đang chờ duyệt");

      const rows = permissionList(state).filter((r) => r.email === email);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.trangThai).toBe("Chờ duyệt");
    },
  );

  it("lets a pending account in once the Admin approves it with a role", () => {
    const state = seededState();
    const email = "nhanvien@hcm.vaschools.edu.vn";
    call(state, email, "apiBootstrap");
    const approve = call(state, ADMIN, "apiSavePQ", {
      email,
      hoTen: "Nhân viên",
      vaiTro: "Nhập liệu",
      trangThai: "Hoạt động",
    });
    expect(approve.ok).toBe(true);
    const out = call(state, email, "apiBootstrap");
    expect(out.ok).toBe(true);
    if (out.ok) expect((out.result as { user: { role: string } }).user.role).toBe("Nhập liệu");
  });

  it("does not let anyone invite an email from another domain", () => {
    const state = seededState();
    const out = call(state, ADMIN, "apiSavePQ", {
      email: "outsider@gmail.com",
      hoTen: "",
      vaiTro: "Xem",
      trangThai: "Hoạt động",
    });
    expect(out.ok).toBe(false);
    expect(message(out)).toContain("tên miền");
  });

  it("does not let non-admins invite or approve accounts", () => {
    const state = seededState();
    const viewer = "xem@vaschools.edu.vn";
    call(state, SUPER_DEV, "apiSavePQ", { email: viewer, hoTen: "", vaiTro: "Xem", trangThai: "Hoạt động" });
    const out = call(state, viewer, "apiSavePQ", {
      email: "ban@vaschools.edu.vn",
      hoTen: "",
      vaiTro: "Admin",
      trangThai: "Hoạt động",
    });
    expect(out.ok).toBe(false);
  });

  it("protects the Super Dev from being demoted, locked or removed by the Admin", () => {
    const state = seededState();
    const demote = call(state, ADMIN, "apiSavePQ", {
      email: SUPER_DEV,
      hoTen: "",
      vaiTro: "Xem",
      trangThai: "Hoạt động",
    });
    expect(demote.ok).toBe(false);
    const lock = call(state, ADMIN, "apiSavePQ", {
      email: SUPER_DEV,
      hoTen: "",
      vaiTro: "Admin",
      trangThai: "Khóa",
    });
    expect(lock.ok).toBe(false);
    const remove = call(state, ADMIN, "apiDeletePQ", SUPER_DEV);
    expect(remove.ok).toBe(false);
    const still = call(state, SUPER_DEV, "apiBootstrap");
    expect(still.ok).toBe(true);
  });
});

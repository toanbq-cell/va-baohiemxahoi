import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { callApi } from "@/lib/bhxh/bhxhCore.server.js";
import { runInContext, type BhxhState } from "@/lib/bhxh/gasShim.server";

const SUPER_DEV = "toanbq@vaschools.edu.vn";

function call<T = unknown>(state: BhxhState, fn: string, ...args: unknown[]): T {
  const out = runInContext({ email: SUPER_DEV, name: "" }, state, () => callApi(fn, args));
  if (!out.ok) throw out.error;
  // Mimic storage: everything that is saved goes through JSON.
  state.sheets = JSON.parse(JSON.stringify(state.sheets)) as BhxhState["sheets"];
  return out.result as T;
}

function employee(o: Record<string, unknown>) {
  return {
    maBHXH: "",
    ngaySinh: "1985-01-01",
    gioiTinh: "Nam",
    phongBan: "Phòng Kế toán",
    chucDanh: "",
    ngayVao: "2020-01-01",
    ngayBHXH: "2020-01-01",
    ngayNghi: "",
    thangDung: "",
    pcKN: 0,
    pcCV: 0,
    pcDH: 0,
    pcKhac: 0,
    emailQL: SUPER_DEV,
    ghiChu: "",
    ...o,
  };
}

/** Result row of one employee in one period, keyed by the sheet's column titles. */
function resultRow(state: BhxhState, ky: string, maNV: string): Record<string, unknown> {
  const rows = state.sheets["Kết quả tính"] ?? [];
  const header = (rows[0] ?? []).map(String);
  const row = rows.find((r) => r[0] === ky && r[1] === maNV);
  if (!row) throw new Error(`No result for ${maNV} in ${ky}`);
  return Object.fromEntries(header.map((h, i) => [h, row[i]]));
}

function setup(): BhxhState {
  const state: BhxhState = {
    sheets: {},
    sheetOrder: [],
    properties: { ownerEmail: SUPER_DEV, allowedDomains: "vaschools.edu.vn" },
  };
  call(state, "apiBootstrap"); // creates the structure with the default contribution rates
  // Figures below are the ones the original app computed for its bundled data (period 10/2026).
  call(state, "apiSaveNV", "", employee({ maNV: "NV001", hoTen: "Phạm Quốc Anh", luongChinh: 45000000, pcCV: 5000000, maPL: "CT", congDoan: "Có" }), true);
  call(state, "apiSaveNV", "", employee({ maNV: "NV004", hoTen: "Trần Bảo Ngọc", luongChinh: 9500000, pcDH: 500000, maPL: "CT", congDoan: "Không" }), true);
  call(state, "apiSaveNV", "", employee({ maNV: "NV005", hoTen: "Kenji Takahashi", luongChinh: 35000000, maPL: "NN", congDoan: "Có" }), true);
  call(state, "apiSaveNV", "", employee({ maNV: "NV006", hoTen: "Vũ Văn Bình", luongChinh: 11000000, maPL: "HT", congDoan: "Có" }), true);
  call(state, "apiTaoKy", "2026-10");
  call(state, "apiTinhKy", "2026-10");
  return state;
}

describe("BHXH monthly calculation (ported core on the Cloud data layer)", () => {
  const state = setup();

  it("caps the contribution salary and charges union dues for a Vietnamese union member", () => {
    const r = resultRow(state, "10/2026", "NV001");
    expect(r["Lương đóng BHXH"]).toBe(50000000);
    expect(r["BHXH_NLD"]).toBe(3744000); // 8% of the 46,800,000 cap
    expect(r["DPCD_NLD"]).toBe(234000); // union dues ceiling
    expect(r["Tổng NLĐ đóng"]).toBe(5180000);
    expect(r["Tổng DN đóng"]).toBe(11030000);
    expect(r["Tổng cộng"]).toBe(16210000);
  });

  it("charges no union dues to a non-member", () => {
    const r = resultRow(state, "10/2026", "NV004");
    expect(r["DPCD_NLD"]).toBe(0);
    expect(r["Tổng NLĐ đóng"]).toBe(1050000);
    expect(r["Tổng DN đóng"]).toBe(2350000);
  });

  it("skips unemployment insurance for a foreign employee", () => {
    const r = resultRow(state, "10/2026", "NV005");
    expect(r["BHTN_NLD"]).toBe(0);
    expect(r["BHTN_DN"]).toBe(0);
    expect(r["Tổng NLĐ đóng"]).toBe(3559000);
    expect(r["Tổng DN đóng"]).toBe(7875000);
  });

  it("charges a pensioner only union and accident insurance", () => {
    const r = resultRow(state, "10/2026", "NV006");
    expect(r["Tổng NLĐ đóng"]).toBe(110000);
    expect(r["Tổng DN đóng"]).toBe(275000);
  });

  it("keeps dates intact through storage", () => {
    const d = call<{ rows: Array<{ maNV: string; ngayVao: string }> }>(state, "apiNhanVien", "2026-10");
    expect(d.rows.find((r) => r.maNV === "NV001")?.ngayVao).toBe("2020-01-01");
  });

  it("refuses changes to a closed period", () => {
    call(state, "apiChotKy", "2026-10");
    expect(() => call(state, "apiTinhKy", "2026-10")).toThrow();
  });

  it("exports the report as an Excel file and hands PDF data to the browser", () => {
    const xlsx = call<{ name: string; data: string }>(state, "apiXuat", "chitiet", "2026-10", "xlsx");
    expect(xlsx.name.endsWith(".xlsx")).toBe(true);
    const wb = XLSX.read(xlsx.data, { type: "base64" });
    const first = wb.SheetNames[0];
    const text = JSON.stringify(XLSX.utils.sheet_to_json(wb.Sheets[first ?? ""]!, { header: 1 }));
    expect(text).toContain("Phạm Quốc Anh");

    const pdf = call<{ name: string; pdfDoc?: { sections: unknown[]; signers: unknown[] } }>(state, "apiXuat", "chitiet", "2026-10", "pdf");
    expect(pdf.name.endsWith(".pdf")).toBe(true);
    expect(pdf.pdfDoc?.sections.length).toBeGreaterThan(0);
  });

  it("builds the employee import template with Vietnamese column titles", () => {
    const tpl = call<{ data: string }>(state, "apiTemplateNV", "csv");
    const bytes = Uint8Array.from(atob(tpl.data), (c) => c.charCodeAt(0));
    const header = new TextDecoder().decode(bytes).split(/\r?\n/)[0] ?? "";
    expect(header).toContain("Mã NV,Họ và tên");
  });
});

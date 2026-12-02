// Server-only stand-ins for the Google Apps Script services the BHXH core was written against.
// All of it is synchronous and scoped to one request: runInContext() installs a data snapshot,
// the core mutates it, and the caller receives the list of changes to persist.
import * as XLSX from "xlsx";

export interface BhxhState {
  sheets: Record<string, unknown[][]>;
  sheetOrder: string[];
  properties: Record<string, string>;
}

export interface BhxhChanges {
  sheets: Record<string, unknown[][]>;
  deletedSheets: string[];
  order: string[];
  properties: Record<string, string>;
  deletedProperties: string[];
}

interface Ctx {
  email: string;
  name: string;
  state: BhxhState;
  dirtySheets: Set<string>;
  deletedSheets: Set<string>;
  orderChanged: boolean;
  dirtyProps: Set<string>;
  deletedProps: Set<string>;
  cache: Map<string, string>;
}

let current: Ctx | null = null;

function ctx(): Ctx {
  if (!current) throw new Error("BHXH data context is not available.");
  return current;
}

function collectChanges(c: Ctx): BhxhChanges | null {
  const sheets: Record<string, unknown[][]> = {};
  c.dirtySheets.forEach((name) => {
    const rows = c.state.sheets[name];
    if (rows) sheets[name] = rows;
  });
  const properties: Record<string, string> = {};
  c.dirtyProps.forEach((key) => {
    const value = c.state.properties[key];
    if (value !== undefined) properties[key] = value;
  });
  const deletedSheets = [...c.deletedSheets].filter((n) => !(n in c.state.sheets));
  const deletedProperties = [...c.deletedProps].filter((k) => !(k in c.state.properties));
  const changed =
    Object.keys(sheets).length > 0 ||
    Object.keys(properties).length > 0 ||
    deletedSheets.length > 0 ||
    deletedProperties.length > 0 ||
    c.orderChanged;
  if (!changed) return null;
  return {
    sheets,
    deletedSheets,
    order: c.orderChanged ? c.state.sheetOrder.slice() : [],
    properties,
    deletedProperties,
  };
}

export type RunOutcome<T> =
  | { ok: true; result: T; changes: BhxhChanges | null }
  | { ok: false; error: unknown; changes: BhxhChanges | null };

/** Runs synchronous core code against `state` as `user`. `fn` must not be async. */
export function runInContext<T>(
  user: { email: string; name: string },
  state: BhxhState,
  fn: () => T,
): RunOutcome<T> {
  const c: Ctx = {
    email: user.email.toLowerCase().trim(),
    name: user.name,
    state,
    dirtySheets: new Set(),
    deletedSheets: new Set(),
    orderChanged: false,
    dirtyProps: new Set(),
    deletedProps: new Set(),
    cache: new Map(),
  };
  const previous = current;
  current = c;
  try {
    const result = fn();
    return { ok: true, result, changes: collectChanges(c) };
  } catch (error) {
    return { ok: false, error, changes: collectChanges(c) };
  } finally {
    current = previous;
  }
}

// ---------------------------------------------------------------------------------------------
// Cells
// ---------------------------------------------------------------------------------------------
const pad2 = (n: number) => (n < 10 ? "0" : "") + n;

/** Dates are stored as "yyyy-MM-ddT00:00:00.000Z" text so they survive JSON storage unchanged. */
function cellValue(val: unknown): unknown {
  if (val === undefined || val === null) return "";
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return "";
    return `${val.getFullYear()}-${pad2(val.getMonth() + 1)}-${pad2(val.getDate())}T00:00:00.000Z`;
  }
  return val;
}

function parseColLetters(letters: string): number {
  let n = 0;
  const up = letters.toUpperCase();
  for (let i = 0; i < up.length; i++) n = n * 26 + (up.charCodeAt(i) - 64);
  return n;
}

function parseA1(a1: string, maxRows: number, maxCols: number) {
  const parts = a1.trim().split(":");
  const parsePart = (p: string) => {
    const m = p.match(/^([A-Za-z]+)(\d+)?$/);
    if (!m) throw new Error(`Invalid A1 range: ${a1}`);
    return { col: parseColLetters(m[1] ?? "A"), row: m[2] ? Number(m[2]) : null };
  };
  const a = parsePart(parts[0] ?? "A1");
  const b = parts[1] ? parsePart(parts[1]) : a;
  return { r1: a.row ?? 1, c1: a.col, r2: b.row ?? maxRows, c2: b.col || maxCols };
}

class SheetRange {
  private numRows: number;
  private numCols: number;
  constructor(
    private sheet: VirtualSheet,
    private r1: number,
    private c1: number,
    numRows: number,
    numCols: number,
  ) {
    this.numRows = Math.max(1, numRows);
    this.numCols = Math.max(1, numCols);
  }

  getValues(): unknown[][] {
    const out: unknown[][] = [];
    for (let r = 0; r < this.numRows; r++) {
      const rowArr: unknown[] = [];
      const rowData = this.sheet._rows[this.r1 - 1 + r] ?? [];
      for (let c = 0; c < this.numCols; c++) {
        const val = rowData[this.c1 - 1 + c];
        rowArr.push(val === undefined || val === null ? "" : val);
      }
      out.push(rowArr);
    }
    return out;
  }

  getValue(): unknown {
    return this.getValues()[0]?.[0] ?? "";
  }

  setValues(values: unknown[][]): this {
    for (let r = 0; r < values.length; r++) {
      const idx = this.r1 - 1 + r;
      // Fill any gap so the stored grid never holds empty array slots.
      while (this.sheet._rows.length <= idx) this.sheet._rows.push([]);
      const target = this.sheet._rows[idx]!;
      const srcRow = values[r] ?? [];
      for (let c = 0; c < srcRow.length; c++) {
        const col = this.c1 - 1 + c;
        while (target.length < col) target.push("");
        target[col] = cellValue(srcRow[c]);
      }
    }
    this.sheet._markDirty();
    return this;
  }

  setValue(val: unknown): this {
    return this.setValues([[val]]);
  }

  clearContent(): this {
    for (let r = 0; r < this.numRows; r++) {
      const rowData = this.sheet._rows[this.r1 - 1 + r];
      if (!rowData) continue;
      for (let c = 0; c < this.numCols; c++) {
        if (this.c1 - 1 + c < rowData.length) rowData[this.c1 - 1 + c] = "";
      }
    }
    this.sheet._markDirty();
    return this;
  }

  // Formatting has no meaning outside a spreadsheet.
  setNumberFormat(): this { return this; }
  setFontWeight(): this { return this; }
  setBackground(): this { return this; }
  setFontColor(): this { return this; }
  setWrap(): this { return this; }
  setDataValidation(): this { return this; }
  setFontFamily(): this { return this; }
  setFontSize(): this { return this; }
  setVerticalAlignment(): this { return this; }
  setHorizontalAlignment(): this { return this; }
  setFontStyle(): this { return this; }
  setBorder(): this { return this; }
  merge(): this { return this; }
}

const isBlank = (v: unknown) => v === "" || v === null || v === undefined;

class VirtualSheet {
  constructor(
    public name: string,
    public _rows: unknown[][],
  ) {}

  _markDirty(): void {
    const c = ctx();
    c.state.sheets[this.name] = this._rows;
    c.dirtySheets.add(this.name);
  }

  getName(): string {
    return this.name;
  }

  getLastRow(): number {
    for (let r = this._rows.length - 1; r >= 0; r--) {
      const row = this._rows[r];
      if (row && row.some((v) => !isBlank(v))) return r + 1;
    }
    return 0;
  }

  getLastColumn(): number {
    let maxCol = 0;
    for (const row of this._rows) {
      if (!row) continue;
      for (let c = row.length - 1; c >= 0; c--) {
        if (!isBlank(row[c])) {
          if (c + 1 > maxCol) maxCol = c + 1;
          break;
        }
      }
    }
    return maxCol;
  }

  getMaxRows(): number {
    return Math.max(this._rows.length, 100);
  }

  getMaxColumns(): number {
    return Math.max(this.getLastColumn(), 26);
  }

  insertColumnsAfter(): this { return this; }
  insertRowsAfter(): this { return this; }

  deleteRow(rowPosition: number): this {
    const idx = rowPosition - 1;
    if (idx >= 0 && idx < this._rows.length) {
      this._rows.splice(idx, 1);
      this._markDirty();
    }
    return this;
  }

  setFrozenRows(): this { return this; }
  setColumnWidth(): this { return this; }
  autoResizeColumns(): this { return this; }
  getRangeList() {
    return { setNumberFormat: () => {} };
  }

  getRange(rowOrA1: number | string, col?: number, numRows?: number, numCols?: number): SheetRange {
    if (typeof rowOrA1 === "string") {
      const p = parseA1(rowOrA1, this.getMaxRows(), this.getMaxColumns());
      return new SheetRange(this, p.r1, p.c1, p.r2 - p.r1 + 1, p.c2 - p.c1 + 1);
    }
    return new SheetRange(this, rowOrA1, col || 1, numRows || 1, numCols || 1);
  }
}

const activeSpreadsheet = {
  getSpreadsheetTimeZone: () => "Asia/Ho_Chi_Minh",
  setSpreadsheetTimeZone: () => {},
  getSheetByName: (name: string): VirtualSheet | null => {
    const rows = ctx().state.sheets[name];
    return rows ? new VirtualSheet(name, rows) : null;
  },
  insertSheet: (name: string, index?: number): VirtualSheet => {
    const c = ctx();
    let rows = c.state.sheets[name];
    if (!rows) {
      rows = [];
      c.state.sheets[name] = rows;
      if (typeof index === "number" && index >= 0 && index <= c.state.sheetOrder.length) {
        c.state.sheetOrder.splice(index, 0, name);
      } else {
        c.state.sheetOrder.push(name);
      }
      c.dirtySheets.add(name);
      c.deletedSheets.delete(name);
      c.orderChanged = true;
    }
    return new VirtualSheet(name, rows);
  },
  toast: () => {},
};

const validationBuilder = () => {
  const b = {
    requireValueInList: () => b,
    requireValueInRange: () => b,
    setAllowInvalid: () => b,
    build: () => ({}),
  };
  return b;
};

export const SpreadsheetApp = {
  BorderStyle: { SOLID: "SOLID" },
  getActive: () => activeSpreadsheet,
  getUi: () => {
    throw new Error("Không có giao diện Google Sheet trong ứng dụng này.");
  },
  newDataValidation: validationBuilder,
  flush: () => {},
};

export const PropertiesService = {
  getScriptProperties: () => ({
    getProperty: (k: string): string | null => {
      const v = ctx().state.properties[k];
      return v === undefined ? null : v;
    },
    setProperty: (k: string, v: string) => {
      const c = ctx();
      c.state.properties[k] = String(v);
      c.dirtyProps.add(k);
      c.deletedProps.delete(k);
    },
    deleteProperty: (k: string) => {
      const c = ctx();
      delete c.state.properties[k];
      c.dirtyProps.delete(k);
      c.deletedProps.add(k);
    },
  }),
};

// The read cache lives for one request only: every request starts from a fresh database snapshot.
export const CacheService = {
  getScriptCache: () => ({
    get: (k: string): string | null => ctx().cache.get(k) ?? null,
    getAll: (keys: string[]): Record<string, string> => {
      const out: Record<string, string> = {};
      for (const k of keys) {
        const hit = ctx().cache.get(k);
        if (hit !== undefined) out[k] = hit;
      }
      return out;
    },
    put: (k: string, v: string) => {
      ctx().cache.set(k, String(v));
    },
    putAll: (map: Record<string, string>) => {
      for (const [k, v] of Object.entries(map)) ctx().cache.set(k, String(v));
    },
  }),
};

// Concurrent saves are resolved by the versioned save in store.server.ts.
export const LockService = {
  getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }),
};

export const Session = {
  getActiveUser: () => ({
    getEmail: () => ctx().email,
    getName: () => ctx().name,
  }),
  // The "script owner" of the original app: the Super Dev account kept in the properties store.
  getEffectiveUser: () => ({
    getEmail: () => String(ctx().state.properties["ownerEmail"] ?? "").toLowerCase().trim(),
  }),
  getScriptTimeZone: () => "Asia/Ho_Chi_Minh",
};

function formatInTz(date: Date, pattern: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "00";
  const yyyy = get("year");
  const MM = get("month");
  const dd = get("day");
  const HH = get("hour") === "24" ? "00" : get("hour");
  const mm = get("minute");
  const ss = get("second");
  if (pattern === "yyyy-MM") return `${yyyy}-${MM}`;
  if (pattern === "yyyy-MM-dd") return `${yyyy}-${MM}-${dd}`;
  if (pattern === "dd/MM/yyyy") return `${dd}/${MM}/${yyyy}`;
  if (pattern === "dd/MM/yyyy HH:mm:ss") return `${dd}/${MM}/${yyyy} ${HH}:${mm}:${ss}`;
  return `${yyyy}-${MM}-${dd} ${HH}:${mm}:${ss}`;
}

export function parseCsvLine(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const s = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function toBytes(input: Uint8Array | string): Uint8Array {
  return typeof input === "string" ? new TextEncoder().encode(input) : input;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(String(b64).replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export const Utilities = {
  DigestAlgorithm: { MD5: "md5" },
  Charset: { UTF_8: "utf8" },
  formatDate: (date: Date, _tz: string, pattern: string) => formatInTz(date, pattern),
  base64Encode: (bytes: Uint8Array | string) => bytesToBase64(toBytes(bytes)),
  base64EncodeWebSafe: (bytes: Uint8Array | string) =>
    bytesToBase64(toBytes(bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
  base64Decode: (b64: string) => base64ToBytes(b64),
  // Only used to build per-request cache keys, so the input itself is a collision-free "digest".
  computeDigest: (_alg: string, input: string) => toBytes(input),
  parseCsv: (text: string, delimiter = ",") => parseCsvLine(text, delimiter),
  newBlob: (bytes: Uint8Array | string) => ({
    getBytes: () => toBytes(bytes),
    getDataAsString: () => new TextDecoder("utf-8").decode(toBytes(bytes)),
  }),
};

export const ScriptApp = {
  getService: () => ({ getUrl: () => "" }),
  getOAuthToken: () => "",
};

// The original deployment never delivered email (it only wrote a console line); kept as-is.
export const MailApp = {
  sendEmail: (opts: { to: string; subject: string }) => {
    const count = String(opts.to || "").split(",").filter(Boolean).length;
    console.log(`[BHXH] Notification not sent (email delivery is not set up): "${opts.subject}" for ${count} recipient(s)`);
  },
};

// ---------------------------------------------------------------------------------------------
// File export / import
// ---------------------------------------------------------------------------------------------
export interface ReportSection {
  title?: string;
  header: string[];
  rows: (string | number)[][];
  total?: (string | number)[] | (string | number)[][];
  numCols?: number[];
}

export interface ReportDoc {
  fileName: string;
  title: string;
  subtitle?: string;
  info: { tenCty?: string; mst?: string; diaChi?: string };
  signers?: Array<{ vaiTro?: string; hoTen?: string }>;
  sections: ReportSection[];
}

export interface FileNode {
  name: string;
  mime: string;
  data?: string;
  /** PDF files are drawn in the browser from this document (see pdfReport.ts). */
  pdfDoc?: ReportDoc;
}

function buildCsvString(grid: unknown[][]): string {
  const escCsv = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + grid.map((r) => r.map(escCsv).join(",")).join("\r\n");
}

export function makeGridFileNode(
  fileName: string,
  grid: unknown[][],
  _headerRow: number,
  _numberFormats: unknown[],
  format: string,
  extraSheets?: Array<{ name: string; grid: unknown[][] }>,
): FileNode {
  if (format === "csv") {
    return {
      name: `${fileName}.csv`,
      mime: "text/csv;charset=utf-8",
      data: bytesToBase64(toBytes(buildCsvString(grid))),
    };
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(grid), "Data");
  for (const es of extraSheets || []) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(es.grid), es.name.slice(0, 31));
  }
  return {
    name: `${fileName}.xlsx`,
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    data: XLSX.write(wb, { type: "base64", bookType: "xlsx" }) as string,
  };
}

export function makeFileNode(doc: ReportDoc, format: string): FileNode {
  if (format === "pdf") {
    return { name: `${doc.fileName}.pdf`, mime: "application/pdf", pdfDoc: doc };
  }
  const signers = (doc.signers || []).filter((x) => x.vaiTro || x.hoTen);
  let width = 1;
  doc.sections.forEach((s) => {
    if (s.header.length > width) width = s.header.length;
  });
  const grid: unknown[][] = [];
  const push = (arr: unknown[]) => {
    const a = arr.slice();
    while (a.length < width) a.push("");
    grid.push(a);
  };
  push([doc.info?.tenCty || ""]);
  push([
    (doc.info?.mst ? "MST: " + doc.info.mst : "") +
      (doc.info?.diaChi ? "   Địa chỉ: " + doc.info.diaChi : ""),
  ]);
  push([doc.title]);
  push([doc.subtitle || ""]);
  push([]);

  for (const s of doc.sections) {
    if (s.title) push([s.title]);
    push(s.header);
    s.rows.forEach(push);
    if (s.total) {
      const totals = Array.isArray(s.total[0])
        ? (s.total as (string | number)[][])
        : [s.total as (string | number)[]];
      totals.forEach(push);
    }
    push([]);
  }

  if (signers.length) {
    const n = signers.length;
    const seg = Math.max(1, Math.floor(width / n));
    const starts = signers.map((_, i) => i * seg);
    const signRow = (texts: string[]) => {
      const a: string[] = new Array(width).fill("");
      texts.forEach((t, i) => {
        const start = starts[i];
        if (start !== undefined && start < width) a[start] = t;
      });
      push(a);
    };
    signRow(signers.map((x) => String(x.vaiTro || "").toUpperCase()));
    signRow(signers.map(() => "(Ký, ghi rõ họ tên)"));
    push([]);
    push([]);
    push([]);
    signRow(signers.map((x) => x.hoTen || ""));
    signRow(signers.map(() => "Ngày: ....../......./.........."));
  }

  return makeGridFileNode(doc.fileName, grid, 1, [], format === "csv" ? "csv" : "xlsx");
}

export function convertXlsxToRowsNode(bytes: Uint8Array): unknown[][] {
  const wb = XLSX.read(bytes, { type: "array", cellDates: true });
  const first = wb.SheetNames[0];
  const ws = first ? wb.Sheets[first] : undefined;
  if (!ws) return [];
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as unknown[][];
}

export function parseTextGridNode(text: string): string[][] {
  let s = String(text ?? "");
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  const firstLine = s.split("\n")[0] || "";
  const candidates = ["\t", ";", ","];
  let delim = ",";
  let best = 0;
  // Same tie-break as the original: later candidates win only when strictly more frequent,
  // starting from "," as the default.
  best = firstLine.split(",").length;
  for (const d of candidates) {
    const n = firstLine.split(d).length;
    if (n > best) {
      best = n;
      delim = d;
    }
  }
  return parseCsvLine(s, delim);
}

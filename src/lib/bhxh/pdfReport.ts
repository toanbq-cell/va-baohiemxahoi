// Draws a report PDF in the browser (A4 landscape, Vietnamese-capable font), following the layout
// of the original server-side export: company header, centred title, one table per section,
// totals, then the signature block.
import type { jsPDF as JsPdf } from "jspdf";

interface ReportSection {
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
  info?: { tenCty?: string; mst?: string; diaChi?: string };
  signers?: Array<{ vaiTro?: string; hoTen?: string }>;
  sections: ReportSection[];
}

const FONT = "DejaVu";
let fontCache: Promise<{ regular: string; bold: string }> | null = null;

async function fetchBase64(url: string): Promise<string> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error("Không tải được phông chữ.");
  const bytes = new Uint8Array(await resp.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function loadFonts() {
  if (!fontCache) {
    fontCache = Promise.all([
      fetchBase64("/fonts/DejaVuSans.ttf"),
      fetchBase64("/fonts/DejaVuSans-Bold.ttf"),
    ]).then(([regular, bold]) => ({ regular, bold }));
    fontCache.catch(() => {
      fontCache = null;
    });
  }
  return fontCache;
}

function fmtNum(n: unknown): string {
  if (typeof n !== "number" || !isFinite(n)) return String(n ?? "");
  const rounded = n < 0 ? -Math.round(-n) : Math.round(n);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export async function buildPdfReport(doc: ReportDoc): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }, fonts] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    loadFonts(),
  ]);

  const pdf: JsPdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  pdf.addFileToVFS("DejaVuSans.ttf", fonts.regular);
  pdf.addFont("DejaVuSans.ttf", FONT, "normal");
  pdf.addFileToVFS("DejaVuSans-Bold.ttf", fonts.bold);
  pdf.addFont("DejaVuSans-Bold.ttf", FONT, "bold");

  const marginX = 24;
  const marginY = 28;
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const innerW = pageW - marginX * 2;
  const bottom = pageH - marginY;
  let y = marginY + 8;

  pdf.setFont(FONT, "bold").setFontSize(9).setTextColor("#1d2733");
  pdf.text(doc.info?.tenCty || "", marginX, y);
  y += 11;
  const meta = [
    doc.info?.mst ? `MST: ${doc.info.mst}` : "",
    doc.info?.diaChi ? `Địa chỉ: ${doc.info.diaChi}` : "",
  ]
    .filter(Boolean)
    .join("   ·   ");
  if (meta) {
    pdf.setFont(FONT, "normal").setFontSize(8).setTextColor("#475467");
    pdf.text(meta, marginX, y);
    y += 10;
  }

  y += 12;
  pdf.setFont(FONT, "bold").setFontSize(13).setTextColor("#1f4e79");
  const titleLines = pdf.splitTextToSize(doc.title || "", innerW) as string[];
  pdf.text(titleLines, pageW / 2, y, { align: "center" });
  y += titleLines.length * 15;
  if (doc.subtitle) {
    pdf.setFont(FONT, "normal").setFontSize(9).setTextColor("#475467");
    pdf.text(doc.subtitle, pageW / 2, y, { align: "center" });
    y += 12;
  }
  y += 4;

  for (const s of doc.sections) {
    if (y > bottom - 70) {
      pdf.addPage();
      y = marginY + 8;
    }
    if (s.title) {
      pdf.setFont(FONT, "bold").setFontSize(9.5).setTextColor("#1d2733");
      pdf.text(s.title, marginX, y + 8);
      y += 14;
    }

    const numSet = new Set(s.numCols || []);
    const cols = s.header.length;
    // Very wide tables give amounts a little more room than text so figures stay on one line.
    const wide = cols > 16;
    const raw = s.header.map((_, i) =>
      i === 0 && cols > 5 ? (wide ? 16 : 26) : numSet.has(i) ? (wide ? 62 : 58) : wide ? 56 : 74,
    );
    const rawTotal = raw.reduce((a, b) => a + b, 0) || 1;
    const fontSize = wide ? 5.6 : cols > 12 ? 6.2 : cols > 8 ? 7 : 8;
    const padX = wide ? 1.2 : 2.5;
    const cell = (v: string | number | undefined, i: number) =>
      numSet.has(i) && typeof v === "number" ? fmtNum(v) : String(v ?? "");
    const padRow = (r: (string | number)[]) => s.header.map((_, i) => cell(r[i], i));
    const totals = !s.total
      ? []
      : Array.isArray(s.total[0])
        ? (s.total as (string | number)[][])
        : [s.total as (string | number)[]];

    const columnStyles: Record<number, { cellWidth: number; halign: "left" | "right" }> = {};
    raw.forEach((w, i) => {
      columnStyles[i] = { cellWidth: (w / rawTotal) * innerW, halign: numSet.has(i) ? "right" : "left" };
    });

    autoTable(pdf, {
      startY: y,
      margin: { left: marginX, right: marginX, top: marginY, bottom: marginY },
      tableWidth: innerW,
      head: [s.header.map((h) => String(h ?? ""))],
      body: s.rows.map(padRow),
      foot: totals.map(padRow),
      showHead: "everyPage",
      showFoot: "lastPage",
      theme: "grid",
      styles: {
        font: FONT,
        fontStyle: "normal",
        fontSize,
        textColor: "#1d2733",
        lineColor: "#cbd5e1",
        lineWidth: 0.5,
        cellPadding: { top: 3, bottom: 3, left: padX, right: padX },
        overflow: "linebreak",
        valign: "top",
      },
      headStyles: {
        font: FONT,
        fontStyle: "bold",
        fillColor: "#dbe5f1",
        textColor: "#1d2733",
        lineColor: "#98a2b3",
        halign: "center",
      },
      footStyles: {
        font: FONT,
        fontStyle: "bold",
        fillColor: "#eef2f7",
        textColor: "#1d2733",
        lineColor: "#98a2b3",
      },
      columnStyles,
    });
    const last = (pdf as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
    y = (last?.finalY ?? y) + 10;
  }

  const signers = (doc.signers || []).filter((x) => x.vaiTro || x.hoTen);
  if (signers.length) {
    if (y + 90 > bottom) {
      pdf.addPage();
      y = marginY;
    }
    const ySign = y + 18;
    const segW = innerW / signers.length;
    pdf.setTextColor("#1d2733");
    signers.forEach((sg, i) => {
      const cx = marginX + i * segW + segW / 2;
      pdf.setFont(FONT, "bold").setFontSize(9);
      pdf.text(String(sg.vaiTro || "").toUpperCase(), cx, ySign, { align: "center", maxWidth: segW - 8 });
      pdf.setFont(FONT, "normal").setFontSize(8);
      pdf.text("(Ký, ghi rõ họ tên)", cx, ySign + 13, { align: "center" });
      pdf.setFont(FONT, "bold").setFontSize(9);
      pdf.text(sg.hoTen || "", cx, ySign + 58, { align: "center", maxWidth: segW - 8 });
      pdf.setFont(FONT, "normal").setFontSize(8);
      pdf.text("Ngày: ....../......./..........", cx, ySign + 71, { align: "center" });
    });
  }

  return pdf.output("blob");
}

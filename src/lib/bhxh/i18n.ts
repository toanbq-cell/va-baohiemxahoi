/**
 * EN / VI – lớp dịch giao diện (không đổi cấu trúc ứng dụng).
 * Ứng dụng gốc render HTML tiếng Việt; khi chọn EN, lớp này dịch các nút văn bản & thuộc tính
 * (title, placeholder) khớp từ điển, và khôi phục nguyên văn khi chuyển lại VI.
 */
export type Lang = "vi" | "en";

const DICT: Record<string, string> = {
  // ---- Khung ứng dụng ----
  "Quản lý BHXH": "Social Insurance Manager",
  "Làm mới dữ liệu": "Refresh data",
  "Đọc lại toàn bộ dữ liệu từ máy chủ": "Reload all data from the server",
  "Đang tải dữ liệu…": "Loading data…",
  "Đang tải…": "Loading…",
  "Đang tải biểu đồ…": "Loading charts…",
  "Đang tải ma trận phân quyền…": "Loading permission matrix…",
  "Xác nhận thao tác": "Confirm action",
  "Xác nhận": "Confirm",
  Đóng: "Close",
  Hủy: "Cancel",
  Lưu: "Save",
  Xóa: "Delete",
  Sửa: "Edit",
  Xem: "View",
  Tạo: "Create",
  Tính: "Calculate",
  Nhập: "Import",
  In: "Print",
  Lỗi: "Error",
  "Chi tiết": "Details",
  "Tất cả": "All",
  "Không lọc": "No filter",
  Có: "Yes",
  Không: "No",
  Nam: "Male",
  Nữ: "Female",
  "Chuyển tài khoản để kiểm tra phân quyền": "Switch account to test permissions",
  "Không thể mở ứng dụng.": "Unable to open the application.",
  "Không có dữ liệu.": "No data.",

  // ---- Điều hướng ----
  "Tổng quan": "Overview",
  "Kỳ BHXH": "SI Periods",
  "Nhân viên": "Employees",
  "Truy thu": "Arrears",
  "Báo cáo": "Reports",
  "Thiết lập": "Settings",
  "Nhật ký": "Activity log",
  "Nhật ký thao tác": "Activity log",

  // ---- Tiêu đề / tab ----
  "Tổng quan nhân sự & BHXH": "HR & Social Insurance Overview",
  "Truy thu – Thoái thu": "Arrears – Refunds",
  "Truy thu / Thoái thu": "Arrears / Refunds",
  "Thoái thu": "Refund",
  "Biến động tăng/giảm": "Headcount changes",
  "Bảng tính nộp BHXH": "SI contribution sheet",
  "Công đoàn": "Trade union",
  "Báo cáo chi phí": "Cost report",
  "Tổng hợp": "Summary",
  "Theo nhân sự": "By employee",
  "Thông tin chung": "General info",
  "Phòng ban": "Department",
  "Khoản trích đóng": "Contribution items",
  "Mã phân loại": "Category code",
  "Tỉ lệ Công đoàn": "Union rates",
  "Trình ký": "Signatories",
  "Tiêu đề báo cáo": "Report titles",
  "Yêu cầu mở khóa": "Unlock requests",
  "Phân quyền": "Permissions",
  "Dán trực tiếp": "Paste directly",
  "Chọn file": "Choose file",
  "Tạo kỳ mới": "Create new period",
  "Xem trước khi in": "Print preview",
  "Ma trận phân quyền": "Permission matrix",
  "Ma trận phân quyền theo vai trò": "Role permission matrix",
  "Người lao động (NLĐ)": "Employee (EE)",
  "Doanh nghiệp (DN)": "Employer (ER)",
  "Biến động quỹ lương đóng": "Insured payroll trend",
  "Nhân viên theo thâm niên": "Employees by seniority",
  "Số lượng nhân sự theo mã phân loại": "Headcount by category",
  "Tăng mới / Nghỉ việc theo tháng": "New hires / Leavers by month",
  "Xu hướng theo tháng": "Monthly trend",
  "Nhân sự": "Headcount",
  "Tăng mới": "New hires",
  Tăng: "Increase",
  "Nghỉ việc": "Resigned",
  "Chi phí BHXH": "SI cost",

  "NV đang đóng BHXH": "Employees contributing SI",
  "NV tăng mới": "New employees",
  "NV nghỉ việc": "Employees resigned",
  "Nhân sự theo phòng ban": "Headcount by department",
  "Tăng mới theo phòng ban": "New hires by department",
  "Chi phí BHXH theo tháng": "SI cost by month",
  "Nghỉ việc theo phòng ban": "Leavers by department",
  "Tỷ lệ nhỏ": "Small shares",
  "Không gồm truy thu/thoái thu": "Excludes arrears/refunds",
  "Theo ngày nghỉ việc": "By leave date",
  "Không có dữ liệu trong khoảng đã chọn.": "No data in the selected range.",
  "Bắt đầu BHXH": "SI start",
  CĐ: "Union",
  "Tất cả Tham gia công đoàn": "All union statuses",
  "nhân viên": "employees",

  // ---- Cột bảng ----
  STT: "No.",
  "Mã NV": "Emp. ID",
  "Họ và tên": "Full name",
  "Họ tên": "Full name",
  "Ghi chú": "Notes",
  "Trạng thái": "Status",
  "Mã PL": "Cat.",
  Kỳ: "Period",
  "Chức danh": "Job title",
  "Đơn vị_Phòng ban": "Unit / Department",
  "Mã số BHXH": "SI number",
  "Ngày sinh": "Date of birth",
  "Giới tính": "Gender",
  "Ngày vào làm": "Start date",
  "Ngày bắt đầu BHXH": "SI start date",
  "Ngày nghỉ việc": "Leave date",
  "Tháng dừng đóng": "Stop month",
  "Tháng dừng": "Stop month",
  "Mức lương chính": "Base salary",
  "PC Kiêm nhiệm": "Concurrent allow.",
  "PC Chức vụ": "Position allow.",
  "PC Độc hại": "Hazard allow.",
  "PC Khác": "Other allow.",
  "Lương đóng BHXH": "SI salary",
  "Lương đóng BHXH (tự tính)": "SI salary (auto)",
  "Lương đóng": "Insured salary",
  "Lương mới": "New salary",
  "Lương cũ": "Old salary",
  "Lương đóng mới (đúng)": "New insured salary (correct)",
  "Lương đóng cũ (đã đóng)": "Old insured salary (paid)",
  "Tham gia công đoàn": "Union member",
  "Email NV quản lý hồ sơ": "Record owner email",
  "Tổng cộng": "Total",
  "TỔNG CỘNG": "GRAND TOTAL",
  TỔNG: "TOTAL",
  "TỔNG CỘNG SAU TRUY THU": "TOTAL AFTER ARREARS",
  "Tổng nộp BHXH": "Total SI payable",
  "Tổng nộp cơ quan BHXH": "Total payable to SI agency",
  "Tổng NLĐ": "Total EE",
  "Tổng DN": "Total ER",
  "Tổng BHXH NLĐ": "Total SI (EE)",
  "Tổng BHXH DN": "Total SI (ER)",
  "Tổng KPCD_DN": "Total KPCD_DN",
  "Tổng DPCD_NLD": "Total DPCD_NLD",
  "Tổng phải nộp": "Total payable",
  "Tổng nộp CĐVN": "Total remitted to VGCL",
  "Tổng giữ lại": "Total retained",
  "Tổng lương đóng": "Total insured salary",
  "Tổng dòng trong file": "Total rows in file",
  "Tổng trích đóng (VNĐ)": "Total contributions (VND)",
  "BHXH NLĐ": "SI (EE)",
  "BHXH DN": "SI (ER)",
  NLĐ: "EE",
  DN: "ER",
  "NLĐ đóng": "EE pays",
  "DN đóng": "ER pays",
  "NV đóng": "Contributing",
  "NV đóng / tổng": "Contributing / total",
  "NV hiển thị": "Shown",
  "Quỹ lương đóng": "Insured payroll",
  "Từ – Đến": "From – To",
  "Từ tháng": "From month",
  "Đến tháng": "To month",
  Từ: "From",
  Đến: "To",
  "Từ kỳ": "From period",
  "Đến kỳ": "To period",
  "Số tháng": "Months",
  "Số nhân sự": "Headcount",
  "Số kỳ": "Periods",
  "Ngày hiệu lực": "Effective date",
  "Đối tượng": "Applies to",
  "Đối tượng áp dụng": "Applies to",
  "Vai trò": "Role",
  "Vai trò ký": "Signing role",
  Quyền: "Permission",
  "Mức trần": "Cap type",
  "Mức tối đa": "Maximum",
  "Mức tối đa (đồng)": "Maximum (VND)",
  "Mức đóng tối đa": "Max contribution",
  "Mức lương đóng tối đa": "Max insured salary",
  "Mô tả": "Description",
  "Mã nhận diện": "Identifier",
  "Tên khoản": "Item name",
  "Tên khoản trích đóng": "Contribution item name",
  "Tỉ lệ (%)": "Rate (%)",
  "Thuộc quỹ CĐ": "Union fund",
  "Thuộc quỹ Công đoàn": "Union fund",
  "Hiện hành": "Current",
  "Cảnh báo": "Warnings",
  Thiếu: "Missing",
  "Lần tính gần nhất": "Last calculated",
  "Thời gian": "Time",
  "Thời gian duyệt": "Approved at",
  "Thời gian YC": "Requested at",
  "Người thực hiện": "Performed by",
  "Người yêu cầu": "Requested by",
  "Người duyệt": "Approved by",
  "Hành động": "Action",
  "Lý do": "Reason",
  "Lý do yêu cầu mở khóa": "Unlock reason",
  Loại: "Type",
  "Loại biến động": "Change type",
  Khoản: "Item",
  Trường: "Field",
  "Tiêu đề": "Title",
  "Khoảng thời gian": "Time range",
  "Địa chỉ": "Address",
  "Mã công ty": "Company code",
  "Tên công ty": "Company name",
  "Mã số thuế": "Tax code",
  "Vùng lương tối thiểu": "Minimum wage region",
  "Mức lương tối thiểu vùng": "Regional minimum wage",
  "Mức lương cơ sở": "Base wage",
  "Mã PL cũ → mới": "Old → new category",
  "Phiên bản mới": "New version",

  // ---- Công đoàn ----
  "Đoàn phí Công đoàn": "Union dues",
  "Đoàn phí NLĐ": "Union dues (EE)",
  "Đoàn phí NLĐ (thu)": "Union dues (EE, collected)",
  "Đoàn phí – Giữ lại": "Dues – retained",
  "Đoàn phí – Nộp CĐVN": "Dues – remitted to VGCL",
  "Đoàn phí – giữ lại (NLĐ)": "Dues – retained (EE)",
  "Đoàn phí – nộp CĐVN (NLĐ)": "Dues – remitted to VGCL (EE)",
  "Đoàn phí (giữ lại/nộp)": "Dues (retained/remitted)",
  "Đoàn phí + Kinh phí Công đoàn": "Union dues + union fee",
  "Kinh phí Công đoàn": "Union fee",
  "Kinh phí DN": "Union fee (ER)",
  "Kinh phí công đoàn (DN)": "Union fee (ER)",
  "Kinh phí công đoàn DN (thu)": "Union fee ER (collected)",
  "Kinh phí – Giữ lại": "Fee – retained",
  "Kinh phí – Nộp CĐVN": "Fee – remitted to VGCL",
  "Kinh phí – giữ lại (DN)": "Fee – retained (ER)",
  "Kinh phí – nộp CĐVN (DN)": "Fee – remitted to VGCL (ER)",
  "Kinh phí (giữ lại/nộp)": "Fee (retained/remitted)",
  "Nộp CĐVN – NLĐ (%)": "Remit to VGCL – EE (%)",
  "Nộp CĐVN – DN (%)": "Remit to VGCL – ER (%)",
  "Nộp CĐVN (NLĐ)": "Remit to VGCL (EE)",
  "Nộp CĐVN (DN)": "Remit to VGCL (ER)",
  "Nộp Công đoàn Việt Nam": "Remit to Vietnam General Confederation of Labour",
  "riêng cho Đoàn phí (NLĐ)": "for union dues (EE) only",
  "Truy thu Công đoàn": "Union arrears",
  "Truy thu BHXH": "SI arrears",
  "Truy thu BHXH (NLĐ + DN)": "SI arrears (EE + ER)",
  "Truy thu NLĐ + DN": "Arrears EE + ER",
  "Truy thu BHXH NLĐ": "SI arrears (EE)",
  "Truy thu BHXH DN": "SI arrears (ER)",
  "Truy thu KPCD_DN": "Arrears KPCD_DN",
  "Truy thu DPCD_NLD": "Arrears DPCD_NLD",

  // ---- Nút thao tác ----
  "Tạo kỳ": "Create period",
  "Xóa kỳ": "Delete period",
  "Mở lại kỳ": "Reopen period",
  "Chốt kỳ": "Close period",
  "Thêm phiên bản": "Add version",
  "Thêm nhân viên": "Add employee",
  "Thêm người ký": "Add signatory",
  "Thêm người dùng": "Add user",
  "Thêm mã": "Add code",
  "Thêm khoản": "Add item",
  "Thêm dòng": "Add row",
  "Xuất Excel": "Export Excel",
  "Xuất CSV": "Export CSV",
  Excel: "Excel",
  PDF: "PDF",
  "File mẫu (Excel)": "Template (Excel)",
  "File mẫu (CSV)": "Template (CSV)",
  "Nhập từ file": "Import from file",
  "Trả hồ sơ": "Return records",
  "Gửi đề xuất": "Submit for approval",
  "Mở khóa hồ sơ gốc": "Unlock master records",
  "Khóa hồ sơ gốc": "Lock master records",
  "Hồ sơ gốc đang khóa": "Master records locked",
  "Xem bảng tính": "View sheet",
  "Lưu ma trận": "Save matrix",
  "Lưu & tính": "Save & calculate",
  "Khóa lại": "Lock again",
  "Từ chối": "Reject",
  Duyệt: "Approve",
  "Khôi phục mặc định": "Restore default",
  "Khôi phục tất cả mặc định": "Restore all defaults",
  "Thay thế hoàn toàn": "Replace entirely",
  "Ẩn dòng có giá trị 0": "Hide zero rows",
  "Lọc theo cột": "Filter by column",

  // ---- Trạng thái ----
  "Đang mở": "Open",
  "Đã chốt": "Closed",
  "Chờ duyệt": "Pending",
  "Đã duyệt": "Approved",
  "Đã khóa": "Locked",
  "Chưa tính": "Not calculated",
  "Đang làm việc": "Active",
  "Đã dừng đóng": "Stopped",
  "Đã nghỉ việc / dừng đóng": "Resigned / stopped",
  "Đã nhập tháng dừng đóng": "Stop month entered",
  "Đã xóa (thay thế)": "Deleted (replaced)",
  "Không đổi (đã có dữ liệu)": "Unchanged (data exists)",
  "Đang áp dụng": "Active",
  "Ngừng áp dụng": "Inactive",
  "Không áp dụng": "Not applicable",
  "Hoạt động": "Active",
  "Nhập liệu": "Data entry",
  Admin: "Admin",
  "Đang có PC Chức vụ": "Has position allowance",
  "Đang có PC Khác": "Has other allowance",
  "Đang có PC Kiêm nhiệm": "Has concurrent allowance",
  "Đang có PC Độc hại": "Has hazard allowance",
  "Thiếu mã PL / ngày BHXH": "Missing category / SI date",
  "Tất cả phụ cấp": "All allowances",
  "Tất cả loại biến động": "All change types",
  "Tất cả mã PL": "All categories",
  "Tất cả phòng ban": "All departments",
  "Tất cả giới tính": "All genders",
  "Chưa có kỳ BHXH nào.": "No SI periods yet.",
  "Không có kỳ khớp bộ lọc.": "No periods match the filter.",
  "Không có phòng ban khớp bộ lọc.": "No departments match the filter.",
  "Không có biến động.": "No changes.",
  "Nhân viên (gõ mã hoặc tên)": "Employee (type ID or name)",
  "Nhân viên → Hồ sơ gốc": "Employees → Master records",
  "Thiết lập → Khoản trích đóng": "Settings → Contribution items",
  "Thiết lập → Tỉ lệ Công đoàn": "Settings → Union rates",

  // ---- Thông báo ----
  "Đã xuất file.": "File exported.",
  "Đã xóa.": "Deleted.",
  "Đã tải file mẫu.": "Template downloaded.",
  "Đã từ chối.": "Rejected.",
  "Đã lưu trình ký.": "Signatories saved.",
  "Đã lưu thông tin chung.": "General info saved.",
  "Đã lưu phòng ban.": "Departments saved.",
  "Đã lưu phân quyền.": "Permissions saved.",
  "Đã lưu mã phân loại.": "Category codes saved.",
  "Đã lưu khoản trích.": "Contribution items saved.",
  "Đã khóa lại.": "Locked again.",
  "Đã khóa hồ sơ gốc.": "Master records locked.",
  "Đã mở khóa hồ sơ gốc.": "Master records unlocked.",
  "Đã duyệt mở khóa.": "Unlock approved.",
  "Đã làm mới toàn bộ dữ liệu từ máy chủ.": "All data refreshed from the server.",
  "Vui lòng nhập nội dung.": "Please enter content.",
  "Vui lòng ghi lý do.": "Please enter a reason.",
  "Xóa dòng này?": "Delete this row?",

  // ---- Placeholder / tooltip ----
  "Tìm mã NV, họ tên…": "Search ID, name…",
  "Tìm mã NV, họ tên, mã BHXH…": "Search ID, name, SI number…",
  "VD: Người lập biểu": "e.g. Prepared by",
  "VD: Nguyễn Văn A": "e.g. John Doe",
  "VD: BHXH_NLD": "e.g. BHXH_NLD",
  "Tỉ lệ riêng %": "Custom rate %",
  "Hãy bấm Tính trước": "Please calculate first",
  "Admin luôn có toàn quyền": "Admin always has full access",
  "Tạo phiên bản mới với ngày hiệu lực mới": "Create a new version with a new effective date",
};

// Chuẩn hoá: & thay cho &amp;, khoảng trắng gộp lại
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const MAP = new Map<string, string>(Object.entries(DICT).map(([k, v]) => [norm(k), v]));

// Tách phần ký hiệu đầu/cuối (＋, ⬇, 🔒, dấu ':' …) khỏi phần chữ để tra từ điển
const EDGE = /^([^\p{L}\p{N}]*)([\s\S]*?)([\s:：…]*)$/u;
function translate(text: string): string | null {
  const t = norm(text);
  if (!t) return null;
  const direct = MAP.get(t);
  if (direct) return text.replace(t, direct);
  const m = t.match(EDGE);
  if (!m) return null;
  const core = m[2] ?? "";
  const hit = MAP.get(core);
  if (!hit) return null;
  return text.replace(t, (m[1] ?? "") + hit + (m[3] ?? ""));
}

type Rec = { orig: string; tr: string };
const textRec = new WeakMap<Text, Rec>();
const attrRec = new WeakMap<Element, Record<string, Rec>>();
const ATTRS = ["title", "placeholder", "aria-label"];
let lang: Lang = "vi";
let observer: MutationObserver | null = null;

function skip(el: Element | null): boolean {
  while (el) {
    const tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") return true;
    if ((el as HTMLElement).dataset?.["noI18n"] !== undefined) return true;
    el = el.parentElement;
  }
  return false;
}

function applyText(node: Text) {
  if (skip(node.parentElement)) return;
  const cur = node.data;
  const rec = textRec.get(node);
  if (lang === "vi") {
    if (rec && cur === rec.tr) node.data = rec.orig;
    return;
  }
  if (rec && cur === rec.tr) return;
  const tr = translate(cur);
  if (tr && tr !== cur) {
    textRec.set(node, { orig: cur, tr });
    node.data = tr;
  }
}

function applyAttrs(el: Element) {
  if (skip(el)) return;
  for (const a of ATTRS) {
    const cur = el.getAttribute(a);
    if (cur == null) continue;
    const recs = attrRec.get(el) || {};
    const rec = recs[a];
    if (lang === "vi") {
      if (rec && cur === rec.tr) el.setAttribute(a, rec.orig);
      continue;
    }
    if (rec && cur === rec.tr) continue;
    const tr = translate(cur);
    if (tr && tr !== cur) {
      recs[a] = { orig: cur, tr };
      attrRec.set(el, recs);
      el.setAttribute(a, tr);
    }
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return applyText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  if (root.nodeType === Node.ELEMENT_NODE) applyAttrs(root as Element);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null = tw.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) applyText(n as Text);
    else applyAttrs(n as Element);
    n = tw.nextNode();
  }
}

export function getLang(): Lang {
  return lang;
}

export function setLang(next: Lang) {
  lang = next;
  try {
    localStorage.setItem("kh.lang", next);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = next;
  walk(document.body);
  if (!observer) {
    observer = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "childList") m.addedNodes.forEach((n) => walk(n));
        else if (m.type === "characterData") applyText(m.target as Text);
        else if (m.type === "attributes" && m.target.nodeType === Node.ELEMENT_NODE)
          applyAttrs(m.target as Element);
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  }
}

export function initialLang(): Lang {
  try {
    const v = localStorage.getItem("kh.lang");
    if (v === "en" || v === "vi") return v;
  } catch {
    /* ignore */
  }
  return "vi";
}

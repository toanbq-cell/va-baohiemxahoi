import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { bhxhRpc } from "@/lib/bhxh.functions";
import bhxhCss from "@/styles/bhxh.css?url";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title: "Quản lý BHXH" },
      {
        name: "description",
        content: "Kỳ BHXH, nhân viên, truy thu - thoái thu, báo cáo và thiết lập của doanh nghiệp.",
      },
      { property: "og:title", content: "Quản lý BHXH" },
      {
        property: "og:description",
        content: "Kỳ BHXH, nhân viên, truy thu - thoái thu, báo cáo và thiết lập của doanh nghiệp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "stylesheet", href: bhxhCss }],
  }),
  component: BhxhApp,
});

type LegacyWindow = { refreshDanhMuc?: () => void; closeModal?: () => void };
const legacy = () => window as unknown as LegacyWindow;

// The screens themselves are drawn by the ported legacy client (src/lib/bhxh/bhxhClient.js) into
// the containers below; React only owns this shell, so those containers must stay child-free.
function BhxhApp() {
  const rpc = useServerFn(bhxhRpc);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    let cancelled = false;
    void import("@/lib/bhxh/bhxhClient.js").then((m) => {
      if (cancelled) return;
      m.bootBhxhApp({ rpc: (fn, args) => rpc({ data: { fn, args } }) });
    });
    return () => {
      cancelled = true;
    };
  }, [rpc]);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const ghost = { background: "transparent", borderColor: "rgba(255,255,255,.4)", color: "#fff" };

  return (
    <>
      <header className="topbar">
        <div className="brand">
          Quản lý BHXH<small id="ctyName"></small>
        </div>
        <nav id="nav"></nav>
        <button
          className="btn sm no-print"
          style={ghost}
          title="Đọc lại toàn bộ dữ liệu từ máy chủ"
          onClick={() => legacy().refreshDanhMuc?.()}
        >
          🔄 Làm mới dữ liệu
        </button>
        <div className="userbox" id="userBox"></div>
        <button className="btn sm no-print" style={ghost} onClick={() => void handleSignOut()}>
          Đăng xuất
        </button>
      </header>

      <main
        id="view"
        dangerouslySetInnerHTML={{ __html: '<div class="card">Đang tải dữ liệu…</div>' }}
      />

      <div id="modal" className="modal hidden">
        <div className="modal-card">
          <div className="modal-head">
            <h3 id="modalTitle"></h3>
            <button className="icon" onClick={() => legacy().closeModal?.()} title="Đóng">
              ✕
            </button>
          </div>
          <div id="modalBody"></div>
        </div>
      </div>

      <div id="confirmModal" className="modal hidden" style={{ zIndex: 55 }}>
        <div className="modal-card" style={{ width: "min(480px, 100%)" }}>
          <div className="modal-head">
            <h3>Xác nhận thao tác</h3>
            <button className="icon" id="confirmCloseBtn" title="Đóng">
              ✕
            </button>
          </div>
          <div className="modal-body">
            <div id="confirmBody" className="confirm-msg"></div>
          </div>
          <div className="modal-foot">
            <button className="btn" id="confirmCancelBtn">
              Hủy
            </button>
            <button className="btn pri" id="confirmOkBtn">
              Xác nhận
            </button>
          </div>
        </div>
      </div>

      <div id="busy">
        <div className="spinner"></div>
      </div>
      <div id="toast"></div>
    </>
  );
}

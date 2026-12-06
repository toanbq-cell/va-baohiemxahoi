import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AlertCircle, Loader2 } from "lucide-react";
import bhxhCss from "@/styles/bhxh.css?url";
import { BrandMark } from "@/components/bhxh/BrandMark";
import { UiTools, useUiPrefs } from "@/components/bhxh/UiTools";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Đặt lại mật khẩu – Quản lý BHXH" },
      { name: "description", content: "Đặt mật khẩu mới cho tài khoản Quản lý BHXH." },
      { property: "og:title", content: "Đặt lại mật khẩu – Quản lý BHXH" },
      { property: "og:description", content: "Đặt mật khẩu mới cho tài khoản Quản lý BHXH." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "stylesheet", href: bhxhCss }],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ui = useUiPrefs();

  // The emailed link opens this page with a recovery session; without one there is nothing to reset.
  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && isRecovery)) setReady("yes");
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      setReady((prev) => (prev === "yes" ? prev : s.session ? "yes" : "no"));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Hai mật khẩu không giống nhau.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError("Không đổi được mật khẩu: " + err.message);
      return;
    }
    void navigate({ to: "/app", replace: true });
  }

  return (
    <div className="login" data-no-i18n>
      <div className="login-tools">
        <div className="topbar-tools">
          <UiTools ui={ui} />
        </div>
      </div>
      <div className="login-card" role="main">
        <div className="login-logo">
          <BrandMark />
        </div>
        <div className="login-brand">Khánh Hội</div>
        <h1>Đặt lại mật khẩu</h1>
        <p className="login-sub">Hệ thống Quản lý Bảo hiểm xã hội</p>
        {ready === "checking" && (
          <div className="login-wait">
            <Loader2 className="spin" /> Đang kiểm tra liên kết…
          </div>
        )}
        {ready === "no" && (
          <p className="login-info">
            Liên kết không hợp lệ hoặc đã hết hạn.{" "}
            <Link to="/auth" className="login-link">
              Quay lại đăng nhập
            </Link>{" "}
            và chọn “Quên mật khẩu?” để nhận liên kết mới.
          </p>
        )}
        {ready === "yes" && (
          <form onSubmit={(e) => void handleSubmit(e)} className="login-form">
            <label>
              Mật khẩu mới
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label>
              Nhập lại mật khẩu mới
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            <button type="submit" className="btn pri login-submit" disabled={busy}>
              {busy ? "Đang lưu…" : "Lưu mật khẩu mới"}
            </button>
            {error && (
              <div className="login-err" role="alert">
                <AlertCircle />
                <span>{error}</span>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

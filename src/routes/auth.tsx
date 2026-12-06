import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { AlertCircle, CheckCircle2, LockKeyhole, ShieldCheck } from "lucide-react";
import bhxhCss from "@/styles/bhxh.css?url";
import { BrandMark } from "@/components/bhxh/BrandMark";
import { UiTools, useUiPrefs } from "@/components/bhxh/UiTools";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Đăng nhập – Quản lý BHXH · Khánh Hội" },
      {
        name: "description",
        content: "Đăng nhập bằng tài khoản Google để sử dụng hệ thống Quản lý BHXH.",
      },
      { property: "og:title", content: "Đăng nhập – Quản lý BHXH" },
      {
        property: "og:description",
        content: "Đăng nhập bằng tài khoản Google để sử dụng hệ thống Quản lý BHXH.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "stylesheet", href: bhxhCss }],
  }),
  component: AuthPage,
});

type Notice = { kind: "ok" | "err"; text: string } | null;

const ALLOWED_DOMAINS = "@vaschools.edu.vn, @hcm.vaschools.edu.vn, @dautuviendong.com";

const T = {
  vi: {
    signin: "Đăng nhập",
    sub: "Hệ thống Quản lý Bảo hiểm xã hội",
    google: "Đăng nhập bằng Google",
    busy: "Đang chuyển đến Google…",
    hint: "Dùng tài khoản Google đã được cấp quyền trong mục Phân quyền.",
    secure: "Xác thực bởi Google · Phiên được mã hóa",
    note: "Tên miền được phép: " + ALLOWED_DOMAINS,
    okProvider: "Đang hoàn tất xác thực Google…",
    errProvider: "Đăng nhập Google không thành công. Vui lòng thử lại.",
  },
  en: {
    signin: "Sign in",
    sub: "Social Insurance Management System",
    google: "Sign in with Google",
    busy: "Redirecting to Google…",
    hint: "Use a Google account that has been granted access under Permissions.",
    secure: "Secured by Google · Encrypted session",
    note: "Allowed domains: " + ALLOWED_DOMAINS,
    okProvider: "Finishing Google authentication…",
    errProvider: "Google sign-in failed. Please try again.",
  },
};

function GoogleLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      width="18"
      height="18"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const ui = useUiPrefs();
  const t = T[ui.lang];

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/app", replace: true });
    });
  }, [navigate]);

  async function handleGoogleSignIn() {
    setNotice(null);
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      setNotice({ kind: "err", text: t.errProvider });
      return;
    }
    if (result.redirected) return;
    setBusy(false);
    setNotice({ kind: "ok", text: t.okProvider });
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
        <h1>{t.signin}</h1>
        <p className="login-sub">{t.sub}</p>

        <div className="login-btn-wrap">
          <button
            type="button"
            className="google-signin-btn"
            onClick={() => void handleGoogleSignIn()}
            disabled={busy}
          >
            <GoogleLogo />
            <span>{busy ? t.busy : t.google}</span>
          </button>
        </div>

        {notice &&
          (notice.kind === "ok" ? (
            <div className="login-ok" role="status">
              <CheckCircle2 />
              <span>{notice.text}</span>
            </div>
          ) : (
            <div className="login-err" role="alert">
              <AlertCircle />
              <span>{notice.text}</span>
            </div>
          ))}

        <p className="login-hint">
          <LockKeyhole />
          <span>{t.hint}</span>
        </p>
        <div className="login-foot">
          <ShieldCheck /> {t.secure}
        </div>
      </div>
      <p className="login-note">{t.note}</p>
    </div>
  );
}

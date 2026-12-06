import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { AlertCircle, CheckCircle2, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import bhxhCss from "@/styles/bhxh.css?url";
import { BrandMark } from "@/components/bhxh/BrandMark";
import { UiTools, useUiPrefs } from "@/components/bhxh/UiTools";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Đăng nhập – Quản lý BHXH · Khánh Hội" },
      {
        name: "description",
        content: "Đăng nhập để sử dụng hệ thống Quản lý BHXH của doanh nghiệp.",
      },
      { property: "og:title", content: "Đăng nhập – Quản lý BHXH" },
      {
        property: "og:description",
        content: "Đăng nhập để sử dụng hệ thống Quản lý BHXH của doanh nghiệp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "stylesheet", href: bhxhCss }],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";
type Notice = { kind: "ok" | "err"; text: string } | null;

const ALLOWED_DOMAINS = "@vaschools.edu.vn, @hcm.vaschools.edu.vn, @dautuviendong.com";

const T = {
  vi: {
    signin: "Đăng nhập",
    signup: "Tạo tài khoản",
    forgot: "Quên mật khẩu",
    sub: "Hệ thống Quản lý Bảo hiểm xã hội",
    google: "Tiếp tục với Google",
    lovable: "Tiếp tục với Lovable",
    or: "hoặc dùng email và mật khẩu",
    email: "Email",
    password: "Mật khẩu",
    busy: "Đang xử lý…",
    sendReset: "Gửi thư đặt lại mật khẩu",
    toSignup: "Chưa có tài khoản? Tạo mới",
    toForgot: "Quên mật khẩu?",
    back: "← Quay lại đăng nhập",
    hint: "Dùng email công ty của bạn. Tài khoản chưa được mời sẽ chờ Super Dev hoặc Admin duyệt.",
    secure: "Phiên đăng nhập được mã hóa",
    note: "Tên miền được phép: " + ALLOWED_DOMAINS,
    errNotConfirmed: "Email chưa được xác nhận. Hãy mở thư xác nhận đã gửi tới hộp thư của bạn.",
    errBadLogin: "Email hoặc mật khẩu không đúng.",
    errSignup: "Không tạo được tài khoản: ",
    okSignup: (m: string) =>
      "Đã gửi thư xác nhận tới " +
      m +
      ". Hãy mở thư và bấm vào liên kết để hoàn tất, rồi đăng nhập.",
    errReset: "Không gửi được thư đặt lại mật khẩu: ",
    okReset: (m: string) => "Nếu email tồn tại, thư đặt lại mật khẩu đã được gửi tới " + m + ".",
    errProvider: "Đăng nhập không thành công. Vui lòng thử lại.",
  },
  en: {
    signin: "Sign in",
    signup: "Create account",
    forgot: "Forgot password",
    sub: "Social Insurance Management System",
    google: "Continue with Google",
    lovable: "Continue with Lovable",
    or: "or use email and password",
    email: "Email",
    password: "Password",
    busy: "Working…",
    sendReset: "Send password reset email",
    toSignup: "No account yet? Create one",
    toForgot: "Forgot password?",
    back: "← Back to sign in",
    hint: "Use your company email. Accounts that were not invited wait for a Super Dev or Admin to approve them.",
    secure: "Encrypted session",
    note: "Allowed domains: " + ALLOWED_DOMAINS,
    errNotConfirmed: "Email not confirmed yet. Open the confirmation email sent to your inbox.",
    errBadLogin: "Incorrect email or password.",
    errSignup: "Could not create the account: ",
    okSignup: (m: string) =>
      "A confirmation email was sent to " + m + ". Open it and follow the link, then sign in.",
    errReset: "Could not send the reset email: ",
    okReset: (m: string) => "If the email exists, a reset link was sent to " + m + ".",
    errProvider: "Sign-in failed. Please try again.",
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
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const ui = useUiPrefs();
  const t = T[ui.lang];

  // Already signed in (or just returned from a provider): go straight to the app.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/app", replace: true });
    });
  }, [navigate]);

  function switchMode(next: Mode) {
    setMode(next);
    setNotice(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      const mail = email.trim().toLowerCase();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (error) {
          setNotice({
            kind: "err",
            text: error.message === "Email not confirmed" ? t.errNotConfirmed : t.errBadLogin,
          });
          return;
        }
        void navigate({ to: "/app", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: mail,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) {
          setNotice({ kind: "err", text: t.errSignup + error.message });
          return;
        }
        if (data.session) {
          void navigate({ to: "/app", replace: true });
          return;
        }
        setNotice({ kind: "ok", text: t.okSignup(mail) });
        setMode("signin");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          setNotice({ kind: "err", text: t.errReset + error.message });
          return;
        }
        setNotice({ kind: "ok", text: t.okReset(mail) });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleProvider(provider: "google" | "lovable") {
    setNotice(null);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setNotice({ kind: "err", text: t.errProvider });
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/app", replace: true });
  }

  const title = mode === "signin" ? t.signin : mode === "signup" ? t.signup : t.forgot;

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
        <h1>{title}</h1>
        <p className="login-sub">{t.sub}</p>

        {mode !== "forgot" && (
          <>
            <div className="login-btn-wrap">
              <button
                type="button"
                className="google-signin-btn"
                onClick={() => void handleProvider("google")}
              >
                <GoogleLogo />
                <span>{t.google}</span>
              </button>
              <button
                type="button"
                className="google-signin-btn"
                onClick={() => void handleProvider("lovable")}
              >
                <LovableMark className="login-provider-mark" />
                <span>{t.lovable}</span>
              </button>
            </div>
            <div className="login-sep">{t.or}</div>
          </>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="login-form">
          <label>
            {t.email}
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@vaschools.edu.vn"
            />
          </label>
          {mode !== "forgot" && (
            <label>
              {t.password}
              <input
                id="password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          <button type="submit" className="btn pri login-submit" disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="spin" size={16} /> {t.busy}
              </>
            ) : mode === "signin" ? (
              t.signin
            ) : mode === "signup" ? (
              t.signup
            ) : (
              t.sendReset
            )}
          </button>
        </form>

        <div className="login-links">
          {mode === "signin" ? (
            <>
              <button type="button" className="login-link" onClick={() => switchMode("signup")}>
                {t.toSignup}
              </button>
              <button
                type="button"
                className="login-link muted"
                onClick={() => switchMode("forgot")}
              >
                {t.toForgot}
              </button>
            </>
          ) : (
            <button type="button" className="login-link" onClick={() => switchMode("signin")}>
              {t.back}
            </button>
          )}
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

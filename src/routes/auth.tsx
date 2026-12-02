import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Đăng nhập – Quản lý BHXH" },
      { name: "description", content: "Đăng nhập để sử dụng hệ thống Quản lý BHXH của doanh nghiệp." },
      { property: "og:title", content: "Đăng nhập – Quản lý BHXH" },
      {
        property: "og:description",
        content: "Đăng nhập để sử dụng hệ thống Quản lý BHXH của doanh nghiệp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";
type Notice = { kind: "ok" | "err"; text: string } | null;

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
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
            text:
              error.message === "Email not confirmed"
                ? "Email chưa được xác nhận. Hãy mở thư xác nhận đã gửi tới hộp thư của bạn."
                : "Email hoặc mật khẩu không đúng.",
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
          setNotice({ kind: "err", text: "Không tạo được tài khoản: " + error.message });
          return;
        }
        if (data.session) {
          void navigate({ to: "/app", replace: true });
          return;
        }
        setNotice({
          kind: "ok",
          text: "Đã gửi thư xác nhận tới " + mail + ". Hãy mở thư và bấm vào liên kết để hoàn tất, rồi đăng nhập.",
        });
        setMode("signin");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          setNotice({ kind: "err", text: "Không gửi được thư đặt lại mật khẩu: " + error.message });
          return;
        }
        setNotice({ kind: "ok", text: "Nếu email tồn tại, thư đặt lại mật khẩu đã được gửi tới " + mail + "." });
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
      setNotice({ kind: "err", text: "Đăng nhập không thành công. Vui lòng thử lại." });
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/app", replace: true });
  }

  const title =
    mode === "signin" ? "Đăng nhập" : mode === "signup" ? "Tạo tài khoản" : "Quên mật khẩu";

  return (
    <div className="min-h-screen bg-muted">
      <div className="bg-primary px-4 py-3 text-primary-foreground">
        <div className="mx-auto max-w-5xl text-base font-bold">Quản lý BHXH</div>
      </div>
      <main className="mx-auto w-full max-w-md px-4 py-10">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Dùng email công ty của bạn. Tài khoản chưa được mời sẽ chờ Super Dev hoặc Admin duyệt.
          </p>

          {notice && (
            <div
              role="status"
              className={
                "mt-4 rounded-md border px-3 py-2 text-sm " +
                (notice.kind === "ok"
                  ? "border-primary/30 bg-primary/5 text-foreground"
                  : "border-destructive/40 bg-destructive/10 text-destructive")
              }
            >
              {notice.text}
            </div>
          )}

          {mode !== "forgot" && (
            <>
              <div className="mt-5 grid gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full border-[#747775] bg-white font-medium text-[#1F1F1F] hover:bg-white/90 hover:text-[#1F1F1F]"
                  onClick={() => void handleProvider("google")}
                >
                  <GoogleLogo />
                  Tiếp tục với Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full font-medium"
                  onClick={() => void handleProvider("lovable")}
                >
                  <LovableMark className="size-[18px]" />
                  Tiếp tục với Lovable
                </Button>
              </div>
              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                hoặc dùng email và mật khẩu
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className={mode === "forgot" ? "mt-5 grid gap-4" : "grid gap-4"}>
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ten@vaschools.edu.vn"
              />
            </div>
            {mode !== "forgot" && (
              <div className="grid gap-1.5">
                <Label htmlFor="password">Mật khẩu</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}
            <Button type="submit" className="h-10 w-full" disabled={busy}>
              {busy
                ? "Đang xử lý…"
                : mode === "signin"
                  ? "Đăng nhập"
                  : mode === "signup"
                    ? "Tạo tài khoản"
                    : "Gửi thư đặt lại mật khẩu"}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
            {mode === "signin" ? (
              <>
                <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={() => switchMode("signup")}>
                  Chưa có tài khoản? Tạo mới
                </button>
                <button type="button" className="text-muted-foreground underline-offset-4 hover:underline" onClick={() => switchMode("forgot")}>
                  Quên mật khẩu?
                </button>
              </>
            ) : (
              <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={() => switchMode("signin")}>
                ← Quay lại đăng nhập
              </button>
            )}
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Tên miền được phép: @vaschools.edu.vn, @hcm.vaschools.edu.vn, @dautuviendong.com
        </p>
      </main>
    </div>
  );
}

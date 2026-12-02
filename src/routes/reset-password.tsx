import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
    <div className="min-h-screen bg-muted">
      <div className="bg-primary px-4 py-3 text-primary-foreground">
        <div className="mx-auto max-w-5xl text-base font-bold">Quản lý BHXH</div>
      </div>
      <main className="mx-auto w-full max-w-md px-4 py-10">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-foreground">Đặt lại mật khẩu</h1>
          {ready === "checking" && <p className="mt-3 text-sm text-muted-foreground">Đang kiểm tra liên kết…</p>}
          {ready === "no" && (
            <p className="mt-3 text-sm text-muted-foreground">
              Liên kết không hợp lệ hoặc đã hết hạn.{" "}
              <Link to="/auth" className="text-primary underline-offset-4 hover:underline">
                Quay lại đăng nhập
              </Link>{" "}
              và chọn “Quên mật khẩu?” để nhận liên kết mới.
            </p>
          )}
          {ready === "yes" && (
            <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 grid gap-4">
              {error && (
                <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="new-password">Mật khẩu mới</Label>
                <Input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="confirm-password">Nhập lại mật khẩu mới</Label>
                <Input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
              <Button type="submit" className="h-10 w-full" disabled={busy}>
                {busy ? "Đang lưu…" : "Lưu mật khẩu mới"}
              </Button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

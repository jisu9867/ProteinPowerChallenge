import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/login")({
  head: () => ({ meta: [{ title: "관리자 로그인" }] }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (err) throw err;
      navigate({ to: "/admin" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "오류가 발생했습니다.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-hero grid place-items-center p-6">
      <div className="w-full max-w-md bg-card rounded-3xl p-8 shadow-elevated border border-border">
        <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
          ← 메인으로
        </Link>
        <h1 className="text-3xl font-bold text-foreground mt-4 mb-2">관리자 로그인</h1>
        <p className="text-sm text-muted-foreground mb-8">참가자 데이터 및 통계 관리</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="이메일"
            className="w-full px-4 py-3 rounded-xl border border-input bg-background"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="current-password"
            placeholder="비밀번호 (6자 이상)"
            className="w-full px-4 py-3 rounded-xl border border-input bg-background"
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-primary text-primary-foreground font-bold disabled:opacity-60"
          >
            {loading ? "처리 중..." : "로그인"}
          </button>
        </form>

        <p className="mt-6 text-xs text-muted-foreground border-t border-border pt-4">
          관리자 계정은 Supabase에서 별도로 생성하고 권한을 부여해야 합니다.
        </p>
      </div>
    </main>
  );
}

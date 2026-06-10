import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Download, LogOut, Search, Trophy, Users, BarChart3, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "관리자 대시보드" }] }),
  component: AdminDashboard,
});

type Participant = {
  id: string;
  name: string;
  hospital: string;
  stage1_score: number;
  stage2_score: number;
  stage3_score: number;
  total_score: number | null;
  stage1_attempts: number;
  stage2_popped: number;
  stage3_cleared: boolean;
  created_at: string;
};

function AdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Participant[]>([]);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "ranking">("all");
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        navigate({ to: "/admin/login" });
        return;
      }
      const { data: rows, error } = await supabase
        .from("participants")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) {
        setAuthError("데이터 조회에 실패했습니다. 관리자 권한이 부여되었는지 확인해 주세요.");
      } else {
        setRows(rows as Participant[]);
      }
      setLoading(false);
    })();
  }, [navigate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let r = rows;
    if (q) {
      r = r.filter((p) => p.name.toLowerCase().includes(q) || p.hospital.toLowerCase().includes(q));
    }
    if (tab === "ranking") {
      r = [...r].sort((a, b) => (b.total_score ?? 0) - (a.total_score ?? 0)).slice(0, 100);
    }
    return r;
  }, [rows, search, tab]);

  const stats = useMemo(() => {
    if (!rows.length) return { total: 0, avg: 0, max: 0, stage2Clear: 0 };
    const totals = rows.map((r) => r.total_score ?? 0);
    return {
      total: rows.length,
      avg: Math.round(totals.reduce((a, b) => a + b, 0) / rows.length),
      max: Math.max(...totals),
      stage2Clear: Math.round(
        (rows.filter((r) => (r.stage2_score ?? 0) >= 30).length / rows.length) * 100,
      ),
    };
  }, [rows]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/admin/login" });
  };

  const handleExport = () => {
    const headers = [
      "순위",
      "이름",
      "병원명",
      "1단계 점수",
      "1단계 시도",
      "2단계 점수",
      "2단계 풍선",
      "총점",
      "참여시간",
    ];
    const records = filtered.map((r, i) => [
      i + 1,
      r.name,
      r.hospital,
      r.stage1_score,
      r.stage1_attempts,
      r.stage2_score,
      r.stage2_popped,
      r.total_score ?? 0,
      new Date(r.created_at).toLocaleString("ko-KR"),
    ]);
    const csv = [headers, ...records].map((row) => row.map(toCsvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `intense-care-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (p: Participant) => {
    if (
      !confirm(
        `'${p.name}' (${p.hospital}) 님의 기록을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`,
      )
    )
      return;
    const { error } = await supabase.from("participants").delete().eq("id", p.id);
    if (error) {
      alert("삭제 실패: " + error.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== p.id));
  };

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center text-muted-foreground">Loading...</main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <Link to="/" className="text-xs text-muted-foreground">
              ← 이벤트 페이지
            </Link>
            <h1 className="text-xl font-bold text-foreground">관리자 대시보드</h1>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-sm hover:bg-muted transition"
          >
            <LogOut className="w-4 h-4" /> 로그아웃
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {authError && (
          <div className="p-4 rounded-xl bg-destructive/10 text-destructive border border-destructive/30">
            {authError}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={<Users />} label="총 참여자" value={stats.total} />
          <StatCard icon={<BarChart3 />} label="평균 점수" value={stats.avg} />
          <StatCard icon={<Trophy />} label="최고 점수" value={stats.max} />
          <StatCard icon={<Trophy />} label="2단계 클리어율" value={`${stats.stage2Clear}%`} />
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex gap-2">
            <TabBtn active={tab === "all"} onClick={() => setTab("all")}>
              전체 ({rows.length})
            </TabBtn>
            <TabBtn active={tab === "ranking"} onClick={() => setTab("ranking")}>
              랭킹 TOP 100
            </TabBtn>
          </div>
          <div className="flex gap-2 flex-1 sm:flex-none sm:min-w-80">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="이름 / 병원명 검색"
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-input bg-background"
              />
            </div>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition"
            >
              <Download className="w-4 h-4" /> CSV
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">이름</th>
                  <th className="px-4 py-3 text-left">병원명</th>
                  <th className="px-4 py-3 text-right">1단계</th>
                  <th className="px-4 py-3 text-right">2단계</th>
                  <th className="px-4 py-3 text-right">총점</th>
                  <th className="px-4 py-3 text-left">참여시간</th>
                  <th className="px-4 py-3 text-center">관리</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                      데이터가 없습니다.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r, i) => (
                    <tr key={r.id} className="border-t border-border hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono text-muted-foreground">{i + 1}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{r.name}</td>
                      <td className="px-4 py-3 text-foreground">{r.hospital}</td>
                      <td className="px-4 py-3 text-right font-mono">{r.stage1_score}</td>
                      <td className="px-4 py-3 text-right font-mono">{r.stage2_score}</td>
                      <td className="px-4 py-3 text-right font-bold text-primary">
                        {r.total_score ?? 0}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {new Date(r.created_at).toLocaleString("ko-KR")}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleDelete(r)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-destructive hover:bg-destructive/10 transition text-xs"
                          title="기록 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> 삭제
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}

function toCsvCell(value: string | number) {
  let text = String(value);
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-2">
        <span className="w-4 h-4">{icon}</span>
        {label}
      </div>
      <div className="text-3xl font-bold text-foreground">{value}</div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg font-medium transition ${
        active
          ? "bg-primary text-primary-foreground"
          : "bg-card border border-border text-foreground hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}

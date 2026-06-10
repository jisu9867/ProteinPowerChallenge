import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Activity, Droplet, Sparkles } from "lucide-react";
import { startSession, type JobRole } from "@/lib/game-session";
import { StartConsentModal } from "@/components/StartConsentModal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Play Ntense! — 의료진 인터랙티브 이벤트" },
      {
        name: "description",
        content:
          "환자 상태에 따른 맞춤형 영양 공급과 전해질 관리, Ntense® & Ntense EF® 2단계 미니게임으로 만나보세요.",
      },
      { property: "og:title", content: "Play Ntense!" },
      {
        property: "og:description",
        content: "Ntense® & Ntense EF® 2단계 인터랙티브 케어 챌린지",
      },
    ],
  }),
  component: StartPage,
});

const JOB_ROLES: JobRole[] = ["의사", "약사", "간호사", "영양사", "기타"];

function StartPage() {
  const navigate = useNavigate();
  const [hospital, setHospital] = useState("");
  const [realName, setRealName] = useState("");
  const [jobRole, setJobRole] = useState<JobRole | "">("");
  const [nickname, setNickname] = useState("");
  const [managerName, setManagerName] = useState("");
  const [error, setError] = useState("");
  const [showConsent, setShowConsent] = useState(false);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!hospital.trim() || !realName.trim() || !jobRole || !nickname.trim()) {
      setError("필수 항목을 입력해 주세요.");
      return;
    }
    if (
      managerName.length > 100 ||
      hospital.length > 200 ||
      realName.length > 100 ||
      nickname.length > 50
    ) {
      setError("입력값이 너무 깁니다.");
      return;
    }
    setShowConsent(true);
  };

  const handleAgree = () => {
    startSession({
      hospital: hospital.trim(),
      realName: realName.trim(),
      jobRole: jobRole as JobRole,
      nickname: nickname.trim(),
      managerName: managerName.trim(),
    });
    navigate({ to: "/game/menu" });
  };

  return (
    <main className="min-h-screen bg-gradient-hero relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-success/10 blur-3xl" />
      </div>

      <div className="relative max-w-6xl mx-auto px-6 py-12 lg:py-20">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border shadow-soft mb-6">
              <Activity className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Fresenius Kabi · Ntense</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold leading-[1.05] text-foreground mb-6">
              Play <span className="text-primary drop-shadow-sm">Ntense!</span>
            </h1>
            <p className="text-lg lg:text-xl text-muted-foreground leading-relaxed mb-8 max-w-lg">
              환자 상태에 따른 맞춤형 영양 공급과 전해질 관리,
              <br />
              <strong className="text-foreground">Ntense® &amp; Ntense EF®</strong> 2단계
              미니게임으로 만나보세요.
            </p>

            <div className="flex flex-wrap gap-6 text-sm">
              <Feature icon={<Sparkles className="w-4 h-4" />} label="Ntense®" />
              <Feature icon={<Droplet className="w-4 h-4" />} label="Ntense EF®" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-card rounded-3xl p-8 lg:p-10 shadow-elevated border border-border"
          >
            <h2 className="text-2xl font-bold text-foreground mb-2">참가자 정보</h2>
            <p className="text-sm text-muted-foreground mb-8">
              게임을 시작하기 전에 정보를 입력해 주세요.
            </p>

            <form onSubmit={handleStart} className="space-y-4">
              <Field
                id="hospital"
                label="병원명"
                value={hospital}
                onChange={setHospital}
                placeholder="서울대학교병원"
                maxLength={200}
              />
              <Field
                id="realName"
                label="성함"
                value={realName}
                onChange={setRealName}
                placeholder="본인 확인용"
                maxLength={100}
                hint="본인 확인용 — 외부에 노출되지 않습니다."
              />

              <div>
                <label htmlFor="jobRole" className="block text-sm font-medium text-foreground mb-2">
                  직군
                </label>
                <select
                  id="jobRole"
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value as JobRole)}
                  className="w-full px-4 py-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition"
                >
                  <option value="">직군을 선택해 주세요</option>
                  {JOB_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <Field
                id="nickname"
                label="별명"
                value={nickname}
                onChange={setNickname}
                placeholder="랭킹에 노출될 별명"
                maxLength={50}
                hint="랭킹 화면에 노출됩니다."
              />
              <Field
                id="manager"
                label="담당자명 (선택)"
                value={managerName}
                onChange={setManagerName}
                placeholder="담당자 성함"
                maxLength={100}
              />

              {error && <p className="text-sm text-destructive font-medium">{error}</p>}

              <button
                type="submit"
                className="w-full py-4 rounded-xl bg-gradient-primary text-primary-foreground font-bold text-lg shadow-soft hover:shadow-elevated hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                START GAME →
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-border text-center">
              <Link
                to="/admin/login"
                className="text-xs text-muted-foreground hover:text-foreground transition"
              >
                관리자 로그인
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      <StartConsentModal
        open={showConsent}
        onClose={() => setShowConsent(false)}
        onAgree={handleAgree}
      />
    </main>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-foreground mb-2">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition"
      />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Feature({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary grid place-items-center">
        {icon}
      </span>
      <span className="font-medium text-foreground">{label}</span>
    </div>
  );
}

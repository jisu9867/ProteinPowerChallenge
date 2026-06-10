import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell, HudBadge } from "@/components/game/GameShell";
import { getSession, updateSession } from "@/lib/game-session";

export const Route = createFileRoute("/game/stage1")({
  head: () => ({ meta: [{ title: "Stage 1 · 카드 선택 — Intense Care Challenge" }] }),
  component: Stage1,
});

type Card = { id: string; label: string; correct: boolean };

const POOL: Card[] = [
  { id: "protein", label: "High Protein", correct: true },
  { id: "rest", label: "충분한 휴식", correct: false },
  { id: "mental", label: "멘탈케어", correct: false },
];

const SCORE_BY_ATTEMPT = [100, 70, 30];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Stage1() {
  const navigate = useNavigate();
  const [cards] = useState<Card[]>(() => shuffle(POOL));
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [shakeId, setShakeId] = useState<string | null>(null);

  useEffect(() => {
    if (!getSession()) navigate({ to: "/" });
  }, [navigate]);

  const handlePick = (card: Card) => {
    if (status !== "playing" || revealed.has(card.id)) return;
    const next = new Set(revealed);
    next.add(card.id);
    setRevealed(next);
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (card.correct) {
      const score = SCORE_BY_ATTEMPT[nextAttempts - 1] ?? 0;
      updateSession({ stage1Score: score, stage1Attempts: nextAttempts });
      setStatus("won");
    } else {
      setShakeId(card.id);
      setTimeout(() => setShakeId(null), 500);
      if (nextAttempts >= 3) {
        updateSession({ stage1Score: 0, stage1Attempts: nextAttempts });
        setStatus("lost");
      }
    }
  };

  const remaining = 3 - attempts;
  const session = useMemo(() => (typeof window !== "undefined" ? getSession() : null), []);

  return (
    <GameShell
      stage={1}
      title="가장 중요한 케어 요소는?"
      subtitle="중환자 회복에 가장 결정적인 요소가 적힌 카드를 골라주세요."
      hud={
        <>
          <HudBadge label="남은 기회" value={remaining} tone="primary" />
          <HudBadge label="참가자" value={session?.name ?? "-"} />
        </>
      }
    >
      <div className="grid sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
        {cards.map((card) => {
          const isRevealed = revealed.has(card.id);
          const isShaking = shakeId === card.id;
          return (
            <motion.button
              key={card.id}
              onClick={() => handlePick(card)}
              disabled={status !== "playing" || isRevealed}
              animate={isShaking ? { x: [-8, 8, -6, 6, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="relative aspect-[3/4] perspective-1000 disabled:cursor-not-allowed"
              style={{ perspective: "1000px" }}
            >
              <motion.div
                className="relative w-full h-full"
                style={{ transformStyle: "preserve-3d" }}
                animate={{ rotateY: isRevealed ? 180 : 0 }}
                transition={{ duration: 0.6 }}
              >
                {/* Back */}
                <div
                  className="absolute inset-0 rounded-3xl bg-gradient-primary shadow-elevated grid place-items-center"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <div className="text-primary-foreground text-center">
                    <div className="text-5xl mb-2">?</div>
                    <div className="text-xs uppercase tracking-widest opacity-80">Select</div>
                  </div>
                </div>
                {/* Front */}
                <div
                  className={`absolute inset-0 rounded-3xl border-2 grid place-items-center p-6 ${
                    card.correct
                      ? "bg-success text-success-foreground border-success"
                      : "bg-card text-card-foreground border-destructive/40"
                  }`}
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <div className="text-center">
                    <div className="text-2xl font-bold mb-3">{card.label}</div>
                    <div className="text-sm opacity-80">{card.correct ? "정답!" : "오답"}</div>
                  </div>
                </div>
              </motion.div>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {status !== "playing" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 text-center"
          >
            <div className="inline-block bg-card border border-border rounded-2xl p-8 shadow-elevated max-w-md">
              <h3 className="text-2xl font-bold text-foreground mb-2">
                {status === "won" ? `정답입니다! 🎉` : "아쉽지만, 다음 단계로!"}
              </h3>
              <p className="text-muted-foreground mb-6">
                {status === "won"
                  ? `중환자 케어의 핵심은 High Protein입니다. ${SCORE_BY_ATTEMPT[attempts - 1]}점 획득!`
                  : "중환자 케어의 핵심은 High Protein이었습니다."}
              </p>
              <button
                onClick={() => navigate({ to: "/game/stage2" })}
                className="px-8 py-3 rounded-xl bg-gradient-primary text-primary-foreground font-bold shadow-soft hover:shadow-elevated transition"
              >
                다음 단계 →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GameShell>
  );
}

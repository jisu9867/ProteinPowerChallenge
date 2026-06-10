import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getSession, updateSession } from "@/lib/game-session";
import bgAsset from "@/assets/balloon-bg.png.asset.json";
import howtoAsset from "@/assets/game-howto.png.asset.json";
import keyMsgAsset from "@/assets/key-message.png.asset.json";
import b1 from "@/assets/balloon-1.png.asset.json";
import b2 from "@/assets/balloon-2.png.asset.json";
import b3 from "@/assets/balloon-3.png.asset.json";
import b4 from "@/assets/balloon-4.png.asset.json";
import pot1 from "@/assets/pot-1.png.asset.json";
import pot2 from "@/assets/pot-2.png.asset.json";
import pot3 from "@/assets/pot-3.png.asset.json";
import pot4 from "@/assets/pot-4.png.asset.json";
import pot5 from "@/assets/pot-5.png.asset.json";

export const Route = createFileRoute("/game/stage2")({
  head: () => ({ meta: [{ title: "영양 풍선 터뜨리기 — Play Ntense!" }] }),
  component: Stage2,
});

const TOTAL_BALLOONS = 50;
const DURATION = 30;
const BALLOON_ASSETS = [b1.url, b2.url, b3.url, b4.url];
const POT_ASSETS = [pot1.url, pot2.url, pot3.url, pot4.url, pot5.url];

type Balloon = {
  id: number;
  type: 0 | 1 | 2 | 3; // 0..2 good (+2), 3 bad (-2)
  x: number;
  delay: number;
  duration: number;
};

type Drop = { id: number; x: number; y: number; delay: number; dur: number };

function genBalloons(): Balloon[] {
  // Evenly distribute delays across the playable window so balloons
  // never clump together at t=0. Each balloon gets its own time slot
  // with only small jitter inside the slot.
  const WARMUP = 0.2;
  const LAST_SPAWN = DURATION - 6;
  const slot = (LAST_SPAWN - WARMUP) / TOTAL_BALLOONS;
  const bands = 5;
  const bandWidth = 84 / bands;
  return Array.from({ length: TOTAL_BALLOONS }).map((_, i) => {
    const r = Math.random();
    const type: Balloon["type"] = r < 0.22 ? 3 : (Math.floor(Math.random() * 3) as 0 | 1 | 2);
    const band = (i + Math.floor(Math.random() * bands)) % bands;
    return {
      id: i,
      type,
      x: 8 + band * bandWidth + Math.random() * bandWidth,
      delay: WARMUP + i * slot + Math.random() * slot * 0.6,
      duration: 5.5 + Math.random() * 2.5,
    };
  });
}

function Stage2() {
  const navigate = useNavigate();
  // Generate balloons on the client when the game actually starts so SSR/CSR
  // Math.random() differences can't leave balloons mid-rise on first paint.
  const [balloons, setBalloons] = useState<Balloon[]>([]);
  const [popped, setPopped] = useState<Set<number>>(new Set());
  const [gone, setGone] = useState<Set<number>>(new Set());
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [phase, setPhase] = useState<"intro" | "playing" | "ended">("intro");
  const [drops, setDrops] = useState<Drop[]>([]);
  const [floats, setFloats] = useState<{ id: number; x: number; y: number; delta: number }[]>([]);
  const startRef = useRef(0);
  const floatIdRef = useRef(0);
  const dropIdRef = useRef(0);

  const session = typeof window !== "undefined" ? getSession() : null;
  const nickname = session?.nickname || session?.name || "PLAYER";

  useEffect(() => {
    if (!getSession()) navigate({ to: "/" });
  }, [navigate]);

  // Timer
  useEffect(() => {
    if (phase !== "playing") return;
    startRef.current = Date.now();
    const t = setInterval(() => {
      const elapsed = (Date.now() - startRef.current) / 1000;
      const left = Math.max(0, DURATION - elapsed);
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(t);
        setPhase("ended");
      }
    }, 100);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === "ended") {
      updateSession({ stage2Score: score, stage2Popped: popped.size });
    }
  }, [phase, score, popped]);

  const handlePop = (b: Balloon, e: React.MouseEvent) => {
    if (phase !== "playing" || popped.has(b.id)) return;
    const next = new Set(popped);
    next.add(b.id);
    setPopped(next);
    const delta = b.type === 3 ? -2 : 3;
    setScore((s) => Math.max(0, s + delta));

    const rect = (e.currentTarget as HTMLElement).closest(".stage-canvas")?.getBoundingClientRect();
    const fx = rect ? ((e.clientX - rect.left) / rect.width) * 100 : b.x;
    const fy = rect ? ((e.clientY - rect.top) / rect.height) * 100 : 50;
    const fid = ++floatIdRef.current;
    setFloats((f) => [...f, { id: fid, x: fx, y: fy, delta }]);
    setTimeout(() => setFloats((f) => f.filter((x) => x.id !== fid)), 900);

    // green rain drops falling from pop point down onto the pot
    if (delta > 0) {
      const newDrops: Drop[] = Array.from({ length: 16 }).map(() => ({
        id: ++dropIdRef.current,
        x: fx + (Math.random() - 0.5) * 22,
        y: fy,
        delay: Math.random() * 0.18,
        dur: 0.7 + Math.random() * 0.45,
      }));
      setDrops((d) => [...d, ...newDrops]);
      const ids = newDrops.map((d) => d.id);
      setTimeout(() => setDrops((d) => d.filter((x) => !ids.includes(x.id))), 1800);
    }
  };

  // Pot stage: 0..4 grows with score (stage 5 at 30+)
  const potStage = score >= 30 ? 4 : Math.min(3, Math.floor(score / 10));

  return (
    <main className="min-h-screen w-full grid place-items-center bg-black p-2 sm:p-4">
      <style>{`@keyframes balloonRise { 0% { transform: translate(-50%, 115%); } 100% { transform: translate(-50%, -135%); } }`}</style>
      <div className="stage-canvas relative w-full max-w-[420px] aspect-[9/16] overflow-hidden rounded-2xl shadow-2xl">
        <img
          src={bgAsset.url}
          alt=""
          aria-hidden
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
          draggable={false}
        />

        {/* Always-visible Score + Time chips */}
        {phase === "playing" && (
          <div className="absolute top-2 inset-x-2 z-40 flex items-center justify-between pointer-events-none">
            <div
              className="px-3 py-1.5 rounded-full bg-black/70 backdrop-blur text-white font-extrabold font-mono shadow-lg border border-white/20"
              style={{ fontSize: "clamp(14px, 4.2vw, 20px)" }}
            >
              SCORE <span className="text-yellow-300 tabular-nums">{score}</span>
            </div>
            <div
              className={`px-3 py-1.5 rounded-full backdrop-blur text-white font-extrabold font-mono shadow-lg border border-white/20 ${
                timeLeft <= 5 ? "bg-red-600/80 animate-pulse" : "bg-black/70"
              }`}
              style={{ fontSize: "clamp(14px, 4.2vw, 20px)" }}
            >
              ⏱ <span className="tabular-nums">{timeLeft.toFixed(1)}</span>s
            </div>
          </div>
        )}

        {/* Pot at bottom-center growing */}
        {phase === "playing" && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 w-[65%] pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.img
                key={potStage}
                src={POT_ASSETS[potStage]}
                alt=""
                draggable={false}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1, opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="w-full h-auto select-none"
                style={{ imageRendering: "pixelated" }}
              />
            </AnimatePresence>
          </div>
        )}

        {/* Balloons — CSS animation for buttery-smooth rise */}
        {phase === "playing" &&
          balloons.map((b) =>
            popped.has(b.id) || gone.has(b.id) ? null : (
              <div
                key={b.id}
                onAnimationEnd={() =>
                  setGone((g) => {
                    const n = new Set(g);
                    n.add(b.id);
                    return n;
                  })
                }
                style={{
                  left: `${b.x}%`,
                  animation: `balloonRise ${b.duration}s linear ${b.delay}s 1 both`,
                  willChange: "transform",
                }}
                className="absolute bottom-0 -translate-x-1/2 w-[55%] z-10 pointer-events-none"
              >
                <div className="relative w-full">
                  <img
                    src={BALLOON_ASSETS[b.type]}
                    alt=""
                    draggable={false}
                    className="w-full h-auto pointer-events-none drop-shadow-lg select-none"
                    style={{ imageRendering: "pixelated" }}
                  />
                  {/* Larger circular hit target covering more of the balloon */}
                  <button
                    type="button"
                    onClick={(e) => handlePop(b, e)}
                    aria-label={b.type === 3 ? "나쁜 풍선" : "영양 풍선"}
                    className="absolute left-1/2 -translate-x-1/2 top-[2%] w-[120%] aspect-square rounded-full bg-transparent border-0 p-0 cursor-pointer pointer-events-auto"
                  />
                </div>
              </div>
            ),
          )}

        {/* Green rain drops — fall from pop point down onto the pot */}
        <AnimatePresence>
          {drops.map((d) => (
            <motion.div
              key={d.id}
              initial={{ top: `${d.y}%`, opacity: 0 }}
              animate={{ top: "88%", opacity: [0, 1, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{
                duration: d.dur,
                delay: d.delay,
                ease: "easeIn",
                opacity: { duration: d.dur, times: [0, 0.1, 0.85, 1] },
              }}
              style={{ left: `${d.x}%` }}
              className="absolute pointer-events-none z-20 -translate-x-1/2"
            >
              <div
                className="w-1.5 h-4 rounded-full"
                style={{
                  background: "linear-gradient(to bottom, #a3e635, #65a30d)",
                  boxShadow: "0 0 4px rgba(132, 204, 22, 0.7)",
                }}
              />
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Floating score deltas */}
        <AnimatePresence>
          {floats.map((f) => (
            <motion.div
              key={f.id}
              initial={{ opacity: 1, y: 0, scale: 0.8 }}
              animate={{ opacity: 0, y: -40, scale: 1.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              style={{ left: `${f.x}%`, top: `${f.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 font-black text-2xl drop-shadow-[0_2px_0_rgba(0,0,0,0.6)] pointer-events-none z-30 ${
                f.delta > 0 ? "text-yellow-300" : "text-red-400"
              }`}
            >
              {f.delta > 0 ? `+${f.delta}` : f.delta}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Intro overlay */}
        <AnimatePresence>
          {phase === "intro" && (
            <motion.div
              key="intro"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.85, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 18 }}
                className="w-full flex flex-col items-center justify-center gap-2"
              >
                <img
                  src={howtoAsset.url}
                  alt="게임 방법"
                  draggable={false}
                  className="w-full max-w-[420px] max-h-[70vh] h-auto object-contain select-none"
                  style={{ imageRendering: "pixelated" }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setBalloons(genBalloons());
                    setPhase("playing");
                  }}
                  className="px-8 py-3 rounded-xl bg-[#f08a3a] hover:bg-[#e07a2a] text-white text-lg font-extrabold shadow-lg active:scale-95 transition"
                >
                  시작하기
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ended overlay — key message */}
        <AnimatePresence>
          {phase === "ended" && (
            <motion.div
              key="ended"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 grid place-items-center bg-black/60 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.85, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 18 }}
                className="w-full flex flex-col items-center gap-4 -mt-16"
              >
                <img
                  src={keyMsgAsset.url}
                  alt="NTENSE Key Message"
                  draggable={false}
                  className="w-full max-w-[360px] h-auto select-none"
                  style={{ imageRendering: "pixelated" }}
                />
                <div className="text-white font-bold text-lg drop-shadow">점수: {score}점</div>
                <button
                  type="button"
                  onClick={() => navigate({ to: "/game/stage3" })}
                  className="px-8 py-3 rounded-xl bg-[#f08a3a] hover:bg-[#e07a2a] text-white text-lg font-extrabold shadow-lg active:scale-95 transition"
                >
                  다음 게임 →
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

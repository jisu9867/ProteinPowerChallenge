import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell, HudBadge } from "@/components/game/GameShell";
import { getSession, updateSession } from "@/lib/game-session";
import howtoAsset from "@/assets/game-howto-stage3.png.asset.json";
import bgAsset from "@/assets/stage3-bg.png.asset.json";
import brick01 from "@/assets/brick-01.png.asset.json";
import brick02 from "@/assets/brick-02.png.asset.json";
import brick03 from "@/assets/brick-03.png.asset.json";
import brick04 from "@/assets/brick-04.png.asset.json";
import keyMsgAsset from "@/assets/brick-key-message.png.asset.json";

export const Route = createFileRoute("/game/stage3")({
  head: () => ({
    meta: [{ title: "Stage 2 · 타우린 벽돌깨기 — Intense Care Challenge" }],
  }),
  component: Stage3,
});

const CANVAS_W = 720;
const CANVAS_H = 520;
const PADDLE_W = 110;
const PADDLE_H = 14;
const BALL_R = 8;
const COLS = 10;
const ROWS = 5;
const BRICK_PAD = 4;
const BRICK_TOP = 60;
const BRICK_LEFT = 30;
const POINT_PER_BRICK = 2;
const CLEAR_BONUS = 0;

// Source crop rect inside the 1080x1920 brick artwork.
const BRICK_SRC = { x: 330, y: 880, w: 425, h: 210 };
const BRICK_ASSETS = [brick01, brick02, brick03, brick04];

type Brick = {
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  type: number;
};

function Stage3() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<"ready" | "playing" | "won" | "lost">("ready");
  const [showBrand, setShowBrand] = useState(false);

  const stateRef = useRef({
    ball: { x: CANVAS_W / 2, y: CANVAS_H - 60, vx: 4, vy: -4 },
    paddleX: CANVAS_W / 2 - PADDLE_W / 2,
    bricks: [] as Brick[],
    aliveCount: 0,
  });

  const imagesRef = useRef<{
    bg: HTMLImageElement | null;
    bricks: HTMLImageElement[];
  }>({ bg: null, bricks: [] });

  useEffect(() => {
    const bg = new Image();
    bg.src = bgAsset.url;
    const bricks = BRICK_ASSETS.map((a) => {
      const img = new Image();
      img.src = a.url;
      return img;
    });
    imagesRef.current = { bg, bricks };
  }, []);

  useEffect(() => {
    if (!getSession()) navigate({ to: "/" });
  }, [navigate]);

  // Init bricks
  useEffect(() => {
    const brickW = (CANVAS_W - BRICK_LEFT * 2 - BRICK_PAD * (COLS - 1)) / COLS;
    const brickH = Math.round(brickW / (BRICK_SRC.w / BRICK_SRC.h));
    const bricks: Brick[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        bricks.push({
          x: BRICK_LEFT + c * (brickW + BRICK_PAD),
          y: BRICK_TOP + r * (brickH + BRICK_PAD),
          w: brickW,
          h: brickH,
          alive: true,
          type: (r + c) % 4,
        });
      }
    }
    stateRef.current.bricks = bricks;
    stateRef.current.aliveCount = bricks.length;
  }, []);

  // Mouse / touch paddle control
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleMove = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const scale = CANVAS_W / rect.width;
      const x = (clientX - rect.left) * scale;
      stateRef.current.paddleX = Math.max(0, Math.min(CANVAS_W - PADDLE_W, x - PADDLE_W / 2));
    };
    const onMouse = (e: MouseEvent) => handleMove(e.clientX);
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length) handleMove(e.touches[0].clientX);
    };
    canvas.addEventListener("mousemove", onMouse);
    canvas.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      canvas.removeEventListener("mousemove", onMouse);
      canvas.removeEventListener("touchmove", onTouch);
    };
  }, []);

  // Game loop
  useEffect(() => {
    if (status !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let running = true;

    const draw = () => {
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      const s = stateRef.current;
      // Update ball
      s.ball.x += s.ball.vx;
      s.ball.y += s.ball.vy;

      // Wall collisions
      if (s.ball.x < BALL_R || s.ball.x > CANVAS_W - BALL_R) s.ball.vx *= -1;
      if (s.ball.y < BALL_R) s.ball.vy *= -1;

      // Paddle collision
      const paddleY = CANVAS_H - 30;
      if (
        s.ball.y + BALL_R >= paddleY &&
        s.ball.y + BALL_R <= paddleY + PADDLE_H &&
        s.ball.x >= s.paddleX &&
        s.ball.x <= s.paddleX + PADDLE_W &&
        s.ball.vy > 0
      ) {
        s.ball.vy *= -1;
        // angle by hit position
        const hit = (s.ball.x - (s.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
        s.ball.vx = hit * 5;
      }

      // Brick collision
      for (const b of s.bricks) {
        if (!b.alive) continue;
        if (
          s.ball.x + BALL_R > b.x &&
          s.ball.x - BALL_R < b.x + b.w &&
          s.ball.y + BALL_R > b.y &&
          s.ball.y - BALL_R < b.y + b.h
        ) {
          b.alive = false;
          s.aliveCount--;
          // determine bounce side
          const overlapX = Math.min(s.ball.x + BALL_R - b.x, b.x + b.w - (s.ball.x - BALL_R));
          const overlapY = Math.min(s.ball.y + BALL_R - b.y, b.y + b.h - (s.ball.y - BALL_R));
          if (overlapX < overlapY) s.ball.vx *= -1;
          else s.ball.vy *= -1;
          setScore((sc) => sc + POINT_PER_BRICK);
          if (s.aliveCount <= 0) {
            running = false;
            const final = ROWS * COLS * POINT_PER_BRICK + CLEAR_BONUS;
            setScore(final);
            setStatus("won");
            setShowBrand(true);
            updateSession({ stage3Score: final, stage3Cleared: true });
          }
          break;
        }
      }

      // Lose ball
      if (s.ball.y > CANVAS_H + 20) {
        setLives((l) => {
          const nl = l - 1;
          if (nl <= 0) {
            running = false;
            const finalScore = (ROWS * COLS - s.aliveCount) * POINT_PER_BRICK;
            updateSession({ stage3Score: finalScore, stage3Cleared: false });
            setStatus("lost");
          } else {
            s.ball.x = CANVAS_W / 2;
            s.ball.y = CANVAS_H - 80;
            s.ball.vx = 4 * (Math.random() > 0.5 ? 1 : -1);
            s.ball.vy = -4;
          }
          return nl;
        });
      }

      // Render
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Background image (cover) or fallback gradient
      const bgImg = imagesRef.current.bg;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const ir = bgImg.naturalWidth / bgImg.naturalHeight;
        const cr = CANVAS_W / CANVAS_H;
        let sx = 0,
          sy = 0,
          sw = bgImg.naturalWidth,
          sh = bgImg.naturalHeight;
        if (ir > cr) {
          sw = bgImg.naturalHeight * cr;
          sx = (bgImg.naturalWidth - sw) / 2;
        } else {
          sh = bgImg.naturalWidth / cr;
          sy = (bgImg.naturalHeight - sh) / 2;
        }
        ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, CANVAS_W, CANVAS_H);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        bg.addColorStop(0, "#87ceeb");
        bg.addColorStop(1, "#bfe9a8");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Bricks (drawn from pixel-art images)
      const brickImgs = imagesRef.current.bricks;
      for (const b of s.bricks) {
        if (!b.alive) continue;
        const img = brickImgs[b.type];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(
            img,
            BRICK_SRC.x,
            BRICK_SRC.y,
            BRICK_SRC.w,
            BRICK_SRC.h,
            b.x,
            b.y,
            b.w,
            b.h,
          );
        } else {
          ctx.fillStyle = ["#e53935", "#fb8c00", "#fdd835", "#ff5722"][b.type];
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
      }

      // Paddle (vivid orange)
      const pgrd = ctx.createLinearGradient(0, paddleY, 0, paddleY + PADDLE_H);
      pgrd.addColorStop(0, "#3dd9c5");
      pgrd.addColorStop(1, "#00c9a7");
      ctx.fillStyle = pgrd;
      ctx.beginPath();
      roundRect(ctx, s.paddleX, paddleY, PADDLE_W, PADDLE_H, 7);
      ctx.fill();

      // Ball (bright yellow)
      ctx.fillStyle = "#ffd700";
      ctx.shadowColor = "#ffd700";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (running) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [status]);

  const start = () => {
    stateRef.current.ball = {
      x: CANVAS_W / 2,
      y: CANVAS_H - 80,
      vx: 4,
      vy: -4,
    };
    setStatus("playing");
  };

  return (
    <GameShell
      stage={2}
      title="타우린 벽돌을 깨고 메시지를 완성하세요"
      subtitle="패들로 공을 튕겨 TAURINE 벽돌을 모두 제거하세요. 패들은 마우스/터치로 조작합니다."
      hud={
        <>
          <HudBadge label="점수" value={score} tone="success" />
          <HudBadge label="라이프" value={"❤️".repeat(lives) || "0"} tone="warning" />
        </>
      }
    >
      <div className="relative max-w-3xl mx-auto">
        <canvas
          ref={canvasRef}
          width={CANVAS_W * 2}
          height={CANVAS_H * 2}
          className="w-full h-auto rounded-3xl shadow-elevated border border-border bg-card touch-none"
          style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}` }}
        />

        <AnimatePresence>
          {status === "ready" && (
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
                  onClick={start}
                  className="px-8 py-3 rounded-xl bg-[#f08a3a] hover:bg-[#e07a2a] text-white text-lg font-extrabold shadow-lg active:scale-95 transition"
                >
                  시작하기
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {status === "lost" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 grid place-items-center bg-background/85 rounded-3xl backdrop-blur-sm"
            >
              <div className="text-center">
                <h3 className="text-3xl font-bold text-foreground mb-2">Game Over</h3>
                <p className="text-muted-foreground mb-6">
                  최종 점수 {score}점 · 결과 화면으로 이동합니다.
                </p>
                <button
                  onClick={() => setShowBrand(true)}
                  className="px-8 py-3 rounded-xl bg-gradient-primary text-primary-foreground font-bold shadow-soft"
                >
                  다음 →
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Brick key message */}
      <AnimatePresence>
        {showBrand && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm grid place-items-center p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 180, damping: 18 }}
              className="flex flex-col items-center gap-5 max-h-full"
            >
              <img
                src={keyMsgAsset.url}
                alt="NTENSE EF 키메시지"
                draggable={false}
                className="w-full max-w-[360px] max-h-[70vh] h-auto object-contain select-none"
                style={{ imageRendering: "pixelated" }}
              />
              <button
                onClick={() => navigate({ to: "/result" })}
                className="px-10 py-3 rounded-xl bg-[#f08a3a] hover:bg-[#e07a2a] text-white font-extrabold text-lg shadow-lg active:scale-95 transition"
              >
                랭킹 보기 →
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </GameShell>
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
}

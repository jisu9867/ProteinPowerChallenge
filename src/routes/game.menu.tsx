import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { getSession } from "@/lib/game-session";
import bgAsset from "@/assets/game-bg.png.asset.json";
import title1Asset from "@/assets/game-title-1.png.asset.json";
import title2Asset from "@/assets/game-title-2.png.asset.json";
import step1Asset from "@/assets/game-step1.png.asset.json";
import step2Asset from "@/assets/game-step2.png.asset.json";
import startBtnAsset from "@/assets/game-start-button.png.asset.json";

export const Route = createFileRoute("/game/menu")({
  head: () => ({ meta: [{ title: "게임 시작 — Play Ntense!" }] }),
  component: GameMenu,
});

// All overlays are authored on the same 1080×1920 canvas as the background,
// so we stack them all at inset-0 to preserve exact placement.
const layerCls = "absolute inset-0 w-full h-full select-none pointer-events-none";

function GameMenu() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!getSession()) navigate({ to: "/" });
  }, [navigate]);

  const handleStart = () => navigate({ to: "/game/stage2" });

  return (
    <main className="min-h-screen w-full grid place-items-center bg-[#3FAFA8] p-4">
      <div className="relative w-full max-w-[420px] aspect-[9/16] overflow-hidden">
        <img src={bgAsset.url} alt="" aria-hidden className={layerCls} draggable={false} />

        <motion.img
          src={title1Asset.url}
          alt="NTENSE"
          className={layerCls}
          draggable={false}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        />
        <motion.img
          src={title2Asset.url}
          alt="Play Ntense! (플레이 엔텐스!)"
          className={layerCls}
          draggable={false}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
        />

        <motion.img
          src={step1Asset.url}
          alt="STEP 1. 영양 풍선 터뜨리기"
          className={layerCls}
          draggable={false}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.25 }}
        />
        <motion.img
          src={step2Asset.url}
          alt="STEP 2. 전해질 불균형 브레이커"
          className={layerCls}
          draggable={false}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.4 }}
        />

        <motion.img
          src={startBtnAsset.url}
          alt=""
          aria-hidden
          className={layerCls}
          draggable={false}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.55 }}
        />

        {/* Click hotspot over the GAME START button (≈ y 71%–82%, x 20%–82%) */}
        <button
          type="button"
          onClick={handleStart}
          aria-label="게임 시작"
          className="absolute left-[19.5%] right-[18.3%] top-[71.4%] bottom-[18.3%] rounded-xl focus:outline-none transition-all duration-150 ease-out hover:bg-white/20 hover:shadow-[0_0_20px_rgba(255,255,255,0.4)] active:scale-[0.90]"
        />
      </div>
    </main>
  );
}

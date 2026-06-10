import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, RefreshCw } from "lucide-react";
import { clearSession, getSession } from "@/lib/game-session";
import { supabase } from "@/integrations/supabase/client";
import bgAsset from "@/assets/ranking-bg.png.asset.json";
import titleAsset from "@/assets/ranking-title.png.asset.json";

export const Route = createFileRoute("/result")({
  head: () => ({ meta: [{ title: "랭킹 — Intense Care Challenge" }] }),
  component: ResultPage,
});

type Row = {
  id: string;
  name: string;
  total_score: number;
  created_at: string;
};

function ResultPage() {
  const navigate = useNavigate();
  const [session] = useState(getSession());
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const insertedRef = useRef(false);

  useEffect(() => {
    if (!session) {
      navigate({ to: "/" });
      return;
    }
    if (insertedRef.current) return;
    insertedRef.current = true;
    (async () => {
      // Avoid duplicate insert on refresh / StrictMode double-invoke
      const alreadySavedId =
        typeof window !== "undefined" ? sessionStorage.getItem("icc_saved_id") : null;
      if (alreadySavedId) {
        setSavedId(alreadySavedId);
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from("participants")
          .insert({
            name: session.name,
            hospital: session.hospital,
            stage1_score: session.stage1Score,
            stage2_score: session.stage2Score,
            stage3_score: session.stage3Score,
            stage1_attempts: session.stage1Attempts,
            stage2_popped: session.stage2Popped,
            stage3_cleared: session.stage3Cleared,
          })
          .select("id")
          .maybeSingle();
        if (insErr) {
          console.error(insErr);
          setError("결과 저장에 실패했습니다.");
        } else if (inserted) {
          setSavedId(inserted.id);
          try {
            sessionStorage.setItem("icc_saved_id", inserted.id);
          } catch {
            // ignore
          }
        }
      }

      // Load ranking (fetch extra rows to account for duplicates)
      const { data, error: selErr } = await supabase.rpc("get_public_ranking");
      if (selErr) {
        console.error(selErr);
        setError("랭킹을 불러오지 못했습니다.");
      } else {
        // Deduplicate by name — keep the best score for each person
        const bestByName = new Map<string, Row>();
        for (const row of data as Row[]) {
          const existing = bestByName.get(row.name);
          if (
            !existing ||
            (row.total_score ?? 0) > (existing.total_score ?? 0) ||
            ((row.total_score ?? 0) === (existing.total_score ?? 0) &&
              new Date(row.created_at) < new Date(existing.created_at))
          ) {
            bestByName.set(row.name, row);
          }
        }
        const uniqueRows = Array.from(bestByName.values())
          .sort((a, b) => {
            const scoreDiff = (b.total_score ?? 0) - (a.total_score ?? 0);
            if (scoreDiff !== 0) return scoreDiff;
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          })
          .slice(0, 20);
        setRows(uniqueRows);
      }
    })();
  }, [navigate, session]);

  if (!session) return null;

  return (
    <main
      className="min-h-screen w-full grid place-items-center p-4"
      style={{ backgroundColor: "#3da89e" }}
    >
      <div
        className="relative w-full max-w-[440px] aspect-[1080/1920] overflow-hidden rounded-[18px] shadow-2xl"
        style={{
          backgroundImage: `url(${bgAsset.url})`,
          backgroundSize: "100% 100%",
          backgroundRepeat: "no-repeat",
          imageRendering: "pixelated",
        }}
      >
        {/* Title ribbon — positioned to match background composition */}
        <img
          src={titleAsset.url}
          alt="RANKING"
          draggable={false}
          className="absolute left-1/2 -translate-x-1/2 select-none"
          style={{
            top: "4%",
            width: "62%",
            imageRendering: "pixelated",
          }}
        />

        {/* Ranking list */}
        <div className="absolute left-0 right-0 px-[8%]" style={{ top: "16%", bottom: "18%" }}>
          <div className="h-full overflow-y-auto pr-1">
            {rows === null && !error && (
              <div className="flex items-center justify-center h-full text-[#2b6f6a]">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            )}
            {error && <div className="text-center text-red-600 text-sm mt-6">{error}</div>}
            {rows && rows.length === 0 && (
              <div className="text-center text-[#2b6f6a] text-sm mt-6">아직 기록이 없습니다.</div>
            )}
            {rows && rows.length > 0 && (
              <ol className="space-y-1.5">
                {rows.map((r, i) => {
                  const isMe = savedId === r.id;
                  const rank = i + 1;
                  const medalStyle =
                    rank === 1
                      ? "w-8 h-8 rounded-full bg-[#f5c84b] text-[#5a3a00] border-2 border-[#d4a72c] shadow-[0_2px_6px_rgba(245,200,75,0.6)]"
                      : rank === 2
                        ? "w-8 h-8 rounded-full bg-[#cdd6dd] text-[#2a3e4a] border-2 border-[#a8b4bd] shadow-[0_2px_6px_rgba(205,214,221,0.6)]"
                        : rank === 3
                          ? "w-8 h-8 rounded-full bg-[#e09a5a] text-[#4a2200] border-2 border-[#b87a40] shadow-[0_2px_6px_rgba(224,154,90,0.6)]"
                          : "w-7 h-7 rounded bg-white/70 text-[#2b6f6a]";
                  return (
                    <li
                      key={r.id}
                      className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-sm font-semibold border ${
                        isMe
                          ? "bg-[#f08a3a] text-white border-[#c66a1f] shadow"
                          : "bg-white/85 text-[#1f4a47] border-[#9ec9c3]"
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center text-xs font-extrabold ${medalStyle}`}
                      >
                        {rank}
                      </span>
                      <span className="flex-1 truncate">{r.name}</span>
                      <span className="font-mono font-extrabold tabular-nums">{r.total_score}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* Bottom action */}
        <div className="absolute left-0 right-0 bottom-[10%] flex justify-center">
          <motion.button
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            onClick={() => {
              clearSession();
              navigate({ to: "/" });
            }}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-white/90 text-[#1f4a47] font-bold text-sm border border-[#7bb5ad] shadow active:scale-95 transition"
          >
            <RefreshCw className="w-4 h-4" />
            처음으로
          </motion.button>
        </div>
      </div>
    </main>
  );
}

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check } from "lucide-react";
import bgAsset from "@/assets/consent-bg.png.asset.json";
import btnAsset from "@/assets/consent-button.png.asset.json";

export function StartConsentModal({
  open,
  onClose,
  onAgree,
}: {
  open: boolean;
  onClose: () => void;
  onAgree: () => void;
}) {
  const [checked1, setChecked1] = useState(false);
  const [checked2, setChecked2] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setChecked1(false);
      setChecked2(false);
      setSubmitting(false);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, submitting]);

  const handleAgree = () => {
    if (submitting) return;
    setSubmitting(true);
    setChecked1(true);
    setChecked2(true);
    setTimeout(() => onAgree(), 200);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm grid place-items-center p-4"
          onClick={() => !submitting && onClose()}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-elevated"
          >
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="닫기"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-white grid place-items-center shadow-soft text-foreground"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Background consent document */}
            <div className="relative w-full">
              <img
                src={bgAsset.url}
                alt="개인 정보 처리에 관한 동의서"
                className="w-full block select-none pointer-events-none"
                draggable={false}
              />

              {/* Checkbox 1 — section 1 (수집·이용) */}
              <CheckOverlay
                checked={checked1}
                onToggle={() => setChecked1((v) => !v)}
                style={{
                  top: "52.17%",
                  left: "74.49%",
                  width: "10%",
                  aspectRatio: "1 / 1",
                  transform: "translate(-50%, -50%)",
                }}
              />
              {/* Checkbox 2 — section 2 (제3자 제공) */}
              <CheckOverlay
                checked={checked2}
                onToggle={() => setChecked2((v) => !v)}
                style={{
                  top: "87.62%",
                  left: "74.49%",
                  width: "10%",
                  aspectRatio: "1 / 1",
                  transform: "translate(-50%, -50%)",
                }}
              />
            </div>

            {/* Agree button */}
            <div className="px-6 pt-2 pb-6 bg-white">
              <button
                type="button"
                onClick={handleAgree}
                disabled={submitting}
                className="block w-full transition-transform active:scale-[0.98] disabled:opacity-80"
                aria-label="모두 동의하고 게임 시작하기"
              >
                <img
                  src={btnAsset.url}
                  alt="모두 동의하고 게임 시작하기"
                  className="w-full block select-none pointer-events-none"
                  draggable={false}
                />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CheckOverlay({
  checked,
  onToggle,
  style,
}: {
  checked: boolean;
  onToggle: () => void;
  style: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute cursor-pointer grid place-items-center"
      style={style}
      aria-label={checked ? "동의 취소" : "동의"}
    >
      <AnimatePresence>
        {checked && (
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="text-primary"
          >
            <Check
              className="w-full h-full"
              strokeWidth={4}
              style={{ width: "100%", height: "100%" }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}

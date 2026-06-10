import { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

export function GameShell({
  stage,
  title,
  subtitle,
  children,
  hud,
}: {
  stage: 1 | 2;
  title: string;
  subtitle?: string;
  children: ReactNode;
  hud?: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-gradient-hero">
      <header className="border-b border-border bg-card/60 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="text-sm font-bold tracking-tight text-foreground hover:opacity-70 transition"
          >
            Play Ntense!
          </Link>
          <div className="flex items-center gap-2">
            {[1, 2].map((s) => (
              <div
                key={s}
                className={`h-2 rounded-full transition-all ${
                  s === stage ? "w-12 bg-primary" : s < stage ? "w-6 bg-success" : "w-6 bg-border"
                }`}
              />
            ))}
            <span className="ml-3 text-xs font-medium text-muted-foreground">
              STAGE {stage} / 2
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 lg:py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl lg:text-5xl font-bold text-foreground mb-3">{title}</h1>
          {subtitle && (
            <p className="text-base lg:text-lg text-muted-foreground max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}
        </div>

        {hud && <div className="flex flex-wrap justify-center gap-3 mb-6">{hud}</div>}

        {children}
      </div>
    </main>
  );
}

export function HudBadge({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string | number;
  tone?: "default" | "success" | "warning" | "primary";
}) {
  const toneMap = {
    default: "bg-card text-foreground border-border",
    success: "bg-success/10 text-success border-success/30",
    warning: "bg-warning/15 text-warning-foreground border-warning/40",
    primary: "bg-primary/10 text-primary border-primary/30",
  };
  return (
    <div
      className={`px-4 py-2 rounded-xl border font-mono text-sm font-semibold shadow-soft ${toneMap[tone]}`}
    >
      <span className="text-[10px] uppercase tracking-wider opacity-70 mr-2">{label}</span>
      {value}
    </div>
  );
}

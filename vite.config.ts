import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Standard TanStack Start config, built as a static SPA for Vercel.
//
// Why not @lovable.dev/vite-tanstack-config: that wrapper bakes in
// @cloudflare/vite-plugin and builds a Cloudflare Workers bundle, which cannot
// run on Vercel. We wire the individual plugins ourselves instead.
//
// Why SPA mode: this app has no server functions (no createServerFn) — every
// route renders on the client and talks to Supabase straight from the browser.
// SSR adds nothing here, so we ship a prerendered static shell + client bundle.
// The build output is fully static (dist/client), which Vercel serves with a
// SPA fallback (see vercel.json) — no serverless functions, no host adapter.
//
// - tsConfigPaths(): provides the "@/*" -> "./src/*" alias from tsconfig.json
// - tailwindcss():   Tailwind v4 Vite plugin
// - tanstackStart(): the framework (router); spa.enabled makes the build static
// - viteReact():     React fast-refresh / JSX; must follow tanstackStart()
//
// VITE_* env vars are inlined by Vite at build time natively; set them in the
// Vercel project (or keep the committed .env, which Vite also reads at build time).
export default defineConfig({
  plugins: [
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({
      spa: { enabled: true },
    }),
    viteReact(),
  ],
  resolve: {
    // Guard against duplicate React copies in the SSR/client graphs.
    dedupe: ["react", "react-dom"],
  },
});

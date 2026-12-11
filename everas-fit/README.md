# EverasFit

Digital personal trainer app (**Evera**). Phase 1: architecture, design system, welcome + demo dashboard, responsive shell, PWA prep, Cloudflare-ready build.

## Local development

```bash
cd everas-fit
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

## Scripts

- `npm run dev` — Next.js on port 3001
- `npm run build` / `npm run typecheck` / `npm run lint`
- `npm run cf-build` — OpenNext Cloudflare build (no deploy)
- `npm run preview` — build + local Workers preview

## Hard rules

- Do not deploy, push, or migrate without approval
- Do not use Vercel for this app
- Do not connect Supabase in Phase 1
- Do not redesign the official logo asset in `public/brand/`

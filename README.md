# RefiGuru

Advisor-facing refinance screening portal built with Next.js (App Router), TypeScript, and Tailwind CSS.

## Requirements
- Node.js 18+ (Next.js 14)
- npm

## Local development
```bash
npm install
npm run dev
# open http://localhost:3000
```

## Lint & build
```bash
npm run lint
npm run build
```

## Deployment options
- **Netlify (GitHub integration)**: Import the repo in Netlify. Build command `npm run build`, publish directory `.next`, framework Next.js. Netlify runtime will handle server output. Each push auto-deploys.
- **Self-host**: `npm run build` then `npm start` (Next.js server). Run behind a reverse proxy (Nginx/Apache) with TLS and process manager (pm2/systemd). Default port 3000.

## Features
- Goal-driven decision engine (payment, PMI removal, cash-out, shorter term, ARM to fixed).
- Snapshot metrics (current/new totals, savings, breakeven, LTV) with YES/NO badge, reasons, and workarounds.
- Sample data button, Reset button, client-side state only.

## Notes
- All calculations occur client-side; no database or auth.
- Tailwind config/theme lives in `tailwind.config.ts`; global styles in `app/globals.css`.

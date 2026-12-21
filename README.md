# Quota Radar

**Deadline radar for free quotas, trials and credits — answers as screens, not chat.**

Built for the OpenUI Buildathon (Application track). Independent developers juggle design-tool trials, AI API credits, cloud free tiers and video-generation balances across a dozen providers. Each provider knows its own deadline; nobody assembles the schedule. Quota Radar does: ask "what expires this week?" and the agent calls the `get_quota_radar` tool, then OpenUI renders a dashboard — summary tiles, one card per item sorted by due date, urgency badges (red ≤7 days, yellow ≤30), remaining percent, and a concrete next action per item, with filter buttons to re-ask for this week / this month / credits only.

## How it works

- Scaffolded with `npx @openuidev/cli@latest create` (Next.js + LangGraph backend, OpenUI Cloud Gateway, free model `google/gemini-4-hydrogen-free`).
- `src/lib/quota.ts` — deterministic quota logic: urgency bands, relative due dates, remaining percent. Demo workspace ships with relative dates so it is always fresh; connect your own services to replace it.
- `src/agent.ts` — registers the `get_quota_radar` tool and instructions that force a dashboard-shaped answer (tiles + cards + filter buttons) instead of a paragraph.
- `src/lib/starters.tsx` — three starter prompts: this week, burn-first credits, 30-day plan.

## Run it

```bash
npm install
npx @openuidev/cli@latest generate-api-key   # writes THESYS_API_KEY to .env (free)
npm run dev
```

Open http://localhost:3000 and tap "What expires this week?".

## Verify

```bash
npm run typecheck
npm run lint
npm run build
```

MIT licensed.

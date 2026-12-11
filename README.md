# SEGA Mega Drive Collection (PAL)

Personal PAL Sega Mega Drive collection tracker — every PAL release, real cover scans, owned games in colour, missing in greyscale, Cart / Box / Manual ticks and collection value in £.

**Stack:** React + TypeScript + Tailwind (site) · Cloudflare Pages + D1 (database) + R2 (images) · Cloudflare Access (admin sign-in) · Python (one-off data build)

## Data
- `data/games.json` — 555 games. Prices scraped once from PriceCharting (USD; converted to £ at build time), cover file matched to the owner's scans.

Status: in progress — deployed on Cloudflare Workers.

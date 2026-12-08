# The Pi Scroll

An open-ended, scrollable trail through the decimal expansion of π, with colorful digit groups, a position indicator, and milestones. New rows appear near the bottom. Auto-scroll advances hands-free and pauses on manual interaction. The build generates the first 10,000,000 decimals as 611 static files of up to 16 KiB each. Beyond that point a background worker computes additional digits. The practical limit depends on the visitor's browser and device.

First run `node scripts/prepare-digits.cjs`, then serve locally with `python3 -m http.server 8000 --directory public`. For Cloudflare Pages use `public` as the output directory with build command `node scripts/prepare-digits.cjs`. For Workers Static Assets run `npx wrangler deploy`. No D1, R2, API keys, or application backend.

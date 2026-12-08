# The Pi Scroll

An open-ended, scrollable trail through the decimal expansion of π, with colorful digit groups, a position indicator, and milestones. New rows appear near the bottom. A background worker generates batches on demand using the Chudnovsky series with integer arithmetic and checks both bounds before releasing digits. The practical limit depends on the visitor's browser and device.

Serve locally with `python3 -m http.server 8000 --directory public`. For Cloudflare Pages use `public` as the output directory with no build command. For Workers Static Assets run `npx wrangler deploy`. No D1, R2, API keys, or application backend.

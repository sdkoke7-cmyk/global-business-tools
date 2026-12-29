# Global Business Tools

Free, mobile-first business calculators for small business owners, online sellers,
freelancers and food entrepreneurs worldwide. Pure static HTML/CSS/JavaScript —
no build step, no dependencies, no sign-up. All calculations run in the browser.

## Calculators
Profit · Profit Margin · Product Pricing · Marketplace Fee · Business Expense ·
Food Cost · Break-Even

## Structure
- `index.html` — homepage; `tools/` — all tools with search/filter
- `<calculator>/index.html` — one folder per page (clean URLs on Cloudflare Pages)
- `assets/style.css`, `assets/app.js` — shared design + calculator logic
- `products/` — starter CSV templates for the planned digital toolkits
- `tests/` — calculator math tests + site QC script
- `sitemap.xml`, `robots.txt` — SEO files

## Run locally
```bash
python3 -m http.server 8000   # then open http://localhost:8000
node tests/calc.test.js       # calculator math tests
python3 tests/check_site.py   # links / meta / sitemap QC
```

## Deploy to Cloudflare Pages (free)
1. Push this repository to GitHub (see below).
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Select the repository. Framework preset: **None**. Build command: *(empty)*.
   Build output directory: `/` (root).
4. Deploy. You get a free `*.pages.dev` subdomain.
5. **Important:** replace the placeholder domain
   `https://global-business-tools.pages.dev` in canonical tags, Open Graph,
   `sitemap.xml` and `robots.txt` with your real URL:
   `grep -rl global-business-tools.pages.dev . | xargs sed -i 's|global-business-tools.pages.dev|YOUR-REAL-DOMAIN|g'`

## Push to GitHub (free, from Android)
1. Create a free GitHub account, then a new empty repository named
   `global-business-tools` (no README, to avoid conflicts).
2. Easiest from a computer: `git remote add origin https://github.com/USERNAME/global-business-tools.git && git push -u origin main`
3. From Android only: use github.com in the browser → repository → "Add file →
   Upload files" and upload the project files/folders, or use the GitHub mobile app.

## Google Search Console
1. Go to search.google.com/search-console, add a **URL-prefix property** with your
   `*.pages.dev` URL (or custom domain later).
2. Verify ownership (HTML file upload or meta tag — both work on Cloudflare Pages).
3. Sitemaps → submit `sitemap.xml`.
4. URL Inspection → request indexing for the homepage and main calculators.
5. Indexing is decided by Google; submission does not guarantee ranking.

## Monetization readiness
- Labeled ad placeholder slots (no real ads yet) — apply for Google AdSense only
  after the site is live, indexed and has original content per Google policy.
- Affiliate + advertising disclosure already in Privacy Policy / Terms.
- Digital products are "coming soon" with starter CSV templates in `products/`;
  no payment system is connected and nothing is for sale yet.

## License / notes
Original content. Calculator results are planning estimates, not financial advice.

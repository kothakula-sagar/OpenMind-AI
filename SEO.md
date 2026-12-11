# SEO and launch verification

## Implemented in source
- Unique title, description, H1 and semantic H2/H3 hierarchy.
- Canonical, robots meta, Open Graph and social-card metadata.
- Static server-deliverable feature cards (9) and FAQs (10).
- Organization, WebSite, WebPage and SoftwareSourceCode JSON-LD; no unsupported claims about a deployed application.
- XML sitemap lists only the actual homepage. Add canonical URLs as dedicated pages are published.
- Answer-oriented content explaining voice-to-voice AI, RAG, planned language support, self-hosting and CRM.
- Existing lightweight CSS, system fonts, inline vector icons and no third-party JS; reduced-motion support.

## Deployment
1. In repository Settings → Pages choose Deploy from a branch, main, / (root), and save.
2. Confirm https://kothakula-sagar.github.io/OpenMind-AI/ returns HTTP 200 and the canonical is correct.
3. Confirm https://kothakula-sagar.github.io/OpenMind-AI/sitemap.xml loads and all URLs return 200.
4. Check host-root https://kothakula-sagar.github.io/robots.txt. The robots.txt in this repo is a template; search crawlers do not treat a subdirectory robots.txt as authoritative. Do not overwrite a shared host-root robots file without reviewing its other projects. Submit the project sitemap directly in Search Console. On a dedicated custom domain, move the template to the root and replace all canonical and sitemap URLs.

## Search Console (owner sign-in required)
1. Open https://search.google.com/search-console and add a URL-prefix property for https://kothakula-sagar.github.io/OpenMind-AI/.
2. Choose HTML tag verification. Copy the actual verification meta tag and insert it inside the index.html head, or use the exact HTML verification file Google provides. Do not use a placeholder code.
3. Verify ownership after deployment.
4. Under Sitemaps, submit sitemap.xml.
5. Use URL Inspection for the canonical homepage, test the live URL, and request indexing.
6. Review indexing, impressions, clicks, search terms and Core Web Vitals reports.

## Core Web Vitals
Run https://pagespeed.web.dev/ for the live canonical URL, both mobile and desktop. Measure Lighthouse diagnostics and distinguish lab results from real-user field data. For field data at the 75th percentile, good targets are LCP <= 2.5 seconds, INP <= 200 ms and CLS <= 0.1. New sites may not have sufficient field data. Do not report an unmeasured performance score.
Run mobile and desktop visual checks, test keyboard navigation and inspect the page with JS disabled. Check metadata and social image rendering on deployed URLs. Validate JSON-LD at https://validator.schema.org/; rich results depend on supported types and eligibility.

## Ongoing content / GEO / AEO
Publish original demos, documented architecture decisions, benchmarks and verified use cases as the product matures. Keep planned and live features clearly distinguished. Add individual service pages only when enough unique useful content exists. Do not use keyword stuffing, invented testimonials or fake ratings. FAQ answers are useful to visitors but do not guarantee special search results. Google AI search uses the same foundational SEO principles; no special AI-only file is required.

## Branding
OpenMind AI name, trademark, domain and product availability are not yet independently cleared. If a custom domain is selected, update canonical, schema URLs, social URLs, sitemap and the verification property together.

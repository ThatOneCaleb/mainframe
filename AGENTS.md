# Mainframe — Agent Workflow

Use these prompts to trigger each agent in order. Paste the relevant block into a Claude chat.

---

## STEP 1 — Business Researcher
> Find me 10 local businesses with bad/outdated websites that would be good candidates for a Mainframe redesign. For each: business name, URL, industry, estimated size, and a 1-sentence reason their site is weak.
> Then run /site-grader on each and rank them 1–10 by redesign opportunity.

## STEP 2 — Head of Sales
> Here are 10 graded leads [paste Business Researcher output].
> Filter by: real business (not freelancers), has online presence, site is genuinely bad. Pick the #1 opportunity and give me your reasoning. Send the winner to the CEO.

## STEP 3 — CEO → Brief
> We're building a new website for [CLIENT NAME]. They're a [INDUSTRY] business at [URL].
> Assign this to Creative Director + CTO. Run /design-director to find 3 reference sites from Awwwards/Godly in the $50K–$100K range that match this client's vibe.

## STEP 4 — Brand Reviewer
> Scrape [CLIENT URL], their Facebook, Google Business, and Instagram for:
> - Logo (download or link)
> - Photos (real business images)
> - Brand colors
> - Contact info / address
> - Tagline / copy
> Save as a brand asset package for the UI/UX Designer.

## STEP 5 — Creative Director → Design Brief
> Using the brand assets and reference sites, create a design brief:
> - Color palette (hex values)
> - Typography pairing
> - Layout direction
> - Animation style
> - Section list
> Run /frontend-design to code the initial design.

## STEP 6 — UI/UX Designer
> Take the CD's brief + brand assets.
> Run /frontend-design and code the full homepage: hero, about, services, portfolio, CTA, footer.
> Use real company images. No placeholders unless assets are missing.
> Serve on localhost and screenshot after every section.

## STEP 7 — CD Review Loop
> Review [paste UI/UX output].
> Check: brand accuracy, visual hierarchy, spacing, typography, color usage, overall vibe vs. references.
> APPROVE or DECLINE with specific revision notes. Keep looping until APPROVED.

## STEP 8 — Animation Lead (after CD approval)
> The design is approved. Now run /animation-maker and browse 21st.dev for animations that match:
> [paste design brief + style direction]
> Pick 5–8 animations, one per section. For each: exact section it goes in, component name, full integration prompt (TSX/JS + deps).

## STEP 9 — Frontend Engineer
> Build the full site from:
> 1. [UI/UX Designer's approved code]
> 2. [Animation Lead's picks + placement instructions]
> 3. [CTO's tech stack choice]
> Run /3d-builder for the hero. Integrate all animations. Run /framer-motion for micro-interactions.
> Pre-flight: mobile responsive, all links work, images load, console has no errors.

## STEP 10 — SEO Specialist
> Run /seo-geo-aeo on the built site.
> Add: meta tags, Open Graph, structured data (LocalBusiness schema), sitemap, canonical URLs.
> Run Lighthouse. Target 90+ on Performance, Accessibility, SEO.

## STEP 11 — QA Tester
> Run /website-testing on the final build.
> Test: 4 viewports (375px, 768px, 1024px, 1440px), all navigation, all interactions, accessibility, performance.
> PASS = zero HIGH + zero MEDIUM issues. Report exact fixes to Frontend Engineer. Retest after.

## STEP 12 — CTO Final Approval
> QA passed. Review final technical state:
> - No console errors
> - Performance budget met
> - Code is clean and deployable
> APPROVE → report to CEO.

## STEP 13 — CEO → Outreach
> Site is approved and live. Tell Outreach Specialist to pitch [CLIENT NAME].

## STEP 14 — Outreach Specialist
> Run /email-composer. Write a pitch email to [CLIENT NAME]:
> - Point out 3 specific problems with their current site
> - Show what we built for them (link/screenshots)
> - Include economic value framing (more leads, better credibility)
> - Professional, not salesy. Subject line that gets opened.
> Schedule a follow-up if no response in 5 days.

---

## Template Extractor
To feed a reference site into any step above:
```
node extract-template.mjs https://example.com label
```
Then paste `template-reference/label/SUMMARY.md` + `animation-code.js` into the relevant agent's prompt.

# Site QA

Automated checks for this site. To copy them to another client site, copy `qa/`,
`.github/workflows/site-qa.yml` and `renovate.json`, then edit `qa/site.config.mjs`.

| When | What runs |
| --- | --- |
| A Vercel preview is ready | Site works, and Looks the same as live |
| The live site has deployed | Site works, on the live domain |
| Every Monday | Site works, on the live domain |

- **Site works**: every page loads without errors, broken images or sideways
  scrolling, menus lead to the right place, and each contact form is present and
  wired correctly. Desktop Chrome and iPhone Safari. On iPhone, embedded forms are
  also checked for the solid box Safari paints when phone and site themes differ.
- **Looks the same as live**: screenshots the live site, then the preview, and
  compares them. A failure means "look at this": an intended design change fails
  too. The report attached to the run shows before, after and difference.

Previews that Vercel protects need the repository secret
`VERCEL_AUTOMATION_BYPASS_SECRET` (Vercel: Settings, Deployment Protection,
Protection Bypass for Automation). Without it those runs fail.

No check sends a real form. Every request that would write something is stopped
in the browser.

Run by hand, from this folder:

    npm ci && npx playwright install chromium webkit
    npm run check                      # the live site
    BASE_URL=<preview> npm run check   # a preview
    npm run before                     # screenshot live
    BASE_URL=<preview> npm run after   # compare a preview with it

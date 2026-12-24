# Stage 4th Society Website

Official website for Stage 4th Society / 第四面墙拆除队.

## Local Development

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```

## Tests

```sh
npm test
```

GitHub also runs the tests on every push (`.github/workflows/tests.yml`). If one fails, a red cross appears next to the commit; open it to see which file to fix. The site is published either way. To get an email about failures, turn it on in your own GitHub notification settings, under System, then Actions.

## Deployment (Cloudflare Workers)

The site runs on Cloudflare Workers through the `@astrojs/cloudflare` adapter. Worker settings live in `wrangler.jsonc`.

- Production URL: https://stage4theatre.com
- The GitHub repository is connected to Cloudflare, so pushing to `main` deploys the site.
- Manual deploy: `npm run deploy` (builds, then runs `wrangler deploy`).
- Local preview of the Workers build: `npm run preview`.
- Environment: Node.js 22 or later (required by Wrangler).

## Content Updates

- Event content lives in `src/content/events`.
- Shared site copy and contact links live in `src/data/site.ts`.
- Event posters live in `src/assets/events/<show>/`. Upload the full-size original; every build makes the small copies that visitors download. In the event file, write the path as `posterImage: "../../assets/events/<show>/poster.png"`. A wrong path fails the build.
- Nothing needs editing when a run ends. The day after the last date in the event file, Vancouver time, the homepage drops the show, moves its poster to the past events, and brings up the next announced show. The ticket button goes too, both there and on the show's own page. The visitor's browser makes the switch, so anyone with JavaScript turned off sees the site as it was at the last deploy. Shows whose runs overlap are featured together. If a show is cancelled, set `status: cancelled` by hand.
- All other images and PDFs live in `public/assets` and are served exactly as uploaded.

There is no CMS: content is edited in these files and published through git.

The site does collect some visitor data:

- The contact page form posts to Formspree (`src/pages/[lang]/contact.astro`).
- Google Analytics (GA4) loads on every page that uses `src/layouts/BaseLayout.astro`. The cast page at `/paw/` does not, so its visits are missing from GA4.
- Cloudflare Web Analytics runs on every page, including `/paw/`. Cloudflare adds its script as it serves each page, so you will not find it in the code. To see the numbers or turn it off, open Web Analytics in the Cloudflare dashboard.

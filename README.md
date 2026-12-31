# HopTo Hop-1 · V17.5

[View the live landing page](https://hopto-hop1.vercel.app/)

Hop-1 is a hopping robot that can switch to flight. This static site includes product videos, an interactive battery demonstration, specifications and founder reservation details.

## Build and preview

Run `node build.mjs` from the repository root with Node.js 24. The build has no package dependencies. Serve `public/` over HTTP with support for byte ranges so the battery video can seek. Open `index.html` for the site or `phone.html` for the local phone preview.

All five reservation links open the external deposit page in the same tab, including in local previews. The landing page has no email or payment form. Test navigation without submitting a payment.

## Maintainer guide

- Edit the offer, checkout URL, feature descriptions and specifications in `project.json`.
- Edit the HTML template and FAQ in `build.mjs`, interactions in `element.js` and styles in `theme.css`.
- Rebuild after editing and commit the updated HTML, JavaScript and CSS in `public/` alongside their sources.
- The media folders `public/v15/`, `public/v16/` and `public/v17/` contain assets used together by the current page. Their names preserve existing media URLs. Font licenses are in `public/fonts/`.

## Deployment

The live site is deployed separately to Vercel. A GitHub push alone does not publish changes. The production upload uses the contents of `public/` except the local phone preview, plus the response headers configured in `vercel.json`.

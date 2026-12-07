# Tío Pedro — Netlify

Edit the HTML, CSS, JavaScript and WebP files in the root of this branch. The build assembles `public/`, `server/`, `tests/` and `functions/` from the mapping in `build-site.mjs`. Netlify reads the root `netlify.toml`. A ZIP uploaded through Netlify Drop only hosts static files. Build from the Git source or use a Netlify CLI deployment with a build for this version.

## Owner setup

Configure `TP_ADMIN_PASSWORD` in the hosting project's environment for Functions. The owner chooses a unique password of at least 16 characters. The HTTPS owner page is `/admin`, with username `admin`. Keep credentials out of Git and client files.

At first deployment, open the owner panel and save the four agreed prices before sending visitors to this version. Alternatively set `TP_INITIAL_RATES` in the Functions environment to a JSON object with `marble_polish`, `marble_grind`, `granite_polish`, `granite_grind` expressed in integer euro cents. A saved price revision takes precedence over that initial configuration. Subsequent changes made in the panel take effect on new requests immediately. Netlify redeploys reuse the same site-wide blob store.

The site saves inquiries, contacts, selections, consent and server-calculated totals in the private owner panel. Submitting the form does not send an email. The owner can respond directly by phone, email or WhatsApp. Set both variables and seed rates on the intended project before switching a domain.

## Checks

`npm test` runs the handler tests with an in-memory implementation of the storage contract. To exercise the Netlify SDK, routing and actual storage, run a Netlify deploy preview and verify a calculation, a submitted enquiry and owner access before promoting the release.

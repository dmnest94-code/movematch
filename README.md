# MoveMatch SF

The Netlify site publishes the repository root without a build. Keep the form name `move-request`, the `bot-field` honeypot, notification aliases `customer-name`, `phone` and `move-type`, and the route and campaign fields. Contact and analytics settings live in `js/config.js`. Keep visible fallback details and the SMS QR code synchronized with any future phone changes.

Run `node --test tests/*.test.cjs` with Node 20+. Serve the root locally to check the site. Form submission is disabled outside the production domains. The home and office flows share a two-step dialog and a preparation checklist. Office requests require an on-site address and visit date. An email-only request uses `customer_email` and leaves the phone alias empty. Notifications should use `preferred_reply` and the selected contact field. The existing print QR destinations and Netlify configuration are unchanged.

The form submits directly to Netlify and opens a confirmation only on a successful response. An accepted response does not guarantee delivery to email or SMS. Direct text/call/email links open the visitor’s own apps. Images are attached there, outside the site.

Older v4 setup notes are historical. Current analytics documentation is in ANALYTICS.md.

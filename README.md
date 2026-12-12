# MoveMatch SF

A static Bay Area move planner for Netlify. Production publishes the repository root with no build step. Earlier setup notes refer to previous releases.

## Local checks

Use Node 20+ to run `node --test tests/planner.test.cjs`. Serve the root with a local HTTP server such as `python3 -m http.server 8080` and open http://localhost:8080. Form submission stays off on localhost and on standard Netlify pull request preview URLs. The checklist works without a submission.

## Files

- `index.html` contains the home and office planner in one static Netlify form.
- `js/recommendation-engine.js` handles planner decisions, phone checks and submission encoding.
- `js/app.js` controls the dialog, review, checklist and Netlify request.
- `assets/styles.css` styles the main page and both follow-up pages.
- `js/config.js` supplies public contact details. Keep static fallback links in the HTML in sync. Notification routing is configured separately.
- `privacy.html` and `success.html` are the privacy notice and confirmation page.
- `qr/` contains the existing business card and headrest codes.

## Integration checks

Preserve the form name `move-request`, honeypot `bot-field`, and the SMS fields `customer-name`, `phone` and `move-type`. The latter contains the home size or `Office / Commercial Space`. Each request retains `source` and `campaign` from the printed links. A flexible move date is sent as `Flexible`. Office requests always need a visit date and address.

Preview both paths, change a selection and confirm that the checklist and summary update. On release, check approved test requests in Netlify Forms and verify notification delivery for both paths. A successful HTTP response alone cannot confirm notification delivery.

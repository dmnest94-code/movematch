# Optional analytics

Keep Enhanced Measurement, Google Signals, user-provided data, and ads personalization disabled. The public web stream ID is in `js/config.js`. GA loads only on the canonical origin after opt-in. Visitors can change their preference at the bottom of the page.

The current form funnel is `page_view` → `planner_open` → `planner_step_2` → `generate_lead`. The final event requires an accepted POST. Only the first open and advance per page are counted. No third step is required in this version. Contact taps (`text_click`, `phone_click`, `email_click`) do not verify any message or call. Plan interactions are `plan_open` and `plan_select`. Use event-scoped dimensions `traffic_origin` and `plan_name` for source and plan breakdowns. Never send form answers, message content, raw referrers or query strings.

The ad landing URL is https://movematchsf.com/?utm_source=chatgpt_ads&utm_medium=paid&utm_campaign=movematch. Printed business card and headrest campaigns count as QR traffic in GA, retaining their original source and campaign fields in Netlify.

# MoveMatch GA4 setup

1. In the MoveMatch-owned GA4 web stream disable **Enhanced Measurement** entirely before activation. Do not enable Google Signals, user-provided data, or ads personalization. Set an appropriate data retention period in GA4.
2. Add that web stream’s public G- measurement ID to `analyticsMeasurementId` in `js/config.js`. A blank value disables everything including the preference control.
3. Use `https://movematchsf.com/?utm_source=chatgpt_ads&utm_medium=paid&utm_campaign=movematch` as the ad landing URL.
4. In GA4 create an event-scoped custom dimension for `traffic_origin`, then compare landing `page_view` → `planner_open` → `planner_step_2` → `planner_step_3` → `generate_lead`. GA4 engagement time measures foreground activity; only visits that opted in are represented. Use the count of consented landing sessions, not ads clicks, as the funnel denominator.
5. Test with synthetic fields: no Google network before opt-in, no raw form entries/URL query/referrer in GA requests afterward, no lead on a failed POST, one lead on a confirmed POST. Turn analytics off again and check collection stops. The script only runs on the configured origin.

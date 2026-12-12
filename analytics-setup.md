# Hackney Roofing Analytics Setup

The site is wired for Google Analytics 4 with measurement ID `G-RQ53KXQW7X`.

## Activate tracking

1. Create or open the GA4 property for `hackney-construction.com`.
2. Create a Web data stream for `https://hackney-construction.com/`.
3. Confirm the Measurement ID is still `G-RQ53KXQW7X`.
4. If the property changes, replace the ID in `assets/analytics-config.js`:

```js
window.HACKNEY_ANALYTICS = {
  ga4MeasurementId: "G-RQ53KXQW7X",
  debug: false,
  trackLocalhost: false
};
```

## HC1 comparison

The 27 public pages serve the current design as the default body and the alternative inside a single inert template per URL. Keep both layouts in sync when editing shared content. Run `python3 scripts/check-seo.py . A` and `python3 scripts/check-seo.py . B` before publishing.

The existing Google tag sends separate custom events for each version. The form continues to use the existing Google Forms response destination. It opens Google's confirmation directly. Website tracking cannot identify receipt or qualification from a browser submission. Never enter customer information in an analytics URL or publish response exports here.

- `roof_enroll_a` and `roof_enroll_b` fire once per assigned browser when first visible. Use the event counts across the entire enrollment period for the denominators. Compare with total users on `roof_view_a` and `roof_view_b` to check for tracking gaps.
- `roof_start_a`, `roof_screen_a`, `roof_attempt_a`, `roof_call_a` and `roof_text_a` and their B counterparts measure interactions. Calls and texts measure taps. A pitch check prompts the visitor to confirm a property request before proceeding.
- Ordinary events include `quote_click`, `quote_form_view`, `quote_submit_attempt`, `click_to_call`, `click_to_text`, `email_click`, `outbound_click`, `gallery_view` and `scroll_depth`. The new flow retires the unreliable automatic lead count.
- Open the [A preview](https://hackney-construction.com/?hc_preview=A) or [B preview](https://hackney-construction.com/?hc_preview=B) for a page check. Preview pages exclude analytics and disable form delivery. Public URLs without the preview parameter use normal tracking. Use the [GA4 Events report](https://analytics.google.com/) to review activity.

## Measure actual work

Group received forms by the HC1 reference in Project Details. Keep one project per unique browser reference for this metric. Include Day 0 through Day 6 and confirm the property, scope, service area and callback information within 14 days of first exposure. Separate sales offers, out-of-area leads, booked estimates and unconfirmed inquiries. Log actual callbacks and bookings privately. The office makes the final classification. Do not treat every response as a lead.

Divide unique confirmed references by the matching enrollment event count. Do not geographically filter these denominators unless the forms use the same filter. Browser storage and analytics blocking, direct form visits, and use of more than one device can affect matching. The results are estimates. Check data quality and sample size before choosing a design.

New assignments stop at midnight Central time on February 6, 2027. Existing participants retain their version through February 19. On February 20 the default layout resumes for everyone. No third-party test subscription or scheduled job is involved. For an early rollback, revert the launch commit as a new Git commit and verify the previous quote flow on Pages. Preserve any later unrelated updates.

## Weekly IA/MO report checklist

Until an email connector or live GA4/Search Console API access is connected to the automation, this is the fastest manual way to pull the weekly report.

1. In GA4, set the date range to the last 7 days and compare against the previous 7 days.
2. Add a region filter for `Iowa` and `Missouri`.
3. Capture users, sessions, views, engagement rate, and conversions/key events.
4. Break down traffic by city and source / medium.
5. Review landing pages for the same Iowa/Missouri filter.
6. Review event counts for `quote_click`, `click_to_call`, `quote_form_view`, and `quote_submit_attempt`.
7. In Search Console, set the date range to the last 7 days and compare against the previous 7 days.
8. Filter pages to `hackney-construction.com` pages that serve roofing, roof replacement, radon mitigation, and service-area intent.
9. Capture clicks, impressions, CTR, average position, top queries, and top pages.
10. Send the numbers plus observations into the automation thread if live access is not yet connected.

## Export needed for automated reporting

If live access is not available, export these GA4 and Search Console tables as CSV files and place them in the project folder before the weekly automation runs.

- GA4 traffic by state / city: date, country, region, city, users, sessions, views, engagement rate.
- GA4 traffic source: date, region, city, session source / medium, users, sessions, views.
- GA4 landing pages: date, region, city, landing page, users, sessions, views, engagement rate.
- GA4 events: date, region, city, event name, event count, total users.
- Search Console pages: date, page, query, country, clicks, impressions, CTR, average position.

For the report, include only users located in Iowa or Missouri. The weekly summary should cover users, sessions, page views, top cities, traffic sources, landing pages, quote clicks, call clicks, quote form views, generated leads, week-over-week changes, what looks promising, what looks weak, and the next 3 actions to increase local roofing leads.

## Next level

- Add Search Console domain verification.
- Add call tracking if the client wants to know which visits turn into real phone calls.
- Connect GA4 to Google Ads before running paid local campaigns.
- Add UTM-tagged links from Facebook, Google Business Profile posts, and QR codes.

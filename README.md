# The Movement: registration site

Next.js app for event registration, with a sponsor marquee and an admin dashboard.

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project**, import the repository and keep the detected framework (**Next.js**).
3. Deploy. No environment variables are required. To use your own domain, set `NEXT_PUBLIC_SITE_URL` (used for share previews).

## Pages
- `/`: registration page
- `/admin`: admin dashboard (records, CSV export, event settings, sponsors, check-in)

## Editing content
Event name, date, time, venue, countdown start time, extra form fields, the confirmation email and sponsors are all managed from `/admin`. No code changes needed.

## Local development
```
npm install
npm run dev
```

# The Movement: registration site

Next.js app for event registration, with a sponsor marquee and an admin dashboard.

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project**, import the repository and keep the detected framework (**Next.js**).
3. For admin email reminders, add `BREVO_API_KEY` in **Vercel → Project → Settings → Environment Variables**. Use the Brevo API key for the same Brevo account where the sender email is verified. Never commit the key or paste it into the admin page.
4. Deploy. To use your own domain, set `NEXT_PUBLIC_SITE_URL` (used for share previews).

## Pages
- `/`: registration page
- `/admin`: admin dashboard (records, CSV export, email reminders, event settings, sponsors, check-in)

## Email reminders
In `/admin`, open **Email reminders**. An admin can:

- edit the subject and message, using `{first_name}` (filled in automatically for each person), `{name}`, `{code}`, `{event}`, `{date}`, `{time}` and `{venue}`
- add an optional image to the message
- send to all registered people, community members, guests, checked-in people, people not checked in, or chosen people
- send a test email to the signed-in admin first
- preview one person's email before sending

Each person receives a separate personal email. Duplicate email addresses are removed. The sender name and sender email come from **Event & form → Confirmation email**, and the sender email must be verified in Brevo.

## Editing content
Event name, date, time, venue, countdown start time, extra form fields, the confirmation email and sponsors are all managed from `/admin`. No code changes needed.

## Local development
```
npm install
npm run dev
npm test
```

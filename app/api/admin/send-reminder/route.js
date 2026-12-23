import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_KEY } from "@/lib/config";
import {
  audienceRecipients,
  buildReminderHtml,
  fillPlaceholders,
  isValidEmail,
} from "@/lib/reminder-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PER_REQUEST = 100;
const SEND_CONCURRENCY = 5;

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function isAllowedImageUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    const supabaseHost = new URL(SUPABASE_URL).host;
    return (
      url.protocol === "https:" &&
      url.host === supabaseHost &&
      url.pathname.startsWith("/storage/v1/object/public/sponsors/email-reminders/")
    );
  } catch {
    return false;
  }
}

async function sendOne({ apiKey, sender, person, subject, message, imageUrl, settings }) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender,
      replyTo: sender,
      to: [{ email: person.email, name: person.full_name || undefined }],
      subject: fillPlaceholders(subject, person, settings),
      htmlContent: buildReminderHtml({ message, imageUrl, person, settings }),
      tags: ["movement-event-reminder"],
    }),
  });

  if (response.ok) return null;

  let detail = `Brevo returned ${response.status}`;
  try {
    const body = await response.json();
    if (body?.message) detail = String(body.message).slice(0, 240);
  } catch {
    // Keep the status-based message.
  }
  return { email: person.email, error: detail };
}

export async function POST(request) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return json({ error: "Please log in as an admin again." }, 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "The reminder could not be read. Please try again." }, 400);
  }

  const subject = String(body?.subject || "").trim();
  const message = String(body?.message || "").trim();
  const imageUrl = body?.imageUrl ? String(body.imageUrl).trim() : null;
  const testOnly = body?.testOnly === true;
  const recipientIds = Array.isArray(body?.recipientIds)
    ? [...new Set(body.recipientIds.map(String))].slice(0, MAX_PER_REQUEST)
    : [];

  if (subject.length < 3 || subject.length > 180) {
    return json({ error: "Add a subject between 3 and 180 characters." }, 400);
  }
  if (!message || message.length > 10000) {
    return json({ error: "Add a message of up to 10,000 characters." }, 400);
  }
  if (!isAllowedImageUrl(imageUrl)) {
    return json({ error: "That image could not be used. Please upload it again." }, 400);
  }
  if (!testOnly && recipientIds.length === 0) {
    return json({ error: "Choose at least one registered person." }, 400);
  }

  // The admin's own Supabase session is used for every read, so the existing
  // row-level security and is_admin check still decide who can send.
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user) return json({ error: "Your admin session has expired. Please log in again." }, 401);

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) return json({ error: "This account is not an admin." }, 403);

  const apiKey = (process.env.BREVO_API_KEY || "")
    .trim()
    .replace(/^BREVO_API_KEY\s*=\s*/i, "")
    .replace(/^["']|["']$/g, "")
    .trim();
  if (!apiKey) {
    return json(
      {
        error:
          "Email sending is not switched on yet. Add BREVO_API_KEY in Vercel Environment Variables, then redeploy.",
        code: "brevo_not_configured",
      },
      503
    );
  }


  const { data: settings, error: settingsError } = await supabase
    .from("settings")
    .select("event_name,event_date,event_time,venue,sender_name,sender_email")
    .eq("id", 1)
    .single();
  if (settingsError || !settings) return json({ error: "Event settings could not be loaded." }, 500);

  const senderEmail = String(settings.sender_email || "").trim().toLowerCase();
  if (!isValidEmail(senderEmail)) {
    return json(
      { error: "Set a verified sender email first in Event & form, under Confirmation email." },
      400
    );
  }
  const sender = {
    email: senderEmail,
    name: String(settings.sender_name || settings.event_name || "The Movement").trim(),
  };

  let recipients;
  if (testOnly) {
    recipients = [{ full_name: "Admin", email: user.email, reg_code: "TEST" }];
  } else {
    const { data: registrations, error: regsError } = await supabase
      .from("registrations")
      .select("id,full_name,email,reg_code,member_type,checked_in")
      .in("id", recipientIds);
    if (regsError) return json({ error: "Registrations could not be loaded." }, 500);
    recipients = audienceRecipients(registrations || [], "selected", recipientIds);
  }

  if (!recipients.length) return json({ error: "No valid email addresses were found for that selection." }, 400);

  const failures = [];
  let sent = 0;
  for (let i = 0; i < recipients.length; i += SEND_CONCURRENCY) {
    const batch = recipients.slice(i, i + SEND_CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map((person) => sendOne({ apiKey, sender, person, subject, message, imageUrl, settings }))
    );
    results.forEach((result, index) => {
      if (result.status === "fulfilled" && !result.value) sent += 1;
      else if (result.status === "fulfilled") failures.push(result.value);
      else failures.push({ email: batch[index].email, error: "The email service could not be reached." });
    });
  }

  return json({ sent, failed: failures.length, failures, sentTo: testOnly ? user.email : undefined }, sent ? 200 : 502);
}

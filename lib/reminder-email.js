const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (value) => EMAIL_RE.test(String(value || "").trim());

export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Replace the placeholders admins can use in the subject and message. */
export function fillPlaceholders(text, person = {}, settings = {}) {
  const fullName = String(person.full_name || "").trim();
  const values = {
    first_name: fullName.split(/\s+/)[0] || "there",
    name: fullName || "there",
    code: person.reg_code || "",
    event: settings.event_name || "The Movement",
    date: settings.event_date || "",
    time: settings.event_time || "",
    venue: settings.venue || "",
  };
  return String(text || "").replace(/\{(first_name|name|code|event|date|time|venue)\}/g, (_, key) => values[key]);
}

/**
 * Pick the people for one audience, drop bad addresses, and remove duplicate
 * emails so nobody gets the same reminder twice.
 */
export function audienceRecipients(registrations, audience, selectedIds = []) {
  const selected = new Set((selectedIds || []).map(String));
  const matches = (r) => {
    switch (audience) {
      case "community":
        return r.member_type === "community";
      case "outsider":
        return r.member_type === "outsider";
      case "checked_in":
        return !!r.checked_in;
      case "not_checked_in":
        return !r.checked_in;
      case "selected":
        return selected.has(String(r.id));
      case "all":
      default:
        return true;
    }
  };

  const seen = new Set();
  const out = [];
  for (const r of registrations || []) {
    if (!matches(r)) continue;
    const email = String(r.email || "").trim().toLowerCase();
    if (!isValidEmail(email) || seen.has(email)) continue;
    seen.add(email);
    out.push({ ...r, email });
  }
  return out;
}

function messageToHtml(message) {
  // Escape first, then turn plain https links into clickable links.
  const linked = escapeHtml(message).replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" style="color:#078a07;font-weight:700">$1</a>'
  );
  return linked
    .split(/\n{2,}/)
    .map((block) => `<p style="margin:0 0 16px;line-height:1.65">${block.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** Build the HTML email one registrant receives. Image is optional. */
export function buildReminderHtml({ message, imageUrl, person, settings }) {
  const eventName = escapeHtml(settings?.event_name || "The Movement");
  const filled = fillPlaceholders(message, person, settings);
  const details = [
    ["Date", settings?.event_date],
    ["Time", settings?.event_time],
    ["Venue", settings?.venue],
    ["Registration ID", person?.reg_code],
  ].filter(([, value]) => value && !/^to be announced$/i.test(String(value).trim()));

  const detailsHtml = details.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;border:1px solid #e5e5e0;border-radius:12px;border-collapse:separate;overflow:hidden">
        ${details
          .map(
            ([label, value]) =>
              `<tr><td style="padding:11px 14px;background:#f7f7f4;color:#66665f;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;width:42%">${escapeHtml(label)}</td><td style="padding:11px 14px;font-weight:700">${escapeHtml(value)}</td></tr>`
          )
          .join("")}
      </table>`
    : "";

  const imageHtml = imageUrl
    ? `<img src="${escapeHtml(imageUrl)}" alt="" width="640" style="display:block;width:100%;max-width:640px;height:auto;border:0">`
    : "";

  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:#f2f2ef;font-family:Arial,Helvetica,sans-serif;color:#171713">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2ef;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:16px;overflow:hidden">
        <tr><td style="background:#050505;color:#ffffff;padding:22px 28px">
          <div style="font-size:12px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#00c900">Event reminder</div>
          <div style="font-size:26px;font-weight:800;line-height:1.2;margin-top:6px">${eventName}</div>
        </td></tr>
        ${imageHtml ? `<tr><td>${imageHtml}</td></tr>` : ""}
        <tr><td style="padding:28px;font-size:16px">
          ${messageToHtml(filled)}
          ${detailsHtml}
          <p style="margin:24px 0 0;color:#77776f;font-size:13px;line-height:1.55">You are receiving this because you registered for ${eventName}.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

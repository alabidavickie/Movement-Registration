"use client";
import { useEffect, useState } from "react";
import { scrambleText } from "@/lib/fx";

function calendarLink(settings) {
  if (!settings.event_starts_at) return null;
  const start = new Date(settings.event_starts_at);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: settings.event_name,
    dates: `${f(start)}/${f(end)}`,
    details: `${settings.tagline}\n\n${typeof window !== "undefined" ? window.location.origin : ""}`,
    location: settings.venue || "",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

export default function Ticket({ result, settings }) {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => scrambleText(result.code, setCode, 1300), [result.code]);

  const first = (result.name || "").split(" ")[0];
  const url = typeof window !== "undefined" ? window.location.origin : "";
  const msg = `I just registered for ${settings.event_name}! Join me: ${url}`;
  const cal = calendarLink(settings);

  return (
    <div className="ticket" aria-live="polite">
      <div className="badge-tick"><svg viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
      <h2>You're in{first ? `, ${first}` : ""}!</h2>
      <p className="muted" style={{ margin: 0 }}>
        {settings.email_enabled ? "A confirmation is on its way to your inbox. If you can't find it, check spam." : "Take a screenshot of your pass."}
      </p>

      <div className="pass" role="group" aria-label={`Registration pass ${result.code}`}>
        <div className="pass-top">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img src="/assets/logo.png" alt="" />
            <span className="ev">{settings.event_name}</span>
          </div>
          <span className="type">{result.member_type === "community" ? "Community" : "Guest"}</span>
        </div>
        <div className="pass-name">{result.name}</div>
        <div className="pass-bottom">
          <div>
            <small>Registration ID</small>
            <div className="pass-code" aria-label={result.code}>{code || result.code}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <small>Date</small>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{settings.event_date}</div>
          </div>
        </div>
      </div>

      <p style={{ fontSize: 14, margin: "4px 0 8px", fontWeight: 700 }}>Invite a friend</p>
      <div className="share">
        <a className="btn small" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(msg)}`}>WhatsApp</a>
        <a className="btn ghost small" target="_blank" rel="noopener" href={`https://x.com/intent/post?text=${encodeURIComponent(msg)}`}>Post on X</a>
        <button className="btn ghost small" type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} }}>
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <div className="ticket-links">
        {cal && <a target="_blank" rel="noopener" href={cal}>Add to Google Calendar</a>}
        <button type="button" onClick={() => window.location.reload()}>Register someone else</button>
      </div>
    </div>
  );
}

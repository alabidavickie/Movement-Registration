"use client";
import Countdown from "./Countdown";

export function HeroTop({ settings, count, isFull }) {
  const open = settings.registration_open && !isFull;
  const statusText = !settings.registration_open ? "Registration closed" : isFull ? "Registration full" : "Registration open";
  return (
    <section className="hero-top">
      <div className={`status-pill ${open ? "" : "closed"}`} role="status">
        <span className="live-dot" aria-hidden="true" />
        <span>{statusText}</span>
        {typeof count === "number" && count > 0 && (
          <>
            <span className="sep" aria-hidden="true" />
            <span className="count">{count.toLocaleString()} joined</span>
          </>
        )}
      </div>

      <h1 className="headline" aria-label="Join the movement">
        <span className="row" aria-hidden="true"><span className="word">Join</span></span>
        <span className="row pop" aria-hidden="true"><span className="word">The</span></span>
        <span className="row" aria-hidden="true"><span className="word">Movement</span></span>
      </h1>

      <p className="lede enter" style={{ animationDelay: ".6s" }}>{settings.tagline}</p>
    </section>
  );
}

export function HeroInfo({ settings }) {
  return (
    <section className="hero-info" aria-label="Event details">
      <dl className="details enter" style={{ animationDelay: ".75s" }}>
        <div className="detail"><dt>Date</dt><dd>{settings.event_date}</dd></div>
        <div className="detail"><dt>Time</dt><dd>{settings.event_time}</dd></div>
        <div className="detail"><dt>Venue</dt><dd>{settings.venue}</dd></div>
      </dl>

      <Countdown startsAt={settings.event_starts_at} />

      {settings.description ? <p className="about enter" style={{ animationDelay: "1.05s" }}>{settings.description}</p> : null}
    </section>
  );
}

"use client";
import Countdown from "./Countdown";
import Reveal from "./Reveal";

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

      <div className="award">
        <p className="award-name">
          <svg className="award-star" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="currentColor" />
          </svg>
          The Community Award Night 2026
        </p>
        <p className="award-theme">
          <span className="award-label">Theme</span>
          <span className="award-title" lang="la">Potencia Nostra</span>
          <span className="award-sub">The Power of Us</span>
        </p>
      </div>

      <p className="lede enter" style={{ animationDelay: ".9s" }}>{settings.tagline}</p>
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
    </section>
  );
}

/** "Heading: short line" per line; a line without a colon is a heading alone. */
function parsePoints(text) {
  return String(text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(":");
      return i > 0 ? { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() } : { title: l, text: "" };
    });
}

export function AboutEvent({ settings }) {
  const body = (settings.description || "").trim();
  const points = parsePoints(settings.about_points);
  if (!body && !points.length) return null;
  const title = (settings.about_title || "").trim() || settings.event_name;
  return (
    <Reveal as="section" className="about-event" aria-labelledby="about-title">
      <div className="about-copy">
        <p className="kicker">About the event</p>
        <h2 id="about-title">{title}</h2>
        {body ? <p className="about">{body}</p> : null}
      </div>
      {points.length ? (
        <ul className="highlights">
          {points.map((p, i) => (
            <li key={i} style={{ "--i": i }}>
              <strong>{p.title}</strong>
              {p.text ? <span>{p.text}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </Reveal>
  );
}

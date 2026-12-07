"use client";
import { useEffect, useState } from "react";

const pad = (n) => String(n).padStart(2, "0");

function Unit({ value, label, className = "" }) {
  return (
    <div className={`unit ${className}`}>
      <div className="num" aria-hidden="true"><span key={value}>{value}</span></div>
      <div className="lbl">{label}</div>
    </div>
  );
}

export default function Countdown({ startsAt }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const target = startsAt ? new Date(startsAt).getTime() : null;

  if (!target || Number.isNaN(target)) {
    return (
      <div className="countdown tba enter" style={{ animationDelay: ".95s" }}>
        <div className="countdown-label">Date to be announced</div>
        <div className="units">
          <Unit value="--" label="Days" /><Unit value="--" label="Hours" /><Unit value="--" label="Mins" /><Unit value="--" label="Secs" />
        </div>
      </div>
    );
  }

  const diff = now == null ? null : Math.max(0, target - now);
  if (diff === 0) {
    return (
      <div className="countdown enter" style={{ animationDelay: ".95s" }}>
        <div className="countdown-label">Event status</div>
        <div className="countdown-live">Happening now</div>
      </div>
    );
  }
  const s = diff == null ? 0 : Math.floor(diff / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const show = (v) => (diff == null ? "--" : pad(v));
  return (
    <div className="countdown enter" style={{ animationDelay: ".95s" }} role="timer" aria-label={diff == null ? "Countdown" : `${d} days ${h} hours ${m} minutes to go`}>
      <div className="countdown-label">Starts in</div>
      <div className="units">
        <Unit value={diff == null ? "--" : String(d).padStart(2, "0")} label="Days" />
        <Unit value={show(h)} label="Hours" />
        <Unit value={show(m)} label="Mins" />
        <Unit value={show(sec)} label="Secs" className="secs" />
      </div>
    </div>
  );
}

"use client";
import Reveal from "./Reveal";
import { PARTNER_EMAIL } from "@/lib/config";
import { safeUrl } from "@/lib/fx";
import { supabase } from "@/lib/supabase";

export default function Partners({ sponsors, eventName }) {
  const mail = `mailto:${PARTNER_EMAIL}?subject=${encodeURIComponent(`Partnering with ${eventName}`)}`;
  const base = sponsors.length
    ? sponsors.map((s) => ({ ...s, href: s.link_url ? safeUrl(s.link_url) : null }))
    : [{ id: "invite", invite: true, href: mail }];
  // Fill the strip so it's always wider than the screen, then duplicate once for a seamless loop.
  let items = base.slice();
  while (items.length < 8) items = items.concat(base);
  const dur = Math.max(30, items.length * 6);

  const track = (dup) =>
    items.map((s, i) => {
      const key = `${dup ? "b" : "a"}-${i}`;
      // Copies that only exist to fill the loop are hidden from keyboard and screen readers.
      const extra = dup || i >= base.length ? { "aria-hidden": true, tabIndex: -1 } : {};
      if (s.invite) {
        return (
          <a key={key} className="logo-card invite" href={s.href} {...extra}>
            <span>Your logo here<br /><b>Partner with us</b></span>
          </a>
        );
      }
      const img = <img src={s.image_url} alt={s.name} loading="lazy" />;
      return s.href ? (
        <a key={key} className="logo-card" href={s.href} target="_blank" rel="noopener sponsored" title={s.name}
          onClick={() => supabase().rpc("track_sponsor_click", { sponsor_id: s.id }).then(() => {}, () => {})} {...extra}>
          {img}
        </a>
      ) : (
        <div key={key} className="logo-card" title={s.name} {...extra}>{img}</div>
      );
    });

  return (
    <Reveal as="footer" className="partners">
      <div className="partners-head">
        <h3>Our partners &amp; sponsors</h3>
        <a href={mail}>Become a partner</a>
      </div>
      <div className="marquee">
        <div className="track" style={{ "--dur": `${dur}s` }}>
          {track(false)}
          {track(true)}
        </div>
      </div>
      <p className="foot">© {new Date().getFullYear()} {eventName} · <a href="/admin">Admin</a></p>
    </Reveal>
  );
}

"use client";
import { useRef } from "react";
import Reveal from "./Reveal";
import { PARTNER_EMAIL, PARTNER_X } from "@/lib/config";
import { safeUrl } from "@/lib/fx";
import { supabase } from "@/lib/supabase";

const X_URL = `https://x.com/${PARTNER_X}`;

const XLogo = (p) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

function PartnerDialog({ dialogRef, mail }) {
  const close = () => dialogRef.current?.close();
  return (
    <dialog ref={dialogRef} className="pdialog" aria-labelledby="pd-title"
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="pd-card">
        <button type="button" className="pd-close" onClick={close} aria-label="Close">×</button>
        <div className="pd-badge"><XLogo /></div>
        <p className="pd-eyebrow">Partner with us</p>
        <h2 id="pd-title">Put your brand in front of the family</h2>
        <p className="pd-text">
          Send us a DM on X and tell us a little about your project. We&apos;ll get back to you with how we can work together.
        </p>
        <ol className="pd-steps">
          <li><b>1</b><span>Open <strong>@{PARTNER_X}</strong> on X</span></li>
          <li><b>2</b><span>Tap <strong>Message</strong></span></li>
          <li><b>3</b><span>Tell us about your brand</span></li>
        </ol>
        <a className="btn pd-cta" href={X_URL} target="_blank" rel="noopener" onClick={close}>
          <XLogo width="18" height="18" /> DM @{PARTNER_X} on X
        </a>
        <a className="pd-alt" href={mail}>Prefer email? Write to us</a>
      </div>
    </dialog>
  );
}

export default function Partners({ sponsors, eventName }) {
  const dialogRef = useRef(null);
  const mail = `mailto:${PARTNER_EMAIL}?subject=${encodeURIComponent(`Partnering with ${eventName}`)}`;
  // Without JavaScript these links still go straight to our X page.
  const openDialog = (e) => {
    if (!dialogRef.current?.showModal) return;
    e.preventDefault();
    dialogRef.current.showModal();
  };

  const base = sponsors.length
    ? sponsors.map((s) => ({ ...s, href: s.link_url ? safeUrl(s.link_url) : null }))
    : [{ id: "invite", invite: true }];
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
          <a key={key} className="logo-card invite" href={X_URL} onClick={openDialog} {...extra}>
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
        <a href={X_URL} onClick={openDialog} aria-haspopup="dialog">Become a partner</a>
      </div>
      <div className="marquee">
        <div className="track" style={{ "--dur": `${dur}s` }}>
          {track(false)}
          {track(true)}
        </div>
      </div>
      <p className="foot">© {new Date().getFullYear()} {eventName}</p>
      <PartnerDialog dialogRef={dialogRef} mail={mail} />
    </Reveal>
  );
}

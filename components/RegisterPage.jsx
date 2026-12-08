"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Ambient from "./Ambient";
import { HeroTop, HeroInfo, AboutEvent } from "./Hero";
import RegisterForm from "./RegisterForm";
import Ticket from "./Ticket";
import Partners from "./Partners";
import { supabase } from "@/lib/supabase";
import { confettiBurst } from "@/lib/fx";

export default function RegisterPage({ settings, sponsors }) {
  const [count, setCount] = useState(null);
  const [result, setResult] = useState(null);
  const card = useRef(null);
  const canvas = useRef(null);

  const loadCount = useCallback(async () => {
    const { data, error } = await supabase().rpc("registration_count");
    if (!error && typeof data === "number") setCount(data);
  }, []);

  useEffect(() => {
    loadCount();
    const id = setInterval(() => { if (!document.hidden) loadCount(); }, 30000);
    return () => clearInterval(id);
  }, [loadCount]);

  // Card border glow follows the cursor
  useEffect(() => {
    const onMove = (e) => {
      const el = card.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--cx", `${e.clientX - r.left}px`);
      el.style.setProperty("--cy", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const isFull = !!settings.max_registrations && typeof count === "number" && count >= settings.max_registrations;
  const open = settings.registration_open && !isFull;

  function handleSuccess(data, rect) {
    setResult(data);
    setCount((c) => (typeof c === "number" ? c + 1 : c));
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    confettiBurst(canvas.current, x, y);
    setTimeout(() => card.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }

  return (
    <>
      <Ambient />
      <div className="page">
        <header className="topbar">
          <a className="brand" href="/"><img src="/assets/logo.png" alt="" /><span>{settings.event_name}</span></a>
          {open && !result && <a className="top-cta" href="#register">Register</a>}
        </header>

        <main>
          <div className="wrap">
            <HeroTop settings={settings} count={count} isFull={isFull} />
            <section className="card enter" id="register" ref={card} style={{ animationDelay: ".35s", scrollMarginTop: 90 }}>
              {result ? (
                <Ticket result={result} settings={settings} />
              ) : open ? (
                <RegisterForm settings={settings} onSuccess={handleSuccess} />
              ) : (
                <div className="closed-card">
                  <h2 style={{ fontFamily: "var(--display)" }}>{isFull ? "Registration is full" : "Registration is closed"}</h2>
                  <p className="muted">Thanks for your interest. Keep an eye on our pages for the next one.</p>
                </div>
              )}
            </section>
            <HeroInfo settings={settings} />
          </div>
          <AboutEvent settings={settings} />
        </main>

        <Partners sponsors={sponsors} eventName={settings.event_name} />
      </div>
      <canvas className="confetti" ref={canvas} aria-hidden="true" />
    </>
  );
}

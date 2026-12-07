"use client";
import { useEffect, useRef } from "react";

/** Fixed ambient layer: aurora glow, drifting chevron pattern (from the logo), film grain, and a cursor glow on desktop. */
export default function Ambient() {
  const glow = useRef(null);
  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce || !glow.current) return;
    let tx = innerWidth / 2, ty = innerHeight / 3, x = tx, y = ty, raf = 0;
    const el = glow.current;
    const loop = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e) => {
      tx = e.clientX; ty = e.clientY;
      el.classList.add("on");
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onLeave = () => el.classList.remove("on");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => { window.removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", onLeave); cancelAnimationFrame(raf); };
  }, []);
  return (
    <>
      <div className="ambient" aria-hidden="true">
        <div className="aurora a1" />
        <div className="aurora a2" />
        <div className="aurora a3" />
        <div className="chevrons" />
        <div className="grain" />
      </div>
      <div className="cursor-glow" ref={glow} aria-hidden="true" />
    </>
  );
}

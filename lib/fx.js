export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Green confetti burst from a point on screen. */
export function confettiBurst(canvas, ox, oy) {
  if (!canvas || prefersReducedMotion()) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const colors = ["#00e701", "#3dff3d", "#ffffff", "#00b801", "#b8ffb8"];
  const parts = Array.from({ length: 180 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const v = 7 + Math.random() * 11;
    return {
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      w: 5 + Math.random() * 6, h: 8 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
      c: colors[i % colors.length], shape: Math.random() < 0.25 ? "circle" : "rect",
    };
  });
  const start = performance.now();
  const dur = 3400;
  const frame = (now) => {
    const t = now - start;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vx *= 0.986; p.vy = p.vy * 0.986 + 0.34; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (dur - t) / 900));
      ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      if (p.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7)));
      ctx.restore();
    }
    if (t < dur) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(frame);
}

/** Decode-style text reveal. Calls onUpdate with each frame's string. */
export function scrambleText(text, onUpdate, ms = 1200) {
  if (prefersReducedMotion()) { onUpdate(text); return () => {}; }
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789#%&";
  const start = performance.now();
  let raf;
  const step = (now) => {
    const p = Math.min(1, (now - start) / ms);
    const fixed = Math.floor(p * text.length);
    onUpdate(text.slice(0, fixed) + Array.from(text.slice(fixed), (c) => (c === "-" ? "-" : chars[(Math.random() * chars.length) | 0])).join(""));
    if (p < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

export const flagEmoji = (cc) => cc.toUpperCase().replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));

export function safeUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export const SUPABASE_URL = "https://kduclyaojjgibnpqdusb.supabase.co";
export const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkdWNseWFvampnaWJucHFkdXNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1OTg5MzUsImV4cCI6MjExMjE3NDkzNX0.byUIiCcMKLk5VjFMS7vx_Xck6PB9Jr3Np_Ue_AoRiDQ";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const flag = (cc) =>
  cc.toUpperCase().replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));

export function safeUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Render the sponsor marquee into an element. */
export async function renderSponsors(el) {
  const { data } = await supabase.from("sponsors").select("id,name,image_url,link_url").eq("active", true).order("sort_order").order("created_at");
  const list = data && data.length ? data : null;
  let items;
  if (list) {
    items = list.map((s) => {
      const href = s.link_url ? safeUrl(s.link_url) : null;
      const img = `<img src="${esc(s.image_url)}" alt="${esc(s.name)}" loading="lazy">`;
      return href
        ? `<a class="banner" href="${esc(href)}" target="_blank" rel="noopener sponsored" data-id="${esc(s.id)}" title="${esc(s.name)}">${img}</a>`
        : `<div class="banner" title="${esc(s.name)}">${img}</div>`;
    });
  } else {
    items = Array.from({ length: 6 }, () => `<div class="banner placeholder"><span>Your brand <b>here</b></span></div>`);
  }
  // Repeat so the strip is always wider than the screen, then duplicate for a seamless loop.
  let base = items.slice();
  while (base.length < 8) base = base.concat(items);
  const half = base.join("");
  const track = el.querySelector(".track");
  track.innerHTML = half + half.replace(/<a /g, '<a tabindex="-1" aria-hidden="true" ').replace(/<div class="banner/g, '<div aria-hidden="true" class="banner');
  track.style.setProperty("--dur", `${Math.max(25, base.length * 5)}s`);
  track.addEventListener("click", (e) => {
    const a = e.target.closest("a.banner");
    if (a?.dataset.id) supabase.rpc("track_sponsor_click", { sponsor_id: a.dataset.id }).then(() => {});
  });
}

/**
 * Accessible searchable dropdown.
 * items: [{ value, label, flag, dial, search }]
 */
export function createCombo(root, { items, placeholder, buttonText, onChange, id }) {
  root.classList.add("combo");
  root.innerHTML = `
    <button type="button" class="combo-btn placeholder" id="${id}" aria-haspopup="listbox" aria-expanded="false">${esc(placeholder)}</button>
    <div class="combo-pop">
      <input class="input" type="text" placeholder="Search…" aria-label="Search" autocomplete="off">
      <ul class="combo-list" role="listbox"></ul>
    </div>`;
  const btn = root.querySelector(".combo-btn");
  const search = root.querySelector(".combo-pop input");
  const ul = root.querySelector(".combo-list");
  let filtered = items;
  let active = 0;
  let value = null;

  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const draw = () => {
    if (!filtered.length) {
      ul.innerHTML = `<li class="empty">No match</li>`;
      return;
    }
    ul.innerHTML = filtered
      .map(
        (it, i) =>
          `<li role="option" data-i="${i}" aria-selected="${i === active}"><span>${it.flag}</span><span>${esc(it.label)}</span>${it.dial ? `<span class="dial">+${it.dial}</span>` : ""}</li>`
      )
      .join("");
    ul.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  };
  const open = () => {
    root.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    search.value = "";
    filtered = items;
    active = Math.max(0, value ? items.findIndex((i) => i.value === value) : 0);
    draw();
    search.focus();
  };
  const close = (focus = true) => {
    root.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    if (focus) btn.focus();
  };
  const pick = (it, silent) => {
    value = it.value;
    btn.classList.remove("placeholder");
    btn.innerHTML = buttonText(it);
    if (!silent) onChange?.(it);
  };

  btn.addEventListener("click", () => (root.classList.contains("open") ? close() : open()));
  search.addEventListener("input", () => {
    const q = norm(search.value.trim().replace(/^\+/, ""));
    filtered = q ? items.filter((it) => it.search.includes(q)) : items;
    // Prefer names that start with the query
    if (q) filtered = [...filtered.filter((it) => norm(it.label).startsWith(q)), ...filtered.filter((it) => !norm(it.label).startsWith(q))];
    active = 0;
    draw();
  });
  search.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(filtered.length - 1, active + 1); draw(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(0, active - 1); draw(); }
    else if (e.key === "Enter") { e.preventDefault(); if (filtered[active]) { pick(filtered[active]); close(); } }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close(false);
  });
  ul.addEventListener("mousedown", (e) => e.preventDefault());
  ul.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-i]");
    if (li) { pick(filtered[+li.dataset.i]); close(); }
  });
  document.addEventListener("click", (e) => { if (!root.contains(e.target)) close(false); });

  return {
    get value() { return value; },
    set(v, silent = true) { const it = items.find((i) => i.value === v); if (it) pick(it, silent); },
    button: btn,
  };
}

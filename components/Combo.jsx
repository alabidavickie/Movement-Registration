"use client";
import { useEffect, useMemo, useRef, useState } from "react";

const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Accessible searchable dropdown. items: [{ value, label, flag, dial, search }] */
export default function Combo({ id, items, value, onChange, onClose, placeholder, renderValue, ariaLabel, ariaLabelledBy, showDial = false }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const btn = useRef(null);
  const search = useRef(null);
  const list = useRef(null);
  const selected = items.find((i) => i.value === value);

  const filtered = useMemo(() => {
    const term = norm(q.trim().replace(/^\+/, ""));
    if (!term) return items;
    const hits = items.filter((it) => it.search.includes(term));
    return [...hits.filter((it) => norm(it.label).startsWith(term)), ...hits.filter((it) => !norm(it.label).startsWith(term))];
  }, [q, items]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (root.current && !root.current.contains(e.target)) close(false); };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  });

  useEffect(() => {
    if (open) list.current?.querySelector(".active")?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function openIt() {
    setQ("");
    const idx = Math.max(0, items.findIndex((i) => i.value === value));
    setActive(idx);
    setOpen(true);
    setTimeout(() => search.current?.focus(), 0);
  }
  function close(focus = true) {
    setOpen(false);
    onClose?.();
    if (focus) btn.current?.focus();
  }
  function pick(it) {
    onChange(it);
    close();
  }
  function onKey(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(filtered.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (filtered[active]) pick(filtered[active]); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close(false);
  }

  return (
    <div className={`combo ${open ? "open" : ""}`} ref={root}>
      <button
        type="button" id={id} ref={btn}
        className={`combo-btn ${selected ? "" : "placeholder"}`}
        aria-haspopup="listbox" aria-expanded={open}
        aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}
        onClick={() => (open ? close() : openIt())}
      >
        <span className="combo-val">{selected ? renderValue(selected) : placeholder}</span>
      </button>
      {open && (
        <div className="combo-pop">
          <input
            ref={search} className="input" type="text" placeholder="Search…" aria-label="Search" autoComplete="off"
            value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} onKeyDown={onKey}
          />
          <ul className="combo-list" role="listbox" ref={list}>
            {filtered.length === 0 && <li className="empty">No match</li>}
            {filtered.map((it, i) => (
              <li
                key={it.value} role="option" aria-selected={i === active}
                className={i === active ? "active" : ""}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(it)}
              >
                <span>{it.flag}</span><span>{it.label}</span>
                {showDial && <span className="dial">+{it.dial}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

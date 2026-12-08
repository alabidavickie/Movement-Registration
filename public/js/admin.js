import { supabase, esc, safeUrl, flag } from "./common.js";

const $ = (s) => document.querySelector(s);
const toast = (msg, bad = false) => {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.toggle("bad", bad);
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2600);
};

/* ---------------- Auth ---------------- */
async function boot() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return showLogin();
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) {
    await supabase.auth.signOut();
    return showLogin("This account is not an admin.");
  }
  $("#loginView").hidden = true;
  $("#appView").hidden = false;
  $("#logout").hidden = false;
  $("#whoami").textContent = `Signed in as ${session.user.email}`;
  loadRegs();
  loadSettings();
  loadSponsors();
}
function showLogin(msg) {
  $("#appView").hidden = true;
  $("#logout").hidden = true;
  $("#loginView").hidden = false;
  const e = $("#loginErr");
  e.textContent = msg || "";
  e.classList.toggle("show", !!msg);
}
$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector("button");
  btn.classList.add("loading");
  const { error } = await supabase.auth.signInWithPassword({ email: $("#le").value.trim(), password: $("#lp").value });
  btn.classList.remove("loading");
  if (error) return showLogin("Wrong email or password.");
  boot();
});
$("#logout").addEventListener("click", async () => { await supabase.auth.signOut(); showLogin(); });

/* ---------------- Tabs ---------------- */
document.querySelectorAll(".tab").forEach((t) =>
  t.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((x) => x.setAttribute("aria-selected", x === t));
    document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.id !== "tab-" + t.dataset.tab));
  })
);

/* ---------------- Registrations ---------------- */
let regs = [];
let extraCols = [];
const EXTRA = { gender: "Gender", age_range: "Age", organisation: "Organisation", heard_from: "Heard from" };
const fmtDate = (d) => new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

async function loadRegs() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("registrations").select("*").order("created_at", { ascending: false }).range(from, from + 999);
    if (error) { toast("Could not load registrations", true); return; }
    all.push(...data);
    if (data.length < 1000) break;
  }
  regs = all;
  extraCols = Object.keys(EXTRA).filter((k) => regs.some((r) => r[k]));
  const countries = [...new Set(regs.map((r) => r.country))].sort();
  const sel = $("#fCountry");
  const cur = sel.value;
  sel.innerHTML = `<option value="">All countries</option>` + countries.map((c) => `<option>${esc(c)}</option>`).join("");
  sel.value = cur;
  drawStats();
  drawRegs();
}

function drawStats() {
  const today = new Date().toDateString();
  const s = [
    ["Total", regs.length],
    ["Today", regs.filter((r) => new Date(r.created_at).toDateString() === today).length],
    ["Community", regs.filter((r) => r.member_type === "community").length],
    ["Guests", regs.filter((r) => r.member_type === "outsider").length],
    ["Countries", new Set(regs.map((r) => r.country)).size],
    ["Checked in", regs.filter((r) => r.checked_in).length],
  ];
  $("#stats").innerHTML = s.map(([l, n]) => `<div class="stat"><div class="n">${n}</div><div class="l">${l}</div></div>`).join("");
}

function filtered() {
  const q = $("#q").value.trim().toLowerCase();
  const t = $("#fType").value, c = $("#fCountry").value, ch = $("#fCheck").value;
  return regs.filter((r) =>
    (!t || r.member_type === t) &&
    (!c || r.country === c) &&
    (!ch || (ch === "in" ? r.checked_in : !r.checked_in)) &&
    (!q || [r.full_name, r.email, r.phone, r.reg_code].join(" ").toLowerCase().includes(q))
  );
}

function drawRegs() {
  const list = filtered();
  $("#count").textContent = `Showing ${list.length} of ${regs.length}`;
  $("#thead").innerHTML = `<tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Country</th><th>Type</th>${extraCols.map((k) => `<th>${EXTRA[k]}</th>`).join("")}<th>Registered</th><th>Email sent</th><th>Check-in</th><th></th></tr>`;
  $("#rows").innerHTML = list.length
    ? list.map((r) => `<tr data-id="${r.id}">
        <td><strong>${esc(r.reg_code)}</strong></td>
        <td>${esc(r.full_name)}</td>
        <td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></td>
        <td><a href="tel:${esc(r.phone)}">${flag(r.phone_country)} ${esc(r.phone)}</a></td>
        <td>${esc(r.country)}</td>
        <td><span class="pill ${r.member_type}">${r.member_type === "community" ? "Community" : "Guest"}</span></td>
        ${extraCols.map((k) => `<td>${esc(r[k] ?? "")}</td>`).join("")}
        <td class="muted">${fmtDate(r.created_at)}</td>
        <td class="muted">${r.email_sent ? "Yes" : "No"}</td>
        <td><label class="switch" style="padding:0"><input type="checkbox" data-act="check" ${r.checked_in ? "checked" : ""} aria-label="Checked in"></label></td>
        <td><button class="btn danger small" data-act="del">Delete</button></td>
      </tr>`).join("")
    : `<tr><td colspan="20" class="muted" style="text-align:center;padding:40px">${regs.length ? "No registrations match your filters." : "No registrations yet. Share your link to get started."}</td></tr>`;
}

["#q", "#fType", "#fCountry", "#fCheck"].forEach((s) => $(s).addEventListener("input", drawRegs));
$("#refresh").addEventListener("click", () => loadRegs().then(() => toast("Updated")));

$("#rows").addEventListener("change", async (e) => {
  if (e.target.dataset.act !== "check") return;
  const id = e.target.closest("tr").dataset.id;
  const on = e.target.checked;
  const { error } = await supabase.from("registrations").update({ checked_in: on, checked_in_at: on ? new Date().toISOString() : null }).eq("id", id);
  if (error) { e.target.checked = !on; return toast("Could not update", true); }
  const r = regs.find((x) => x.id === id); r.checked_in = on;
  drawStats();
  toast(on ? "Checked in" : "Check-in removed");
});
$("#rows").addEventListener("click", async (e) => {
  if (e.target.dataset.act !== "del") return;
  const id = e.target.closest("tr").dataset.id;
  const r = regs.find((x) => x.id === id);
  if (!confirm(`Delete the registration for ${r.full_name}? This can't be undone.`)) return;
  const { error } = await supabase.from("registrations").delete().eq("id", id);
  if (error) return toast("Could not delete", true);
  regs = regs.filter((x) => x.id !== id);
  drawStats(); drawRegs(); toast("Deleted");
});

$("#export").addEventListener("click", () => {
  const list = filtered();
  const cols = [["reg_code", "Registration ID"], ["full_name", "Full name"], ["email", "Email"], ["phone", "Phone"], ["country", "Country"], ["member_type", "Type"],
    ...extraCols.map((k) => [k, EXTRA[k]]), ["created_at", "Registered at"], ["email_sent", "Email sent"], ["checked_in", "Checked in"]];
  const cell = (v) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s) && !/^\+\d+$/.test(s)) s = "'" + s; // guard against spreadsheet formulas
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = list.map((r) => cols.map(([k]) => {
    if (k === "member_type") return cell(r[k] === "community" ? "Community" : "Guest");
    // Excel turns +2347012345678 into 2.34701E+12; ="..." keeps it as text. Only for validated +digits values.
    if (k === "phone" && /^\+\d{6,15}$/.test(r[k] || "")) return `"=""${r[k]}"""`;
    if (k === "created_at") return cell(new Date(r[k]).toLocaleString());
    if (k === "email_sent" || k === "checked_in") return cell(r[k] ? "Yes" : "No");
    return cell(r[k]);
  }).join(","));
  const csv = "﻿" + [cols.map(([, h]) => cell(h)).join(","), ...rows].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `the-movement-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});

/* ---------------- Settings ---------------- */
const sf = $("#settingsForm");
let current = null;
async function loadSettings() {
  const { data } = await supabase.from("settings").select("*").eq("id", 1).single();
  current = data;
  for (const el of sf.elements) {
    if (!el.name) continue;
    if (el.type === "checkbox") el.checked = !!data[el.name];
    else if (el.type === "datetime-local") {
      if (data[el.name]) {
        const d = new Date(data[el.name]);
        el.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      } else el.value = "";
    } else el.value = data[el.name] ?? "";
  }
  sf.querySelectorAll("[data-opt]").forEach((el) => (el.checked = !!data.optional_fields?.[el.dataset.opt]));
}
sf.addEventListener("submit", async (e) => {
  e.preventDefault();
  const patch = {};
  for (const el of sf.elements) {
    if (!el.name) continue;
    if (el.type === "checkbox") patch[el.name] = el.checked;
    else if (el.type === "datetime-local") patch[el.name] = el.value ? new Date(el.value).toISOString() : null;
    else if (el.name === "max_registrations") patch[el.name] = el.value ? parseInt(el.value, 10) : null;
    else patch[el.name] = el.value.trim();
  }
  if (!patch.event_name) return toast("Event name is required", true);
  patch.optional_fields = {};
  sf.querySelectorAll("[data-opt]").forEach((el) => (patch.optional_fields[el.dataset.opt] = el.checked));
  patch.updated_at = new Date().toISOString();
  const { error } = await supabase.from("settings").update(patch).eq("id", 1);
  if (error) return toast("Could not save: " + error.message, true);
  toast("Saved. The registration page is updated.");
});

/* ---------------- Sponsors ---------------- */
let sponsors = [];
async function loadSponsors() {
  const { data } = await supabase.from("sponsors").select("*").order("sort_order").order("created_at");
  sponsors = data || [];
  drawSponsors();
}
function drawSponsors() {
  $("#sponsorList").innerHTML = sponsors.length
    ? sponsors.map((s, i) => `<div class="sponsor-row" data-id="${s.id}">
        <img src="${esc(s.image_url)}" alt="">
        <div>
          <strong>${esc(s.name)}</strong> ${s.active ? "" : '<span class="pill outsider">Hidden</span>'}<br>
          <span class="muted" style="font-size:13px">${s.link_url ? esc(s.link_url) : "No link (banner is not clickable)"} · ${s.clicks} click${s.clicks === 1 ? "" : "s"}</span>
        </div>
        <div class="actions">
          <button class="btn ghost small" data-act="up" ${i === 0 ? "disabled" : ""} aria-label="Move up">↑</button>
          <button class="btn ghost small" data-act="down" ${i === sponsors.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button>
          <button class="btn ghost small" data-act="link">Edit link</button>
          <button class="btn ghost small" data-act="toggle">${s.active ? "Hide" : "Show"}</button>
          <button class="btn danger small" data-act="del">Delete</button>
        </div></div>`).join("")
    : `<p class="muted">No sponsors yet. Until you add one, the footer shows "Your brand here" placeholders.</p>`;
}
$("#sponsorList").addEventListener("click", async (e) => {
  const act = e.target.dataset.act;
  if (!act) return;
  const id = e.target.closest(".sponsor-row").dataset.id;
  const i = sponsors.findIndex((s) => s.id === id);
  const s = sponsors[i];
  let error;
  if (act === "toggle") ({ error } = await supabase.from("sponsors").update({ active: !s.active }).eq("id", id));
  else if (act === "link") {
    const v = prompt("Link for this banner (leave empty for no link):", s.link_url || "");
    if (v === null) return;
    if (v.trim() && !safeUrl(v.trim())) return toast("Enter a full link starting with https://", true);
    ({ error } = await supabase.from("sponsors").update({ link_url: v.trim() || null }).eq("id", id));
  } else if (act === "del") {
    if (!confirm(`Remove ${s.name}'s banner?`)) return;
    ({ error } = await supabase.from("sponsors").delete().eq("id", id));
    const path = s.image_url.split("/sponsors/")[1];
    if (!error && path) await supabase.storage.from("sponsors").remove([decodeURIComponent(path)]);
  } else if (act === "up" || act === "down") {
    const j = act === "up" ? i - 1 : i + 1;
    [sponsors[i], sponsors[j]] = [sponsors[j], sponsors[i]];
    const res = await Promise.all(sponsors.map((x, k) => supabase.from("sponsors").update({ sort_order: k }).eq("id", x.id)));
    error = res.find((r) => r.error)?.error;
  }
  if (error) return toast("Could not update", true);
  loadSponsors();
});
$("#sponsorForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#sp_name").value.trim();
  const link = $("#sp_link").value.trim();
  const file = $("#sp_file").files[0];
  if (!name || !file) return toast("Add a name and an image", true);
  if (link && !safeUrl(link)) return toast("Enter a full link starting with https://", true);
  if (file.size > 2 * 1024 * 1024) return toast("Image must be under 2 MB", true);
  const btn = e.target.querySelector("button");
  btn.classList.add("loading"); btn.disabled = true;
  const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from("sponsors").upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) { btn.classList.remove("loading"); btn.disabled = false; return toast("Upload failed: " + up.error.message, true); }
  const { data: pub } = supabase.storage.from("sponsors").getPublicUrl(path);
  const { error } = await supabase.from("sponsors").insert({ name, link_url: link || null, image_url: pub.publicUrl, sort_order: sponsors.length });
  btn.classList.remove("loading"); btn.disabled = false;
  if (error) return toast("Could not save sponsor", true);
  e.target.reset();
  toast("Sponsor added. It's now in the footer.");
  loadSponsors();
});

/* ---------------- Account ---------------- */
$("#pwForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = $("#np").value, b = $("#np2").value;
  if (a.length < 8) return toast("Use at least 8 characters", true);
  if (a !== b) return toast("Passwords don't match", true);
  const { error } = await supabase.auth.updateUser({ password: a });
  if (error) return toast(error.message, true);
  e.target.reset();
  toast("Password updated");
});

boot();

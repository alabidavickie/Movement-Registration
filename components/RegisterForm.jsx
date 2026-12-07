"use client";
import { useMemo, useRef, useState } from "react";
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength } from "libphonenumber-js/max";
import Combo from "./Combo";
import { SUPABASE_URL, SUPABASE_KEY } from "@/lib/config";
import { flagEmoji } from "@/lib/fx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OPTIONAL = {
  gender: { label: "Gender", options: ["Male", "Female", "Prefer not to say"] },
  age_range: { label: "Age range", options: ["Under 18", "18-24", "25-34", "35-44", "45-54", "55+"] },
  heard_from: { label: "How did you hear about us?", options: ["Social media", "Friend or family", "Community member", "Event or meetup", "Other"] },
  organisation: { label: "Organisation or school", text: true },
};

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
const OkMark = () => (
  <svg className="okmark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

function phoneError(raw, cc) {
  const v = raw.trim();
  if (!v) return "Enter your phone number";
  if (!cc) return "Select your country code";
  const len = validatePhoneNumberLength(v, cc);
  if (len === "TOO_SHORT") return "This number is too short for the selected country";
  if (len === "TOO_LONG") return "This number is too long for the selected country";
  const p = parsePhoneNumberFromString(v, cc);
  if (!p || !p.isValid()) return "This isn't a valid number for the selected country";
  if (p.country !== cc) return "This number doesn't match the selected country code";
  return "";
}

export default function RegisterForm({ settings, onSuccess }) {
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    return getCountries()
      .map((cc) => {
        const label = names.of(cc);
        const dial = getCountryCallingCode(cc);
        return { value: cc, label, dial, flag: flagEmoji(cc), search: `${label} ${cc} ${dial}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase() };
      })
      .filter((c) => c.label && c.label !== c.value)
      .sort((a, b) => a.label.localeCompare(b.label));
  }, []);

  const extras = Object.keys(OPTIONAL).filter((k) => settings.optional_fields?.[k]);
  const [v, setV] = useState({ full_name: "", email: "", phone: "", phone_country: "NG", country: "", member_type: "", consent: false, website: "", gender: "", age_range: "", heard_from: "", organisation: "" });
  const [touched, setTouched] = useState({});
  const [serverErr, setServerErr] = useState({});
  const [alert, setAlert] = useState("");
  const [state, setState] = useState("idle"); // idle | loading | success
  const [shaking, setShaking] = useState({});
  const phoneEdited = useRef(false);
  const btnRef = useRef(null);

  const errors = useMemo(() => {
    const e = {};
    const name = v.full_name.trim();
    if (name.length < 2 || !/\p{L}/u.test(name)) e.full_name = "Enter your full name";
    if (!EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address";
    const pe = phoneError(v.phone, v.phone_country);
    if (pe) e.phone = pe;
    if (!v.country) e.country = "Select your country";
    if (!v.member_type) e.member_type = "Choose one option";
    for (const k of extras) {
      const f = OPTIONAL[k];
      if (f.text ? v[k].trim().length < 2 : !v[k]) e[k] = f.text ? "Enter your organisation or school" : "Select an option";
    }
    if (!v.consent) e.consent = "Please agree to continue";
    return { ...e, ...serverErr };
  }, [v, extras, serverErr]);

  const fields = ["full_name", "email", "phone", "country", "member_type", ...extras, "consent"];
  const done = fields.filter((k) => !errors[k]).length;
  const remaining = fields.length - done;
  const pct = Math.round((done / fields.length) * 100);

  const show = (k) => touched[k] && errors[k];
  const cls = (k) => `field ${show(k) ? "bad" : ""} ${!errors[k] && (touched[k] || v[k]) ? "ok" : ""} ${shaking[k] ? "shake" : ""}`;

  function shake(keys) {
    const s = {};
    keys.forEach((k) => (s[k] = true));
    setShaking(s);
    setTimeout(() => setShaking({}), 450);
  }
  function set(k, val) {
    setV((s) => ({ ...s, [k]: val }));
    if (serverErr[k]) setServerErr((s) => { const n = { ...s }; delete n[k]; return n; });
  }
  function blur(k) {
    setTouched((t) => ({ ...t, [k]: true }));
    if (errors[k] && (k !== "phone" || v.phone)) shake([k]);
    if (k === "phone") {
      const p = parsePhoneNumberFromString(v.phone, v.phone_country);
      if (p?.isValid() && p.country === v.phone_country) set("phone", p.formatNational());
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (state !== "idle") return;
    const bad = fields.filter((k) => errors[k]);
    if (bad.length) {
      // Point to the first field that needs attention instead of turning the whole form red.
      setTouched((t) => ({ ...t, [bad[0]]: true }));
      shake([bad[0]]);
      document.getElementById(`f-${bad[0]}`)?.focus();
      return;
    }
    setAlert("");
    setState("loading");
    const payload = {
      full_name: v.full_name.trim(), email: v.email.trim(), phone: v.phone.trim(), phone_country: v.phone_country,
      country: v.country, member_type: v.member_type, consent: true, website: v.website,
    };
    for (const k of extras) payload[k] = v[k].trim();
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify(payload),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setState("idle");
        if (data.fields) {
          setServerErr(data.fields);
          setTouched((t) => ({ ...t, ...Object.fromEntries(Object.keys(data.fields).map((k) => [k, true])) }));
          shake(Object.keys(data.fields));
        }
        setAlert(data.error || "Something went wrong. Please try again.");
        return;
      }
      setState("success");
      const rect = btnRef.current?.getBoundingClientRect();
      setTimeout(() => onSuccess({ ...data, member_type: v.member_type, email: payload.email }, rect), 750);
    } catch {
      setState("idle");
      setAlert("Network error. Check your connection and try again.");
    }
  }

  const btnState = state === "loading" ? "loading" : state === "success" ? "success" : remaining ? "disabled" : "ready";

  return (
    <form onSubmit={submit} noValidate>
      <div className="progress" aria-hidden="true">
        <div className={`progress-fill ${pct > 0 && pct < 100 ? "active" : ""}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="stagger">
        <div>
          <div className="card-head">
            <h2>Register</h2>
            <span className="step-count" aria-live="polite"><b>{done}</b> / {fields.length} complete</span>
          </div>
          <p className="sub">Every field is required.</p>
        </div>

        {alert && <div className="alert" role="alert">{alert}</div>}

        <div className={cls("full_name")}>
          <label htmlFor="f-full_name">Full name <span className="req">*</span></label>
          <input className="input" id="f-full_name" autoComplete="name" maxLength={120} placeholder="e.g. Ada Okafor"
            value={v.full_name} onChange={(e) => set("full_name", e.target.value)} onBlur={() => blur("full_name")} aria-invalid={!!show("full_name")} />
          {!errors.full_name && v.full_name && <OkMark />}
          {show("full_name") && <div className="err">{errors.full_name}</div>}
        </div>

        <div className={cls("email")}>
          <label htmlFor="f-email">Email address <span className="req">*</span></label>
          <input className="input" id="f-email" type="email" inputMode="email" autoComplete="email" maxLength={254} placeholder="you@example.com"
            value={v.email} onChange={(e) => set("email", e.target.value)} onBlur={() => blur("email")} aria-invalid={!!show("email")} />
          {!errors.email && v.email && <OkMark />}
          {show("email") && <div className="err">{errors.email}</div>}
        </div>

        <div className={cls("phone")}>
          <label htmlFor="f-phone">Phone number <span className="req">*</span></label>
          <div className="phone-row">
            <Combo
              id="f-dial" items={countries} value={v.phone_country} showDial ariaLabel="Country calling code"
              placeholder="Code"
              renderValue={(it) => (<><span className="flag">{it.flag}</span><span>+{it.dial}</span></>)}
              onChange={(it) => { set("phone_country", it.value); if (v.phone) setTouched((t) => ({ ...t, phone: true })); setTimeout(() => document.getElementById("f-phone")?.focus(), 0); }}
            />
            <input className="input" id="f-phone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={20} placeholder="Phone number"
              value={v.phone} onChange={(e) => { phoneEdited.current = true; set("phone", e.target.value.replace(/[^\d\s\-().+]/g, "")); }}
              onBlur={() => blur("phone")} aria-invalid={!!show("phone")} />
          </div>
          {show("phone") && <div className="err">{errors.phone}</div>}
        </div>

        <div className={cls("country")}>
          <span className="label" id="l-country">Country of residence <span className="req">*</span></span>
          <Combo
            id="f-country" items={countries} value={v.country} ariaLabelledBy="l-country f-country"
            placeholder="Select your country"
            renderValue={(it) => (<><span className="flag">{it.flag}</span><span className="combo-text">{it.label}</span></>)}
            onChange={(it) => { set("country", it.value); if (!phoneEdited.current) set("phone_country", it.value); setTouched((t) => ({ ...t, country: true })); }}
            onClose={() => setTouched((t) => ({ ...t, country: true }))}
          />
          {show("country") && <div className="err">{errors.country}</div>}
        </div>

        <div className={cls("member_type")}>
          <span className="label" id="l-mt">I am registering as <span className="req">*</span></span>
          <div className="choice" role="radiogroup" aria-labelledby="l-mt">
            {[["community", "Community member", "Already part of the movement"], ["outsider", "Guest", "New here or visiting"]].map(([val, title, sub]) => (
              <div key={val}>
                <input type="radio" name="member_type" id={val === "community" ? "f-member_type" : "f-mt-guest"} value={val}
                  checked={v.member_type === val} onChange={() => { set("member_type", val); setTouched((t) => ({ ...t, member_type: true })); }} />
                <label htmlFor={val === "community" ? "f-member_type" : "f-mt-guest"}>
                  <strong>{title}</strong><small>{sub}</small>
                  <span className="check"><Check /></span>
                </label>
              </div>
            ))}
          </div>
          {show("member_type") && <div className="err">{errors.member_type}</div>}
        </div>

        {extras.map((k) => {
          const f = OPTIONAL[k];
          return (
            <div className={cls(k)} key={k}>
              <label htmlFor={`f-${k}`}>{f.label} <span className="req">*</span></label>
              {f.text ? (
                <input className="input" id={`f-${k}`} maxLength={120} autoComplete="organization" value={v[k]} onChange={(e) => set(k, e.target.value)} onBlur={() => blur(k)} />
              ) : (
                <select className="select" id={`f-${k}`} value={v[k]} onChange={(e) => { set(k, e.target.value); setTouched((t) => ({ ...t, [k]: true })); }} onBlur={() => blur(k)}>
                  <option value="">Select…</option>
                  {f.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              )}
              {show(k) && <div className="err">{errors[k]}</div>}
            </div>
          );
        })}

        <div className="sr-only" aria-hidden="true">
          <label>Website <input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set("website", e.target.value)} /></label>
        </div>

        <div className={cls("consent")}>
          <label className="consent">
            <input type="checkbox" id="f-consent" checked={v.consent} onChange={(e) => { set("consent", e.target.checked); setTouched((t) => ({ ...t, consent: true })); }} />
            <span className="box"><Check /></span>
            <span>I agree to The Movement keeping my details for this event and contacting me about it.</span>
          </label>
          {show("consent") && <div className="err">{errors.consent}</div>}
        </div>

        <div>
          <div className="submit-wrap">
            <button ref={btnRef} type="submit" className="morph" data-state={btnState} aria-disabled={btnState === "disabled"} aria-busy={state === "loading"}>
              <span className="label">{remaining ? `Complete ${remaining} more field${remaining > 1 ? "s" : ""}` : "Register"}</span>
              <span className="spin" aria-hidden="true" />
              <svg className="tick" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </button>
          </div>
          {state === "loading" && <p className="hint-line">Saving your registration…</p>}
        </div>
      </div>
    </form>
  );
}

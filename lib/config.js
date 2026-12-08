// Public values only (the anon key is designed to be public; data is protected by row-level security).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://kduclyaojjgibnpqdusb.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkdWNseWFvampnaWJucHFkdXNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1OTg5MzUsImV4cCI6MjExMjE3NDkzNX0.byUIiCcMKLk5VjFMS7vx_Xck6PB9Jr3Np_Ue_AoRiDQ";
export const PARTNER_EMAIL = "alabidavid48@gmail.com";
export const PARTNER_X = "movement_comm";

export const DEFAULT_SETTINGS = {
  event_name: "The Movement",
  tagline: "Community members and guests are welcome. Register to save your seat.",
  event_date: "To be announced",
  event_time: "To be announced",
  venue: "To be announced",
  description: "",
  about_title: "",
  about_points: "",
  registration_open: true,
  max_registrations: null,
  optional_fields: {},
  email_enabled: true,
  event_starts_at: null,
};

/** Server-side fetch of public data (settings + active sponsors), cached for 30s. */
export async function getPublicData() {
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
  const opts = { headers, next: { revalidate: 30 } };
  try {
    const [s, sp] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/settings?id=eq.1&select=*`, opts).then((r) => (r.ok ? r.json() : [])),
      fetch(`${SUPABASE_URL}/rest/v1/sponsors?active=eq.true&select=id,name,image_url,link_url&order=sort_order.asc,created_at.asc`, opts).then((r) => (r.ok ? r.json() : [])),
    ]);
    return { settings: { ...DEFAULT_SETTINGS, ...(s[0] || {}) }, sponsors: Array.isArray(sp) ? sp : [] };
  } catch {
    return { settings: DEFAULT_SETTINGS, sponsors: [] };
  }
}

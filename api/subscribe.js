/* Vercel serverless function — newsletter sign-up -> Zeffy contact.
 *
 * The website's email boxes POST { email } here and this adds the address to
 * Zeffy (create, or no-op if the contact exists). The Zeffy API key stays
 * server-side in ZEFFY_API_KEY, the same one api/campaigns.js uses.
 *
 * EMAIL ONLY, on purpose:
 *   - Names: Zeffy matches on email, so accepting a name here would let anyone
 *     who knows a donor's address rename that donor.
 *   - Phone numbers: Zeffy's API has no field for SMS consent. Numbers must come
 *     in through Zeffy's own opt-in form, which records the ticked boxes.
 *
 * Never log the address, and never reveal whether it was already on the list.
 */
const API = "https://api.zeffy.com/api/v1/contacts";
const EMAIL = /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>".]{2,}$/;

// Best-effort brake on scripted abuse (per server instance). Zeffy allows 100
// requests a minute for the whole organization, shared with the live totals.
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 8;
}

function sameSite(req) {
  try {
    return new URL(req.headers.origin).host === (req.headers["x-forwarded-host"] || req.headers.host);
  } catch (e) { return false; }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }
  if (!sameSite(req)) return res.status(403).json({ ok: false });

  let body = null;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; } catch (e) { /* handled below */ }
  body = body || {};

  // Hidden field only bots fill in: look successful, do nothing.
  if (String(body.botcheck || "").trim()) return res.status(200).json({ ok: true });

  const email = String(body.email || "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return res.status(400).json({ ok: false, error: "invalid_email" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return res.status(429).json({ ok: false, error: "slow_down" });

  const key = process.env.ZEFFY_API_KEY;
  if (!key) return res.status(500).json({ ok: false });

  try {
    // 409 means another write reached this email first; Zeffy says to retry.
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await fetch(API, {
        method: "PUT",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email }),
      });
      if (r.ok) return res.status(200).json({ ok: true });
      if (r.status !== 409) {
        console.error("Zeffy contact write failed with status", r.status);
        break;
      }
    }
  } catch (e) {
    console.error("Zeffy contact write could not be reached");
  }
  return res.status(502).json({ ok: false });
};

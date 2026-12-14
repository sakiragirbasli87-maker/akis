// Akış bildirim servisi — Cloudflare Worker (zamanlanmış, her dakika)
//
// Ne yapar: Firestore'daki akisPush/{uid} kayıtlarını (bildirim açmış cihazlar) okur,
// aynı kullanıcının akis/{uid} verisinde saati gelmiş görevleri bulur ve FCM ile
// o cihazlara bildirim yollar. akis/{uid} belgesine ASLA yazmaz; yalnızca
// akisPush/{uid} içindeki "sent" (gönderildi) işaretlerini ve geçersiz anahtarları günceller.
//
// Gerekli gizli değişken (Cloudflare → Worker → Settings → Variables and Secrets):
//   FIREBASE_SA  = Firebase servis hesabı anahtarının JSON içeriği (Secret olarak)
// Zamanlayıcı (Settings → Triggers → Cron Triggers):  * * * * *

const WINDOW_MIN = 5; // bir görev, başlangıcından en fazla 5 dk sonrasına kadar bildirilir (gecikmeli cron'lar için)
const KEEP_DAYS = 3; // eski "gönderildi" işaretleri bu kadar gün sonra silinir

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(run(env).catch((e) => console.error("run", e && e.stack || e)));
  },
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/kontrol") return new Response(kontrol(), { headers: { "content-type": "text/plain" } });
    if (u.pathname === "/durum") {
      try { const r = await run(env, true); return json(r); } catch (e) { return json({ hata: String(e && e.message || e) }, 500); }
    }
    return new Response("Akış bildirim servisi çalışıyor.", { headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};

const json = (o, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "content-type": "application/json; charset=utf-8" } });

/* ── ana döngü ── */
export async function run(env, dry = false, now = new Date()) {
  const sa = JSON.parse(env.FIREBASE_SA);
  const project = sa.project_id;
  const token = await accessToken(sa);
  const fsBase = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
  const H = { authorization: `Bearer ${token}`, "content-type": "application/json" };

  const users = await listDocs(`${fsBase}/akisPush`, H);
  const report = { kullanici: users.length, gonderilen: 0, hatali: 0, ayrinti: [] };

  for (const doc of users) {
    const uid = doc.name.split("/").pop();
    const p = decode({ mapValue: { fields: doc.fields || {} } });
    const tokens = p.tokens || {};
    if (!Object.keys(tokens).length) continue;
    const tz = p.tz || "Europe/Istanbul";
    const sent = p.sent || {};

    const data = await getDoc(`${fsBase}/akis/${uid}`, H);
    if (!data || !data.fields || !data.fields.state) continue;
    let state; try { state = JSON.parse(data.fields.state.stringValue); } catch { continue; }

    const due = dueTasks(state.tasks || [], sent, tz, now);
    if (!due.length) { if (pruneSent(sent, tz, now)) await patch(`${fsBase}/akisPush/${uid}`, H, { sent }, ["sent"], dry); continue; }

    const dead = new Set();
    for (const x of due) {
      for (const [h, t] of Object.entries(tokens)) {
        if (dead.has(h) || !t || !t.t) continue;
        const r = dry ? { ok: true } : await sendFcm(project, H, t.t, {
          title: x.title,
          body: `Şimdi başlıyor · ${x.time}${x.dur ? " · " + dur(x.dur) : ""}`,
          id: x.id,
          tag: x.key,
          url: "./",
        });
        if (r.ok) report.gonderilen++;
        else { report.hatali++; if (r.gone) dead.add(h); console.warn("fcm", uid, h, r.status, r.err); }
      }
      sent[x.key] = Date.now();
      report.ayrinti.push({ uid: uid.slice(0, 6) + "…", gorev: x.title, saat: x.time });
    }
    pruneSent(sent, tz, now);
    const upd = { sent }, mask = ["sent"];
    if (dead.size) { for (const h of dead) delete tokens[h]; upd.tokens = tokens; mask.push("tokens"); }
    await patch(`${fsBase}/akisPush/${uid}`, H, upd, mask, dry);
  }
  return report;
}

/* ── saati gelen görevler (uygulamadaki hatırlatma mantığıyla aynı: bugünün, saatli, tamamlanmamış görevleri) ── */
export function dueTasks(tasks, sent, tz, now) {
  const { date, min } = localNow(tz, now);
  const out = [];
  for (const x of tasks) {
    if (!x || x.done || x.date !== date || !x.time) continue;
    const s = hm(x.time); if (s == null) continue;
    const late = min - s;
    if (late < 0 || late >= WINDOW_MIN) continue;
    const key = `${x.id}@${x.date}T${x.time}`;
    if (sent[key]) continue;
    out.push({ ...x, key });
  }
  return out;
}

function pruneSent(sent, tz, now) {
  const { date } = localNow(tz, now);
  const cut = addDays(date, -KEEP_DAYS);
  let changed = false;
  for (const k of Object.keys(sent)) { const d = (k.split("@")[1] || "").slice(0, 10); if (!d || d < cut) { delete sent[k]; changed = true; } }
  return changed;
}

export function localNow(tz, now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, min: (+parts.hour % 24) * 60 + +parts.minute };
}
const hm = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} sa${m % 60 ? " " + (m % 60) + " dk" : ""}` : `${m} dk`);

/* ── FCM HTTP v1 ── */
async function sendFcm(project, H, token, data) {
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${project}/messages:send`, {
    method: "POST", headers: H,
    body: JSON.stringify({ message: { token, data, webpush: { headers: { Urgency: "high", TTL: "900" } } } }),
  });
  if (res.ok) return { ok: true };
  let err = ""; try { err = JSON.stringify((await res.json()).error || {}); } catch {}
  const gone = res.status === 404 || /UNREGISTERED|registration-token-not-registered/.test(err) || (res.status === 400 && /INVALID_ARGUMENT/.test(err) && /token/i.test(err));
  return { ok: false, status: res.status, err, gone };
}

/* ── Firestore REST ── */
async function listDocs(url, H) {
  const out = []; let page = "";
  do {
    const res = await fetch(`${url}?pageSize=300${page ? "&pageToken=" + encodeURIComponent(page) : ""}`, { headers: H });
    if (!res.ok) throw new Error(`Firestore listesi ${res.status}: ${await res.text()}`);
    const j = await res.json(); out.push(...(j.documents || [])); page = j.nextPageToken || "";
  } while (page);
  return out;
}
async function getDoc(url, H) {
  const res = await fetch(url, { headers: H });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore okuma ${res.status}`);
  return res.json();
}
async function patch(url, H, obj, mask, dry) {
  if (dry) return;
  const qs = mask.map((f) => "updateMask.fieldPaths=" + encodeURIComponent(f)).join("&");
  const fields = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, encode(v)]));
  const res = await fetch(`${url}?${qs}`, { method: "PATCH", headers: H, body: JSON.stringify({ fields }) });
  if (!res.ok) throw new Error(`Firestore yazma ${res.status}: ${await res.text()}`);
}
export function decode(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decode);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, decode(x)]));
  return null;
}
export function encode(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encode(x)])) } };
}

/* ── Google servis hesabı → erişim anahtarı (RS256 JWT) ── */
let cached = null;
async function accessToken(sa) {
  if (cached && cached.exp > Date.now() + 60000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const head = enc({ alg: "RS256", typ: "JWT" });
  const body = enc({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 });
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${head}.${body}`));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${head}.${body}.${b64u(sig)}`,
  });
  if (!res.ok) throw new Error(`Google erişim anahtarı alınamadı ${res.status}: ${await res.text()}`);
  const j = await res.json();
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return cached.token;
}

/* ── kurulum kontrolü: kodun eksiksiz yapıştırıldığını doğrulamak için ── */
export function kontrol() {
  const t = [run, dueTasks, pruneSent, localNow, sendFcm, listDocs, getDoc, patch, decode, encode, accessToken].map((f) => f.toString()).join("|");
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return "akis-" + h.toString(36) + "-" + t.length;
}

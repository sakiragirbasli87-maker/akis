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
    // Cloudflare dakikanın herhangi bir saniyesinde başlatabilir (ör. hep :51). Dakika başına kadar bekle ki
    // 14:08 görevi 14:08:51'de değil 14:08:00'da gitsin. Bekleme CPU süresinden sayılmaz.
    const ms = beklemeMs(Date.now());
    if (ms) await new Promise((r) => setTimeout(r, ms));
    try { await run(env); } catch (e) { console.error("run", e && e.stack || e); }
  },
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.startsWith("/kod/")) return kodRoute(req, env, u);
    if (u.pathname === "/kontrol") return new Response(kontrol(), { headers: { "content-type": "text/plain" } });
    if (u.pathname === "/durum") {
      // yalnızca yönetici anahtarıyla: DURUM_KEY tanımlı değilse uç nokta tamamen kapalıdır
      if (!env.DURUM_KEY || !(await safeEq(u.searchParams.get("anahtar") || "", env.DURUM_KEY))) return new Response("Bulunamadı.", { status: 404 });
      try { const r = await run(env, true); return json(r); } catch (e) { return json({ hata: String(e && e.message || e) }, 500); }
    }
    if (u.pathname === "/duyuru") return duyuruRoute(req, env, u);
    return new Response("Akış bildirim servisi çalışıyor.", { headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};

async function safeEq(a, b) { const [x, y] = await Promise.all([sha("k:" + a), sha("k:" + b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }
const json = (o, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "content-type": "application/json; charset=utf-8" } });

// sonraki dakika başına kalan süre; dakikanın ilk 3 saniyesindeysek beklemeden çalış (+150 ms: saat farkı payı)
export const beklemeMs = (t) => { const g = t % 60000; return g < 3000 ? 0 : 60000 - g + 150; };

/* ── ana döngü ── */
export async function run(env, dry = false, now = new Date()) {
  const sa = JSON.parse(env.FIREBASE_SA);
  const project = sa.project_id;
  const token = await accessToken(sa);
  const fsBase = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
  const H = { authorization: `Bearer ${token}`, "content-type": "application/json" };

  const users = await listDocs(`${fsBase}/akisPush`, H);
  const report = { kullanici: users.length, gonderilen: 0, hatali: 0, ayrinti: [] };

  // hepsi aynı anda: listenin sonundaki kullanıcı öncekileri beklemesin; birindeki hata ötekileri engellemesin
  await Promise.all(users.map(async (doc) => {
    const uid = doc.name.split("/").pop();
    try { await runUser(doc, uid); } catch (e) { report.hatali++; console.error("kullanici", uid, e && e.message || e); }
  }));
  return report;

  async function runUser(doc, uid) {
    const p = decode({ mapValue: { fields: doc.fields || {} } });
    const tokens = p.tokens || {};
    if (!Object.keys(tokens).length) return;
    const tz = p.tz || "Europe/Istanbul";
    const sent = p.sent || {};

    const data = await getDoc(`${fsBase}/akis/${uid}`, H);
    if (!data || !data.fields || !data.fields.state) return;
    let state; try { state = JSON.parse(data.fields.state.stringValue); } catch { return; }

    const due = dueTasks(state.tasks || [], sent, tz, now);
    if (!due.length) { if (pruneSent(sent, tz, now)) await patch(`${fsBase}/akisPush/${uid}`, H, { sent }, ["sent"], dry); return; }

    const dead = new Set(); let son = null;
    for (const x of due) {
      let ok = 0, err = "", gecici = false;
      for (const [h, t] of Object.entries(tokens)) {
        if (dead.has(h) || !t || !t.t) continue;
        const r = dry ? { ok: true } : await sendFcm(project, H, t.t, {
          title: x.title,
          body: `Şimdi başlıyor · ${x.time}${x.dur ? " · " + dur(x.dur) : ""}`,
          id: x.id,
          tag: x.key,
          url: "./",
        });
        if (r.ok) { ok++; report.gonderilen++; }
        else { report.hatali++; err = String(r.status); if (r.status === 429 || r.status >= 500) gecici = true; if (r.gone) dead.add(h); console.warn("fcm", uid, h, r.status, r.err); }
      }
      son = { at: Date.now(), ok: ok > 0, err };
      if (ok || !gecici) sent[x.key] = son.at; // geçici FCM hatasında işaretleme: sonraki dakika yeniden denenir
      report.ayrinti.push({ saat: x.time });
    }
    pruneSent(sent, tz, now);
    const upd = { sent, son }, mask = ["sent", "son"];
    if (dead.size) { for (const h of dead) delete tokens[h]; upd.tokens = tokens; mask.push("tokens"); }
    await patch(`${fsBase}/akisPush/${uid}`, H, upd, mask, dry);
  }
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
  const body = enc({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/identitytoolkit", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 });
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
  const t = [run, dueTasks, pruneSent, localNow, sendFcm, listDocs, getDoc, patch, decode, encode, accessToken, kodRoute, sendCode, verifyCode, sendMail, patchDoc, emailTaken, ctxOf, ipLimit, safeEq].map((f) => f.toString()).join("|");
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return "akis-" + h.toString(36) + "-" + t.length;
}

/* ── e-posta doğrulama kodu ile üyelik ──
   POST /kod/gonder  {email, password}        → 6 haneli kodu e-postaya gönderir (Brevo)
   POST /kod/dogrula {email, password, code}  → kod doğruysa Firebase hesabını doğrulanmış olarak oluşturur
   Kodlar Firestore'da akisCodes/{e-posta özeti} belgesinde yalnızca özet (hash) olarak durur; istemciler bu koleksiyona erişemez.
   Gerekli ayarlar: BREVO_KEY (Secret), MAIL_FROM (Brevo'da doğrulanmış gönderici adresi). */
const CODE_TTL = 10 * 60 * 1000, CODE_GAP = 60 * 1000, CODE_HOURLY = 5, CODE_TRIES = 5, DAILY_CAP = 250;
const IP_HOURLY = 6, IP_DAILY = 20, IP_VERIFY_HOURLY = 30; // aynı ağdan (IP) en fazla bu kadar istek
const ORIGINS = ["https://sakiragirbasli87-maker.github.io", "http://localhost:8080", "http://127.0.0.1:8080"];

async function kodRoute(req, env, u) {
  const origin = req.headers.get("origin") || "";
  const cors = { "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0], "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "content-type": "application/json; charset=utf-8" } });
  if (req.method !== "POST") return out({ ok: false, hata: "Geçersiz istek." }, 405);
  // yalnızca Akış'ın kendi sayfalarından gelen istekler (tarayıcı dışı betikleri de zorlaştırır)
  if (!ORIGINS.includes(origin)) return out({ ok: false, hata: "Bu istek kabul edilmedi." }, 403);
  const ip = req.headers.get("cf-connecting-ip") || "yok";
  let b; try { b = await req.json(); } catch { return out({ ok: false, hata: "Geçersiz istek." }, 400); }
  try {
    if (u.pathname === "/kod/gonder") return out(await sendCode(env, b, Date.now(), ip));
    if (u.pathname === "/kod/dogrula") return out(await verifyCode(env, b, Date.now(), ip));
    return out({ ok: false, hata: "Bulunamadı." }, 404);
  } catch (e) {
    if (e && e.kullanici) return out({ ok: false, hata: e.message, kod: e.kod || "hata" }, 400);
    console.error("kod", e && e.stack || e);
    return out({ ok: false, hata: "Sunucuda bir sorun oluştu, biraz sonra tekrar dene." }, 500);
  }
}
const userErr = (message, kod) => Object.assign(new Error(message), { kullanici: true, kod });
const normEmail = (e) => String(e || "").trim().toLowerCase();
const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;
async function sha(t) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function sixDigits() { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(a[0] % 1000000).padStart(6, "0"); }

async function ctxOf(env) {
  const sa = JSON.parse(env.FIREBASE_SA);
  const token = await accessToken(sa);
  return { project: sa.project_id, H: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    fsBase: `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents` };
}
async function emailTaken(c, email) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${c.project}/accounts:lookup`, { method: "POST", headers: c.H, body: JSON.stringify({ email: [email] }) });
  if (!r.ok) throw new Error(`hesap sorgusu ${r.status}: ${await r.text()}`);
  const j = await r.json(); return !!(j.users && j.users.length);
}

/* IP başına sayaç: akisCodes/ip_{özet} — IP'nin kendisi saklanmaz, yalnızca özeti */
async function ipLimit(c, ip, now, kind, perHour, perDay) {
  const url = `${c.fsBase}/akisCodes/ip_${(await sha("ip:" + ip)).slice(0, 40)}`;
  const d = await getDoc(url, c.H);
  const p = d && d.fields ? decode({ mapValue: { fields: d.fields } }) : {};
  const k = p[kind] || {};
  const hour = k.hs && now - k.hs < 3600000 ? k : { ...k, hs: now, h: 0 };
  const day = new Date(now).toISOString().slice(0, 10);
  const dn = hour.g === day ? hour.d || 0 : 0;
  if (hour.h >= perHour) throw userErr("Bu ağdan çok fazla istek geldi. Bir saat sonra tekrar dene.", "ip");
  if (perDay && dn >= perDay) throw userErr("Bu ağdan bugün çok fazla kod istendi. Yarın tekrar dene ya da Google ile giriş yap.", "ip");
  await patchDoc(url, c.H, { [kind]: { hs: hour.hs, h: hour.h + 1, g: day, d: dn + 1 } }, [kind]);
}

export async function sendCode(env, b, now = Date.now(), ip = "yok") {
  const email = normEmail(b.email), pw = String(b.password || "");
  if (!validEmail(email)) throw userErr("Geçerli bir e-posta adresi yaz.", "email");
  if (pw.length < 6) throw userErr("Şifre en az 6 karakter olmalı.", "sifre");
  if (!env.BREVO_KEY || !env.MAIL_FROM) throw userErr("E-posta servisi henüz kurulmadı. Şimdilik Google ile giriş yapabilirsin.", "kurulum");
  const c = await ctxOf(env);
  await ipLimit(c, ip, now, "gonder", IP_HOURLY, IP_DAILY);
  if (await emailTaken(c, email)) throw userErr("Bu e-posta adresiyle zaten bir hesap var. Giriş yapmayı dene.", "var");
  const id = await sha("akis:" + email);
  const url = `${c.fsBase}/akisCodes/${id}`;
  const prev = await getDoc(url, c.H);
  const p = prev && prev.fields ? decode({ mapValue: { fields: prev.fields } }) : {};
  if (p.sentAt && now - p.sentAt < CODE_GAP) throw userErr(`Yeni kod için ${Math.ceil((CODE_GAP - (now - p.sentAt)) / 1000)} saniye bekle.`, "bekle");
  const hour = (p.hour && now - p.hour.start < 3600000) ? p.hour : { start: now, n: 0 };
  if (hour.n >= CODE_HOURLY) throw userErr("Bu adrese çok fazla kod istendi. Bir saat sonra tekrar dene.", "limit");
  // günlük genel sınır (kötüye kullanıma karşı)
  const day = new Date(now).toISOString().slice(0, 10);
  const capUrl = `${c.fsBase}/akisCodes/_gunluk`;
  const capDoc = await getDoc(capUrl, c.H);
  const cap = capDoc && capDoc.fields ? decode({ mapValue: { fields: capDoc.fields } }) : {};
  const used = cap.gun === day ? cap.n || 0 : 0;
  if (used >= DAILY_CAP) throw userErr("Bugünkü kod gönderim sınırına ulaşıldı. Yarın tekrar dene ya da Google ile giriş yap.", "gunluk");
  const code = sixDigits();
  await sendMail(env, email, code);
  await patchDoc(capUrl, c.H, { gun: day, n: used + 1 });
  await patchDoc(url, c.H, { hash: await sha(id + ":" + code), exp: now + CODE_TTL, tries: 0, sentAt: now, hour: { start: hour.start, n: hour.n + 1 } });
  return { ok: true, sure: CODE_TTL / 60000 };
}

export async function verifyCode(env, b, now = Date.now(), ip = "yok") {
  const email = normEmail(b.email), pw = String(b.password || ""), code = String(b.code || "").replace(/\D/g, "");
  if (!validEmail(email) || pw.length < 6) throw userErr("E-posta ya da şifre eksik.", "eksik");
  if (code.length !== 6) throw userErr("Kod 6 haneli olmalı.", "kod");
  const c = await ctxOf(env);
  await ipLimit(c, ip, now, "dogrula", IP_VERIFY_HOURLY, 0);
  const id = await sha("akis:" + email);
  const url = `${c.fsBase}/akisCodes/${id}`;
  const doc = await getDoc(url, c.H);
  const p = doc && doc.fields ? decode({ mapValue: { fields: doc.fields } }) : null;
  if (!p || !p.hash) throw userErr("Bu adres için geçerli bir kod yok. Yeni kod iste.", "yok");
  if (now > p.exp) throw userErr("Kodun süresi doldu. Yeni kod iste.", "sure");
  if ((p.tries || 0) >= CODE_TRIES) throw userErr("Çok fazla yanlış deneme yapıldı. Yeni kod iste.", "deneme");
  if (await sha(id + ":" + code) !== p.hash) {
    await patchDoc(url, c.H, { tries: (p.tries || 0) + 1 }, ["tries"]);
    const left = CODE_TRIES - (p.tries || 0) - 1;
    throw userErr(left > 0 ? `Kod yanlış. ${left} deneme hakkın kaldı.` : "Kod yanlış. Deneme hakkın bitti, yeni kod iste.", "yanlis");
  }
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${c.project}/accounts`, { method: "POST", headers: c.H, body: JSON.stringify({ email, password: pw, emailVerified: true }) });
  if (!r.ok) {
    const t = await r.text();
    if (/EMAIL_EXISTS/.test(t)) throw userErr("Bu e-posta adresiyle zaten bir hesap var. Giriş yapmayı dene.", "var");
    if (/WEAK_PASSWORD/.test(t)) throw userErr("Şifre çok zayıf; en az 6 karakter kullan.", "sifre");
    throw new Error(`hesap oluşturma ${r.status}: ${t}`);
  }
  await fetch(url, { method: "DELETE", headers: c.H });
  return { ok: true };
}

async function sendMail(env, email, code) {
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:420px;margin:0 auto;padding:28px 24px;color:#1d1d1f">
<div style="font-size:20px;font-weight:700;margin-bottom:6px">Akış</div>
<p style="font-size:15px;line-height:1.5;margin:0 0 18px">Üyeliğini tamamlamak için bu kodu uygulamaya yaz:</p>
<div style="font-size:34px;font-weight:700;letter-spacing:10px;background:#f2f2f7;border-radius:12px;padding:16px 0;text-align:center">${code}</div>
<p style="font-size:13px;color:#6e6e73;line-height:1.5;margin:18px 0 0">Kod 10 dakika geçerli. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; kod girilmeden hesap açılmaz.</p></div>`;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Akış", email: env.MAIL_FROM }, to: [{ email }], subject: `Akış doğrulama kodun: ${code}`, htmlContent: html, textContent: `Akış doğrulama kodun: ${code}\nKod 10 dakika geçerli. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.` }),
  });
  if (!r.ok) { const t = await r.text(); console.error("brevo", r.status, t); throw userErr("Kod e-postası gönderilemedi. Biraz sonra tekrar dene.", "posta"); }
}
async function patchDoc(url, H, obj, mask) {
  const m = mask || Object.keys(obj);
  const qs = m.map((f) => "updateMask.fieldPaths=" + encodeURIComponent(f)).join("&");
  const fields = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, encode(v)]));
  const res = await fetch(`${url}?${qs}`, { method: "PATCH", headers: H, body: JSON.stringify({ fields }) });
  if (!res.ok) throw new Error(`Firestore yazma ${res.status}: ${await res.text()}`);
}

/* ── duyuru: bildirimi açmış bütün cihazlara tek seferlik mesaj ──
   GET  /duyuru?anahtar=<DURUM_KEY>  → önizleme ve "Gönder" düğmesi (hiçbir şey göndermez)
   POST /duyuru (form: anahtar, id, title, body) → gönderir. Aynı id ikinci kez gönderilmez. */
const DUYURU_TITLE = "Akış yenilendi ✨";
const DUYURU_BODY = "Hazırsan yeniliklere birlikte bakalım. Uygulamayı güncelle ve dene.";
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const page = (inner) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Akış · Duyuru</title><style>body{font:16px -apple-system,system-ui,sans-serif;background:#000;color:#f2f2f7;max-width:520px;margin:0 auto;padding:24px}input,textarea{width:100%;box-sizing:border-box;background:#1c1c1e;color:#fff;border:0;border-radius:10px;padding:12px;font:inherit;margin:6px 0 14px}button{width:100%;height:48px;border:0;border-radius:12px;background:#0A84FF;color:#fff;font:600 17px system-ui}small{color:#8e8e93}.ok{color:#30d158}.err{color:#ff453a}</style>${inner}`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
async function duyuruRoute(req, env, u) {
  let f = Object.fromEntries(u.searchParams);
  if (req.method === "POST") f = Object.fromEntries(await req.formData());
  if (!env.DURUM_KEY || !(await safeEq(String(f.anahtar || ""), env.DURUM_KEY))) return new Response("Bulunamadı.", { status: 404 });
  const sa = JSON.parse(env.FIREBASE_SA), project = sa.project_id, token = await accessToken(sa);
  const fsBase = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
  const H = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const users = await listDocs(`${fsBase}/akisPush`, H);
  const devices = users.reduce((n, d) => n + Object.keys(decode({ mapValue: { fields: d.fields || {} } }).tokens || {}).length, 0);
  if (req.method !== "POST") {
    const id = "d" + Date.now();
    return page(`<h2>Duyuru gönder</h2><p><small>${users.length} kullanıcı · ${devices} cihaz bildirimi açmış. Gönder'e basana kadar hiçbir şey gitmez.</small></p>
<form method="post"><input type="hidden" name="anahtar" value="${esc(f.anahtar)}"><input type="hidden" name="id" value="${id}">
<label>Başlık<input name="title" maxlength="60" value="${esc(DUYURU_TITLE)}"></label><label>Metin<textarea name="body" rows="3" maxlength="180">${esc(DUYURU_BODY)}</textarea></label>
<button onclick="this.disabled=true;this.textContent='Gönderiliyor…';this.form.submit()">${devices} cihaza gönder</button></form>`);
  }
  const id = String(f.id || "").slice(0, 40), title = String(f.title || DUYURU_TITLE).slice(0, 60), body = String(f.body || DUYURU_BODY).slice(0, 180);
  if (!/^d\d+$/.test(id)) return page(`<p class="err">Geçersiz istek.</p>`);
  const r = { gonderilen: 0, hatali: 0, atlanan: 0 };
  for (const doc of users) {
    const uid = doc.name.split("/").pop();
    const p = decode({ mapValue: { fields: doc.fields || {} } });
    if (p.duyuru === id) { r.atlanan++; continue; } // bu duyuru bu kullanıcıya zaten gitti (çift tıklama / yenileme)
    const tokens = p.tokens || {}, dead = new Set();
    for (const [h, t] of Object.entries(tokens)) {
      if (!t || !t.t) continue;
      const x = await sendFcm(project, H, t.t, { title, body, tag: "duyuru-" + id, url: "./" });
      if (x.ok) r.gonderilen++; else { r.hatali++; if (x.gone) dead.add(h); }
    }
    const upd = { duyuru: id }, mask = ["duyuru"];
    if (dead.size) { for (const h of dead) delete tokens[h]; upd.tokens = tokens; mask.push("tokens"); }
    await patch(`${fsBase}/akisPush/${uid}`, H, upd, mask, false);
  }
  return page(`<h2 class="ok">Gönderildi</h2><p>${r.gonderilen} cihaza ulaştı${r.hatali ? ` · ${r.hatali} cihaz artık geçerli değil (listeden çıkarıldı)` : ""}${r.atlanan ? ` · ${r.atlanan} kullanıcı zaten almıştı` : ""}.</p><p><small>Bu sayfayı yenilesen de duyuru ikinci kez gitmez.</small></p>`);
}

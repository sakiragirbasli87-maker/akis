/* ═════════ FIREBASE: hesap + eşitleme ═════════
   Her kullanıcının tek belgesi: akis/{uid} = { state: JSON metni, revision, updatedAt }.
   Planlayıcı uygulamasıyla aynı Firebase projesi, ayrı koleksiyon. */
const FIREBASE = {
  apiKey: "AIzaSyC_8pVHnfkzeK2WXIQ43hFbH_W-Zd8xJ1g",
  authDomain: "planlayici-e5f62.firebaseapp.com",
  projectId: "planlayici-e5f62",
  storageBucket: "planlayici-e5f62.firebasestorage.app",
  messagingSenderId: "592059919250",
  appId: "1:592059919250:web:cf2615bf29b17060d9ef4b",
};
const APPCHECK_KEY = "6Lfa2EguAAAAAOHwJy-RIbkBTgivMmalTslSN83S"; // Fraud Defense (reCAPTCHA Enterprise) site anahtarı (gizli değil)
const APPCHECK_HOST = "sakiragirbasli87-maker.github.io";
const FB_SDK = "https://www.gstatic.com/firebasejs/13.4.0/";
const COLL = "akis";
const RULE = `match /akis/{uid} {\n  allow read, write: if request.auth != null && request.auth.uid == uid;\n}`;
let fbP = null;
const fbImport = (u) => import(/* @vite-ignore */ u);
function fbLoad() {
  return (fbP ??= (async () => {
    const [{ initializeApp }, auth, fs] = await Promise.race([
      Promise.all([fbImport(FB_SDK + "firebase-app.js"), fbImport(FB_SDK + "firebase-auth.js"), fbImport(FB_SDK + "firebase-firestore.js")]),
      new Promise((_, rej) => setTimeout(() => rej(Object.assign(Error("timeout"), { code: "sdk/timeout" })), 9000)),
    ]);
    const app = initializeApp(FIREBASE);
    // App Check (Fraud Defense / reCAPTCHA Enterprise): yalnızca yayındaki sitede; başarısız olursa uygulama çalışmaya devam eder
    if (APPCHECK_KEY && location.hostname === APPCHECK_HOST) {
      try { const ac = await fbImport(FB_SDK + "firebase-app-check.js"); ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(APPCHECK_KEY), isTokenAutoRefreshEnabled: true }); }
      catch (e) { console.warn("[Akış] App Check başlatılamadı", e); }
    }
    return { app, auth, fs, a: auth.getAuth(app), db: fs.getFirestore(app) };
  })().catch((e) => { fbP = null; throw Object.assign(e, { code: e.code || "sdk/unavailable" }); }));
}
const FB_MSG = {
  "auth/invalid-email": "E-posta adresi geçersiz.", "auth/missing-password": "Şifreni yaz.", "auth/weak-password": "Şifre en az 6 karakter olmalı.",
  "auth/email-already-in-use": "Bu e-postayla zaten bir hesap var; giriş yap.", "auth/invalid-credential": "E-posta ya da şifre hatalı.",
  "auth/user-disabled": "Bu hesap devre dışı.", "auth/too-many-requests": "Çok fazla deneme yapıldı. Biraz sonra tekrar dene.",
  "auth/network-request-failed": "Bağlantı kurulamadı. İnternetini kontrol et.", "auth/popup-closed-by-user": "Giriş penceresi kapatıldı.",
  "auth/cancelled-popup-request": "Giriş penceresi kapatıldı.", "auth/unauthorized-domain": "Bu adres Firebase'de yetkili alan adı olarak ekli değil.",
  "auth/operation-not-allowed": "Bu giriş yöntemi Firebase projesinde açık değil.", "auth/popup-blocked": "Tarayıcı giriş penceresini engelledi.",
  "sdk/timeout": "Firebase yüklenemedi. Bu sayfada bulut eşitleme kullanılamıyor olabilir.", "sdk/unavailable": "Firebase yüklenemedi. Bu sayfada bulut eşitleme kullanılamıyor olabilir.",
  "permission-denied": "Firebase kuralları akis koleksiyonuna izin vermiyor.",
  "auth/wrong-password": "Mevcut şifren yanlış.", "pw/wrong": "Mevcut şifren yanlış.", "auth/requires-recent-login": "Güvenlik için çıkış yapıp yeniden giriş yaptıktan sonra tekrar dene.",
  "pw/mismatch": "Yeni şifreler birbiriyle aynı değil.", "pw/same": "Yeni şifre mevcut şifreyle aynı olamaz.",
};
/* ── anlık bildirim (Web Push / FCM): sunucu tarafı Cloudflare Worker, görev saati gelince gönderir ── */
// Firebase Console → Proje ayarları → Cloud Messaging → Web Push sertifikaları → anahtar çifti (açık anahtar, gizli değildir)
const VAPID = "BJtr51eRQ3vKNIYinEYCSSUGMXwnGWaITrU7JloIa-Lo7oHuFgwgwbxjTcqavlYn-HaVF1jJRGIdyZkUvV2HbAg";
const PUSH = "akisPush";
const tokHash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return "t" + (h >>> 0).toString(36); };
const msgLoad = () => fbImport(FB_SDK + "firebase-messaging.js");
// arka plan bileşeni kurulamazsa "ready" hiç dönmez; sessizce beklemek yerine 12 sn sonra hata ver
const swReady = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(Object.assign(Error("Akış'ın arka plan bileşeni kurulamadı. Uygulamayı kapatıp yeniden aç."), { code: "push/sw" })), 12000))]);
const pushApi = {
  supported: async () => {
    try { if (!VAPID || !("Notification" in window) || !canSW()) return false; const m = await msgLoad(); return await m.isSupported(); } catch { return false; }
  },
  perm: () => ("Notification" in window ? Notification.permission : "unsupported"),
  enable: async (uid, ask) => {
    if (Notification.permission !== "granted") {
      if (!ask) return null;
      if ((await Notification.requestPermission()) !== "granted") throw Object.assign(Error("Bildirim izni verilmedi. Tarayıcı ya da telefon ayarlarından Akış'a bildirim izni ver."), { code: "push/denied" });
    }
    const [{ app, fs, db }, m, reg] = await Promise.all([fbLoad(), msgLoad(), swReady()]);
    const ms = m.getMessaging(app), get = () => m.getToken(ms, { vapidKey: VAPID, serviceWorkerRegistration: reg });
    let token = await get();
    if (!token) throw Object.assign(Error("Bildirim anahtarı alınamadı."), { code: "push/token" });
    let h = tokHash(token);
    // sunucu bu anahtarı geçersiz bulup listeden sildiyse aynı anahtarı geri yazmak işe yaramaz: aboneliği sıfırla, yenisini al
    if (store.get("pushTok", null) === h) {
      const d = await fs.getDoc(fs.doc(db, PUSH, uid)).catch(() => null);
      if (d?.exists() && !d.data().tokens?.[h]) {
        await m.deleteToken(ms).catch(() => {});
        await reg.pushManager.getSubscription().then((s) => s?.unsubscribe()).catch(() => {});
        token = await get(); if (!token) throw Object.assign(Error("Bildirim anahtarı alınamadı."), { code: "push/token" });
        h = tokHash(token);
      }
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Istanbul";
    await fs.setDoc(fs.doc(db, PUSH, uid), { tokens: { [h]: { t: token, ua: navigator.userAgent.slice(0, 140), at: Date.now() } }, tz }, { merge: true });
    store.set("pushTok", h);
    return h;
  },
  // sunucunun bu hesap için en son ne zaman bildirim gönderdiği (Ayarlar'daki durum satırı)
  lastSent: async (uid) => {
    const { fs, db } = await fbLoad(); const s = await fs.getDoc(fs.doc(db, PUSH, uid)); if (!s.exists()) return null;
    const d = s.data(), at = Math.max(0, ...Object.values(d.sent || {}).map(Number).filter(Boolean));
    return { at, err: d.son && d.son.ok === false && d.son.at >= at ? d.son.err || "" : null };
  },
  // telefonun bildirimi gösterip göstermediğini sınar (sunucuya gitmez)
  test: async () => { const reg = await swReady(); await reg.showNotification("Deneme bildirimi", { body: "Bu cihaz Akış bildirimlerini gösterebiliyor.", tag: "deneme", icon: "./icons/icon-192.png", badge: "./icons/badge-96.png" }); },
  disable: async (uid) => {
    const [{ app, fs, db }, m] = await Promise.all([fbLoad(), msgLoad()]);
    const h = store.get("pushTok", null);
    try { await m.deleteToken(m.getMessaging(app)); } catch {}
    if (h) await fs.updateDoc(fs.doc(db, PUSH, uid), { ["tokens." + h]: fs.deleteField() }).catch(() => {});
    store.set("pushTok", null);
  },
};
// Google ile girişte e-posta Google tarafından doğrulanmış sayılır; e-posta/şifre hesapları bağlantıyla doğrulanmalı
const userOf = (u) => u ? { uid: u.uid, email: u.email || "", name: u.displayName || "", photo: u.photoURL || "", hasPw: u.providerData.some((p) => p.providerId === "password"), google: u.providerData.some((p) => p.providerId === "google.com"), verified: !!u.emailVerified || u.providerData.some((p) => p.providerId !== "password") } : null;
const AUTH_API = "https://akis-bildirim.sakiragirbasli87.workers.dev";
async function kodApi(path, body) {
  let r;
  try { r = await fetch(AUTH_API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
  catch { throw Object.assign(Error("Sunucuya ulaşılamadı. İnternet bağlantını kontrol et."), { code: "kod/ag" }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw Object.assign(Error(j.hata || "İşlem tamamlanamadı."), { code: "kod/" + (j.kod || r.status) });
  return j;
}
const fbErr = (e) => FB_MSG[e?.code] || e?.message || "İşlem tamamlanamadı.";
/* ── Gemini (Firebase AI Logic): hızlı ekle metnini görev/not taslaklarına çevirir ── */
const AI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
const AI_DAILY = 60;
let aiP = null;
function aiLoad() {
  return (aiP ??= (async () => {
    const [{ app }, ai] = await Promise.all([fbLoad(), fbImport(FB_SDK + "firebase-ai.js")]);
    return { ai, inst: ai.getAI(app, { backend: new ai.GoogleAIBackend() }) };
  })().catch((e) => { aiP = null; throw Object.assign(Error("Gemini modülü yüklenemedi."), { user: true, detail: String(e?.message || e).slice(0, 300) }); }));
}
const aiWhy = (e) => {
  const c = e?.customErrorData || {}, st = c.status || (String(e?.message || "").match(/\[(\d{3})/) || [])[1] || "";
  const det = (c.errorDetails || []).map((d) => d.reason || d.message || "").filter(Boolean).join(", ");
  const msg = String(e?.message || e || "").replace(/https?:\/\/\S+/g, "").replace(/^AI:\s*Error fetching from\s*:?\s*/i, "").trim();
  return { st: String(st), text: [msg, det].filter(Boolean).join(" · ").slice(0, 260), code: String(e?.code || "") };
};
const aiErr = (w) => {
  const m = w.code + " " + w.text;
  if (w.st === "429" || /quota|RESOURCE_EXHAUSTED/i.test(m)) return "Gemini kotası doldu. Biraz sonra tekrar dene.";
  if (w.st === "404" || /not found|NOT_FOUND/i.test(m)) return "Gemini modeli bulunamadı.";
  if (/has not been used|is disabled|SERVICE_DISABLED|api-not-enabled|API_DISABLED/i.test(m)) return "Gemini bu projede henüz açık değil (Firebase › AI Logic).";
  if (/app.?check/i.test(m)) return "App Check isteği reddetti.";
  if (w.st === "403" || /PERMISSION_DENIED/i.test(m)) return "Gemini isteği reddetti (izin).";
  if (w.st === "400" || /INVALID_ARGUMENT/i.test(m)) return "Gemini isteği geçersiz buldu.";
  if (/network|Failed to fetch|timeout/i.test(m)) return "Gemini'ye ulaşılamadı. İnternetini kontrol et.";
  return "Gemini şu an yanıt vermedi.";
};
const aiApi = {
  left: () => { const k = "aiUse:" + today(); return AI_DAILY - (store.get(k, 0) || 0); },
  // bu cihazdaki kullanım: req = Gemini'ye giden istek (yedek model denemeleri dahil), use = başarılı düzenleme
  stats: () => {
    const t = today(), days = Array.from({ length: 30 }, (_, i) => addDays(t, -i));
    const row = (d) => ({ d, req: store.get("aiReq:" + d, 0) || 0, use: store.get("aiUse:" + d, 0) || 0, err: store.get("aiErr:" + d, 0) || 0 });
    const all = days.map(row), month = t.slice(0, 7);
    const sum = (arr, f) => arr.reduce((n, x) => n + x[f], 0);
    const m = all.filter((x) => x.d.startsWith(month));
    return { today: all[0], limit: AI_DAILY, week: all.slice(0, 7).reverse(), month: { req: sum(m, "req"), use: sum(m, "use"), err: sum(m, "err") } };
  },
  organize: async (text, { lists, icons, tasks }) => {
    const k = "aiUse:" + today(), used = store.get(k, 0) || 0;
    if (used >= AI_DAILY) throw Object.assign(Error("Bugünkü yapay zekâ düzenleme hakkın doldu (günde " + AI_DAILY + ")."), { user: true });
    const now = new Date(), t = today();
    const gun = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"][now.getDay()];
    const prompt = `Sen Türkçe bir planlayıcı uygulamasının asistanısın. Kullanıcının hızlı ekleme kutusuna yazdığı (ya da sesle söylediği) metni kayıtlara çevir: yeni görev, yeni not ya da mevcut bir görev üzerinde işlem.
Bugün: ${t} (${gun}), saat ${mhm(now.getHours() * 60 + now.getMinutes())}.
Listeler (id: ad): ${lists.map((l) => l.id + ": " + l.name).join(", ")}.
İkonlar (anahtar: anlam): ${icons}.
Kullanıcının açık görevleri (ref | başlık | tarih | saat): ${tasks && tasks.length ? "\n" + tasks.map((x) => `${x.ref} | ${x.title} | ${x.date || "-"} | ${x.time || "-"}`).join("\n") : "yok"}

Kurallar:
- Metni anlamlı parçalara böl; her parça ayrı bir kayıt olsun (virgül, "ve", "sonra", nokta gibi yerlerden).
- Parça mevcut bir görevi değiştirmeyi istiyorsa yeni görev açma, işlem kaydı yaz ve hedef'e o görevin ref'ini koy:
  · taşıma/erteleme/saat değiştirme/yeniden adlandırma ("postaneyi yarına at", "diş hekimini 15:00'e al", "toplantıyı cumaya ertele") → tur "degistir"; yalnızca değişen alanları doldur (tarih, saat, yeni_baslik, oncelik).
  · bitirme ("diş hekimini tamamla", "annemi aradım", "postane bitti") → tur "tamamla".
  · silme/iptal ("toplantıyı sil", "sinemayı iptal et") → tur "sil".
  · Hedefi başlığa göre eşleştir (ek, büyük-küçük harf, eş anlam esnek: "postaneyi" ↔ "Postaneye git"). Emin olamıyorsan işlem yazma.
- Yeni iş: saati ya da günü varsa → tur "gorev". Saati de günü de olmayan her şey (alışveriş kalemleri dahil) → tur "not"; birden çok alışveriş kalemi tek not olabilir ("Süt ve ekmek al").
- baslik: kısa, düzgün, büyük harfle başlayan Türkçe ifade; kullanıcının ağzından ("anneni ara" → "Annemi ara"). Nokta koyma.
- Başta söylenen gün ("yarın", "cuma" vb.) yeni bir gün söylenene kadar sonraki parçalar için de geçerlidir.
- tarih: YYYY-MM-DD; "yarın", "cuma", "haftaya" gibi ifadeleri bugüne göre çöz. Görevde tarih yoksa ama saat varsa bugünü kullan.
- saat: 24 saat HH:MM. "9.30" → "09:30"; "akşam 7" → "19:00"; "öğlen" → "12:00"; "onda" → "10:00"; "dokuz buçukta" → "09:30"; "üçe çeyrek kala" → "14:45". Sabah/akşam yoksa 1–6 arası saatleri öğleden sonra say ("ikide" → "14:00"). Metinde "saat 10:00" gibi düzeltilmiş saat varsa onu kullan.
- bitis: birkaç gün süren saatsiz etkinlik için son gün YYYY-MM-DD ("20-27 aralık tatil" → tarih 20 Aralık, bitis 27 Aralık); yoksa boş.
- Doğum günü, yıldönümü → tekrar "yillik", saat boş, ikon "pasta".
- tekrar: "yok" | "gunluk" ("her gün", "her sabah", "akşamları") | "haftaici" | "haftasonu" | "haftalik" ("her pazartesi", "cumaları", "her hafta") | "aylik" ("her ay", "ayda bir") | "yillik" ("her yıl", doğum günü). Haftalık bir gün söylendiyse tarih o günün en yakın tarihi olsun (bugünse bugün). "Her sabah" saatsizse 08:00, "her akşam" saatsizse 19:00 ver. Tekrarlı iş her zaman "gorev"dir.
- sure: dakika; belirtilmemişse 0.
- liste: yukarıdaki id'lerden en uygunu (iş → is, alışveriş → alisveris vb.); emin değilsen "kisisel".
- oncelik: 0 normal; "önemli", "öncelikli" → 1; "acil", "çok önemli", "hemen" → 2; "önemsiz", "boş vaktinde" → -1.
- ikon: yukarıdaki anahtarlardan konuya en uygun olan; uygun yoksa boş.
- Uydurma bilgi ekleme; metinde olmayan tarih/saat verme.

Yalnızca şu JSON'u döndür: {"kayitlar":[{"tur":"gorev"|"not"|"degistir"|"tamamla"|"sil","hedef":"","baslik":"","yeni_baslik":"","tarih":"","saat":"","sure":0,"tekrar":"yok","bitis":"","liste":"","oncelik":0,"ikon":""}]}

Metin: """${String(text).slice(0, 800)}"""`;
    const { ai, inst } = await aiLoad();
    const errs = [];
    for (const model of AI_MODELS) {
      try {
        const m = ai.getGenerativeModel(inst, { model, generationConfig: { responseMimeType: "application/json", temperature: 0.2 } });
        store.set("aiReq:" + today(), (store.get("aiReq:" + today(), 0) || 0) + 1);
        const r = await Promise.race([m.generateContent(prompt), new Promise((_, rej) => setTimeout(() => rej(Error("timeout")), 20000))]);
        const raw = r.response.text().trim().replace(/^```(?:json)?|```$/g, "");
        const j = JSON.parse(raw);
        store.set(k, used + 1);
        return Array.isArray(j?.kayitlar) ? j.kayitlar : Array.isArray(j) ? j : [];
      } catch (e) { const w = aiWhy(e); errs.push({ model, w }); store.set("aiErr:" + today(), (store.get("aiErr:" + today(), 0) || 0) + 1); console.warn("[Akış AI]", model, e); if (w.st === "429" || /Failed to fetch|timeout/i.test(w.text)) break; }
    }
    const main = errs.find((x) => x.w.st !== "404") || errs[0];
    throw Object.assign(Error(aiErr(main.w)), { user: true, detail: errs.map((x) => `${x.model}: ${x.w.st || "?"} ${x.w.text}`).join("\n") });
  },
  // yazım düzeltme: anlamı ve sözcükleri korur, yalnızca yazım, noktalama, büyük harf ve Türkçe karakterleri düzeltir
  proofread: async (text, spoken) => {
    const k = "aiUse:" + today(), used = store.get(k, 0) || 0;
    if (used >= AI_DAILY) throw Object.assign(Error("Bugünkü yapay zekâ hakkın doldu (günde " + AI_DAILY + ")."), { user: true });
    const src = String(text).slice(0, 6000);
    const prompt = `Aşağıdaki Türkçe ${spoken ? "metin sesle dikte edildi. Konuşmadan yazıya çevrilirken oluşan hataları (yanlış duyulan sözcükler, eksik noktalama, cümle sonları) da düzelt." : "not metninin"} yazım yanlışlarını düzelt.
Kurallar:
- Yalnızca yazım, noktalama, büyük-küçük harf, Türkçe karakter (ç, ğ, ı, İ, ö, ş, ü), bitişik/ayrı yazım (de/da, ki, mi) hatalarını düzelt.
- Anlamı, üslubu, sözcük seçimini ve sırayı değiştirme; ekleme, çıkarma ya da özetleme yapma.
- Satır sonlarını, boş satırları, madde işaretlerini (•, -, *) ve emojileri olduğu gibi koru.
- Saat, tarih, sayı, isim ve bağlantılara dokunma.
- Hata yoksa metni aynen döndür.
Yalnızca şu JSON'u döndür: {"metin":"düzeltilmiş metin"}

Metin: """${src}"""`;
    const { ai, inst } = await aiLoad();
    const errs = [];
    for (const model of AI_MODELS) {
      try {
        const m = ai.getGenerativeModel(inst, { model, generationConfig: { responseMimeType: "application/json", temperature: 0 } });
        store.set("aiReq:" + today(), (store.get("aiReq:" + today(), 0) || 0) + 1);
        const r = await Promise.race([m.generateContent(prompt), new Promise((_, rej) => setTimeout(() => rej(Error("timeout")), 20000))]);
        const j = JSON.parse(r.response.text().trim().replace(/^```(?:json)?|```$/g, ""));
        const out = typeof j?.metin === "string" ? j.metin : null;
        if (out == null || !out.trim() || out.length > src.length * 1.5 + 20) throw Error("bad-output");
        store.set(k, used + 1);
        return out;
      } catch (e) { const w = aiWhy(e); errs.push({ model, w }); store.set("aiErr:" + today(), (store.get("aiErr:" + today(), 0) || 0) + 1); console.warn("[Akış AI]", model, e); if (w.st === "429" || /Failed to fetch|timeout/i.test(w.text)) break; }
    }
    const main = errs.find((x) => x.w.st !== "404") || errs[0];
    throw Object.assign(Error(aiErr(main.w)), { user: true, detail: errs.map((x) => `${x.model}: ${x.w.st || "?"} ${x.w.text}`).join("\n") });
  },
};

const cloud = {
  watch: async (cb) => { const { auth, a } = await fbLoad(); return auth.onAuthStateChanged(a, (u) => cb(userOf(u))); },
  // zorunlu e-posta doğrulaması: doğrulama bağlantısı gönder, doğrulandı mı yeniden kontrol et
  sendVerify: async () => { const { auth, a } = await fbLoad(); if (!a.currentUser) return; a.languageCode = "tr"; await auth.sendEmailVerification(a.currentUser, { url: location.origin + location.pathname }); },
  checkVerify: async () => { const { auth, a } = await fbLoad(); const u = a.currentUser; if (!u) return null; await auth.reload(u); if (u.emailVerified) await u.getIdToken(true); return userOf(a.currentUser); },
  google: async () => { const { auth, a } = await fbLoad(); const p = new auth.GoogleAuthProvider(); try { await auth.signInWithPopup(a, p); } catch (e) { if (e.code === "auth/popup-blocked") await auth.signInWithRedirect(a, p); else throw e; } },
  signIn: async (em, pw) => { const { auth, a } = await fbLoad(); await auth.signInWithEmailAndPassword(a, em, pw); },
  // e-posta ile üyelik: önce kod gönderilir, kod doğrulanınca hesabı servis oluşturur, sonra giriş yapılır
  sendCode: (em, pw) => kodApi("/kod/gonder", { email: em, password: pw }),
  verifyCode: async (em, pw, code) => {
    await kodApi("/kod/dogrula", { email: em, password: pw, code });
    try { await cloud.signIn(em, pw); }
    catch { throw Object.assign(Error("Üyeliğin oluşturuldu ama otomatik giriş yapılamadı. Şifrenle giriş yap."), { code: "kod/giris" }); }
  },
  reset: async (em) => { const { auth, a } = await fbLoad(); await auth.sendPasswordResetEmail(a, em); },
  // şifre değiştirme: önce mevcut şifreyle kimlik yeniden doğrulanır, sonra yeni şifre kaydedilir
  changePassword: async (cur, next) => {
    const { auth, a } = await fbLoad(); const u = a.currentUser; if (!u) throw Object.assign(Error("Oturum bulunamadı."), { code: "pw/none" });
    try { await auth.reauthenticateWithCredential(u, auth.EmailAuthProvider.credential(u.email, cur)); }
    catch (e) { if (e.code === "auth/invalid-credential" || e.code === "auth/wrong-password") throw Object.assign(Error(), { code: "pw/wrong" }); throw e; }
    await auth.updatePassword(u, next);
  },
  signOut: async () => { const { auth, a } = await fbLoad(); await auth.signOut(a); },
  subscribe: async (uid, onData, onError) => {
    const { fs, db } = await fbLoad();
    return fs.onSnapshot(fs.doc(db, COLL, uid), (s) => onData(s.exists() ? { state: JSON.parse(s.data().state), revision: s.data().revision || 0, local: s.metadata.hasPendingWrites } : { state: null, revision: 0 }), onError);
  },
  // revision-checked write: succeeds only if the stored revision is still `rev`
  write: async (uid, state, rev) => {
    const { fs, db } = await fbLoad();
    const ref = fs.doc(db, COLL, uid), payload = JSON.stringify(state);
    if (payload.length > 950000) throw Object.assign(Error("Veriler bulut belge sınırına (1 MB) yaklaştı; eski tamamlananları temizle."), { code: "size" });
    return fs.runTransaction(db, async (tx) => {
      const s = await tx.get(ref);
      const cur = s.exists() ? { state: JSON.parse(s.data().state), revision: s.data().revision || 0 } : { state: null, revision: 0 };
      if (cur.revision !== rev) return { conflict: true, ...cur };
      tx.set(ref, { state: payload, revision: rev + 1, updatedAt: fs.serverTimestamp() });
      return { revision: rev + 1 };
    });
  },
};

/* ── three-way merge: base = last synced, local = this device, remote = cloud ── */
const demoState = () => ({ tasks: seedTasks(), lists: LISTS0, habits: seedHabits(), notes: {} });
const jeq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function mergeById(base = [], local = [], remote = [], key = "id") {
  const B = new Map(base.map((x) => [x[key], x])), Lm = new Map(local.map((x) => [x[key], x])), R = new Map(remote.map((x) => [x[key], x]));
  const order = [...remote.map((x) => x[key]), ...local.map((x) => x[key]).filter((k) => !R.has(k))];
  const out = [];
  for (const k of order) {
    const b = B.get(k), l = Lm.get(k), r = R.get(k);
    if (l && r) out.push(jeq(l, b) ? r : l);           // both have it: whoever changed it wins (local if both)
    else if (l && !r) { if (!b || !jeq(l, b)) out.push(l); } // deleted remotely: keep only if local changed/new
    else if (!l && r) { if (!b || !jeq(r, b)) out.push(r); } // deleted locally: keep only if remote changed/new
  }
  return out;
}
function mergeMap(base = {}, local = {}, remote = {}) {
  const out = {};
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const b = base[k], l = local[k], r = remote[k];
    if (l !== undefined && r !== undefined) out[k] = l === b ? r : l;
    else if (l !== undefined) { if (b === undefined || l !== b) out[k] = l; }
    else if (r !== undefined) { if (b === undefined || r !== b) out[k] = r; }
  }
  return out;
}
const mergeState = (b, l, r) => ({
  tasks: mergeById(b?.tasks, l.tasks, r.tasks || []),
  lists: mergeById(b?.lists, l.lists, r.lists || []),
  habits: mergeById(b?.habits, l.habits, r.habits || []),
  notes: mergeMap(b?.notes, l.notes, r.notes || {}),
  // eski sürümler "archive" alanını bilmez: alan yoksa silinmiş sayma, bu cihazdakini koru
  archive: Array.isArray(r.archive) ? mergeById(b?.archive, l.archive || [], r.archive) : (l.archive || []),
  focus: r.focus && typeof r.focus === "object" ? mergeFocus(b?.focus, l.focus, r.focus) : (l.focus || {}),
  tpls: Array.isArray(r.tpls) ? mergeById(b?.tpls, l.tpls || [], r.tpls) : (l.tpls || []),
});

// bugün, bir saat içinde başlayacak bir görev buluttakinden farklı mı?
function soonChanged(base = [], cur = []) {
  const t = today(), nm = nowMin(), B = new Map(base.map((x) => [x.id, x]));
  return cur.some((x) => { if (x.date !== t || !x.time || x.done) return false; const d = hm(x.time) - nm; return d >= -5 && d <= 60 && !jeq(x, B.get(x.id)); });
}

/* ── hook: account state + live sync ── */
function useCloudSync({ state, apply, notify, reset }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = signed out
  const [status, setStatus] = useState({ k: "idle", m: "" });
  const [avail, setAvail] = useState(null);
  const r = useRef({ base: null, rev: 0, uid: null, busy: false, again: false, first: true });
  const [mig, setMig] = useState(null); // misafirken girilmiş veriler: hesaba taşınsın mı?
  const stRef = useRef(state); stRef.current = state;
  const metaKey = (uid) => "cloud:" + uid;
  const resetRef = useRef(reset); resetRef.current = reset;
  // cihazdaki verinin hangi hesaba ait olduğunu tutar; başka hesap/misafir bu veriyi görmez
  const wipeLocal = (uid) => {
    try { if (uid) localStorage.removeItem("plan:" + metaKey(uid)); localStorage.removeItem("plan:owner"); } catch {}
    resetRef.current?.();
  };

  useEffect(() => {
    let off = null, alive = true;
    cloud.watch((u) => { if (alive) setUser(u); }).then((f) => { off = f; setAvail(true); }).catch(() => { setAvail(false); setUser(null); });
    return () => { alive = false; off?.(); };
  }, []);

  const push = useCallback(async () => {
    const R = r.current;
    if (!R.uid || R.busy) { R.again = true; return; }
    if (R.base && jeq(stRef.current, R.base)) { setStatus({ k: "ok", m: hhmm(Date.now()) }); return; }
    R.busy = true; setStatus({ k: "sync" });
    try {
      for (let tries = 0; tries < 4; tries++) {
        const snap = structuredClone(stRef.current);
        const res = await cloud.write(R.uid, snap, R.rev);
        if (!res.conflict) { R.base = snap; R.rev = res.revision; store.set(metaKey(R.uid), { base: R.base, rev: R.rev }); break; }
        const merged = mergeState(R.base, stRef.current, res.state || {});
        R.base = res.state; R.rev = res.revision; apply(merged); stRef.current = merged;
      }
      setStatus({ k: "ok", m: hhmm(Date.now()) });
    } catch (e) {
      setStatus({ k: "err", m: fbErr(e), code: e?.code });
    } finally {
      R.busy = false;
      if (R.again) { R.again = false; if (document.visibilityState === "hidden") push(); else setTimeout(push, 300); }
    }
  }, [apply]);

  // subscribe to the user's document
  useEffect(() => {
    if (!user) {
      r.current.uid = null;
      if (user === null) { setStatus({ k: "idle" }); if (avail === true && store.get("owner", null)) wipeLocal(store.get("owner", null)); }
      return;
    }
    if (!user.verified) { r.current.uid = null; setStatus({ k: "verify" }); return; }
    const R = r.current; R.uid = user.uid; R.first = true;
    const owner = store.get("owner", null);
    const meta = owner && owner !== user.uid ? null : store.get(metaKey(user.uid), null);
    R.base = meta?.base || null; R.rev = meta?.rev || 0;
    setStatus({ k: "sync" });
    let unsub = null, alive = true;
    cloud.subscribe(user.uid, (d) => {
      if (!alive || d.local) return;
      const cur = stRef.current;
      if (R.first) {
        R.first = false;
        store.set("owner", R.uid);
        // bu cihaz bu hesapla daha önce hiç eşitlenmediyse cihazdaki (başka hesaba ya da misafire ait) veriler karıştırılmaz
        const fresh = !R.base;
        // bu cihazda hesaba bağlı olmayan, kullanıcının kendi girdiği veriler varsa (örnekler hariç) taşımayı sor
        if (fresh) {
          const own = { tasks: (cur.tasks || []).filter((t) => !t.seed && !t.gcal), habits: (cur.habits || []).filter((h) => !h.seed && !SEED_HABITS.includes(h.name)), notes: clearSampleNote(cur.notes || {}), lists: cur.lists || [], archive: cur.archive || [], focus: cur.focus || {}, tpls: cur.tpls || [] };
          const nd = Object.keys(own.notes).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).length;
          if (own.tasks.length || own.habits.length || nd) setMig({ own, newAcct: !d.state, n: { t: own.tasks.length, h: own.habits.length, d: nd } });
        }
        if (!d.state) {
          // yeni hesap: cihazdaki veriler değil, örnek (demo) verilerle başlar
          if (fresh) { const demo = demoState(); apply(demo); stRef.current = demo; }
          R.base = null; R.rev = 0; push();
          // "Hesap bağlandı" yalnızca bu cihazda bu hesapla ilk girişte; sonraki açılışlarda sessiz
          if (fresh) notify("Yeni hesabın örnek verilerle başladı; istediğin zaman Ayarlar'dan temizleyebilirsin", null, "ok", "Hesap bağlandı");
          return;
        }
        const onlySample = cur.tasks.every((t) => t.seed);
        const merged = fresh || onlySample ? d.state : mergeState(R.base, cur, d.state);
        R.base = d.state; R.rev = d.revision; store.set(metaKey(R.uid), { base: R.base, rev: R.rev });
        if (!jeq(merged, cur)) { apply(merged); stRef.current = merged; }
        if (!jeq(merged, d.state)) push(); else setStatus({ k: "ok", m: hhmm(Date.now()) });
        if (fresh) notify("Buluttaki verilerin yüklendi", null, "ok", "Hesap bağlandı");
        return;
      }
      if (d.revision <= R.rev || !d.state) return;
      const dirty = R.base && !jeq(cur, R.base);
      const next = dirty ? mergeState(R.base, cur, d.state) : d.state;
      R.base = d.state; R.rev = d.revision; store.set(metaKey(R.uid), { base: R.base, rev: R.rev });
      if (!jeq(next, cur)) { apply(next); stRef.current = next; }
      if (dirty && !jeq(next, d.state)) push(); else setStatus({ k: "ok", m: hhmm(Date.now()) });
    }, (e) => setStatus({ k: "err", m: fbErr(e), code: e?.code })).then((u) => { unsub = u; }).catch((e) => setStatus({ k: "err", m: fbErr(e), code: e?.code }));
    const on = () => push();
    addEventListener("online", on);
    return () => { alive = false; unsub?.(); removeEventListener("online", on); };
  }, [user?.uid, user?.verified, avail]);

  // doğrulanmamış hesap: sekmeye dönüldüğünde ve 20 sn'de bir doğrulandı mı kontrol et
  const checkVerify = useCallback(async (manual) => {
    try {
      const u = await cloud.checkVerify();
      if (u?.verified) { setUser(u); notify("E-posta adresin doğrulandı, eşitleme başlıyor", null, "ok", "Hesap doğrulandı"); }
      else if (manual) notify("Henüz doğrulanmamış görünüyor. E-postandaki bağlantıya tıkladıktan sonra tekrar dene.", null, "err");
    } catch (e) { if (manual) notify(fbErr(e), null, "err"); }
  }, [notify]);
  useEffect(() => {
    if (!user || user.verified) return;
    const on = () => document.visibilityState === "visible" && checkVerify(false);
    document.addEventListener("visibilitychange", on); addEventListener("focus", on);
    const iv = setInterval(() => checkVerify(false), 20000);
    return () => { document.removeEventListener("visibilitychange", on); removeEventListener("focus", on); clearInterval(iv); };
  }, [user?.uid, user?.verified]);
  const resendVerify = useCallback(async () => {
    try { await cloud.sendVerify(); notify(`Doğrulama bağlantısı ${user?.email || "e-postana"} adresine gönderildi`, null, "ok", "E-posta gönderildi"); }
    catch (e) { notify(fbErr(e), null, "err"); }
  }, [user?.email, notify]);

  // push local changes (debounced)
  // veri değişmedikçe yeniden metne çevirme (ağır veride her çizimde ~20 ms tasarruf)
  const lazyState = useDeferredValue(state); // önce ekran güncellenir, karşılaştırma sonra (boşta) yapılır
  const sig = useMemo(() => JSON.stringify(lazyState), [lazyState]);
  useEffect(() => {
    if (!user || !user.verified || r.current.first) return;
    if (r.current.base && sig === JSON.stringify(r.current.base)) return;
    setStatus((s) => (s.k === "err" ? s : { k: "wait" }));
    // bir saat içinde başlayacak görev eklendiyse/değiştiyse beklemeden yaz: sunucu bildirimi ancak buluttaki görev için gönderir
    const t = setTimeout(push, soonChanged(r.current.base?.tasks, stRef.current.tasks) ? 0 : 800);
    return () => clearTimeout(t);
  }, [sig, user?.uid]);
  // uygulamadan çıkılırken bekleyen değişikliği hemen buluta yolla (telefon sayfayı birkaç saniye içinde dondurur)
  useEffect(() => {
    if (!user?.verified) return;
    const flush = () => { const R = r.current; if (R.uid && !R.first && !(R.base && jeq(stRef.current, R.base))) push(); };
    const on = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", on); addEventListener("pagehide", flush);
    return () => { document.removeEventListener("visibilitychange", on); removeEventListener("pagehide", flush); };
  }, [user?.uid, user?.verified, push]);

  // çıkış: önce bekleyen değişiklikleri buluta yaz, sonra cihazdaki hesap verisini sil
  const signOut = useCallback(async () => {
    const R = r.current, uid = R.uid || user?.uid;
    if (R.uid) {
      const dirty = () => !R.base || !jeq(stRef.current, R.base);
      for (let i = 0; i < 40 && (R.busy || dirty()); i++) { if (!R.busy) push(); await new Promise((f) => setTimeout(f, 250)); }
      if (dirty()) throw Object.assign(new Error("Son değişikliklerin henüz buluta yazılamadı. İnternet bağlantını kontrol edip tekrar dene; aksi hâlde bu değişiklikler kaybolur."), { code: "akis/unsynced" });
    }
    R.uid = null;
    // bu cihaza bu hesabın hatırlatmaları gelmeye devam etmesin
    if (uid && store.get("pushTok", null)) { try { await pushApi.disable(uid); } catch {} }
    try { await cloud.signOut(); } catch (e) { R.uid = user?.verified ? uid : null; throw e; }
    wipeLocal(uid);
  }, [push, user?.uid, user?.verified]);

  // misafir verilerini hesaba taşı: yeni hesapta örnek verilerin yerine geçer, var olan hesapta kayıt kayıt birleşir
  const migrate = useCallback(() => {
    if (!mig || !r.current.uid) return setMig(null);
    const cur = stRef.current, o = mig.own;
    const next = mig.newAcct ? { ...cur, tasks: o.tasks, habits: o.habits, notes: o.notes, lists: o.lists.length ? o.lists : cur.lists, archive: o.archive, focus: o.focus || {}, tpls: o.tpls || [] } : { ...cur, ...mergeBackup(cur, o) };
    apply(next); stRef.current = next; setMig(null); push();
    notify(`${mig.n.t} görev, ${mig.n.h} alışkanlık ve ${mig.n.d} günlük not hesabına taşındı`, null, "ok", "Veriler taşındı");
  }, [mig, apply, push, notify]);
  return { user, status, avail, push, checkVerify, resendVerify, signOut, size: sig.length, mig, migrate, skipMig: () => setMig(null) };
}

/* ── UI: account sheet ── */
function AccountSheet({ close, avail, notify }) {
  const [mode, setMode] = useState("in");
  const [step, setStep] = useState("form"); // form → code (yalnızca hesap oluştururken)
  const [em, setEm] = useState(""), [pw, setPw] = useState(""), [code, setCode] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [wait, setWait] = useState(0);
  const codeRef = useRef(null);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
  useEffect(() => { if (step === "code") setTimeout(() => codeRef.current?.focus(), 60); }, [step]);
  const run = async (fn, ok, keepOpen) => { setBusy(true); setErr(""); try { await fn(); if (ok) notify(ok, null, "ok"); if (!keepOpen) close(); return true; } catch (e) { setErr(fbErr(e)); return false; } finally { setBusy(false); } };
  const sendCode = async () => { const ok = await run(() => cloud.sendCode(em.trim(), pw), null, true); if (ok) { setStep("code"); setCode(""); setWait(60); } };
  const verify = async () => {
    if (code.length !== 6) return;
    setBusy(true); setErr("");
    try { await cloud.verifyCode(em.trim(), pw, code); notify("Üyeliğin tamamlandı, hoş geldin!", null, "ok"); close(); }
    catch (e) { if (e.code === "kod/giris") { setMode("in"); setStep("form"); } setErr(fbErr(e)); }
    finally { setBusy(false); }
  };
  const submit = () => (mode === "in" ? run(() => cloud.signIn(em.trim(), pw), "Giriş yapıldı") : step === "form" ? sendCode() : verify());
  const sw = (m) => { setMode(m); setStep("form"); setErr(""); setCode(""); };
  const canSubmit = !busy && (step === "code" ? code.length === 6 : em.trim() && pw);
  return (
    <>
      <div className="sheet-scrim" onMouseDown={() => step !== "code" && close()} />
      <div className="sheet acct" role="dialog" onKeyDown={(e) => e.key === "Escape" && step !== "code" && close()}>
        <div className="sheet-b">
          <h3><div className="appi" style={{ background: "linear-gradient(160deg,#ffca28,#ff8f00)" }}>{step === "code" ? <LuMail size={16} strokeWidth={2.4} /> : <LuCloud size={16} strokeWidth={2.4} />}</div>{step === "code" ? "E-postanı doğrula" : mode === "in" ? "Hesaba giriş yap" : "Hesap oluştur"}</h3>
          {step === "code" ? (
            <>
              <p><b>{em.trim()}</b> adresine 6 haneli bir doğrulama kodu gönderdik. Kodu girmeden üyelik tamamlanmaz. Gelen kutunda yoksa istenmeyen klasörüne bak.</p>
              <input ref={codeRef} className="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} aria-label="Doğrulama kodu" placeholder="••••••"
                value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setErr(""); }} onKeyDown={(e) => e.key === "Enter" && verify()} />
              {err && <div className="acct-err">{err}</div>}
              <div className="acct-links">
                <button disabled={wait > 0 || busy} onClick={sendCode}>{wait > 0 ? `Kodu tekrar gönder (${wait} sn)` : "Kodu tekrar gönder"}</button>
                <button onClick={() => { setStep("form"); setErr(""); }}>E-postayı değiştir</button>
              </div>
            </>
          ) : (
            <>
              <p>Görevlerin, notların ve alışkanlıkların bütün cihazlarında eşitlenir.</p>
              {avail === false ? (
                <div className="acct-warn"><LuTriangleAlert size={14} /><span>Bu sayfada bulut eşitleme kullanılamıyor. Akış'ı GitHub'daki adresinden aç: <a href="https://sakiragirbasli87-maker.github.io/akis/" target="_blank" rel="noreferrer"><b>sakiragirbasli87-maker.github.io/akis</b></a></span></div>
              ) : (
                <>
                  <button className="gbtn" disabled={busy} onClick={() => run(cloud.google, "Google ile giriş yapıldı")}>
                    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
                    Google ile devam et
                  </button>
                  <div className="or"><span>ya da e-postayla</span></div>
                  <div className="fld"><label>E-posta:</label><input type="email" autoComplete="email" value={em} onChange={(e) => setEm(e.target.value)} placeholder="ornek@eposta.com" /></div>
                  <div className="fld"><label>Şifre:</label><input type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} placeholder={mode === "in" ? "Şifren" : "En az 6 karakter"} /></div>
                  {err && <div className="acct-err">{err}</div>}
                  <div className="acct-links">
                    <button onClick={() => sw(mode === "in" ? "up" : "in")}>{mode === "in" ? "Hesabın yok mu? Hesap oluştur" : "Hesabın var mı? Giriş yap"}</button>
                    {mode === "in" && <button onClick={() => (em.trim() ? run(() => cloud.reset(em.trim()), "Şifre sıfırlama e-postası gönderildi") : setErr("Önce e-posta adresini yaz."))}>Şifremi unuttum</button>}
                  </div>
                </>
              )}
            </>
          )}
        </div>
        <div className="sheet-f">
          <button className="btn" onClick={() => (step === "code" ? (setStep("form"), setErr("")) : close())}>{step === "code" ? "Geri" : "Vazgeç"}</button>
          {avail !== false && <button className="btn pri" disabled={!canSubmit} onClick={submit}>{busy ? <span className="spin" /> : null}{step === "code" ? "Doğrula ve Üye Ol" : mode === "in" ? "Giriş Yap" : "Kod Gönder"}</button>}
        </div>
      </div>
    </>
  );
}

/* ── hesap ayarları: hesap bilgisi, şifre değiştirme, çıkış ── */
function AccountSettingsSheet({ user, close, notify, signOut }) {
  const [cur, setCur] = useState(""), [n1, setN1] = useState(""), [n2, setN2] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [show, setShow] = useState(false);
  const save = async () => {
    setErr("");
    if (n1.length < 6) return setErr(FB_MSG["auth/weak-password"]);
    if (n1 !== n2) return setErr(FB_MSG["pw/mismatch"]);
    if (n1 === cur) return setErr(FB_MSG["pw/same"]);
    setBusy(true);
    try { await cloud.changePassword(cur, n1); notify("Şifren değiştirildi", null, "ok"); close(); }
    catch (e) { setErr(fbErr(e)); } finally { setBusy(false); }
  };
  const canSave = !busy && cur && n1 && n2;
  return (
    <>
      <div className="sheet-scrim" onMouseDown={close} />
      <div className="sheet acct" role="dialog" aria-label="Hesap ayarları" onKeyDown={(e) => e.key === "Escape" && close()}>
        <div className="sheet-b">
          <h3><div className="av big" style={{ width: 34, height: 34, borderRadius: 17 }}>{user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" /> : initialsOf(user)}</div>Hesap ayarları</h3>
          <div className="acct-info"><b>{user.name || user.email}</b><span>{user.email}</span><span className="acct-prov">{user.google ? "Google hesabıyla giriş" : "E-posta ve şifreyle giriş"}</span></div>
          {user.hasPw ? (
            <>
              <div className="acct-sec">Şifre değiştir</div>
              <div className="fld"><label>Mevcut şifre:</label><input type={show ? "text" : "password"} autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></div>
              <div className="fld"><label>Yeni şifre:</label><input type={show ? "text" : "password"} autoComplete="new-password" placeholder="En az 6 karakter" value={n1} onChange={(e) => setN1(e.target.value)} /></div>
              <div className="fld"><label>Yeni şifre (tekrar):</label><input type={show ? "text" : "password"} autoComplete="new-password" value={n2} onChange={(e) => setN2(e.target.value)} onKeyDown={(e) => e.key === "Enter" && canSave && save()} /></div>
              <label className="acct-show"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Şifreleri göster</label>
              {err && <div className="acct-err">{err}</div>}
              <div className="acct-links"><button onClick={async () => { try { await cloud.reset(user.email); notify("Şifre sıfırlama bağlantısı e-postana gönderildi", null, "ok"); } catch (e) { setErr(fbErr(e)); } }}>Mevcut şifremi hatırlamıyorum</button></div>
            </>
          ) : (
            <p className="acct-note">Google hesabınla giriş yaptığın için Akış'ta ayrı bir şifren yok. Şifreni Google hesabının ayarlarından değiştirebilirsin.</p>
          )}
        </div>
        <div className="sheet-f">
          <button className="btn danger-t" onClick={() => { close(); signOut(); }}>Çıkış Yap</button>
          <span style={{ flex: 1 }} />
          <button className="btn" onClick={close}>Kapat</button>
          {user.hasPw && <button className="btn pri" disabled={!canSave} onClick={save}>{busy ? <span className="spin" /> : null}Şifreyi Değiştir</button>}
        </div>
      </div>
    </>
  );
}
const initialsOf = (u) => ((u?.name || u?.email || "?").split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("") || "?").toLocaleUpperCase("tr");
function SyncLine({ status }) {
  if (status.k === "sync") return <span className="syncl"><span className="spin" />Eşitleniyor…</span>;
  if (status.k === "wait") return <span className="syncl"><i className="sd wait" />Eşitleme bekliyor</span>;
  if (status.k === "err") return <span className="syncl err" title={status.m}><i className="sd err" />{status.code === "permission-denied" ? "Kural izni gerekli" : "Eşitlenemedi"}</span>;
  if (status.k === "verify") return <span className="syncl err"><i className="sd wait" />E-posta doğrulanmadı</span>;
  if (status.k === "ok") return <span className="syncl"><i className="sd ok" />Eşitlendi · {status.m}</span>;
  return <span className="syncl">Bağlanıyor…</span>;
}

/* ═════════ GOOGLE TAKVİM (salt okuma) ═════════
   Ayrı, bellekte duran ikinci bir Firebase oturumu yalnızca takvim izni almak için açılır;
   Akış hesabına (giriş/çıkış, eşitleme) dokunmaz. Erişim anahtarı ~1 saat geçerlidir,
   süresi dolunca son çekilen etkinlikler gösterilmeye devam eder ve "Yenile" istenir. */
const GCAL_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";
// Google Cloud → APIs & Services → Credentials → OAuth istemci kimliği (gizli değil). Doluysa bağlantı yönlendirmeyle yapılır:
// iPhone'da ana ekrana eklenmiş uygulamada açılır pencere (popup) sonucu uygulamaya geri dönemiyor, yönlendirme dönebiliyor.
// yalnızca yetkili adreste (GitHub Pages) yönlendirme; başka yerde (önizleme vb.) açılır pencere kullanılır
const GCAL_CLIENT = location.hostname === APPCHECK_HOST ? "592059919250-q45c4ge669fnqi19q0togh7cn0nfv1e8.apps.googleusercontent.com" : "";
const GCAL_BACK = () => location.origin + location.pathname.replace(/index\.html$/, "");
// Google'dan dönüşte adresin sonundaki #access_token=… bilgisini al, adresi temizle, Ayarlar'a dön
const gcalReturn = (() => {
  try {
    const h = location.hash;
    if (!/[#&](access_token|error)=/.test(h)) return null;
    const q = new URLSearchParams(h.slice(1)), want = sessionStorage.getItem("akis:gcalState") || localStorage.getItem("akis:gcalState");
    if (q.get("state") && q.get("state") === (localStorage.getItem("akis:driveState") || "")) return null; // Google Drive dönüşü: driveReturn işler
    localStorage.removeItem("akis:gcalState"); sessionStorage.removeItem("akis:gcalState");
    history.replaceState(null, "", location.pathname + location.search + "#ayarlar");
    if (!want || q.get("state") !== want) return { err: "Google Takvim bağlantısı doğrulanamadı; tekrar dene." };
    if (q.get("error")) return { err: q.get("error") === "access_denied" ? "Google Takvim izni verilmedi. Hesabın test kullanıcısı olarak ekli mi?" : "Google Takvim bağlanamadı (" + q.get("error") + ")." };
    const t = q.get("access_token"), exp = Date.now() + Math.max(60, (+q.get("expires_in") || 3600) - 300) * 1000;
    if (!t) return null;
    if (!(q.get("scope") || GCAL_SCOPE).includes("calendar")) return { err: "Takvim izni kutusu işaretlenmedi; tekrar bağlanıp izni onayla." };
    localStorage.setItem("akis:gcalTok", JSON.stringify({ t, exp, email: "" }));
    return { ok: true };
  } catch { return null; }
})();
function gcalRedirect(hint) {
  const st = Math.random().toString(36).slice(2) + Date.now().toString(36);
  try { localStorage.setItem("akis:gcalState", st); sessionStorage.setItem("akis:gcalState", st); } catch {}
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  Object.entries({ client_id: GCAL_CLIENT, redirect_uri: GCAL_BACK(), response_type: "token", scope: GCAL_SCOPE, include_granted_scopes: "true", state: st, prompt: hint ? "" : "consent", ...(hint ? { login_hint: hint } : {}) })
    .forEach(([k, v]) => v && u.searchParams.set(k, v));
  location.assign(u.toString());
}
const GCAL_API = "https://www.googleapis.com/calendar/v3";
let gcalAuthP = null;
function gcalAuth() {
  return (gcalAuthP ??= (async () => {
    const [{ initializeApp, getApps }, auth] = await Promise.all([fbImport(FB_SDK + "firebase-app.js"), fbImport(FB_SDK + "firebase-auth.js")]);
    const app = getApps().find((x) => x.name === "gcal") || initializeApp(FIREBASE, "gcal");
    const a = auth.initializeAuth(app, { persistence: auth.inMemoryPersistence, popupRedirectResolver: auth.browserPopupRedirectResolver });
    return { auth, a };
  })().catch((e) => { gcalAuthP = null; throw e; }));
}
const gcalStore = {
  get: () => { try { return JSON.parse(localStorage.getItem("akis:gcal") || "null"); } catch { return null; } },
  set: (v) => { try { v ? localStorage.setItem("akis:gcal", JSON.stringify(v)) : localStorage.removeItem("akis:gcal"); } catch {} },
  tok: () => { try { const t = JSON.parse(localStorage.getItem("akis:gcalTok") || "null"); return t && t.exp > Date.now() ? t : null; } catch { return null; } },
  setTok: (t) => { try { t ? localStorage.setItem("akis:gcalTok", JSON.stringify(t)) : localStorage.removeItem("akis:gcalTok"); } catch {} },
};
const gErr = (m, code) => Object.assign(new Error(m), { code });
async function gGet(path, tok) {
  let r; try { r = await fetch(GCAL_API + path, { headers: { authorization: "Bearer " + tok } }); } catch { throw gErr("Google Takvim'e ulaşılamadı. İnternet bağlantını kontrol et.", "net"); }
  if (r.status === 401) throw gErr("Google oturumunun süresi doldu.", "expired");
  if (r.status === 403) { let m = ""; try { m = (await r.json()).error?.message || ""; } catch {} throw gErr(/not been used|disabled/i.test(m) ? "Google Calendar API bu projede açık değil." : "Google takvime erişim izni verilmedi.", /not been used|disabled/i.test(m) ? "api-off" : "denied"); }
  if (!r.ok) throw gErr("Google Takvim'e ulaşılamadı.", "http");
  return r.json();
}
const ymdLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// Google etkinliği → Akış'ın görev biçimi (gcal: true, salt okunur). Çok günlük etkinlikler her güne ayrı yazılır (en çok 14 gün).
function gcalMap(ev, ci) {
  if (ev.status === "cancelled") return [];
  const base = { gcal: true, title: ev.summary || "(Başlıksız etkinlik)", list: "gcal:" + ci, link: ev.htmlLink || "", done: false, prio: 0, repeat: "none" };
  const out = [];
  if (ev.start?.date) {
    let d = ev.start.date; const end = ev.end?.date || addDays(d, 1);
    for (let i = 0; d < end && i < 14; i++, d = addDays(d, 1)) out.push({ ...base, id: `g:${ci}:${ev.id}:${d}`, date: d, time: null, dur: 0, allDay: true });
    return out;
  }
  const s = new Date(ev.start?.dateTime), e = new Date(ev.end?.dateTime || s.getTime() + 30 * 6e4);
  if (isNaN(s)) return [];
  let cur = new Date(s);
  for (let i = 0; cur < e && i < 14; i++) {
    const day = ymdLocal(cur), dayEnd = new Date(cur); dayEnd.setHours(24, 0, 0, 0);
    const stop = e < dayEnd ? e : dayEnd, first = i === 0;
    const time = first ? `${String(cur.getHours()).padStart(2, "0")}:${String(cur.getMinutes()).padStart(2, "0")}` : "00:00";
    out.push({ ...base, id: `g:${ci}:${ev.id}:${day}`, date: day, time, dur: Math.max(5, Math.round((stop - cur) / 6e4)) });
    cur = dayEnd;
  }
  return out;
}
async function gcalFetch(tok) {
  const list = await gGet("/users/me/calendarList?minAccessRole=reader&fields=items(id,summary,summaryOverride,backgroundColor,selected,primary)", tok);
  const cals = (list.items || []).filter((c) => c.selected || c.primary).slice(0, 12).map((c, i) => ({ i, id: c.id, name: c.summaryOverride || c.summary || "Takvim", color: c.backgroundColor || "#4285F4", primary: !!c.primary }));
  const t = today(), tMin = new Date(pd(addDays(t, -35))).toISOString(), tMax = new Date(pd(addDays(t, 120))).toISOString();
  const events = [];
  for (const c of cals) {
    let page = "";
    for (let n = 0; n < 4; n++) {
      const j = await gGet(`/calendars/${encodeURIComponent(c.id)}/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=${encodeURIComponent(tMin)}&timeMax=${encodeURIComponent(tMax)}&fields=nextPageToken,items(id,status,summary,start,end,htmlLink)${page ? "&pageToken=" + encodeURIComponent(page) : ""}`, tok);
      for (const ev of j.items || []) events.push(...gcalMap(ev, c.i));
      if (!(page = j.nextPageToken)) break;
    }
  }
  return { cals: cals.map(({ id, ...c }) => c), events, at: Date.now(), primary: cals.find((c) => c.primary)?.id || "" };
}
/* ═════════ GOOGLE DRIVE YEDEĞİ ═════════
   drive.file izni: uygulama yalnızca kendi oluşturduğu dosyayı görür ("Akış yedeği.json", Drive'ın ana klasöründe).
   Yedekle → dosya yoksa oluşturulur, varsa üzerine yazılır (Drive eski sürümleri 30 gün saklar).
   Geri yükle → dosya indirilir, Ayarlar'daki "Birleştir / Değiştir" penceresi açılır. Erişim anahtarı ~1 saat geçerlidir. */
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const DRIVE_NAME = "Akış yedeği.json";
const driveStore = {
  tok: () => { try { const t = JSON.parse(localStorage.getItem("akis:driveTok") || "null"); return t && t.exp > Date.now() ? t : null; } catch { return null; } },
  setTok: (t) => { try { t ? localStorage.setItem("akis:driveTok", JSON.stringify(t)) : localStorage.removeItem("akis:driveTok"); } catch {} },
  meta: () => { try { return JSON.parse(localStorage.getItem("akis:drive") || "null"); } catch { return null; } },
  setMeta: (v) => { try { v ? localStorage.setItem("akis:drive", JSON.stringify(v)) : localStorage.removeItem("akis:drive"); } catch {} },
};
const driveReturn = (() => {
  try {
    const h = location.hash, want = localStorage.getItem("akis:driveState");
    if (!want || !/[#&](access_token|error)=/.test(h)) return null;
    const q = new URLSearchParams(h.slice(1));
    if (q.get("state") !== want) return null;
    const pend = localStorage.getItem("akis:drivePend") || "";
    localStorage.removeItem("akis:driveState"); localStorage.removeItem("akis:drivePend");
    history.replaceState(null, "", location.pathname + location.search + "#ayarlar");
    if (q.get("error")) return { err: q.get("error") === "access_denied" ? "Google Drive izni verilmedi." : "Google Drive'a bağlanılamadı (" + q.get("error") + ").", pend };
    const t = q.get("access_token"); if (!t) return null;
    if (!(q.get("scope") || DRIVE_SCOPE).includes("drive")) return { err: "Drive izni kutusu işaretlenmedi; tekrar dene ve izni onayla.", pend };
    driveStore.setTok({ t, exp: Date.now() + Math.max(60, (+q.get("expires_in") || 3600) - 300) * 1000 });
    return { ok: true, pend };
  } catch { return null; }
})();
function driveRedirect(pend, hint) {
  const st = "d" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  try { localStorage.setItem("akis:driveState", st); localStorage.setItem("akis:drivePend", pend); } catch {}
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  Object.entries({ client_id: GCAL_CLIENT, redirect_uri: GCAL_BACK(), response_type: "token", scope: DRIVE_SCOPE, include_granted_scopes: "true", state: st, ...(hint ? { login_hint: hint } : { prompt: "consent" }) })
    .forEach(([k, v]) => v && u.searchParams.set(k, v));
  location.assign(u.toString());
}
async function dFetch(url, tok, opt = {}) {
  let r; try { r = await fetch(url, { ...opt, headers: { authorization: "Bearer " + tok, ...(opt.headers || {}) } }); } catch { throw gErr("Google Drive'a ulaşılamadı. İnternet bağlantını kontrol et.", "net"); }
  if (r.status === 401) throw gErr("Google oturumunun süresi doldu.", "expired");
  if (r.status === 403) { let m = ""; try { m = (await r.json()).error?.message || ""; } catch {} throw gErr(/not been used|disabled/i.test(m) ? "Google Drive API bu projede açık değil (Google Cloud → API'ler → Google Drive API → Etkinleştir)." : /quota|storage/i.test(m) ? "Google Drive alanın dolu." : "Google Drive erişim izni verilmedi.", "denied"); }
  if (!r.ok) throw gErr("Google Drive isteği başarısız (" + r.status + ").", "http");
  return r;
}
async function driveFind(tok) {
  const q = encodeURIComponent(`name='${DRIVE_NAME}' and trashed=false`);
  const j = await (await dFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&orderBy=modifiedTime desc&pageSize=1&fields=files(id,modifiedTime,size)`, tok)).json();
  return j.files?.[0] || null;
}
async function driveUpload(tok, text) {
  const f = await driveFind(tok);
  if (f) {
    const j = await (await dFetch(`https://www.googleapis.com/upload/drive/v3/files/${f.id}?uploadType=media&fields=id,modifiedTime,size`, tok, { method: "PATCH", headers: { "content-type": "application/json" }, body: text })).json();
    return j;
  }
  const b = "akis" + Math.random().toString(36).slice(2);
  const body = `--${b}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: DRIVE_NAME, mimeType: "application/json", description: "Akış planlayıcı yedeği (görevler, listeler, alışkanlıklar, notlar)" })}\r\n--${b}\r\ncontent-type: application/json\r\n\r\n${text}\r\n--${b}--`;
  return (await dFetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime,size", tok, { method: "POST", headers: { "content-type": "multipart/related; boundary=" + b }, body })).json();
}
async function driveDownload(tok) {
  const f = await driveFind(tok);
  if (!f) throw gErr("Google Drive'da Akış yedeği bulunamadı. Önce bir yedek al.", "none");
  const text = await (await dFetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`, tok)).text();
  return { text, at: Date.parse(f.modifiedTime) || Date.now() };
}
// getText: o anki verinin yedek metni; dönüş: { st, meta, backup(), restore(), loaded, clearLoaded() }
function useDrive(notify, getText, hint) {
  const [meta, setMeta] = useState(() => driveStore.meta()); // { at, size } son yedek
  const [busy, setBusy] = useState(""); // "" | "backup" | "restore"
  const [loaded, setLoaded] = useState(null); // { text, at } geri yükleme için indirilen yedek
  const getRef = useRef(getText); getRef.current = getText;
  const token = async (pend) => {
    const t = driveStore.tok(); if (t) return t.t;
    if (GCAL_CLIENT) { driveRedirect(pend, hint); return null; }
    const { auth, a } = await gcalAuth();
    const p = new auth.GoogleAuthProvider(); p.addScope(DRIVE_SCOPE); if (hint) p.setCustomParameters({ login_hint: hint });
    const res = await auth.signInWithPopup(a, p);
    const cred = auth.GoogleAuthProvider.credentialFromResult(res);
    if (!cred?.accessToken) throw gErr("Google Drive izni alınamadı.", "denied");
    driveStore.setTok({ t: cred.accessToken, exp: Date.now() + 55 * 60 * 1000 }); auth.signOut(a).catch(() => {});
    return cred.accessToken;
  };
  const fail = (e) => {
    if (e?.code === "expired") driveStore.setTok(null);
    if (e?.code === "auth/popup-closed-by-user" || e?.code === "auth/cancelled-popup-request") return;
    notify?.(FB_MSG?.[e?.code] || e?.message || "Google Drive'a ulaşılamadı.", null, "err", "Google Drive");
  };
  const run = async (kind, retried) => {
    if (busy) return; setBusy(kind);
    try {
      const t = await token(kind); if (!t) return; // yönlendirmeye gitti
      if (kind === "backup") {
        const text = getRef.current();
        const j = await driveUpload(t, text);
        const m = { at: Date.parse(j.modifiedTime) || Date.now(), size: +j.size || text.length };
        driveStore.setMeta(m); setMeta(m); store.set("lastBackup", Date.now());
        notify?.(`${DRIVE_NAME} güncellendi`, null, "ok", "Google Drive'a yedeklendi");
      } else {
        const d = await driveDownload(t); setLoaded(d);
      }
    } catch (e) {
      if (e?.code === "expired" && !retried) { driveStore.setTok(null); setBusy(""); return run(kind, true); }
      fail(e);
    } finally { setBusy(""); }
  };
  // Google'dan yönlendirmeyle dönüldüyse bekleyen işi tamamla
  useEffect(() => {
    if (!driveReturn) return;
    if (driveReturn.err) { notify?.(driveReturn.err, null, "err", "Google Drive"); return; }
    if (driveReturn.pend === "backup" || driveReturn.pend === "restore") setTimeout(() => run(driveReturn.pend), 400);
  }, []);
  return { on: true, busy, meta, backup: () => run("backup"), restore: () => run("restore"), loaded, clearLoaded: () => setLoaded(null),
    forget: () => { const t = driveStore.tok(); if (t) fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(t.t), { method: "POST" }).catch(() => {}); driveStore.setTok(null); driveStore.setMeta(null); setMeta(null); notify?.("Google Drive bağlantısı kaldırıldı; Drive'daki yedek dosyası yerinde duruyor", null, "ok"); } };
}
function useGcal(notify) {
  const [d, setD] = useState(() => gcalStore.get()); // { email, cals, events, at }
  const [st, setSt] = useState(() => (gcalStore.get() ? (gcalStore.tok() ? "ok" : "expired") : "off")); // off | loading | ok | expired | error
  const [err, setErr] = useState("");
  const busy = useRef(false);
  const pull = useCallback(async (tok, quiet) => {
    if (busy.current) return; busy.current = true; if (!quiet) setSt("loading");
    try {
      const r = await gcalFetch(tok.t); const nd = { email: tok.email || r.primary || "", ...r };
      gcalStore.set(nd); setD(nd); setSt("ok"); setErr(""); return nd;
    } catch (e) {
      if (e.code === "expired") { gcalStore.setTok(null); setSt("expired"); }
      else { setSt("error"); setErr(e.message || "Google Takvim'e ulaşılamadı."); }
      if (!quiet) throw e;
    } finally { busy.current = false; }
  }, []);
  // Google'dan yönlendirmeyle dönüldüyse: sonucu göster
  useEffect(() => {
    if (!gcalReturn) return;
    if (gcalReturn.err) { setSt(gcalStore.get() ? "expired" : "error"); setErr(gcalReturn.err); notify?.(gcalReturn.err, null, "err", "Google Takvim"); return; }
    const tok = gcalStore.tok();
    if (tok) pull(tok).then((nd) => nd && notify?.(`${nd.events.length} etkinlik · ${nd.cals.length} takvim`, null, "ok", "Google Takvim bağlandı")).catch((e) => notify?.(e.message, null, "err", "Google Takvim"));
  }, []);
  // açılışta, sekmeye dönünce ve 15 dakikada bir: anahtar geçerliyse sessizce yenile
  useEffect(() => {
    const go = () => { const tok = gcalStore.tok(); if (tok && document.visibilityState === "visible") pull(tok, true); else if (!tok && gcalStore.get()) setSt("expired"); };
    go(); const iv = setInterval(go, 15 * 60 * 1000); document.addEventListener("visibilitychange", go);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", go); };
  }, [pull]);
  const connect = async () => {
    setErr("");
    if (GCAL_CLIENT) { setSt("loading"); return gcalRedirect(d?.email); }
    try {
      const { auth, a } = await gcalAuth();
      const p = new auth.GoogleAuthProvider(); p.addScope(GCAL_SCOPE);
      if (d?.email) p.setCustomParameters({ login_hint: d.email });
      const res = await auth.signInWithPopup(a, p);
      const cred = auth.GoogleAuthProvider.credentialFromResult(res);
      if (!cred?.accessToken) throw gErr("Google takvim izni alınamadı.", "denied");
      const tok = { t: cred.accessToken, exp: Date.now() + 55 * 60 * 1000, email: res.user.email || "" };
      gcalStore.setTok(tok); auth.signOut(a).catch(() => {});
      const nd = await pull(tok);
      notify?.(`${nd.events.length} etkinlik · ${nd.cals.length} takvim`, null, "ok", "Google Takvim bağlandı");
    } catch (e) {
      const m = FB_MSG[e.code] || e.message || "Google Takvim bağlanamadı.";
      if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") { setSt(d ? "expired" : "error"); setErr(m); notify?.(m, null, "err", "Google Takvim"); }
      else { setSt(d ? (gcalStore.tok() ? "ok" : "expired") : "off"); setErr("Google penceresi sonuç vermeden kapandı. iPhone'da ana ekrandan açtıysan Safari'de dene."); }
    }
  };
  const refresh = () => { const tok = gcalStore.tok(); return tok ? pull(tok).catch(() => {}) : connect(); };
  const disconnect = () => {
    const tok = gcalStore.tok();
    if (tok) fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(tok.t), { method: "POST" }).catch(() => {});
    gcalStore.set(null); gcalStore.setTok(null); setD(null); setSt("off"); setErr("");
    notify?.("Google Takvim bağlantısı kaldırıldı; etkinlikler bu cihazdan silindi", null, "ok");
  };
  return { st, err, email: d?.email || "", cals: d?.cals || [], events: d?.events || [], at: d?.at || 0, connect, refresh, disconnect };
}

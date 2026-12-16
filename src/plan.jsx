import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import {
  LuSun, LuCalendar, LuListTodo, LuFlame, LuNotebookPen, LuList, LuLightbulb, LuSettings, LuCircleHelp,
  LuPanelLeft, LuUser, LuMail, LuChevronDown, LuChevronLeft, LuChevronRight, LuChevronUp, LuShare, LuPlus, LuMenu, LuCheck, LuMic,
  LuSearch, LuCornerDownLeft, LuBell, LuX, LuTrash2, LuTriangleAlert, LuClock, LuFlag, LuRepeat, LuArrowRight,
  LuCalendarDays, LuPartyPopper, LuActivity, LuCloud, LuCloudOff, LuLogOut, LuRefreshCw, LuCopy, LuDownload, LuUpload, LuPencil,
  LuArchive, LuRotateCcw,
} from "react-icons/lu";
import {
  LuApple, LuBaby, LuBanknote, LuBath, LuBed, LuBeer, LuBike, LuBird, LuBookMarked, LuBookOpen, LuBrain, LuBriefcase, LuCake, LuCalculator, LuCalendarCheck, LuCamera, LuCar, LuCat, LuChartLine, LuCloudSun, LuCode, LuCoffee, LuCoins, LuCookingPot, LuCreditCard, LuDog, LuDroplet, LuDumbbell, LuFileText, LuFilm, LuFish, LuFlower2, LuFootprints, LuGamepad2, LuGift, LuGlobe, LuGraduationCap, LuGuitar, LuHandshake, LuHeart, LuHeartPulse, LuHouse, LuIceCreamCone, LuKeyRound, LuLanguages, LuLaptop, LuLeaf, LuMapPin, LuMegaphone, LuMessageCircle, LuMoon, LuMountain, LuMusic, LuNewspaper, LuPackage, LuPalette, LuPawPrint, LuPenTool, LuPhone, LuPiggyBank, LuPill, LuPizza, LuPlane, LuPlug, LuPresentation, LuReceipt, LuSalad, LuScissors, LuShieldCheck, LuShirt, LuShoppingBag, LuShoppingCart, LuSmartphone, LuSmile, LuSofa, LuSoup, LuSparkles, LuSprout, LuStar, LuStethoscope, LuStickyNote, LuStore, LuSyringe, LuTarget, LuTent, LuTreePine, LuTrophy, LuTruck, LuUmbrella, LuUsers, LuUtensils, LuVideo, LuWallet, LuWashingMachine, LuWaves, LuWine, LuWrench,
} from "react-icons/lu";

/* ───────── utils ───────── */
const AY = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const AY_L = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const GUN = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const GUN_L = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const hash = (a, b = 0, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const store = {
  get(k, d) { try { const v = localStorage.getItem("plan:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("plan:" + k, JSON.stringify(v)); } catch {} },
};
const usePersist = (k, d) => {
  const [v, setV] = useState(() => store.get(k, typeof d === "function" ? d() : d));
  useEffect(() => store.set(k, v), [k, v]);
  return [v, setV];
};
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const dow = (s) => (pd(s).getDay() + 6) % 7;
const weekStart = (s) => addDays(s, -dow(s));
const diffDays = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const hm = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const mhm = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const hhmm = (ts) => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const lower = (s) => s.toLocaleLowerCase("tr");
const dly = (s) => ({ "--d": `${s}s` });
const isTouch = () => { try { return matchMedia("(pointer:coarse)").matches; } catch { return false; } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dayLabel = (s, short) => {
  const t = today(), n = diffDays(t, s);
  if (n === 0) return "Bugün"; if (n === 1) return "Yarın"; if (n === -1) return "Dün";
  const d = pd(s);
  return short ? `${d.getDate()} ${AY[d.getMonth()]} ${GUN[dow(s)]}` : `${d.getDate()} ${AY_L[d.getMonth()]} ${GUN_L[dow(s)]}`;
};
const relMin = (m) => (m < 60 ? `${m} dk` : m % 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m / 60} sa`);

/* ───────── Turkish official holidays (Diyanet takvimine göre dini bayramlar) ───────── */
const HOL = (() => {
  const h = {};
  for (const y of [2025, 2026, 2027, 2028]) {
    h[`${y}-01-01`] = "Yılbaşı";
    h[`${y}-04-23`] = "Ulusal Egemenlik ve Çocuk Bayramı";
    h[`${y}-05-01`] = "Emek ve Dayanışma Günü";
    h[`${y}-05-19`] = "Atatürk'ü Anma, Gençlik ve Spor Bayramı";
    h[`${y}-07-15`] = "Demokrasi ve Millî Birlik Günü";
    h[`${y}-08-30`] = "Zafer Bayramı";
    h[`${y}-10-28`] = "Cumhuriyet Bayramı Arifesi (yarım gün)";
    h[`${y}-10-29`] = "Cumhuriyet Bayramı";
  }
  const rel = (arife, first, n, name) => {
    h[arife] = `${name} Arifesi (yarım gün)`;
    for (let i = 0; i < n; i++) { const k = addDays(first, i); h[k] = h[k] && !h[k].includes(name) ? `${name} ${i + 1}. Gün · ${h[k]}` : `${name} ${i + 1}. Gün`; }
  };
  rel("2026-03-19", "2026-03-20", 3, "Ramazan Bayramı");
  rel("2026-05-26", "2026-05-27", 4, "Kurban Bayramı");
  rel("2027-03-08", "2027-03-09", 3, "Ramazan Bayramı");
  rel("2027-05-15", "2027-05-16", 4, "Kurban Bayramı");
  return h;
})();

/* ───────── seed ───────── */
const LISTS0 = [
  { id: "kisisel", name: "Kişisel", color: "#0A84FF" },
  { id: "is", name: "İş", color: "#FF9F0A" },
  { id: "alisveris", name: "Alışveriş", color: "#30D158" },
];
function seedTasks() {
  const t = today(), nm = nowMin();
  const mk = (off, time, dur, title, list, extra = {}) => {
    const date = off == null ? null : addDays(t, off);
    const end = time ? hm(time) + dur : null;
    const past = off != null && (off < 0 || (off === 0 && end != null && end < nm - 20));
    return { id: uid() + title.length, title, date, time, dur, list, prio: 0, repeat: "none", note: "", done: past && hash(title.length, off + 9) < 0.85, doneAt: null, seed: true, ...extra };
  };
  const arr = [
    mk(0, "08:30", 45, "Sabah koşusu", "kisisel", { repeat: "weekdays" }),
    mk(0, "10:00", 30, "Ekip toplantısı", "is"),
    mk(0, "11:30", 60, "Tasarım incelemesi", "is", { prio: 1 }),
    mk(0, "13:00", 60, "Öğle yemeği · Deniz", "kisisel"),
    mk(0, "15:00", 60, "Müşteri sunumu", "is", { prio: 2 }),
    mk(0, "17:30", 30, "Market alışverişi", "alisveris"),
    mk(0, "19:00", 60, "Spor salonu", "kisisel"),
    mk(0, "21:30", 30, "Kitap · 30 sayfa", "kisisel", { repeat: "daily" }),
    mk(0, null, 0, "Elektrik faturasını öde", "is", { prio: 2 }),
    mk(0, null, 0, "Annemi ara", "kisisel"),
    mk(1, "09:30", 60, "Haftalık planlama", "is"),
    mk(1, "14:00", 45, "Diş hekimi", "kisisel", { prio: 1 }),
    mk(1, null, 0, "Süt, ekmek, yumurta", "alisveris"),
    mk(2, "11:00", 90, "Atölye çalışması", "is"),
    mk(2, "20:00", 120, "Sinema", "kisisel"),
    mk(3, "10:00", 30, "Bütçe gözden geçirme", "is"),
    mk(4, "18:00", 60, "Arkadaşlarla yemek", "kisisel"),
    mk(5, null, 0, "Kitaplığı düzenle", "kisisel"),
    mk(-1, "16:00", 60, "Rapor taslağı", "is"),
    mk(-1, null, 0, "Kargo gönder", "kisisel", { done: false }),
    mk(-2, "09:00", 30, "Doktor randevusu al", "kisisel"),
    mk(null, null, 0, "Yeni dil öğrenmeye başla", "kisisel"),
    mk(null, null, 0, "Portfolyoyu güncelle", "is", { prio: 1 }),
  ];
  return arr.map((x) => (x.done ? { ...x, doneAt: x.date ? pd(x.date).getTime() + (x.time ? (hm(x.time) + x.dur) * 6e4 : 12 * 36e5) : Date.now() } : x));
}
function seedHabits() {
  const t = today();
  const mk = (name, color, rate, k) => {
    const log = {};
    for (let i = 1; i < 120; i++) if (hash(i, k, 3) < rate) log[addDays(t, -i)] = true;
    return { id: uid() + k, name, color, log };
  };
  return [mk("8 bardak su", "#64D2FF", 0.8, 1), mk("Kitap oku", "#BF5AF2", 0.65, 2), mk("Yürüyüş", "#30D158", 0.55, 3), mk("Meditasyon", "#FF9F0A", 0.4, 4)];
}
const LVL = ["var(--cell0)", "color-mix(in srgb, var(--acc) 30%, var(--cell0))", "color-mix(in srgb, var(--acc) 60%, var(--cell0))", "var(--acc)", "var(--l4)"];
const ACCENTS = [["Mavi", "#0A84FF"], ["Mor", "#BF5AF2"], ["Pembe", "#FF375F"], ["Kırmızı", "#FF453A"], ["Turuncu", "#FF9F0A"], ["Sarı", "#E6B800"], ["Yeşil", "#30D158"], ["Grafit", "#8E8E93"]];
const LIST_COLORS = ["#0A84FF", "#FF9F0A", "#30D158", "#BF5AF2", "#FF375F", "#64D2FF", "#E6B800", "#8E8E93"];

/* ───────── task status ───────── */
function status(t, nowD = today(), nm = nowMin()) {
  if (t.done) return "d";
  if (!t.date) return "u";
  if (t.date < nowD) return "m";
  if (t.date > nowD) return "u";
  if (t.time) { const s = hm(t.time), e = s + (t.dur || 30); if (nm >= e) return "m"; if (nm >= s) return "r"; }
  return "u";
}
const ST_LABEL = { d: "Tamamlandı", m: "Gecikti", r: "Şimdi", u: "Bekliyor" };
const ST_COLOR = { d: "var(--acc)", m: "var(--orange)", r: "var(--green)", u: "var(--tx2)" };
const sortTasks = (a, b) => (a.date || "9999").localeCompare(b.date || "9999") || (a.time ? 0 : 1) - (b.time ? 0 : 1) || (a.time || "").localeCompare(b.time || "") || b.prio - a.prio;

/* ───────── quick-add parser (Türkçe doğal dil) ───────── */
const GUN_TOK = ["pazartesi", "salı", "çarşamba", "perşembe", "cuma", "cumartesi", "pazar"];
const AY_TOK = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
/* Konuşma dilindeki saatler: "onda", "yarın dokuz buçukta", "üçe çeyrek kala", "akşam yedide", "10'da" → "saat HH:MM" */
const TNW = "(?:(?:on|yirmi)\\s?(?:bir|iki|üç|dör[td]|beş|altı|yedi|sekiz|dokuz)|on|yirmi|bir|iki|üç|dör[td]|beş|altı|yedi|sekiz|dokuz|\\d{1,2})";
const tNum = (w) => {
  w = lower(w).replace(/\s/g, ""); if (/^\d+$/.test(w)) return +w;
  let n = 0; if (w.startsWith("yirmi")) { n = 20; w = w.slice(5); } else if (w.startsWith("on")) { n = 10; w = w.slice(2); }
  return n + ({ bir: 1, iki: 2, "üç": 3, "dörd": 4, "dört": 4, "beş": 5, "altı": 6, yedi: 7, sekiz: 8, dokuz: 9 }[w] || 0);
};
let spokenRe = null, spokenRe2 = null;
function spokenTime(text) {
  spokenRe ??= new RegExp(
    `(^|[,;.]\\s*|(?:^|\\s)(?:saat|yarın|bugün|ve|sonra|${GUN_TOK.join("|")})[a-zçğıöşü]*\\s+)` +
    `(?:(sabah|öğleden\\s+sonra|öğlen?|akşam|gece)\\s+)?(?:saat\\s+)?(${TNW})` +
    `(\\s*buçuk(?:ta|da)|[a-zçğıöşü'’]{0,3}\\s+çeyrek\\s+geçe|[a-zçğıöşü'’]{0,3}\\s+çeyrek\\s+kala|\\s+(otuz|kırk\\s?beş|on\\s?beş|yirmi|kırk|elli|\\d{2})(?:da|de|ta|te)|['’]?(?:da|de|ta|te)|\\s+(?:da|de|ta|te))(?=[\\s,.!?;]|$)`, "gi");
  return text.replace(spokenRe, (all, pre, per, hw, form, mw) => {
    let h = tNum(hw), m = 0;
    if (/buçuk/i.test(form)) m = 30;
    else if (/geçe/i.test(form)) m = 15;
    else if (/kala/i.test(form)) { h -= 1; m = 45; }
    else if (mw) m = tNum(mw.replace(/otuz/i, "30").replace(/kırk\s?beş/i, "45").replace(/kırk/i, "40").replace(/elli/i, "50"));
    if (h < 0 || h > 23 || m > 59) return all;
    const P = lower(per || "");
    if (/akşam|sonra/.test(P) && h < 12) h += 12;
    else if (P === "gece" && h >= 7 && h < 12) h += 12;
    else if (P === "gece" && h === 12) h = 0;
    else if (/öğle/.test(P) && h < 6) h += 12;
    else if (!P && h >= 1 && h <= 6) h += 12;
    if (h === 24) h = 0;
    return `${pre}saat ${pad(h)}:${pad(m)}`;
  }).replace(spokenRe2 ??= new RegExp(`(^|\\s)saat\\s+(${TNW})(\\s+buçuk)?(?=[\\s,!?;]|\\.(?!\\d)|$)(?![\\s]*(?:dk|dakika|saat|sa)\\b)`, "gi"), (all, pre, hw, bu) => {
    if (/[:.]\d/.test(all)) return all;
    let h = tNum(hw); if (h < 0 || h > 23) return all;
    if (h >= 1 && h <= 6) h += 12;
    return `${pre}saat ${pad(h)}:${bu ? "30" : "00"}`;
  }).replace(/(^|\s)öğlen(?=[\s,.!?;]|$)(?!\s+saat)/gi, "$1saat 12:00");
}
function parseQuick(text, lists, defList) {
  let s = " " + spokenTime(text) + " ";
  const out = { date: null, time: null, dur: null, list: defList, prio: 0, repeat: "none" };
  const take = (re, fn) => { const m = s.match(re); if (m) { fn(m); s = s.replace(m[0], " "); } return !!m; };
  const t = today();
  take(/\s(!{1,3})(?=\s)/, (m) => (out.prio = m[1].length >= 2 ? 2 : 1));
  take(/\s(acil)(?=\s)/i, () => (out.prio = 2));
  take(/\s(önemli|yüksek)(?=\s)/i, () => (out.prio = Math.max(out.prio, 1)));
  take(/\s(düşük|önemsiz)(?=\s)/i, () => (out.prio = -1));
  take(/\s#(\S+)/, (m) => { const l = lists.find((x) => lower(x.name).startsWith(lower(m[1])) || x.id.startsWith(lower(m[1]))); if (l) out.list = l.id; });
  take(/\sher\s+gün(?=\s)/i, () => (out.repeat = "daily"));
  take(/\sher\s+hafta(?=\s)/i, () => (out.repeat = "weekly"));
  take(/\shafta\s+içi(?=\s)/i, () => (out.repeat = "weekdays"));
  take(/\s(\d+(?:[.,]\d)?)\s*(dk|dakika|saat|sa)(?=\s)(?!\s*\d)/i, (m) => { const v = parseFloat(m[1].replace(",", ".")); out.dur = /^(dk|dakika)$/i.test(m[2]) ? Math.round(v) : Math.round(v * 60); });
  take(/\s(?:saat\s*)?([01]?\d|2[0-3])[:.]([0-5]\d)(?:['’]?(?:de|da|te|ta)|\s+(?:de|da|te|ta))?(?=\s)/i, (m) => (out.time = `${pad(+m[1])}:${m[2]}`)) ||
    take(/\ssaat\s*([01]?\d|2[0-3])(?:'?(?:de|da|te|ta))?(?=\s)/i, (m) => (out.time = `${pad(+m[1])}:00`));
  take(/\s(bugün|bu\s+akşam|akşam)(?=\s)/i, (m) => { out.date = t; if (/akşam/i.test(m[1]) && !out.time) out.time = "19:00"; }) ||
    take(/\s(yarın)(?=\s)/i, () => (out.date = addDays(t, 1))) ||
    take(/\s(öbür\s+gün|ertesi\s+gün)(?=\s)/i, () => (out.date = addDays(t, 2))) ||
    take(/\shaftaya(?=\s)/i, () => (out.date = addDays(t, 7))) ||
    take(new RegExp(`\\s(\\d{1,2})\\s+(${AY_TOK.join("|")}|${AY.map(lower).join("|")})[a-zçğıöşü]*(?=\\s)`, "i"), (m) => {
      const mi = AY_TOK.findIndex((a) => lower(m[2]).startsWith(a.slice(0, 3)));
      let y = new Date().getFullYear(); let d = `${y}-${pad(mi + 1)}-${pad(+m[1])}`; if (d < t) d = `${y + 1}-${pad(mi + 1)}-${pad(+m[1])}`; out.date = d;
    }) ||
    take(/\s(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?=\s)/, (m) => {
      const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : new Date().getFullYear(); out.date = `${y}-${pad(+m[2])}-${pad(+m[1])}`;
    }) ||
    take(new RegExp(`\\s(${GUN_TOK.join("|")})(?:\\s*günü)?(?=\\s)`, "i"), (m) => {
      const i = GUN_TOK.indexOf(lower(m[1])); let n = (i - dow(t) + 7) % 7; out.date = addDays(t, n);
    });
  if (out.time && !out.date) out.date = t;
  if (out.time && !out.dur) out.dur = 30;
  out.title = s.replace(/\s+/g, " ").trim().replace(/^[,;.\-–]+\s*|\s*[,;.]+$/g, "");
  return out;
}

/* ───────── shared bits ───────── */
function useNow(ms = 1000, on = true) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { if (!on) return; const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms, on]);
  return n;
}
function Num({ v, fmt = (x) => x }) {
  const [shown, setShown] = useState(v);
  const [bump, setBump] = useState(0);
  const from = useRef(v);
  useEffect(() => {
    if (from.current === v) return;
    const a = from.current, t0 = performance.now(); let raf;
    const step = (t) => { const p = Math.min(1, (t - t0) / 550), e = 1 - Math.pow(1 - p, 3); setShown(a + (v - a) * e); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); from.current = v; setBump((b) => b + 1);
    return () => cancelAnimationFrame(raf);
  }, [v]);
  return <span className="num" key={bump}>{fmt(Math.round(shown))}</span>;
}
const Glyph = ({ size = 14, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 14 14"><rect x="1.5" y="2.5" width="11" height="10" rx="2.2" fill="none" stroke={color} strokeWidth="1.5" /><path d="M1.5 5.6h11M4.5 1.2v2.6M9.5 1.2v2.6" stroke={color} strokeWidth="1.5" strokeLinecap="round" /><circle cx="7" cy="9" r="1.4" fill={color} /></svg>
);

/* Akış logosu (Akan Kareler) */
function AppLogo({ size = 48 }) {
  const id = "al" + React.useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ display: "block" }}>
      <defs><linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3a44"/><stop offset="1" stopColor="#111115"/></linearGradient>
<radialGradient id={`${id}g`} cx="0.3" cy="0.9" r="0.8"><stop offset="0" stopColor="#0A84FF" stopOpacity="0.45"/><stop offset="1" stopColor="#0A84FF" stopOpacity="0"/></radialGradient></defs><rect width="100" height="100" rx="22.5" fill={`url(#${id}b)`}/><rect width="100" height="100" rx="22.5" fill={`url(#${id}g)`}/>

<rect x="14.5" y="43" width="14" height="14" rx="4" fill="#0A84FF" opacity="0.55"/>
<rect x="33.5" y="43" width="14" height="14" rx="4" fill="#0A84FF"/>
<rect x="52.5" y="43" width="14" height="14" rx="4" fill="#FF9F0A"/>
<line x1="69" y1="35" x2="69" y2="65" stroke="#FF453A" strokeWidth="2" strokeLinecap="round"/>
<circle cx="69" cy="34" r="2.4" fill="#FF453A"/>
<rect x="72.5" y="44" width="12" height="12" rx="3.2" fill="#24242b" stroke="#30D158" strokeWidth="2.6"/>
    </svg>
  );
}
const Lights = ({ onClose, onMin, onZoom }) => (
  <div className="lights">
    <button className="light r" onClick={onClose} aria-label="Kapat"><svg width="6" height="6" viewBox="0 0 6 6"><path d="M.8.8l4.4 4.4M5.2.8L.8 5.2" stroke="#4d0000" strokeWidth="1.2" /></svg></button>
    <button className="light y" onClick={onMin} aria-label="Küçült"><svg width="7" height="2" viewBox="0 0 7 2"><path d="M.5 1h6" stroke="#5a3a00" strokeWidth="1.3" /></svg></button>
    <button className="light g" onClick={onZoom} aria-label="Büyüt"><svg width="6" height="6" viewBox="0 0 6 6"><path d="M.6 2.6V.6h2zM5.4 3.4v2h-2z" fill="#0a4a00" /></svg></button>
  </div>
);
const ListIcon = ({ color, sm }) => (
  <div className={`appi ${sm ? "sm" : ""}`} style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${color} 75%, #fff), ${color})` }}><LuList size={sm ? 12 : 16} strokeWidth={2.4} /></div>
);
/* ── görev ve not ikonları: konuya göre renkli simgeler ── */
const ICON_GROUPS = [
  ["İş & Okul", [["is", LuBriefcase, "#0A84FF", "İş"], ["laptop", LuLaptop, "#5E5CE6", "Bilgisayar"], ["sunum", LuPresentation, "#FF9F0A", "Sunum"], ["eposta", LuMail, "#0A84FF", "E-posta"], ["telefon", LuPhone, "#30D158", "Telefon"], ["toplanti", LuUsers, "#5AC8FA", "Toplantı"], ["anlasma", LuHandshake, "#FF9F0A", "Anlaşma"], ["grafik", LuChartLine, "#34C759", "Rapor"], ["hesap", LuCalculator, "#8E8E93", "Hesap"], ["kod", LuCode, "#5E5CE6", "Kod"], ["belge", LuFileText, "#64D2FF", "Belge"], ["duyuru", LuMegaphone, "#FF453A", "Duyuru"], ["okul", LuGraduationCap, "#5856D6", "Okul"], ["kitap", LuBookOpen, "#FF9F0A", "Kitap"], ["dil", LuLanguages, "#32ADE6", "Dil"], ["tasarim", LuPenTool, "#BF5AF2", "Tasarım"]]],
  ["Ev & Günlük", [["ev", LuHouse, "#FF9F0A", "Ev"], ["koltuk", LuSofa, "#AC8E68", "Salon"], ["camasir", LuWashingMachine, "#64D2FF", "Çamaşır"], ["banyo", LuBath, "#5AC8FA", "Banyo"], ["uyku", LuBed, "#5E5CE6", "Uyku"], ["tamir", LuWrench, "#8E8E93", "Tamir"], ["fatura", LuPlug, "#FFD60A", "Elektrik"], ["anahtar", LuKeyRound, "#FFD60A", "Anahtar"], ["kargo", LuPackage, "#AC8E68", "Kargo"], ["tasima", LuTruck, "#FF9F0A", "Taşıma"], ["magaza", LuStore, "#FF375F", "Mağaza"], ["market", LuShoppingCart, "#30D158", "Market"], ["alisveris", LuShoppingBag, "#FF375F", "Alışveriş"], ["giyim", LuShirt, "#BF5AF2", "Giyim"], ["kuafor", LuScissors, "#FF6482", "Kuaför"]]],
  ["Sağlık & Spor", [["spor", LuDumbbell, "#FF453A", "Spor"], ["nabiz", LuHeartPulse, "#FF375F", "Sağlık"], ["yuruyus", LuFootprints, "#FF9F0A", "Yürüyüş"], ["bisiklet", LuBike, "#30D158", "Bisiklet"], ["doktor", LuStethoscope, "#64D2FF", "Doktor"], ["ilac", LuPill, "#FF6482", "İlaç"], ["asi", LuSyringe, "#5AC8FA", "Aşı"], ["su", LuDroplet, "#0A84FF", "Su"], ["zihin", LuBrain, "#FF6482", "Zihin"], ["mutlu", LuSmile, "#FFD60A", "Keyif"], ["gece", LuMoon, "#5E5CE6", "Gece"]]],
  ["Yemek", [["yemek", LuUtensils, "#FF9F0A", "Yemek"], ["kahve", LuCoffee, "#AC8E68", "Kahve"], ["pizza", LuPizza, "#FF6B3D", "Pizza"], ["salata", LuSalad, "#30D158", "Salata"], ["corba", LuSoup, "#FF9F0A", "Çorba"], ["tencere", LuCookingPot, "#8E8E93", "Yemek yap"], ["elma", LuApple, "#FF453A", "Meyve"], ["pasta", LuCake, "#FF6482", "Pasta"], ["dondurma", LuIceCreamCone, "#FF6482", "Tatlı"], ["sarap", LuWine, "#BF5AF2", "Akşam"], ["bira", LuBeer, "#FFD60A", "Buluşma"]]],
  ["Para", [["cuzdan", LuWallet, "#30D158", "Cüzdan"], ["bozuk", LuCoins, "#FFD60A", "Ödeme"], ["nakit", LuBanknote, "#34C759", "Nakit"], ["kart", LuCreditCard, "#0A84FF", "Kart"], ["birikim", LuPiggyBank, "#FF6482", "Birikim"], ["fis", LuReceipt, "#8E8E93", "Fiş"]]],
  ["Seyahat & Dışarı", [["ucak", LuPlane, "#0A84FF", "Uçak"], ["araba", LuCar, "#FF453A", "Araba"], ["konum", LuMapPin, "#FF375F", "Konum"], ["dunya", LuGlobe, "#32ADE6", "Seyahat"], ["dag", LuMountain, "#30D158", "Doğa"], ["kamp", LuTent, "#FF9F0A", "Kamp"], ["deniz", LuWaves, "#0A84FF", "Deniz"], ["orman", LuTreePine, "#30D158", "Orman"], ["semsiye", LuUmbrella, "#5E5CE6", "Yağmur"], ["hava", LuCloudSun, "#FFD60A", "Hava"]]],
  ["Eğlence & Sosyal", [["muzik", LuMusic, "#FF375F", "Müzik"], ["gitar", LuGuitar, "#FF9F0A", "Gitar"], ["film", LuFilm, "#BF5AF2", "Film"], ["oyun", LuGamepad2, "#5E5CE6", "Oyun"], ["foto", LuCamera, "#8E8E93", "Fotoğraf"], ["sanat", LuPalette, "#FF9F0A", "Sanat"], ["hediye", LuGift, "#FF453A", "Hediye"], ["parti", LuPartyPopper, "#FFD60A", "Kutlama"], ["kalp", LuHeart, "#FF375F", "Sevgi"], ["yildiz", LuStar, "#FFD60A", "Önemli"], ["parilti", LuSparkles, "#BF5AF2", "Özel"], ["mesaj", LuMessageCircle, "#30D158", "Mesaj"], ["video", LuVideo, "#FF453A", "Görüntülü"], ["mobil", LuSmartphone, "#8E8E93", "Telefon işi"], ["haber", LuNewspaper, "#8E8E93", "Haber"]]],
  ["Doğa & Aile", [["yaprak", LuLeaf, "#30D158", "Bitki"], ["filiz", LuSprout, "#34C759", "Bahçe"], ["cicek", LuFlower2, "#FF6482", "Çiçek"], ["pati", LuPawPrint, "#AC8E68", "Evcil"], ["kopek", LuDog, "#AC8E68", "Köpek"], ["kedi", LuCat, "#FF9F0A", "Kedi"], ["kus", LuBird, "#5AC8FA", "Kuş"], ["balik", LuFish, "#0A84FF", "Balık"], ["bebek", LuBaby, "#FF6482", "Bebek"]]],
  ["Hedef & Zaman", [["hedef", LuTarget, "#FF453A", "Hedef"], ["odul", LuTrophy, "#FFD60A", "Başarı"], ["bayrak", LuFlag, "#FF9F0A", "Kilometre taşı"], ["alev", LuFlame, "#FF6B3D", "Seri"], ["fikir", LuLightbulb, "#FFD60A", "Fikir"], ["guven", LuShieldCheck, "#30D158", "Güvenlik"], ["randevu", LuCalendarCheck, "#0A84FF", "Randevu"], ["saat", LuClock, "#8E8E93", "Süre"], ["isaret", LuBookMarked, "#FF9F0A", "Kaydet"], ["not", LuStickyNote, "#FFD60A", "Not"]]]
];
const ICONS = Object.fromEntries(ICON_GROUPS.flatMap(([, a]) => a.map(([k, I, c, l]) => [k, { I, c, l }])));
const IconTile = ({ k, sm, size }) => {
  const ic = ICONS[k]; if (!ic) return null; const { I, c } = ic;
  return <div className={`appi ${sm ? "sm" : ""}`} style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${c} 72%, #fff), ${c})`, ...(size ? { width: size, height: size, borderRadius: size * 0.26 } : null) }}><I size={size ? size * 0.56 : sm ? 12 : 17} strokeWidth={2.2} /></div>;
};
const IconGlyph = ({ k, size = 14 }) => { const ic = ICONS[k]; if (!ic) return null; const { I, c } = ic; return <I className="iglyph" size={size} strokeWidth={2.2} style={{ color: c }} />; };
const TaskIcon = ({ x, color, sm }) => (x?.icon && ICONS[x.icon] ? <IconTile k={x.icon} sm={sm} /> : <ListIcon color={color} sm={sm} />);
function IconPicker({ value, onPick }) {
  return (
    <div className="ipick">
      <button className={`ipk none ${!value ? "on" : ""}`} onClick={() => onPick(null)} aria-label="İkon yok" title="İkon yok"><LuX size={15} /></button>
      {ICON_GROUPS.map(([g, a]) => (
        <div key={g} className="ipg"><small>{g}</small>
          <div className="ipgrid">{a.map(([k, , , l]) => <button key={k} className={`ipk ${value === k ? "on" : ""}`} onClick={() => onPick(k)} title={l} aria-label={l}><IconTile k={k} size={30} /></button>)}</div>
        </div>
      ))}
    </div>
  );
}
/* arşiv: görevleri gzip + base64 ile sıkıştırarak sakla (bulut belgesinde yer kaplamasın) */
const canGz = typeof CompressionStream !== "undefined";
async function gzPack(obj) {
  const str = JSON.stringify(obj);
  if (!canGz) return { j: str };
  const buf = await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
  const u = new Uint8Array(buf); let bin = "";
  for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return { z: btoa(bin) };
}
async function gzUnpack(c) {
  if (c.j) return JSON.parse(c.j);
  const u = Uint8Array.from(atob(c.z), (ch) => ch.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
}
/* telefonda sayfa başlığının solundaki menü düğmesi (soldaki çekmeceyi açar) */
const DrawerCtx = React.createContext(null);
const PageMenu = () => { const open = React.useContext(DrawerCtx); return open ? <button className="pmenu only-narrow" onClick={open} aria-label="Menüyü aç" title="Menü"><LuMenu size={18} strokeWidth={2.2} /></button> : null; };
const Check = ({ on, color = "var(--acc)", onClick, label }) => (
  <button className={`ck ${on ? "on" : ""}`} style={{ "--cc": color }} onClick={(e) => { e.stopPropagation(); onClick?.(); }} aria-label={label || (on ? "Tamamlanmadı olarak işaretle" : "Tamamla")} aria-pressed={on}>
    <LuCheck size={11} strokeWidth={3.6} />
  </button>
);
/* öncelik: 2 Acil · 1 Yüksek · 0 Normal · -1 Düşük */
const PRIOS = [
  [2, "Acil", LuFlame, "var(--red)"],
  [1, "Yüksek", LuTriangleAlert, "var(--orange)"],
  [0, "Normal", LuFlag, "#0A84FF"],
  [-1, "Düşük", LuFlag, "#8E8E93"],
];
const prioOf = (n) => PRIOS.find((p) => p[0] === Math.max(-1, Math.min(2, n || 0)));
function Flame({ size = 12 }) {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg className="fire" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={`fo${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff2d1a" /><stop offset=".55" stopColor="#ff6a13" /><stop offset="1" stopColor="#ffb020" /></linearGradient>
        <linearGradient id={`fi${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fff3b0" /><stop offset="1" stopColor="#ffc93a" /></linearGradient>
      </defs>
      <path className="fo" fill={`url(#fo${id})`} d="M12.3 1.5c.6 3.1 2.6 4.6 4.4 6.9 1.6 2.1 2.6 4.4 2.3 7-.4 3.9-3.4 7-7.2 7-3.9 0-7-3-7.1-6.9-.1-2.6 1-4.7 2.6-6.6.3 1.7 1 2.9 2.2 3.6-.5-3.6.6-7 2.8-11z" />
      <path className="fi" fill={`url(#fi${id})`} d="M12.2 11.2c1.5 1.5 3.1 3.3 2.9 5.6-.2 1.9-1.5 3.3-3.1 3.3s-3-1.3-3.1-3.1c-.1-1.5.7-2.7 1.6-3.7.1.9.5 1.6 1.2 2-.3-1.4 0-2.8.5-4.1z" />
    </svg>
  );
}
const PrioIcon = ({ n, size = 12 }) => { const [v, , I, c] = prioOf(n); if (v === 2) return <Flame size={size + 2} />; return <I size={size} strokeWidth={2.4} color={c} fill={v <= 0 ? c : "none"} fillOpacity={v <= 0 ? 0.25 : 0} />; };
const Prio = ({ n }) => { if (!n) return null; const [, l] = prioOf(n); return <span className={`prio p${Math.max(-1, Math.min(2, n || 0))}`} title={`Öncelik: ${l}`}><PrioIcon n={n} size={12} /></span>; };

function MenuList({ items, close, style, cls = "mbmenu" }) {
  return (
    <div className={cls} style={style} onMouseDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      {items.map((it, i) => it.sep ? <hr key={i} /> : (
        <button key={i} disabled={it.disabled} className={it.danger ? "danger" : ""} onClick={() => { close(); it.run && it.run(); }}>
          {it.check && <LuCheck className="ck2" size={12} />}{it.label}{it.k && <span className="k">{it.k}</span>}
        </button>
      ))}
    </div>
  );
}
function MenuBar({ menus, clock }) {
  const [open, setOpen] = useState(null);
  const refs = useRef({});
  useEffect(() => { if (!open) return; const off = () => setOpen(null); addEventListener("mousedown", off); return () => removeEventListener("mousedown", off); }, [open]);
  const pos = (k) => { const r = refs.current[k]?.getBoundingClientRect(); return r ? { left: r.left, top: 26 } : {}; };
  return (
    <div className="menubar">
      {menus.map((m, i) => (
        <button key={m.label} ref={(el) => (refs.current[m.label] = el)} className={`mb-item ${i === 0 ? "app" : ""} ${open === m.label ? "open" : ""}`}
          onMouseDown={(e) => { e.stopPropagation(); setOpen(open === m.label ? null : m.label); }} onMouseEnter={() => open && setOpen(m.label)}>{m.label}</button>
      ))}
      {open && <MenuList items={menus.find((m) => m.label === open).items} close={() => setOpen(null)} style={pos(open)} />}
      <div className="mb-right"><LuBell size={13} /><span>{clock}</span></div>
    </div>
  );
}

/* scroller with pull-to-refresh on touch */
function Scroller({ children, onRefresh, dir, innerRef }) {
  const ref = useRef(null);
  const st = useRef(null);
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (innerRef) innerRef.current = ref.current; });
  // sayfa kayınca üstteki yüzen düğmelerin arkasına içerik solarak girsin (kaydırma kenarı efekti)
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const m = el.closest(".main"); let on = false;
    const f = () => { const v = el.scrollTop > 28; if (v !== on) { on = v; m?.classList.toggle("scrolled", v); } };
    f(); el.addEventListener("scroll", f, { passive: true });
    return () => { el.removeEventListener("scroll", f); m?.classList.remove("scrolled"); };
  }, []);
  // açılır pencereler, saat seçici ve menüler içindeki kaydırmalar aşağı çekip yenilemeyi tetiklemez
  const NO_PTR = ".cal-body,.no-ptr,.tsheet-bg,.qa-menu,.wheel,.sheet,.sheet-scrim,.spot,.spot-scrim,.ctx";
  const start = (e) => { st.current = null; if (ref.current.scrollTop <= 0 && !busy && !e.target.closest?.(NO_PTR)) st.current = e.touches[0].clientY; };
  const move = (e) => {
    if (st.current == null) return;
    if (e.target.closest?.(NO_PTR)) { st.current = null; setPull(0); return; }
    const dy = e.touches[0].clientY - st.current;
    if (dy <= 0 || ref.current.scrollTop > 0) { setPull(0); return; }
    const p = Math.min(100, dy * 0.45);
    if (p >= 64 && pull < 64) navigator.vibrate?.(10);
    setPull(p);
  };
  const end = () => {
    st.current = null;
    if (pull >= 64) { setBusy(true); setPull(56); onRefresh(); setTimeout(() => { setBusy(false); setPull(0); }, 800); } else setPull(0);
  };
  return (
    <>
      <div className={`ptr ${busy ? "busy" : ""}`} style={{ opacity: Math.min(1, pull / 50), transform: `translate(-50%, ${pull - 36}px) rotate(${busy ? 0 : pull * 4}deg)` }}><span /></div>
      <div className="content page" ref={ref} style={{ "--dx": `${dir * 16}px`, transform: pull ? `translateY(${pull}px)` : undefined, transition: st.current != null ? "none" : "transform .35s cubic-bezier(.2,.8,.2,1)" }}
        onTouchStart={start} onTouchMove={move} onTouchEnd={end}>{children}</div>
    </>
  );
}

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
const APPCHECK_KEY = "6LevA0kuAAAAAAgPfSsoVpcq3FbDtrr68nDugMCI"; // Fraud Defense (reCAPTCHA Enterprise) site anahtarı (gizli değil)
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
    const [{ app, fs, db }, m, reg] = await Promise.all([fbLoad(), msgLoad(), navigator.serviceWorker.ready]);
    const token = await m.getToken(m.getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
    if (!token) throw Object.assign(Error("Bildirim anahtarı alınamadı."), { code: "push/token" });
    const h = tokHash(token);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Istanbul";
    await fs.setDoc(fs.doc(db, PUSH, uid), { tokens: { [h]: { t: token, ua: navigator.userAgent.slice(0, 140), at: Date.now() } }, tz }, { merge: true });
    store.set("pushTok", h);
    return h;
  },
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
  organize: async (text, { lists, icons }) => {
    const k = "aiUse:" + today(), used = store.get(k, 0) || 0;
    if (used >= AI_DAILY) throw Object.assign(Error("Bugünkü yapay zekâ düzenleme hakkın doldu (günde " + AI_DAILY + ")."), { user: true });
    const now = new Date(), t = today();
    const gun = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"][now.getDay()];
    const prompt = `Sen Türkçe bir planlayıcı uygulamasının asistanısın. Kullanıcının hızlı ekleme kutusuna yazdığı metni görev ve not kayıtlarına ayır.
Bugün: ${t} (${gun}), saat ${mhm(now.getHours() * 60 + now.getMinutes())}.
Listeler (id: ad): ${lists.map((l) => l.id + ": " + l.name).join(", ")}.
İkonlar (anahtar: anlam): ${icons}.

Kurallar:
- Metni anlamlı parçalara böl; her parça ayrı bir kayıt olsun (virgül, "ve", "sonra", nokta gibi yerlerden).
- Saati ya da günü olan yapılacak iş → tur "gorev". Saati de günü de olmayan her şey (alışveriş kalemleri dahil) → tur "not"; birden çok alışveriş kalemi tek not olabilir ("Süt ve ekmek al"). Saati/tarihi olmayan kısa şeyler, hatırlatmalar, alışveriş kalemleri, bilgiler → tur "not".
- baslik: kısa, düzgün yazılmış, büyük harfle başlayan Türkçe ifade; kullanıcının ağzından yaz ("anneni ara" → "Annemi ara"). Not için tam cümle olabilir, nokta koyma.
- Başta söylenen gün ("yarın", "cuma" vb.) yeni bir gün söylenene kadar sonraki parçalar için de geçerlidir ("Yarın birde yemek ye, onda postaneye git" → ikisi de yarın).
- tarih: YYYY-MM-DD. "yarın", "cuma", "haftaya" gibi ifadeleri bugüne göre çöz. Görevde tarih yoksa ama saat varsa bugünü kullan (saat geçtiyse yine bugün). Not için tarih yoksa boş bırak.
- saat: 24 saat HH:MM. "9.30" → "09:30"; "akşam 7" → "19:00"; "öğlen" → "12:00". Saat yoksa boş.
- Metin sesle yazılmış olabilir; saatler yazıyla gelebilir: "onda" → "10:00", "dokuz buçukta" → "09:30", "üçe çeyrek kala" → "14:45", "dokuzu çeyrek geçe" → "09:15". Sabah/akşam belirtilmemişse 1–6 arası saatleri öğleden sonra say ("ikide" → "14:00"). Metin içinde "saat 10:00" gibi düzeltilmiş bir saat varsa onu kullan.
- sure: dakika; belirtilmemişse 0.
- liste: yukarıdaki id'lerden en uygunu (iş → is, alışveriş → alisveris vb.); emin değilsen "kisisel".
- oncelik: 0 normal; "önemli", "öncelikli" → 1; "acil", "çok önemli", "hemen" → 2; "önemsiz", "boş vaktinde" → -1.
- ikon: yukarıdaki anahtarlardan konuya en uygun olan; uygun yoksa boş.
- Uydurma bilgi ekleme; metinde olmayan tarih/saat verme.

Yalnızca şu JSON'u döndür: {"kayitlar":[{"tur":"gorev"|"not","baslik":"","tarih":"","saat":"","sure":0,"liste":"","oncelik":0,"ikon":""}]}

Metin: """${String(text).slice(0, 800)}"""`;
    const { ai, inst } = await aiLoad();
    const errs = [];
    for (const model of AI_MODELS) {
      try {
        const m = ai.getGenerativeModel(inst, { model, generationConfig: { responseMimeType: "application/json", temperature: 0.2 } });
        const r = await Promise.race([m.generateContent(prompt), new Promise((_, rej) => setTimeout(() => rej(Error("timeout")), 20000))]);
        const raw = r.response.text().trim().replace(/^```(?:json)?|```$/g, "");
        const j = JSON.parse(raw);
        store.set(k, used + 1);
        return Array.isArray(j?.kayitlar) ? j.kayitlar : Array.isArray(j) ? j : [];
      } catch (e) { const w = aiWhy(e); errs.push({ model, w }); console.warn("[Akış AI]", model, e); if (w.st === "429" || /Failed to fetch|timeout/i.test(w.text)) break; }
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
});

/* ── hook: account state + live sync ── */
function useCloudSync({ state, apply, notify, reset }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = signed out
  const [status, setStatus] = useState({ k: "idle", m: "" });
  const [avail, setAvail] = useState(null);
  const r = useRef({ base: null, rev: 0, uid: null, busy: false, again: false, first: true });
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
      if (R.again) { R.again = false; setTimeout(push, 300); }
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
        if (!d.state) {
          // yeni hesap: cihazdaki veriler değil, örnek (demo) verilerle başlar
          if (fresh) { const demo = demoState(); apply(demo); stRef.current = demo; }
          R.base = null; R.rev = 0; push();
          notify(fresh ? "Yeni hesabın örnek verilerle başladı; istediğin zaman Ayarlar'dan temizleyebilirsin" : "Veriler buluta yükleniyor", null, "ok", "Hesap bağlandı");
          return;
        }
        const onlySample = cur.tasks.every((t) => t.seed);
        const merged = fresh || onlySample ? d.state : mergeState(R.base, cur, d.state);
        R.base = d.state; R.rev = d.revision; store.set(metaKey(R.uid), { base: R.base, rev: R.rev });
        if (!jeq(merged, cur)) { apply(merged); stRef.current = merged; }
        if (!jeq(merged, d.state)) push(); else setStatus({ k: "ok", m: hhmm(Date.now()) });
        notify(fresh || onlySample ? "Buluttaki verilerin yüklendi" : "Bu cihaz hesabınla eşitlendi", null, "ok", "Hesap bağlandı");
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
  const sig = JSON.stringify(state);
  useEffect(() => {
    if (!user || !user.verified || r.current.first) return;
    if (r.current.base && sig === JSON.stringify(r.current.base)) return;
    setStatus((s) => (s.k === "err" ? s : { k: "wait" }));
    const t = setTimeout(push, 800);
    return () => clearTimeout(t);
  }, [sig, user?.uid]);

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

  return { user, status, avail, push, checkVerify, resendVerify, signOut };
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

const APP_VER = "2026-12-16-44";
/* ═════════ PWA: kurulum, service worker, güncelleme ═════════ */
const isStandalone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch { return false; } };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const canSW = () => "serviceWorker" in navigator && ((location.protocol === "https:" && /github\.io$/.test(location.hostname)) || location.hostname === "localhost");

function usePWA(notify) {
  const [prompt, setPrompt] = useState(null);
  const [standalone, setStandalone] = useState(isStandalone);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const bip = (e) => { e.preventDefault(); setPrompt(e); };
    const done = () => { setInstalled(true); setPrompt(null); notify("Akış ana ekrana eklendi", null, "ok"); };
    addEventListener("beforeinstallprompt", bip);
    addEventListener("appinstalled", done);
    let mq; try { mq = matchMedia("(display-mode: standalone)"); mq.addEventListener("change", () => setStandalone(isStandalone())); } catch {}
    if (canSW()) {
      const t0 = Date.now();
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => {
        // açılıştan hemen sonra ya da uygulama arka plandayken güncellemeyi sormadan uygula
        const offer = (w) => {
          const busy = () => document.querySelector(".aisheet,.tsheet-bg,.sheet,.qa-mic.on") || (document.activeElement?.tagName === "INPUT" && document.activeElement.value) || (document.activeElement?.tagName === "TEXTAREA");
          if (Date.now() - t0 < 15000 && !busy()) return w.postMessage("skip");
          const onHide = () => { if (document.visibilityState === "hidden") { document.removeEventListener("visibilitychange", onHide); w.postMessage("skip"); } };
          document.addEventListener("visibilitychange", onHide);
          notify("Akış'ın yeni sürümü hazır", { label: "Yenile", run: () => w.postMessage("skip") }, "app", "Güncelleme");
        };
        document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const w = reg.installing;
          w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) offer(w); });
        });
        setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
      }).catch(() => {});
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
    }
    return () => { removeEventListener("beforeinstallprompt", bip); removeEventListener("appinstalled", done); };
  }, []);
  const install = async () => {
    if (!prompt) return false;
    prompt.prompt();
    try { await prompt.userChoice; } catch {}
    setPrompt(null);
    return true;
  };
  return { canInstall: !!prompt && !standalone, install, standalone, ios: isIOS(), installed };
}

function InstallCard({ pwa, compact }) {
  if (pwa.standalone || pwa.installed) return compact ? null : (
    <div className="fr"><div className="appi" style={{ background: "linear-gradient(160deg,#4cd964,#22a447)" }}><LuCheck size={16} strokeWidth={3} /></div><div className="l">Akış uygulama olarak kurulu<small>Ana ekrandan açıyorsun; internet yokken de çalışır.</small></div></div>
  );
  if (pwa.canInstall) return (
    <div className="fr"><div className="appimg"><AppLogo size={36} /></div><div className="l">Akış'ı uygulama olarak yükle<small>Ana ekrandan tam ekran açılır, internet yokken de çalışır.</small></div><button className="btn pri" onClick={pwa.install}><LuDownload size={12} />Yükle</button></div>
  );
  if (pwa.ios) return (
    <div className="fr ios-steps"><div className="appimg"><AppLogo size={36} /></div>
      <div className="l">iPhone'da ana ekrana ekle
        <small>Safari'de alttaki <b>Paylaş</b> <LuShare size={11} style={{ verticalAlign: -1 }} /> düğmesine bas, <b>Ana Ekrana Ekle</b>'yi seç, sonra <b>Ekle</b>.</small>
      </div>
    </div>
  );
  return compact ? null : (
    <div className="fr"><div className="appimg"><AppLogo size={36} /></div><div className="l">Uygulama olarak yükle<small>Tarayıcının menüsünden “Ana ekrana ekle” ya da “Uygulamayı yükle”yi seç. Bu seçenek GitHub'daki Akış'ta görünür.</small></div></div>
  );
}

/* mobile bottom tab bar */
// her sekmenin kendi tonu: [koyu tema, açık tema]; koyu/açık zeminde kalın etikette en az 3:1 kontrast (HIG › Accessibility)
const TABS_M = [["bugun", "Bugün", LuSun, "#FF9F0A", "#C93400"], ["takvim", "Takvim", LuCalendar, "#8E8CFF", "#5856D6"], ["gorevler", "Görevler", LuListTodo, "#409CFF", "#007AFF"], ["aliskanliklar", "Alışkanlık", LuFlame, "#FF6482", "#D30F45"], ["notlar", "Notlar", LuNotebookPen, "#30D158", "#248A3D"]];

/* alt sekme çubuğu — iOS 26 tarzı yüzen Liquid Glass kapsül:
   seçili sekmenin arkasında kayan bir "mercek", pasif sekmeler tek renk, içerik çubuğa yaklaşırken yumuşakça solar */
function TabBar({ view, go, badge }) {
  const idx = TABS_M.findIndex(([k]) => k === view);
  const cur = TABS_M[idx];
  return (
    <>
      <div className="tedge" aria-hidden="true" />
      <nav className="tabbar" aria-label="Sekmeler">
        {idx >= 0 && <span className="tlens" aria-hidden="true" style={{ "--i": idx, "--tcd": cur[3], "--tcl": cur[4] }} />}
        {TABS_M.map(([k, l, I, cd, cl]) => (
          <button key={k} className={view === k ? "on" : ""} style={{ "--tcd": cd, "--tcl": cl }} onClick={() => { if (view !== k) { navigator.vibrate?.(5); go(k); } }} aria-current={view === k ? "page" : undefined}>
            <span className="ti"><I size={22} strokeWidth={view === k ? 2.2 : 1.9} shapeRendering="geometricPrecision" />{k === "bugun" && badge > 0 && <em aria-label={`${badge} gecikmiş`}>{badge}</em>}</span>
            <span className="tl">{l}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

/* ── kayıttan sonra bir kez: bildirimleri açmaya davet ── */
function PushAskSheet({ close, enable }) {
  return (
    <>
      <div className="sheet-scrim" onMouseDown={close} />
      <div className="sheet acct pushask" role="dialog" aria-label="Bildirimleri aç" onKeyDown={(e) => e.key === "Escape" && close()}>
        <div className="sheet-b">
          <div className="pa-ic"><LuBell size={28} strokeWidth={2.2} /></div>
          <h3 style={{ justifyContent: "center" }}>Bildirimleri aç</h3>
          <p>Görevinin saati geldiğinde Akış seni haberdar etsin; uygulama kapalı olsa bile. Bunun için tarayıcının soracağı bildirim iznine <b>“İzin ver”</b> demen yeterli.</p>
          <ul className="pa-list">
            <li><LuClock size={14} />Saatli görevler başlarken hatırlatma</li>
            <li><LuCheck size={14} />Bildirimden tek dokunuşla “Tamamla”</li>
            <li><LuSettings size={14} />İstediğin zaman Ayarlar → Hatırlatmalar'dan kapatabilirsin</li>
          </ul>
        </div>
        <div className="sheet-f">
          <button className="btn" onClick={close}>Daha Sonra</button>
          <button className="btn pri" onClick={enable}><LuBell size={12} />Bildirimleri Aç</button>
        </div>
      </div>
    </>
  );
}

/* ═════════ BUGÜN ═════════ */
function DayFlow({ tasks, lists, act, go }) {
  useNow(5000);
  const t = today(), nm = nowMin();
  const day = tasks.filter((x) => x.date === t).sort(sortTasks);
  const [hot, setHot] = useState(-1);
  const [pin, setPin] = useState(null);
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const c = day.reduce((a, x) => { const s = status(x, t, nm); a[s] = (a[s] || 0) + 1; return a; }, {});
  const late = tasks.filter((x) => !x.done && x.date && x.date <= t && status(x, t, nm) === "m").length;
  const pct = Math.round(((c.d || 0) / Math.max(1, day.length)) * 100);
  // rolling feed: plans from 3 days back to 3 days ahead, in time order; the window follows "now"
  const feed = tasks.filter((x) => x.date && x.date >= addDays(t, -3) && x.date <= addDays(t, 3)).sort(sortTasks);
  const past = (x) => x.date < t || (x.date === t && (x.time ? hm(x.time) + x.dur <= nm : x.done));
  let pivot = feed.findIndex((x) => !past(x)); if (pivot < 0) pivot = feed.length;
  // kare boyutu kartın genişliğine göre: dar ekranda daha az ama daha büyük kare
  const runsRef = useRef(null);
  const [rw, setRw] = useState(320);
  useEffect(() => {
    const el = runsRef.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setRw(Math.round(e.contentRect.width))); ro.observe(el); return () => ro.disconnect();
  }, []);
  const N = rw < 440 ? 6 : 10, len = feed.length, step = Math.max(40, Math.min(56, Math.floor((rw + 6) / N))), SQ = step - 10;
  const [auto, setAuto] = usePersist("feedAuto", true);
  const [hover, setHover] = useState(false);
  const [tick, setTick] = useState(0);
  const loops = len > N + 1;
  useEffect(() => {
    if (!auto || !loops || hover || pin) return;
    const iv = setInterval(() => { if (!document.hidden) setTick((k) => k + 1); }, 3200);
    return () => clearInterval(iv);
  }, [auto, loops, hover, pin]);
  const base = Math.max(0, Math.min(pivot - 8, len - N));
  const start = loops ? base + tick : base;
  const slots = [];
  for (let k = loops || start > 0 ? -1 : 0; k < Math.min(N, len); k++) {
    const j = start + k; if (!loops && (j < 0 || j >= len)) continue;
    const item = feed[((j % len) + len) % len];
    slots.push({ x: item, idx: k, key: `${item.id}#${Math.floor(j / len)}` });
  }
  const shown = slots.filter((s) => s.idx >= 0).map((s) => s.x);
  const pinSlot = slots.find((s) => s.key === pin);
  const pinned = pinSlot && pinSlot.idx >= 0 ? pinSlot.x : null;
  const pinIdx = pinned ? pinSlot.idx : -1;
  let nowIdx = -1;
  for (const c of [Math.floor(start / Math.max(1, len)), Math.floor(start / Math.max(1, len)) + 1]) { const p = pivot + c * len - start; if (p >= 0 && p <= N) { nowIdx = p; break; } }
  useEffect(() => {
    if (!pin) return;
    const off = (e) => !e.target.closest?.(".pop,.sq") && setPin(null);
    addEventListener("pointerdown", off); return () => removeEventListener("pointerdown", off);
  }, [pin]);
  return (
    <div className="box flows rise" style={dly(0.7)}>
      <div className="fh">
        <b><Num v={day.length} /> plan bugün</b>
        <button className={`live ${auto ? "on" : ""}`} onClick={() => { setAuto(!auto); if (auto) setTick(0); }} title={auto ? "Akışı durdur" : "Akışı başlat"}><span className="pulse" />{mhm(nm)}</button>
        <button className="tb" onClick={() => go("takvim")} aria-label="Takvime git"><LuChevronRight size={15} /></button>
      </div>
      <div className="runs feed" ref={runsRef} style={{ "--sq": `${SQ}px` }} onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHot(-1); setHover(false); }}>
        {nowIdx >= 0 && shown.length > 0 && <span className="nowmark" style={{ left: nowIdx * step - 3 }} title="Şimdi" />}
        {slots.map(({ x, idx, key }) => {
          const st = status(x, t, nm), leaving = idx < 0;
          const cur = !leaving && feed.indexOf(x) === pivot;
          return (
            <button key={key} className={`sq v2 ${st} ${cur ? "cur" : ""} ${x.prio >= 2 ? "urg" : ""} arrive ${x.date !== t ? "other" : ""} ${hot === idx || pinIdx === idx ? "hot" : ""} ${leaving ? "leave" : ""}`}
              style={{ ...dly(tick > 0 ? 0 : 1.0 + Math.max(0, idx) * 0.07), left: idx * step, "--lc": L[x.list]?.color, "--from": `${(N - idx) * step + 40}px` }} tabIndex={leaving ? -1 : 0}
              aria-label={`${x.title} ${dayLabel(x.date, true)} ${x.time || ""}`} onMouseEnter={() => setHot(idx)} onFocus={() => setHot(idx)} onBlur={() => setHot(-1)} onClick={() => setPin(pin === key ? null : key)}>
              <span className="sq-in" key={st}>{(() => {
                // kare içi: görevin ikonu; yoksa saati, o da yoksa adının baş harfi
                const ic = ICONS[x.icon];
                if (ic) { const I = ic.I; return <I size={Math.round(SQ * 0.5)} strokeWidth={2.1} />; }
                if (x.time) return <span className="sqt">{x.time}</span>;
                return <span className="sqt big">{(x.title || "?").trim().charAt(0).toLocaleUpperCase("tr")}</span>;
              })()}</span>
              {st === "d" && <span className="sqb ok" aria-hidden="true"><LuCheck size={10} strokeWidth={3.6} /></span>}
              {st === "m" && <span className="sqb late" aria-hidden="true"><svg width="10" height="10" viewBox="0 0 10 10"><rect x="4" y="1" width="2" height="5" rx="1" fill="currentColor" /><circle cx="5" cy="8.3" r="1.1" fill="currentColor" /></svg></span>}
              {x.prio >= 2 && st !== "d" && <span className="sqb urg" aria-hidden="true"><PrioIcon n={x.prio} size={10} /></span>}
            </button>
          );
        })}
        {!shown.length && <span className="empty-inline">Yakın günlerde plan yok · <button onClick={() => act.create({ date: t })}>Ekle</button></span>}
        {hot >= 0 && !pinned && shown[hot] && (
          <div className="tip" style={{ left: hot * step + 8, top: -10 }}>
            <span>{shown[hot].title}</span><span className="mono">{dayLabel(shown[hot].date, true)}{shown[hot].time ? " " + shown[hot].time : ""}</span>
            <span className="stl" style={{ color: ST_COLOR[status(shown[hot], t, nm)] }}>{ST_LABEL[status(shown[hot], t, nm)]}</span>
          </div>
        )}
        {pinned && <TaskPop x={pinned} L={L} st={status(pinned, t, nm)} left={Math.min(pinIdx * step + 8, 290)} act={act} close={() => setPin(null)} />}
      </div>
      <div className="stats rise" style={dly(2)}>
        <span style={{ color: "var(--acc)" }}><b style={{ color: "inherit" }}><Num v={c.d || 0} /></b> tamamlandı</span>·
        <span style={{ color: "var(--orange)" }}><b style={{ color: "inherit" }}><Num v={late} /></b> gecikti</span>·
        <span><b><Num v={(c.u || 0) + (c.r || 0)} /></b> kaldı</span>
      </div>
      <div className="dayrow"><div className="dayprog"><span style={{ width: `${pct}%` }} /></div><em><Num v={pct} />%</em></div>
    </div>
  );
}

function TaskPop({ x, L, st, left, act, close }) {
  return (
    <div className="pop" style={{ left }}>
      <div className="pop-h"><TaskIcon x={x} color={L[x.list]?.color || "#8E8E93"} sm /><b>{x.title}</b><span className="stl" style={{ color: ST_COLOR[st] }}>{ST_LABEL[st]}</span></div>
      <div className="pop-g">
        <span>Zaman</span><b>{x.date ? dayLabel(x.date, true) : "Tarihsiz"}{x.time ? ` · ${x.time}–${mhm(hm(x.time) + x.dur)}` : ""}</b>
        <span>Liste</span><b>{L[x.list]?.name}</b>
        {x.repeat !== "none" && <><span>Tekrar</span><b>{REPEAT_L[x.repeat]}</b></>}
        {x.note && <><span>Not</span><b style={{ fontWeight: 400 }}>{x.note}</b></>}
      </div>
      {st === "r" && <div className="prog"><span style={{ width: `${Math.min(100, ((nowMin() - hm(x.time)) / x.dur) * 100)}%` }} /></div>}
      <div className="pop-f">
        <button className="btn" onClick={() => { close(); act.edit(x.id); }}><LuPencil size={11} />Düzenle</button>
        {!x.done && <button className="btn" onClick={() => { close(); act.postpone([x]); }}>Yarına</button>}
        <button className="btn pri" onClick={() => { close(); act.toggle(x.id); }}>{x.done ? "Geri Al" : "Tamamla"}</button>
      </div>
    </div>
  );
}
const REPEAT_L = { none: "Yok", daily: "Her gün", weekdays: "Hafta içi", weekly: "Her hafta" };

function UpNext({ tasks, lists, act, planCard }) {
  useNow(15000);
  const t = today(), nm = nowMin();
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const up = tasks.filter((x) => x.time && !x.done && x.date && (x.date > t || (x.date === t && hm(x.time) + x.dur > nm)))
    .sort(sortTasks).slice(0, 6);
  return (
    <div className="strip">
      {up.map((x, i) => {
        const st = status(x, t, nm), s = hm(x.time);
        const until = x.date === t ? s - nm : null;
        const sub = st === "r" ? `Şimdi · ${relMin(s + x.dur - nm)} kaldı` : until != null ? `${relMin(until)} sonra` : `${dayLabel(x.date, true)} · ${x.time}`;
        return (
          <div key={x.id} className={`box rc rise ${st === "r" ? "busy" : ""}`} style={dly(0.85 + i * 0.08)}>
            <div className="rc-h"><TaskIcon x={x} color={L[x.list]?.color || "#8E8E93"} /><div style={{ minWidth: 0 }}><b>{x.title}</b><small>{x.time}–{mhm(s + x.dur)} · {L[x.list]?.name}</small></div></div>
            {st === "r" ? <div className="prog thin"><span style={{ width: `${Math.min(100, ((nm - s) / x.dur) * 100)}%` }} /></div>
              : <div className={`prog thin wait ${until != null && until <= 30 ? "soon" : ""}`} title="Başlamasına kalan süre"><span style={{ width: `${until == null ? 0 : Math.max(4, Math.min(100, (1 - until / 240) * 100))}%` }} /></div>}
            <div className="rc-f">
              <span className="state"><span className={`dot ${st === "r" ? "blink" : ""}`} style={{ background: st === "r" ? "var(--green)" : until != null && until <= 30 ? "var(--orange)" : "var(--tx3)" }} />{sub}</span>
              <button className="btn pri" onClick={() => act.toggle(x.id)}><LuCheck size={11} strokeWidth={3} />Tamamla</button>
            </div>
          </div>
        );
      })}
      {!up.length && planCard && (
        <div className="box rc rise done-card" style={dly(0.85)}>
          <div className="rc-h"><div className="appi" style={{ background: "linear-gradient(160deg,#4cd964,#22a447)" }}><LuPartyPopper size={16} strokeWidth={2.2} /></div><div><b>Sırada bir şey yok</b><small>Yaklaşan saatli plan kalmadı</small></div></div>
          <div className="rc-f"><span /><button className="btn pri" onClick={() => act.create({ date: today() })}><LuPlus size={12} />Plan Ekle</button></div>
        </div>
      )}
    </div>
  );
}

const RANGES = [["3 Ay", 13], ["6 Ay", 26], ["1 Yıl", 52], ["Tümü", 68]];
const lvlOf = (n) => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 7 ? 3 : 4);
function Heatmap({ counts, onDay }) {
  const sc = useRef(null);
  const [tip, setTip] = useState(null);
  const [range, setRange] = usePersist("range", 68);
  const [rowHot, setRowHot] = useState(-1);
  const t = today();
  const cells = useMemo(() => {
    const start = addDays(weekStart(t), -67 * 7);
    const arr = [];
    for (let c = 0; c < 68; c++) for (let r = 0; r < 7; r++) { const d = addDays(start, c * 7 + r); arr.push({ c, r, d, future: d > t, j: hash(c, r, 99) }); }
    return arr;
  }, [t]);
  const prevToday = useRef(counts[t] || 0);
  const bumped = (counts[t] || 0) !== prevToday.current;
  useEffect(() => { prevToday.current = counts[t] || 0; });
  useEffect(() => { if (sc.current) sc.current.scrollTo({ left: sc.current.scrollWidth, behavior: "smooth" }); }, [range]);
  const first = 68 - range;
  const total = cells.reduce((a, x) => a + (x.c >= first ? counts[x.d] || 0 : 0), 0);
  let streak = 0; for (let i = 0; i < 400; i++) { if (counts[addDays(t, -i)]) streak++; else if (i > 0) break; }
  const show = (el, x) => { const r = el.getBoundingClientRect(); setTip({ x: r.left + r.width / 2, y: r.top - 6, d: x.d, n: counts[x.d] || 0 }); setRowHot(x.r); };
  // tek dinleyici: hangi kareye gelindiğini data-i ile bul (476 ayrı dinleyici yerine)
  const cellAt = (e) => { const el = e.target.closest?.(".cell[data-i]"); return el ? [el, cells[+el.dataset.i]] : null; };
  const grid = useMemo(() => cells.map((x, i) => {
    if (x.future) return <div key={i} />;
    const n = counts[x.d] || 0, L = lvlOf(n), isT = x.d === t;
    return (
      <div key={isT ? `t${n}` : i} data-i={i} data-r={x.r} className={`cell ${x.c < first ? "dim" : ""} ${isT ? "today" : ""} ${isT && bumped ? "bump" : ""} ${L > 0 && !(isT && bumped) ? "lv" : ""}`}
        style={{ "--a": `${1.3 + x.c * 0.015 + x.r * 0.01}s`, "--c": LVL[L], ...(L > 0 ? { "--l": `${2.1 + x.c * 0.011 + x.j * 0.2}s` } : null) }} />
    );
  }), [cells, counts, first, bumped, t]);
  return (
    <div className="box heat rise" style={dly(1.2)}>
      <div className="heat-scroll" ref={sc} onScroll={() => setTip(null)}>
        <div className="grid" data-hot={rowHot} onMouseLeave={() => { setTip(null); setRowHot(-1); }}
          onMouseOver={(e) => { const h = cellAt(e); if (h) show(...h); }}
          onClick={(e) => { const h = cellAt(e); if (h) { show(...h); onDay(h[1].d); } }}>
          {grid}
        </div>
      </div>
      <div className="heat-f">
        <span><b className="em"><Num v={total} /></b> tamamlanan · <LuFlame size={11} style={{ color: "var(--orange)", verticalAlign: -1 }} /> <b className="em"><Num v={streak} /></b> gün seri</span>
        <div className="seg sm">{RANGES.map(([l, v]) => <button key={v} className={range === v ? "on" : ""} onClick={() => setRange(v)}>{l}</button>)}</div>
        <span className="legend">Az {LVL.map((l) => <span key={l} style={{ background: l }} />)} Çok</span>
      </div>
      {tip && (
        <div className="tip htip" style={{ left: tip.x, top: tip.y }}>
          <span>{tip.n ? `${tip.n} tamamlanan` : "Tamamlanan yok"}</span><span className="mono">{dayLabel(tip.d, true)}</span>{HOL[tip.d] && <span className="stl" style={{ color: "var(--red)" }}>{HOL[tip.d]}</span>}
        </div>
      )}
    </div>
  );
}

/* ───────── task table ───────── */
function Hl({ text, q }) {
  if (!q) return text;
  const i = lower(text).indexOf(lower(q));
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}
function useSwipe(onLeft, onRight) {
  const [dx, setDxS] = useState(0);
  const dxr = useRef(0), drag = useRef(null);
  const setDx = (v) => { dxr.current = v; setDxS(v); };
  const h = {
    onPointerDown: (e) => { if (e.pointerType === "touch") drag.current = { x: e.clientX, y: e.clientY, on: false }; },
    onPointerMove: (e) => {
      const d = drag.current; if (!d) return;
      const mx = e.clientX - d.x, my = e.clientY - d.y;
      if (!d.on) { if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2) { d.on = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} } else if (Math.abs(my) > 10) { drag.current = null; return; } }
      if (d.on) { const v = Math.max(onLeft ? -140 : 0, Math.min(onRight ? 140 : 0, mx)); if (Math.abs(v) > 90 && Math.abs(dxr.current) <= 90) navigator.vibrate?.(8); setDx(v); }
    },
    onPointerUp: () => {
      const d = drag.current; drag.current = null; if (!d?.on) return;
      if (dxr.current < -90) { setDx(-600); setTimeout(() => { onLeft(); setDx(0); }, 180); }
      else if (dxr.current > 90) { setDx(0); onRight(); }
      else setDx(0);
    },
  };
  h.onPointerCancel = h.onPointerUp;
  return [dx, h, () => drag.current?.on];
}

function TRow({ x, i, base, selected, q, L, st, act, onPointerSel, onCtx }) {
  const [dx, h, dragging] = useSwipe(() => act.remove([x]), () => act.toggle(x.id));
  // saati yaklaşan (30 dk içinde) görev yavaşça yanıp söner; şu an süren görev hafif vurgulu kalır
  const until = !x.done && x.time && x.date === today() ? hm(x.time) - nowMin() : null;
  const hot = st === "r" ? "nowrow" : until != null && until >= 0 && until <= 30 ? "soonrow" : "";
  return (
    <tr className={`${selected ? "sel" : ""} ${x.done ? "isdone" : ""} ${hot}`} style={{ "--rc": L[x.list]?.color || "var(--acc)",  ...(i < 24 ? dly(base + Math.min(i, 8) * 0.04) : { animation: "none" }), transform: dx ? `translateX(${dx}px)` : undefined, transition: dragging() ? "none" : undefined, "--sw": Math.min(1, -dx / 90), "--swr": Math.min(1, dx / 90) }}
      {...h} onClick={(e) => { if (dx) return; isTouch() ? act.edit(x.id) : onPointerSel(e, x.id); }} onDoubleClick={() => act.edit(x.id)}
      onContextMenu={(e) => { e.preventDefault(); onCtx(e, x); }}>
      <td className="firstc"><span className="swok"><LuCheck size={15} strokeWidth={3} />{x.done ? "Geri Al" : "Tamamla"}</span>
        <div className="nm"><Check on={x.done} color={L[x.list]?.color} onClick={() => act.toggle(x.id)} /><span className="nmt">{x.icon && <IconGlyph k={x.icon} />}<Hl text={x.title} q={q} /></span><Prio n={x.prio} />{x.repeat !== "none" && <LuRepeat size={11} className="rep" />}</div>
      </td>
      <td className="col-hide"><span className="lchip"><span className="dot" style={{ background: L[x.list]?.color }} />{L[x.list]?.name}</span></td>
      <td className={`lastc ${st === "m" ? "late" : ""}`}>{x.date ? `${dayLabel(x.date, true)}${x.time ? " " + x.time : ""}` : "—"}<span className="swdel"><LuTrash2 size={15} />Sil</span></td>
    </tr>
  );
}

const TABS = [["bugun", "Bugün"], ["gecikmis", "Gecikmiş"], ["tumu", "Tümü"], ["bitti", "Tamamlanan"]];
function TaskTable({ tasks, lists, act, base = 2.2, defTab = "bugun" }) {
  useNow(20000);
  const [tab, setTab] = useState(defTab === "yakin" ? "bugun" : defTab);
  const [sel, setSel] = useState([]);
  const [anchor, setAnchor] = useState(null);
  const [q, setQ] = useState("");
  const [ctx, setCtx] = useState(null);
  const wrap = useRef(null);
  const t = today(), nm = nowMin();
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const rows = useMemo(() => tasks.filter((x) => {
    const st = status(x, t, nm);
    const ok = { bugun: x.date === t || (st === "m" && !x.done), yakin: !x.done && x.date && x.date > t && x.date <= addDays(t, 7), gecikmis: st === "m", tumu: !x.done, bitti: x.done }[tab];
    return ok && (!q || lower(x.title).includes(lower(q)));
  }).sort(tab === "bitti" ? (a, b) => (b.doneAt || 0) - (a.doneAt || 0) : sortTasks), [tasks, tab, q]);
  const ids = rows.map((r) => r.id);
  useEffect(() => setSel((s) => s.filter((id) => ids.includes(id))), [tasks, tab, q]);
  // büyük listelerde hepsini birden çizme: önce 60 satır, sonra "Daha fazla göster"
  const [lim, setLim] = useState(60);
  useEffect(() => setLim(60), [tab, q]);
  useEffect(() => { if (!ctx) return; const off = () => setCtx(null); addEventListener("pointerdown", off); addEventListener("scroll", off, true); return () => { removeEventListener("pointerdown", off); removeEventListener("scroll", off, true); }; }, [ctx]);
  const counts = useMemo(() => Object.fromEntries(TABS.map(([k]) => [k, tasks.filter((x) => { const st = status(x, t, nm); return { bugun: x.date === t || (st === "m" && !x.done), yakin: !x.done && x.date && x.date > t && x.date <= addDays(t, 7), gecikmis: st === "m", tumu: !x.done, bitti: x.done }[k]; }).length])), [tasks]);
  const pointerSel = (e, id) => {
    if (e.metaKey || e.ctrlKey) { setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); setAnchor(id); }
    else if (e.shiftKey && anchor) { const a = ids.indexOf(anchor), b = ids.indexOf(id); setSel(ids.slice(Math.min(a, b), Math.max(a, b) + 1)); }
    else { setSel([id]); setAnchor(id); }
    wrap.current?.focus({ preventScroll: true });
  };
  const selTasks = () => tasks.filter((x) => sel.includes(x.id));
  const key = (e) => {
    const cur = sel.length ? ids.indexOf(sel[sel.length - 1]) : -1;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = Math.max(0, Math.min(ids.length - 1, cur + (e.key === "ArrowDown" ? 1 : -1)));
      if (e.shiftKey && anchor) { const a = ids.indexOf(anchor); setSel(ids.slice(Math.min(a, n), Math.max(a, n) + 1)); } else { setSel([ids[n]]); setAnchor(ids[n]); }
      wrap.current?.querySelectorAll("tbody tr")[n]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && sel.length === 1) { e.preventDefault(); act.edit(sel[0]); }
    else if (e.key === " " && sel.length) { e.preventDefault(); sel.forEach((id) => act.toggle(id)); }
    else if ((e.key === "Backspace" || e.key === "Delete") && sel.length) { e.preventDefault(); act.remove(selTasks()); setSel([]); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") { e.preventDefault(); setSel(ids); }
  };
  const openCtx = (e, x) => { if (!sel.includes(x.id)) { setSel([x.id]); setAnchor(x.id); } setCtx({ x: Math.min(e.clientX, innerWidth - 230), y: Math.min(e.clientY, innerHeight - 200), r: x }); };
  const many = ctx && sel.length > 1 && sel.includes(ctx.r.id);
  return (
    <>
      <div className="tbar rise" style={dly(base - 0.2)}>
        <div className="seg">{TABS.map(([k, l]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}{counts[k] > 0 && k !== "bitti" && <span className={`cnt-b ${k === "gecikmis" ? "warn" : ""}`}>{counts[k]}</span>}</button>)}</div>
        <label className="filter"><LuSearch size={12} /><input placeholder="Süz" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQ("")} />{q && <button onClick={() => setQ("")} aria-label="Temizle"><LuX size={10} strokeWidth={3} /></button>}</label>
        <span className="cnt">{sel.length > 1 ? <><Num v={sel.length} /> / </> : null}<Num v={rows.length} /> görev</span>
      </div>
      <div className="box tbl-wrap rise" style={{ ...dly(base - 0.1), padding: "0 6px 6px" }} ref={wrap} tabIndex={0} onKeyDown={key}
        onClick={(e) => { if (e.target === e.currentTarget || e.target.tagName === "TABLE") setSel([]); }}>
        <table className="tbl">
          <thead><tr><th>Görev</th><th className="col-hide" style={{ width: 140 }}>Liste</th><th style={{ width: 160 }}>Zaman</th></tr></thead>
          <tbody key={tab}>
            {rows.slice(0, lim).map((x, i) => <TRow key={x.id} x={x} i={i} base={base} selected={sel.includes(x.id)} q={q} L={L} st={status(x, t, nm)} act={act} onPointerSel={pointerSel} onCtx={openCtx} />)}
          </tbody>
        </table>
        {rows.length > lim && <button className="more-btn" onClick={() => setLim((n) => n + 100)}>Daha fazla göster <span>{rows.length - lim} görev daha</span></button>}
        {!rows.length && <div className="empty">{q ? `“${q}” ile eşleşen görev yok` : tab === "gecikmis" ? "Geciken görev yok, harika!" : "Burada görev yok"}</div>}
      </div>
      {ctx && <MenuList cls="ctx" style={{ left: ctx.x, top: ctx.y }} close={() => setCtx(null)} items={many ? [
        { label: `${sel.length} Görevi Tamamla`, run: () => selTasks().forEach((x) => !x.done && act.toggle(x.id)) },
        { label: `${sel.length} Görevi Yarına Ertele`, run: () => act.postpone(selTasks()) },
        { label: `${sel.length} Görevi Çoğalt`, run: () => act.dup(selTasks()) }, { sep: true },
        { label: `${sel.length} Görevi Sil`, k: "⌫", danger: true, run: () => { act.remove(selTasks()); setSel([]); } }] : [
        { label: ctx.r.done ? "Tamamlanmadı Yap" : "Tamamla", k: "Boşluk", run: () => act.toggle(ctx.r.id) }, { label: "Düzenle…", k: "↩", run: () => act.edit(ctx.r.id) },
        { label: "Yarına Ertele", disabled: ctx.r.done, run: () => act.postpone([ctx.r]) }, { label: "Çoğalt", run: () => act.dup([ctx.r]) }, { sep: true },
        ...lists.filter((l) => l.id !== ctx.r.list).map((l) => ({ label: `${l.name} listesine taşı`, run: () => act.update(ctx.r.id, { list: l.id }) })), { sep: true },
        { label: "Sil", k: "⌫", danger: true, run: () => act.remove([ctx.r]) }]} />}
    </>
  );
}

/* ── kaydırmalı saat seçici: saat ve dakika sütunları yukarı/aşağı kayar ── */
const WH = 34;
function WheelCol({ n, value, onPick, label, pad2 = true }) {
  const ref = useRef(null), t = useRef(0), busy = useRef(false);
  const [cur, setCur] = useState(value);
  useEffect(() => {
    const el = ref.current; if (!el || busy.current) return;
    setCur(value); el.scrollTop = value * WH;
  }, [value]);
  const onScroll = () => {
    const el = ref.current; busy.current = true;
    const i = Math.max(0, Math.min(n - 1, Math.round(el.scrollTop / WH)));
    if (i !== cur) { setCur(i); navigator.vibrate?.(3); }
    clearTimeout(t.current);
    t.current = setTimeout(() => { busy.current = false; if (i !== value) onPick(i); }, 110);
  };
  return (
    <div className="wcol" ref={ref} onScroll={onScroll} role="listbox" aria-label={label} tabIndex={0}
      onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const i = Math.max(0, Math.min(n - 1, cur + (e.key === "ArrowDown" ? 1 : -1))); ref.current.scrollTo({ top: i * WH, behavior: "smooth" }); } }}>
      <div style={{ height: WH * 2 }} />
      {Array.from({ length: n }, (_, i) => (
        <button key={i} role="option" aria-selected={i === cur} className={`witem ${i === cur ? "on" : ""} ${Math.abs(i - cur) === 1 ? "near" : ""}`}
          onClick={() => ref.current.scrollTo({ top: i * WH, behavior: "smooth" })}>{pad2 ? String(i).padStart(2, "0") : i}</button>
      ))}
      <div style={{ height: WH * 2 }} />
    </div>
  );
}
function TimeWheel({ value, onChange }) {
  const [h, m] = (value || "09:00").split(":").map(Number);
  const live = useRef({ h, m }); live.current = { ...live.current, h, m };
  const out = (patch) => { live.current = { ...live.current, ...patch }; const { h: hh, m: mm } = live.current; onChange(`${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`); };
  return (
    <div className="wheel">
      <div className="wband" aria-hidden="true" />
      <WheelCol n={24} value={h} onPick={(i) => out({ h: i })} label="Saat" />
      <span className="wsep">:</span>
      <WheelCol n={60} value={m} onPick={(i) => out({ m: i })} label="Dakika" />
    </div>
  );
}

function QuickAdd({ lists, defList, act, date, noteFirst, placeholder = "Yeni görev — örn. “yarın 14:00 diş hekimi #kişisel !”" }) {
  const [v, setV] = useState("");
  const [ov, setOv] = useState({});
  const [kind, setKind] = useState(null);
  const [menu, setMenu] = useState(null);
  const [shake, setShake] = useState(0);
  const box = useRef(null), inp = useRef(null);
  const [ai, setAi] = useState(null); // { busy } | { items } | { err }
  const runAi = async (t) => {
    const text = (typeof t === "string" ? t : v).trim(); if (!text || ai?.busy) return;
    setMenu(null); setAi({ busy: true });
    try {
      const raw = await act.aiOrganize(spokenTime(text));
      const ids = new Set(lists.map((l) => l.id));
      const items = raw.map((r, i) => {
        let tur = r.tur === "not" ? "not" : "gorev";
        const date = /^\d{4}-\d{2}-\d{2}$/.test(r.tarih || "") ? r.tarih : null;
        const time = /^\d{2}:\d{2}$/.test(r.saat || "") ? r.saat : null;
        if (tur === "gorev" && !time && !date) tur = "not"; // kural: saati ve günü olmayan şey nottur
        return { k: i, on: true, tur, title: String(r.baslik || "").trim().slice(0, 140), date: date || (tur === "gorev" && time ? today() : null), time,
          dur: Math.max(0, Math.min(600, +r.sure || 0)), list: ids.has(r.liste) ? r.liste : (defList || "kisisel"), prio: Math.max(-1, Math.min(2, Math.round(+r.oncelik) || 0)), icon: ICONS[r.ikon] ? r.ikon : null };
      }).filter((x) => x.title);
      const loc = parseQuick(text, lists, defList), g = items.filter((x) => x.tur === "gorev");
      if (loc.time && g.length === 1 && !g[0].time) { g[0].time = loc.time; g[0].date = g[0].date || loc.date; }
      if (loc.time && !g.length && items.length === 1) Object.assign(items[0], { tur: "gorev", time: loc.time, date: items[0].date || loc.date, title: loc.title ? loc.title[0].toLocaleUpperCase("tr") + loc.title.slice(1) : items[0].title });
      setAi(items.length ? { items } : { err: "Bu metinden bir görev ya da not çıkarılamadı." });
    } catch (e) { console.warn("[Akış AI]", e?.cause || e); setAi({ err: e.user ? e.message : "Gemini şu an yanıt vermedi.", detail: e.detail || String(e?.message || e) }); }
  };
  const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const recRef = useRef(null), [rec, setRec] = useState(false);
  useEffect(() => () => recRef.current?.abort?.(), []);
  const listen = () => {
    if (recRef.current) { recRef.current.stop(); return; }
    let r; try { r = new SR(); } catch { act.notify?.("Bu tarayıcı sesle yazmayı desteklemiyor."); return; }
    r.lang = "tr-TR"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    const base = v.trim() ? v.trim() + " " : ""; let fin = "", failed = false;
    r.onresult = (e) => { let mid = ""; fin = ""; for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else mid += t; } setV(base + fin + mid); };
    r.onerror = (e) => { failed = true; const m = { "not-allowed": "Mikrofon izni verilmedi. Tarayıcı ayarlarından izin ver.", "service-not-allowed": "Bu cihazda sesle yazma kullanılamıyor.", "no-speech": "Ses duyulmadı, tekrar dene.", "network": "Ses tanıma için internet gerekiyor.", "audio-capture": "Mikrofon bulunamadı." }[e.error]; if (m) act.notify?.(m); };
    r.onend = () => { recRef.current = null; setRec(false); const text = (base + fin).trim(); setV(text); if (!failed && fin.trim() && act.aiOn) runAi(text); else inp.current?.focus(); };
    recRef.current = r; setRec(true); setMenu(null);
    try { r.start(); } catch { recRef.current = null; setRec(false); }
  };
  const aiAdd = () => {
    const sel = (ai?.items || []).filter((x) => x.on);
    sel.forEach((x) => {
      if (x.tur === "not") act.addNote(x.title, x.date || date || today());
      else act.add({ title: x.title, date: x.date || date || today(), time: x.time, dur: x.time ? x.dur || act.defDur || 30 : 0, list: x.list, prio: x.prio, repeat: "none", icon: x.icon });
    });
    setAi(null); setV(""); setOv({}); setKind(null);
  };
  const aiSet = (k, patch) => setAi((a) => ({ ...a, items: a.items.map((x) => (x.k === k ? { ...x, ...patch } : x)) }));
  const p0 = v.trim() ? parseQuick(v, lists, defList) : null;
  const hinted = !!p0 && (!!p0.date || !!p0.time || p0.prio !== 0 || p0.repeat !== "none" || /(^|\s)#\S/.test(v));
  const k = kind ?? (noteFirst && !hinted ? "not" : null);
  const isNote = k === "not";
  const p = p0 && { ...p0, date: p0.date || date || null, ...ov, ...(k && !isNote ? { list: k } : {}) };
  const NOTE = { id: "not", name: "Not", color: "var(--red)" };
  const kinds = noteFirst ? [NOTE, ...lists] : [...lists, NOTE];
  const L = Object.fromEntries([...lists, NOTE].map((l) => [l.id, l]));
  const curK = isNote ? "not" : p?.list;
  useEffect(() => { if (!v.trim()) { setOv({}); setMenu(null); setKind(null); } }, [v]);
  useEffect(() => {
    if (!menu) return;
    const off = (e) => !e.target.closest?.(".qa-menu,.chip,.tsheet-bg") && setMenu(null);
    addEventListener("pointerdown", off); return () => removeEventListener("pointerdown", off);
  }, [menu]);
  // saat menüsü açıkken arkadaki sayfa kaymasın
  useEffect(() => {
    if (menu?.k !== "time" || !box.current) return;
    const locked = [];
    for (let el = box.current.parentElement; el && el !== document.documentElement; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) { locked.push([el, el.style.overflowY, el.style.touchAction]); el.style.overflowY = "hidden"; }
    }
    for (const el of [document.documentElement, document.body]) { locked.push([el, el.style.overflowY, el.style.touchAction]); el.style.overflowY = "hidden"; }
    const html = document.documentElement, prev = html.style.overscrollBehavior; html.style.overscrollBehavior = "none";
    // dokunmatik ve fare tekerleği: yalnızca saat/dakika sütunları kayabilir
    const block = (e) => { if (!e.target.closest?.(".wcol")) e.preventDefault(); };
    const blockWheel = (e) => { const c = e.target.closest?.(".wcol"); if (!c) { e.preventDefault(); return; } const atTop = c.scrollTop <= 0 && e.deltaY < 0, atEnd = c.scrollTop + c.clientHeight >= c.scrollHeight - 1 && e.deltaY > 0; if (atTop || atEnd) e.preventDefault(); };
    document.addEventListener("touchmove", block, { passive: false });
    document.addEventListener("wheel", blockWheel, { passive: false });
    return () => {
      locked.forEach(([el, o, t]) => { el.style.overflowY = o; el.style.touchAction = t; }); html.style.overscrollBehavior = prev;
      document.removeEventListener("touchmove", block); document.removeEventListener("wheel", blockWheel);
    };
  }, [menu?.k]);
  const pick = (patch, keep) => { setOv((o) => ({ ...o, ...patch })); if (!keep) { setMenu(null); setTimeout(() => inp.current?.focus(), 0); } };
  const open = (k) => (e) => {
    if (k === "time" && p && !p.time && menu?.k !== "time") setOv((o) => ({ ...o, time: mhm(Math.min(23 * 60 + 55, Math.ceil((nowMin() + 1) / 5) * 5)), date: p.date || today() }));
    const r = e.currentTarget.getBoundingClientRect(), b = box.current.getBoundingClientRect();
    setMenu(menu?.k === k ? null : { k, left: Math.min(r.left - b.left, b.width - 236), top: r.bottom - b.top + 6 });
  };
  const submit = () => {
    if (!p || !p.title) { setShake((s) => s + 1); return; }
    if (isNote) act.addNote(v.trim(), date || today());
    else act.add({ ...p, dur: p.time ? p.dur || act.defDur || 30 : 0 });
    setV(""); setOv({}); setMenu(null); setKind(null);
  };
  const t = today();
  const narrow = typeof matchMedia === "function" && matchMedia("(max-width: 860px)").matches;
  const timeBody = p && menu?.k === "time" && <>
    <div className="qm-lbl">Başlangıç</div>
    <TimeWheel value={p.time || mhm(Math.min(23 * 60 + 55, Math.ceil((nowMin() + 1) / 5) * 5))} onChange={(v) => pick({ time: v, date: p.date || t }, true)} />
    <div className="qm-f"><button onClick={() => pick({ time: null, dur: null })}>Saati kaldır</button><button className="ok" onClick={() => pick({})}>Tamam</button></div>
  </>;
  const days = [[t, "Bugün"], [addDays(t, 1), "Yarın"], [addDays(t, 2), "Öbür gün"], ...[3, 4, 5, 6].map((n) => [addDays(t, n), dayLabel(addDays(t, n), true)]), [addDays(t, 7), "Haftaya"]];
  return (
    <div className="qa box" ref={box} key={shake} data-shake={shake ? 1 : 0}>
      <LuPlus size={16} className="qa-i" />
      <input ref={inp} value={v} onChange={(e) => setV(e.target.value)} placeholder={rec ? "Dinliyorum… konuş" : SR ? "Yaz ya da konuş…" : placeholder} onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") { if (menu) setMenu(null); else setV(""); } }} aria-label="Hızlı görev ekle" />
      {SR && !ai?.busy && <button className={`qa-mic ${rec ? "on" : ""} ${!v.trim() && !rec ? "wide" : ""}`} onClick={listen} aria-label={rec ? "Dinlemeyi durdur" : "Konuşarak ekle"} title={rec ? "Dinliyorum… durdurmak için dokun" : "Konuşarak ekle"}><LuMic size={17} strokeWidth={2.3} />{rec ? <span>Dinliyor</span> : !v.trim() && <span>Söyle</span>}</button>}
      {act.aiOn && !rec && v.trim().length > 2 && <button className={`qa-ai ${ai?.busy ? "busy" : ""}`} onClick={runAi} disabled={ai?.busy} aria-label="Gemini ile düzenle" title="Gemini ile düzenle: görev ve notlara ayır"><LuSparkles size={15} /><span>{ai?.busy ? "Düzenleniyor…" : "Düzenle"}</span></button>}
      {p && (
        <div className="qa-chips">
          <button className={`chip btn-chip ${menu?.k === "list" ? "open" : ""}`} onClick={open("list")}><span className="dot" style={{ background: L[curK]?.color }} />{L[curK]?.name}<LuChevronDown size={10} className="cv" /></button>
          {!isNote && <>
            <button className={`chip btn-chip ${menu?.k === "date" ? "open" : ""}`} onClick={open("date")}><LuCalendar size={11} />{p.date ? dayLabel(p.date, true) : "Tarih yok"}<LuChevronDown size={10} className="cv" /></button>
            <button className={`chip btn-chip ${p.time ? "" : "ghost"} ${menu?.k === "time" ? "open" : ""}`} onClick={open("time")}><LuClock size={11} />{p.time ? `${p.time} · ${relMin(p.dur || act.defDur || 30)}` : "Saat"}<LuChevronDown size={10} className="cv" /></button>
            <button className={`chip btn-chip ${menu?.k === "prio" ? "open" : ""}`} onClick={open("prio")}><PrioIcon n={p.prio} size={11} />{prioOf(p.prio)[1]}<LuChevronDown size={10} className="cv" /></button>
            <button className={`chip btn-chip ${p.repeat !== "none" ? "" : "ghost"} ${menu?.k === "repeat" ? "open" : ""}`} onClick={open("repeat")}><LuRepeat size={11} />{p.repeat !== "none" ? REPEAT_L[p.repeat] : "Tekrar"}<LuChevronDown size={10} className="cv" /></button>
          </>}
          <button className="btn pri" onClick={submit}>{isNote ? "Nota Ekle" : "Ekle"}</button>
        </div>
      )}
      {p && menu && (!isNote || menu.k === "list") && !(narrow && menu.k === "time") && (
        <div className="qa-menu" style={{ left: Math.max(0, menu.left), top: menu.top }}>
          {menu.k === "date" && <>
            {days.map(([d, l]) => <button key={d} className={p.date === d ? "on" : ""} onClick={() => pick({ date: d })}><span>{l}</span><em>{pd(d).getDate()} {AY[pd(d).getMonth()]}</em>{HOL[d] && <i className="hdot" title={HOL[d]} />}</button>)}
            <button className={!p.date ? "on" : ""} onClick={() => pick({ date: null, time: null })}><span>Tarih yok</span></button>
            <label className="qm-in"><span>Başka gün</span><input type="date" value={p.date || ""} onChange={(e) => e.target.value && pick({ date: e.target.value })} /></label>
          </>}
          {menu.k === "time" && !narrow && timeBody}
          {menu.k === "list" && kinds.map((l) => <button key={l.id} className={curK === l.id ? "on" : ""} onClick={() => { setKind(l.id); setMenu(null); setTimeout(() => inp.current?.focus(), 0); }}><span className="dot" style={{ background: l.color }} /><span>{l.name}</span>{curK === l.id && <LuCheck size={12} className="qm-ck" />}</button>)}
          {menu.k === "prio" && PRIOS.map(([n, l, , c]) => <button key={n} className={`pr-opt ${(p.prio || 0) === n ? "on" : ""}`} onClick={() => pick({ prio: n })}><PrioIcon n={n} size={13} /><span style={{ color: (p.prio || 0) === n ? undefined : c }}>{l}</span>{(p.prio || 0) === n && <LuCheck size={12} className="qm-ck" />}</button>)}
          {menu.k === "repeat" && Object.entries(REPEAT_L).map(([k, l]) => <button key={k} className={p.repeat === k ? "on" : ""} onClick={() => pick({ repeat: k, ...(k !== "none" && !p.date ? { date: t } : {}) })}><span>{l}</span>{p.repeat === k && <LuCheck size={12} className="qm-ck" />}</button>)}
        </div>
      )}
      {narrow && menu?.k === "time" && p && createPortal(
        <div className="tsheet-bg" onClick={(e) => { if (e.target === e.currentTarget) pick({}); }}>
          <div className="qa-menu tsheet" role="dialog" aria-label="Saat seç">{timeBody}</div>
        </div>, box.current?.closest("[class*='theme-']") || document.body)}
      {ai && !ai.busy && createPortal(
        <div className="tsheet-bg ai-bg" onClick={(e) => { if (e.target === e.currentTarget) setAi(null); }}>
          <div className="aisheet" role="dialog" aria-label="Gemini önerileri">
            <div className="ai-h"><span className="ai-badge"><LuSparkles size={14} /></span><div><b>{ai.err ? "Düzenlenemedi" : `${ai.items.length} kayıt önerildi`}</b><small>“{v.trim().slice(0, 80)}{v.trim().length > 80 ? "…" : ""}”</small></div></div>
            {ai.err && <p className="ai-err">{ai.err}<br /><span>Metni yine de normal şekilde ekleyebilirsin.</span>{ai.detail && <code className="ai-det">{ai.detail}</code>}</p>}
            {ai.items && <div className="ai-list">{ai.items.map((x) => (
              <div key={x.k} className={`ai-row ${x.on ? "" : "off"}`}>
                <div className="seg sm ai-kind">{[["gorev", "Görev"], ["not", "Not"]].map(([t, l]) => <button key={t} className={x.tur === t ? "on" : ""} onClick={() => aiSet(x.k, { tur: t })}>{l}</button>)}</div>
                <div className="ai-main">
                  <div className="ai-title">{x.tur === "gorev" && x.icon ? <IconTile k={x.icon} size={22} /> : <span className="dot" style={{ background: x.tur === "not" ? "var(--red)" : L[x.list]?.color }} />}
                    <input value={x.title} onChange={(e) => aiSet(x.k, { title: e.target.value })} aria-label="Başlık" /></div>
                  <div className="ai-meta">{x.tur === "gorev"
                    ? <>{dayLabel(x.date || date || today(), true)}{x.time ? " · " + x.time : ""} · {L[x.list]?.name || "Kişisel"}{x.prio ? " · " + prioOf(x.prio)[1] : ""}</>
                    : <>{dayLabel(x.date || date || today(), true)} notuna eklenecek</>}</div>
                </div>
                <button className="ai-x" onClick={() => aiSet(x.k, { on: !x.on })} aria-label={x.on ? "Çıkar" : "Geri al"}>{x.on ? <LuX size={14} /> : <LuRotateCcw size={13} />}</button>
              </div>))}</div>}
            <div className="ai-f">
              <button className="btn" onClick={() => setAi(null)}>Vazgeç</button>
              {ai.items ? <button className="btn pri" disabled={!ai.items.some((x) => x.on && x.title.trim())} onClick={aiAdd}>{(() => { const n = ai.items.filter((x) => x.on).length; return n > 1 ? `${n} kaydı ekle` : "Ekle"; })()}</button>
                : <button className="btn pri" onClick={() => { setAi(null); submit(); }}>Normal ekle</button>}
            </div>
          </div>
        </div>, box.current?.closest("[class*='theme-']") || document.body)}
    </div>
  );
}

function TodayPage({ tasks, lists, act, go, counts, openDay, prefs }) {
  const t = today(), d = pd(t);
  return (
    <>
      <h1 className="rise" style={dly(0.5)}><PageMenu />Bugün</h1>
      <p className="sub-h rise" style={dly(0.55)}>{GUN_L[dow(t)]}, {d.getDate()} {AY_L[d.getMonth()]}{HOL[t] ? <> · <span style={{ color: "var(--red)" }}>{HOL[t]}</span></> : null}</p>
      <div className="rise" style={{ ...dly(0.6), marginBottom: 20 }}><QuickAdd lists={lists} defList="kisisel" act={act} date={t} noteFirst placeholder="Bugüne ekle — örn. “16:30 kahve molası 15 dk”" /></div>
      <div className="row1">
        <DayFlow tasks={tasks} lists={lists} act={act} go={go} />
        <UpNext tasks={tasks} lists={lists} act={act} planCard={!!prefs?.planCard} />
      </div>
      <TaskTable tasks={tasks} lists={lists} act={act} />
    </>
  );
}


/* ═════════ VERİMLİLİK ═════════ */
function ProductivityPage({ counts, tasks, lists, openDay, archive = [] }) {
  const t = today();
  const sum = (from, n) => { let s = 0; for (let i = 0; i < n; i++) s += counts[addDays(from, -i)] || 0; return s; };
  const ws = weekStart(t);
  const thisWeek = sum(t, dow(t) + 1), lastWeek = sum(addDays(ws, -1), 7);
  const diff = lastWeek ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null;
  let streak = 0; for (let i = counts[t] ? 0 : 1; i < 999; i++) { if (counts[addDays(t, -i)]) streak++; else break; }
  let best = 0, run = 0; for (let i = 480; i >= 0; i--) { if (counts[addDays(t, -i)]) { run++; best = Math.max(best, run); } else run = 0; }
  const avg = sum(t, 30) / 30;
  const wd = Array.from({ length: 7 }, (_, k) => { let s = 0; for (let w = 0; w < 12; w++) s += counts[addDays(ws, k - (w + 1) * 7)] || 0; return s / 12; });
  const wdMax = Math.max(...wd, 0.1), bestDay = wd.indexOf(Math.max(...wd));
  const byList = lists.map((l) => ({ ...l, n: tasks.filter((x) => x.done && x.list === l.id).length + archive.reduce((t, c) => t + (c.lists?.[l.id] || 0), 0), open: tasks.filter((x) => !x.done && x.list === l.id).length }));
  const lMax = Math.max(1, ...byList.map((l) => l.n + l.open));
  const stats = [
    ["Bugün", counts[t] || 0, "tamamlanan", null],
    ["Bu hafta", thisWeek, diff == null ? "geçen hafta veri yok" : `geçen haftaya göre ${diff >= 0 ? "+" : "−"}%${Math.abs(diff)}`, diff == null ? null : diff >= 0 ? "up" : "down"],
    ["Seri", streak, `gün · en uzun ${best} gün`, null],
    ["Günlük ortalama", Math.round(avg * 10) / 10, "son 30 gün", null],
  ];
  return (
    <>
      <h1 className="rise"><PageMenu />Verimlilik</h1>
      <p className="sub-h rise" style={dly(0.05)}>Tamamlanan görevler ve alışkanlıklar, gün gün</p>
      <div className="stat-row">
        {stats.map(([l, v, s, tr], i) => (
          <div key={l} className="box stat rise" style={dly(0.1 + i * 0.05)}>
            <small>{l}</small>
            <b>{Number.isInteger(v) ? <Num v={v} /> : String(v).replace(".", ",")}</b>
            <span className={tr || ""}>{s}</span>
          </div>
        ))}
      </div>
      <h2 className="rise" style={dly(0.3)}>Etkinlik haritası</h2>
      <Heatmap counts={counts} onDay={openDay} />
      <div className="prod-2">
        <div className="box chart-box rise" style={dly(0.5)}>
          <h2>Haftanın günleri <span>son 12 hafta ortalaması</span></h2>
          <div className="wbars">
            {wd.map((v, k) => (
              <div key={k} className={`wbar ${k === bestDay ? "best" : ""}`} style={{ "--h": `${(v / wdMax) * 100}%`, "--i": k }}>
                <em>{String(Math.round(v * 10) / 10).replace(".", ",")}</em><span /><small>{GUN[k]}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="box chart-box rise" style={dly(0.55)}>
          <h2>Listelere göre <span>tamamlanan / bekleyen</span></h2>
          <div className="lbars">
            {byList.map((l, i) => (
              <div key={l.id} className="lbar" style={{ "--i": i }}>
                <div className="lb-h"><span className="dot" style={{ background: l.color }} />{l.name}<b><Num v={l.n} /></b><small>/ {l.n + l.open}</small></div>
                <div className="lb-t"><span style={{ width: `${(l.n / lMax) * 100}%`, background: l.color }} /><span className="op" style={{ width: `${(l.open / lMax) * 100}%`, background: l.color }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ═════════ TAKVİM ═════════ */
const HOUR_H = 48;
function CalendarPage({ tasks, lists, act, focus, setFocus, mode, setMode }) {
  const [w, setW] = useState(innerWidth);
  useEffect(() => { const f = () => setW(innerWidth); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  const cols = w < 700 ? 3 : 7;
  const [dir, setDir] = useState(1);
  const start = cols === 7 ? weekStart(focus) : focus;
  const step = (n) => { setDir(n); setFocus(mode === "ay" ? (() => { const d = pd(focus); d.setDate(1); d.setMonth(d.getMonth() + n); return ymd(d); })() : addDays(focus, n * cols)); };
  const fd = pd(focus), sd = pd(start), ed = pd(addDays(start, cols - 1));
  const title = mode === "ay" ? `${AY_L[fd.getMonth()]} ${fd.getFullYear()}` : sd.getMonth() === ed.getMonth() ? `${sd.getDate()} – ${ed.getDate()} ${AY_L[sd.getMonth()]} ${sd.getFullYear()}` : `${sd.getDate()} ${AY[sd.getMonth()]} – ${ed.getDate()} ${AY[ed.getMonth()]} ${ed.getFullYear()}`;
  useEffect(() => {
    const k = (e) => {
      if (/input|textarea/i.test(e.target.tagName) || e.metaKey || e.ctrlKey) return;
      if (e.key === "ArrowLeft") step(-1); else if (e.key === "ArrowRight") step(1); else if (e.key.toLowerCase() === "t") setFocus(today());
      else if (e.key.toLowerCase() === "h") setMode("hafta"); else if (e.key.toLowerCase() === "a") setMode("ay");
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });
  return (
    <div className="cal-page">
      <div className="cal-head rise">
        <h1 key={title} className="cal-title"><PageMenu />{title}</h1>
        <div className="cal-ctl">
          <div className="seg"><button className={mode === "hafta" ? "on" : ""} onClick={() => setMode("hafta")}>{cols === 7 ? "Hafta" : "3 Gün"}</button><button className={mode === "ay" ? "on" : ""} onClick={() => setMode("ay")}>Ay</button></div>
          <div className="navbtns"><button className="tb" onClick={() => step(-1)} aria-label="Önceki"><LuChevronLeft size={17} /></button><button className="btn" onClick={() => { setDir(today() < focus ? -1 : 1); setFocus(today()); }}>Bugün</button><button className="tb" onClick={() => step(1)} aria-label="Sonraki"><LuChevronRight size={17} /></button></div>
        </div>
      </div>
      {mode === "ay" ? <MonthGrid key={title} dir={dir} focus={focus} tasks={tasks} lists={lists} act={act} openDay={(d) => { setFocus(d); setMode("hafta"); }} />
        : <WeekGrid key={start + cols} dir={dir} start={start} cols={cols} tasks={tasks} lists={lists} act={act} />}
    </div>
  );
}

function WeekGrid({ start, cols, tasks, lists, act, dir }) {
  useNow(30000);
  const days = Array.from({ length: cols }, (_, i) => addDays(start, i));
  const t = today(), nm = nowMin();
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const body = useRef(null), gridRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const [pin, setPin] = useState(null);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = Math.max(0, ((days.includes(t) ? nm : 8 * 60) / 60) * HOUR_H - 120); }, []);
  useEffect(() => { if (!pin) return; const off = (e) => !e.target.closest?.(".pop,.ev") && setPin(null); addEventListener("pointerdown", off); return () => removeEventListener("pointerdown", off); }, [pin]);
  const locate = (e) => {
    const r = gridRef.current.getBoundingClientRect();
    const col = Math.max(0, Math.min(cols - 1, Math.floor(((e.clientX - r.left) / r.width) * cols)));
    const min = Math.max(0, Math.min(24 * 60 - 15, Math.round((((e.clientY - r.top) / HOUR_H) * 60) / 15) * 15));
    return { col, min };
  };
  const down = (e, x, mode) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const p = locate(e);
    setDrag({ id: x.id, mode, sx: e.clientX, sy: e.clientY, moved: false, base: { col: days.indexOf(x.date), min: hm(x.time), dur: x.dur }, grab: p.min - hm(x.time), col: days.indexOf(x.date), min: hm(x.time), dur: x.dur, pointerType: e.pointerType });
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  };
  const move = (e) => {
    if (!drag) return;
    const far = Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6;
    if (!drag.moved && !far) return;
    const p = locate(e);
    if (drag.mode === "resize") setDrag({ ...drag, moved: true, dur: Math.max(15, p.min - drag.min + 15) });
    else setDrag({ ...drag, moved: true, col: p.col, min: Math.max(0, Math.min(24 * 60 - drag.dur, p.min - Math.round(drag.grab / 15) * 15)) });
  };
  const up = (e) => {
    if (!drag) return;
    const d = drag; setDrag(null);
    if (!d.moved) { setPin(pin === d.id ? null : d.id); return; }
    if (d.mode === "resize") act.update(d.id, { dur: d.dur });
    else act.update(d.id, { date: days[d.col], time: mhm(d.min) }, `${dayLabel(days[d.col], true)} ${mhm(d.min)} saatine taşındı`);
  };
  const emptyClick = (e) => {
    if (e.target !== e.currentTarget && !e.target.classList.contains("slotline")) return;
    const p = locate(e);
    act.create({ date: days[p.col], time: mhm(Math.floor(p.min / 30) * 30), dur: 60 });
  };
  const allDay = (d) => tasks.filter((x) => x.date === d && !x.time);
  return (
    <div className="cal box rise" style={{ "--cols": cols, "--dx": `${dir * 24}px` }}>
      <div className="cal-days">
        <div className="gut" />
        {days.map((d) => { const dd = pd(d); return (
          <div key={d} className={`dh ${d === t ? "is-today" : ""} ${dow(d) >= 5 ? "wkend" : ""}`}>
            <span>{GUN[dow(d)]}</span><b>{dd.getDate()}</b>
          </div>); })}
      </div>
      <div className="cal-all">
        <div className="gut">tüm gün</div>
        {days.map((d) => (
          <div key={d} className="ad" onDoubleClick={() => act.create({ date: d })}>
            {HOL[d] && <div className="hol" title={HOL[d]}>{HOL[d]}</div>}
            {allDay(d).map((x) => <button key={x.id} className={`adt ${x.done ? "isdone" : ""}`} style={{ "--lc": L[x.list]?.color }} onClick={() => act.edit(x.id)}><Check on={x.done} color={L[x.list]?.color} onClick={() => act.toggle(x.id)} />{x.title}</button>)}
          </div>
        ))}
      </div>
      <div className="cal-body" ref={body}>
        <div className="cal-inner" style={{ height: 24 * HOUR_H }}>
          <div className="hours">{Array.from({ length: 24 }, (_, h) => <span key={h} style={{ top: h * HOUR_H }}>{h ? `${pad(h)}:00` : ""}</span>)}</div>
          <div className="cal-grid" ref={gridRef} onClick={emptyClick} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}>
            {Array.from({ length: 24 }, (_, h) => <div key={h} className="slotline" style={{ top: h * HOUR_H }} />)}
            {days.map((d, ci) => <div key={d} className={`colbg ${d === t ? "is-today" : ""} ${HOL[d] ? "hol-col" : ""}`} style={{ left: `${(ci / cols) * 100}%` }} />)}
            {days.includes(t) && <div className="nowline" style={{ top: (nm / 60) * HOUR_H, left: `${(days.indexOf(t) / cols) * 100}%` }}><span>{mhm(nm)}</span></div>}
            {tasks.filter((x) => x.time && days.includes(x.date)).map((x) => {
              const dg = drag && drag.id === x.id ? drag : null;
              const col = dg ? dg.col : days.indexOf(x.date), min = dg ? dg.min : hm(x.time), du = dg ? dg.dur : x.dur;
              const st = status(x, t, nm);
              const lc = L[x.list]?.color || "#8E8E93";
              return (
                <div key={x.id} className={`ev ${x.done ? "isdone" : ""} ${dg?.moved ? "dragging" : ""} ${st === "r" ? "now" : ""} ${x.seed ? "" : "fresh"}`}
                  style={{ top: (min / 60) * HOUR_H + 1, height: Math.max(18, (du / 60) * HOUR_H - 2), left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 5px)`, "--lc": lc }}
                  onPointerDown={(e) => down(e, x, "move")} onDoubleClick={() => act.edit(x.id)} onClick={(e) => e.stopPropagation()}>
                  <b>{x.icon && <IconGlyph k={x.icon} size={12} />}{x.title}</b>
                  {du >= 40 && <small>{mhm(min)}–{mhm(min + du)}</small>}
                  {dg?.moved && <em className="evtime">{mhm(min)}</em>}
                  <span className="rz" onPointerDown={(e) => down(e, x, "resize")} />
                  {pin === x.id && !drag && <TaskPop x={x} L={L} st={st} left={0} act={act} close={() => setPin(null)} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MonthGrid({ focus, tasks, lists, act, openDay, dir }) {
  const fd = pd(focus); fd.setDate(1);
  const first = weekStart(ymd(fd));
  const t = today();
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const by = useMemo(() => { const m = {}; tasks.forEach((x) => x.date && (m[x.date] = m[x.date] || []).push(x)); Object.values(m).forEach((a) => a.sort(sortTasks)); return m; }, [tasks]);
  return (
    <div className="month box rise" style={{ "--dx": `${dir * 24}px` }}>
      {GUN.map((g, i) => <div key={g} className={`mh ${i >= 5 ? "wkend" : ""}`}>{g}</div>)}
      {Array.from({ length: 42 }, (_, i) => {
        const d = addDays(first, i), dd = pd(d), list = by[d] || [];
        const out = dd.getMonth() !== fd.getMonth();
        return (
          <button key={d} className={`mc ${out ? "out" : ""} ${d === t ? "is-today" : ""} ${HOL[d] ? "hol-day" : ""}`} style={{ "--i": i }} onClick={() => openDay(d)} onDoubleClick={(e) => { e.stopPropagation(); act.create({ date: d }); }}>
            <span className="mn">{dd.getDate()}</span>
            {HOL[d] && <span className="mhol">{HOL[d]}</span>}
            <span className="mitems">
              {list.slice(0, 3).map((x) => <span key={x.id} className={`mi ${x.done ? "isdone" : ""}`} style={{ "--lc": L[x.list]?.color }}><i />{x.time && <em>{x.time}</em>}{x.title}</span>)}
              {list.length > 3 && <span className="more">+{list.length - 3} daha</span>}
            </span>
            <span className="mdots">{list.slice(0, 5).map((x) => <i key={x.id} style={{ background: L[x.list]?.color, opacity: x.done ? 0.35 : 1 }} />)}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ═════════ GÖREVLER (listeler) ═════════ */
const GROUPS = [["gecikmis", "Gecikmiş"], ["bugun", "Bugün"], ["yarin", "Yarın"], ["hafta", "Bu Hafta"], ["sonra", "Daha Sonra"], ["tarihsiz", "Tarihsiz"]];
function groupOf(x, t) {
  if (!x.date) return "tarihsiz";
  if (!x.done && status(x, t) === "m" && x.date < t) return "gecikmis";
  if (x.date === t) return "bugun"; if (x.date === addDays(t, 1)) return "yarin";
  if (x.date < t) return "gecikmis";
  return x.date <= addDays(t, 7) ? "hafta" : "sonra";
}
function ListRow({ x, L, act }) {
  const [leaving, setLeaving] = useState(false);
  const [dx, h, dragging] = useSwipe(() => act.remove([x]), () => act.toggle(x.id));
  const st = status(x);
  const until = !x.done && x.time && x.date === today() ? hm(x.time) - nowMin() : null;
  const hot = st === "r" ? "nowrow" : until != null && until >= 0 && until <= 30 ? "soonrow" : "";
  const tog = () => { if (!x.done) { setLeaving(true); setTimeout(() => { act.toggle(x.id); setLeaving(false); }, 650); } else act.toggle(x.id); };
  return (
    <div className={`lrow ${leaving ? "leaving" : ""} ${x.done ? "isdone" : ""} ${hot}`} style={{ "--rc": L[x.list]?.color || "var(--acc)", transform: dx ? `translateX(${dx}px)` : undefined, transition: dragging() ? "none" : undefined, "--sw": Math.min(1, -dx / 90), "--swr": Math.min(1, dx / 90) }} {...h}
      onDoubleClick={() => act.edit(x.id)} onClick={() => isTouch() && act.edit(x.id)}>
      <span className="swok"><LuCheck size={15} strokeWidth={3} /></span>
      <Check on={x.done || leaving} color={L[x.list]?.color} onClick={tog} />
      <div className="lr-m">
        <div className="lr-t">{x.icon && <IconGlyph k={x.icon} />}{x.title}<Prio n={x.prio} /></div>
        <div className="lr-s">
          {x.date && <span className={st === "m" ? "late" : ""}>{dayLabel(x.date, true)}{x.time ? ` ${x.time}` : ""}</span>}
          {x.repeat !== "none" && <span><LuRepeat size={10} /> {REPEAT_L[x.repeat]}</span>}
          {x.note && <span className="nt">{x.note}</span>}
        </div>
      </div>
      <button className="tb lr-e" onClick={(e) => { e.stopPropagation(); act.edit(x.id); }} aria-label="Düzenle"><LuPencil size={13} /></button>
      <span className="swdel"><LuTrash2 size={15} /></span>
    </div>
  );
}
function TasksPage({ tasks, lists, act, listId }) {
  const [showDone, setShowDone] = usePersist("showDone", false);
  const [lim, setLim] = useState({});
  const more = (g, n) => setLim((m) => ({ ...m, [g]: (m[g] || n) + 100 }));
  const t = today();
  const list = lists.find((l) => l.id === listId);
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const mine = tasks.filter((x) => !list || x.list === list.id);
  const open = mine.filter((x) => !x.done), done = mine.filter((x) => x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const color = list?.color || "var(--acc)";
  return (
    <>
      <div className="list-h rise">
        <h1 style={{ color }}><PageMenu />{list ? list.name : "Tüm Görevler"}</h1>
        <span className="big-n" style={{ color }}><Num v={open.length} /></span>
      </div>
      <div className="rise" style={{ ...dly(0.05), marginBottom: 18 }}><QuickAdd lists={lists} defList={list?.id || "kisisel"} act={act} /></div>
      {GROUPS.map(([g, label], gi) => {
        const items = open.filter((x) => groupOf(x, t) === g).sort(sortTasks);
        if (!items.length) return null;
        return (
          <section key={g} className="grp rise" style={dly(0.08 + gi * 0.04)}>
            <h2 className={g === "gecikmis" ? "warn" : ""}>{label} <span><Num v={items.length} /></span></h2>
            <div className="box lbox">{items.slice(0, lim[g] || 40).map((x) => <ListRow key={x.id} x={x} L={L} act={act} />)}</div>
            {items.length > (lim[g] || 40) && <button className="more-btn" onClick={() => more(g, 40)}>Daha fazla göster <span>{items.length - (lim[g] || 40)} görev daha</span></button>}
          </section>
        );
      })}
      {!open.length && <div className="empty big rise"><LuPartyPopper size={28} /><div>Hepsi tamam!</div><small>Yukarıdan yeni görev ekleyebilirsin.</small></div>}
      {done.length > 0 && (
        <section className="grp rise" style={dly(0.3)}>
          <button className="showdone" onClick={() => setShowDone(!showDone)}><LuChevronRight size={13} className={showDone ? "open" : ""} />Tamamlananlar <span>{done.length}</span></button>
          {showDone && <div className="box lbox">{done.slice(0, lim.done || 50).map((x) => <ListRow key={x.id} x={x} L={L} act={act} />)}</div>}
          {showDone && done.length > (lim.done || 50) && <button className="more-btn" onClick={() => more("done", 50)}>Daha fazla göster <span>{done.length - (lim.done || 50)} görev daha</span></button>}
        </section>
      )}
    </>
  );
}

/* ═════════ ALIŞKANLIKLAR ═════════ */
function HabitsPage({ habits, setHabits, notify }) {
  const t = today(), ws = weekStart(t);
  const [adding, setAdding] = useState(false);
  const [burst, setBurst] = useState(null);
  const toggle = (h, d) => {
    const on = !h.log[d];
    setHabits((hs) => hs.map((x) => (x.id === h.id ? { ...x, log: { ...x.log, [d]: on || undefined } } : x)));
    if (on) { setBurst(h.id + d); navigator.vibrate?.(10); setTimeout(() => setBurst(null), 700); }
  };
  const streak = (h) => { let s = 0; for (let i = h.log[t] ? 0 : 1; i < 999; i++) { if (h.log[addDays(t, -i)]) s++; else break; } return s; };
  const doneToday = habits.filter((h) => h.log[t]).length;
  return (
    <>
      <h1 className="rise"><PageMenu />Alışkanlıklar</h1>
      <p className="sub-h rise" style={dly(0.05)}>Bugün <b style={{ color: "var(--tx)" }}><Num v={doneToday} /> / {habits.length}</b> tamamlandı</p>
      <div className="habits">
        {habits.map((h, i) => {
          const s = streak(h);
          return (
            <div key={h.id} className="box habit rise" style={{ ...dly(0.1 + i * 0.05), "--hc": h.color }}>
              <div className="hb-h">
                <div className="appi" style={{ background: h.color }}><LuFlame size={16} strokeWidth={2.2} /></div>
                <div style={{ flex: 1, minWidth: 0 }}><b>{h.name}</b><small><LuFlame size={10} /> <Num v={s} /> gün seri</small></div>
                <button className={`hb-today ${h.log[t] ? "on" : ""}`} onClick={() => toggle(h, t)} aria-pressed={!!h.log[t]} aria-label={`${h.name}: bugün yapıldı`}>
                  {burst === h.id + t && <span className="burst" />}<LuCheck size={18} strokeWidth={3} />
                </button>
              </div>
              <div className="hb-week">
                {Array.from({ length: 7 }, (_, k) => { const d = addDays(ws, k), fut = d > t; return (
                  <button key={d} disabled={fut} className={`hb-d ${h.log[d] ? "on" : ""} ${d === t ? "is-today" : ""}`} onClick={() => toggle(h, d)}>
                    <span>{GUN[k][0]}</span><i>{burst === h.id + d && <span className="burst" />}{h.log[d] && <LuCheck size={10} strokeWidth={3.5} />}</i>
                  </button>); })}
              </div>
              <div className="hb-mini">{Array.from({ length: 84 }, (_, k) => { const d = addDays(ws, k - 77); return <i key={k} className={d > t ? "fut" : h.log[d] ? "on" : ""} title={dayLabel(d, true)} />; })}</div>
              <button className="hb-x" onClick={() => { setHabits((hs) => hs.filter((x) => x.id !== h.id)); notify(`“${h.name}” kaldırıldı`); }} aria-label="Kaldır"><LuX size={12} /></button>
            </div>
          );
        })}
        {adding ? (
          <div className="box habit add-h rise">
            <input autoFocus placeholder="Alışkanlık adı, örn. “Erken kalk”" onKeyDown={(e) => {
              if (e.key === "Enter" && e.target.value.trim()) { setHabits((hs) => [...hs, { id: uid(), name: e.target.value.trim(), color: LIST_COLORS[hs.length % LIST_COLORS.length], log: {} }]); setAdding(false); }
              if (e.key === "Escape") setAdding(false);
            }} onBlur={() => setAdding(false)} />
          </div>
        ) : <button className="box habit add-h rise" style={dly(0.1 + habits.length * 0.05)} onClick={() => setAdding(true)}><LuPlus size={18} />Yeni Alışkanlık</button>}
      </div>
    </>
  );
}

/* ═════════ NOTLAR ═════════ */
function NotesPage({ notes, setNotes, tasks, lists, noteDay, setNoteDay }) {
  const d = noteDay || today();
  const [val, setVal] = useState(notes[d] || "");
  const [saved, setSaved] = useState(true);
  const tRef = useRef();
  useEffect(() => { setVal(notes[d] || ""); setSaved(true); }, [d]);
  const change = (v) => { setVal(v); setSaved(false); clearTimeout(tRef.current); tRef.current = setTimeout(() => { setNotes((n) => { const m = { ...n }; if (v.trim()) m[d] = v; else delete m[d]; return m; }); setSaved(true); }, 500); };
  const days = Array.from(new Set([today(), ...Object.keys(notes).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))])).sort().reverse();
  const [ipOpen, setIpOpen] = useState(false);
  const icon = notes["icon:" + d];
  const setIcon = (k) => { setNotes((n) => { const m = { ...n }; if (k) m["icon:" + d] = k; else delete m["icon:" + d]; return m; }); setIpOpen(false); };
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const dayTasks = tasks.filter((x) => x.date === d).sort(sortTasks);
  const words = val.trim() ? val.trim().split(/\s+/).length : 0;
  return (
    <>
      <h1 className="rise"><PageMenu />Notlar</h1>
      <p className="sub-h rise" style={dly(0.05)}>Günlük notlar — yazdıkça kaydedilir</p>
      <div className="notes">
        <div className="box nlist rise" style={dly(0.1)}>
          <label className="ndate"><LuCalendarDays size={14} /><input type="date" aria-label="Not günü" value={d} onChange={(e) => e.target.value && setNoteDay(e.target.value)} /></label>
          {days.map((k) => (
            <button key={k} className={`nli ${k === d ? "on" : ""}`} onClick={() => setNoteDay(k)}>
              <b>{notes["icon:" + k] && <IconGlyph k={notes["icon:" + k]} size={13} />}{dayLabel(k)}</b><small>{(k === d ? val : notes[k] || "").split("\n")[0].slice(0, 60) || "Boş not"}</small>
            </button>
          ))}
        </div>
        <div className="box neditor rise" style={dly(0.15)}>
          <div className="ne-h"><button className={`ne-ic ${icon ? "set" : ""}`} onClick={() => setIpOpen((o) => !o)} aria-label="Nota ikon seç" title="İkon seç">{icon ? <IconTile k={icon} size={26} /> : <LuPlus size={14} />}</button><b>{dayLabel(d)}</b>{HOL[d] && <span className="stl" style={{ color: "var(--red)" }}>{HOL[d]}</span>}<span className={`saved ${saved ? "on" : ""}`}>{saved ? <><LuCheck size={11} /> Kaydedildi</> : "Yazılıyor…"}</span></div>
          {ipOpen && <div className="ne-ip"><IconPicker value={icon} onPick={setIcon} /></div>}
          {dayTasks.length > 0 && <div className="ne-tasks">{dayTasks.map((x) => <span key={x.id} className={`chip ${x.done ? "isdone" : ""}`}>{x.icon ? <IconGlyph k={x.icon} size={12} /> : <span className="dot" style={{ background: L[x.list]?.color }} />}{x.time && `${x.time} `}{x.title}</span>)}</div>}
          <textarea value={val} onChange={(e) => change(e.target.value)} placeholder="Bugün neler oldu? Aklındakileri yaz…" />
          <div className="ne-f">{words} kelime</div>
        </div>
      </div>
    </>
  );
}

/* ═════════ İPUÇLARI / AYARLAR ═════════ */
function Tips() {
  const tips = [
    ["Doğal dille ekle", "“yarın 14:00 diş hekimi 45 dk #kişisel acil” yaz: tarih, saat, süre, liste ve öncelik kendiliğinden ayrılır. Öncelik için acil, yüksek (ya da !) ve düşük kelimelerini kullanabilirsin. “her gün”, “hafta içi”, “cuma”, “12 aralık” da çalışır."],
    ["Takvimde sürükle", "Etkinliği tutup başka güne ya da saate sürükle; alt kenarından çekerek süresini uzat. Boş bir saate tıklayınca oraya plan eklenir."],
    ["Kaydır, tamamla", "Telefonda satırı sağa kaydırınca tamamlanır, sola kaydırınca silinir. Yanlışlıkla mı sildin? Bildirimdeki Geri Al ya da ⌘Z."],
    ["Klavyeyle takvim", "Takvimde ← → hafta değiştirir, T bugüne döner, H hafta, A ay görünümü."],
    ["Verilerin nerede?", "Giriş yaptıysan görevlerin, alışkanlıkların ve notların hesabınla buluta eşitlenir; aynı hesapla girdiğin her cihazda görünür. Giriş yapmadan kullanırken her şey yalnızca bu cihazda saklanır. Ayarlar'dan yedeğini kopyalayıp başka cihaza aktarabilirsin."],
  ];
  return (
    <>
      <h1 className="rise"><PageMenu />İpuçları</h1>
      <p className="sub-h rise" style={dly(0.05)}>Akış'ı daha hızlı kullanmanın yolları</p>
      <div className="cards">{tips.map(([t, s], i) => <div key={t} className="box pc rise" style={dly(0.1 + i * 0.04)}><div className="appi" style={{ background: "linear-gradient(160deg,#ffd54a,#f5a623)" }}><LuLightbulb size={16} strokeWidth={2.2} /></div><b>{t}</b><small>{s}</small></div>)}</div>
    </>
  );
}

function Settings({ pwa, push, acct, prefs, setPrefs, clearSample, exportData, importData, resetAll, archive }) {
  const set = (k, v) => setPrefs({ ...prefs, [k]: v });
  const [imp, setImp] = useState(null);
  return (
    <>
      <h1 className="rise"><PageMenu />Ayarlar</h1>
      <p className="sub-h rise" style={dly(0.05)}>Görünüm, hatırlatmalar ve veriler</p>
      <h2 className="rise only-narrow" style={dly(0.04)}>Uygulama</h2>
      <div className="box form rise only-narrow" style={dly(0.05)}><InstallCard pwa={pwa} /></div>
      <h2 className="rise" style={dly(0.06)}>Hesap ve eşitleme</h2>
      <div className="box form rise" style={dly(0.07)}>
        {acct.user ? <>
          <div className="fr"><div className="av big">{acct.user.photo ? <img src={acct.user.photo} alt="" referrerPolicy="no-referrer" /> : initialsOf(acct.user)}</div><div className="l">{acct.user.name || acct.user.email}<small>{acct.user.email}</small></div><SyncLine status={acct.status} /></div>
          {acct.user.verified ? (
            <div className="fr"><div className="l">Görevler, listeler, alışkanlıklar ve notlar<small>Bütün cihazlarında aynı hesapla giriş yaptığında otomatik eşitlenir</small></div><button className="btn" onClick={acct.push}><LuRefreshCw size={11} />Şimdi Eşitle</button><button className="btn" onClick={acct.settings}><LuUser size={11} />Hesap Ayarları</button></div>
          ) : (
            <div className="fr imp verify">
              <div className="l">E-posta adresini doğrula<small><b>{acct.user.email}</b> adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıklayana kadar verilerin yalnızca bu cihazda kalır, bulutla eşitlenmez ve bildirimler açılamaz. Gelen kutunda yoksa istenmeyen klasörüne bak.</small></div>
              <div className="verify-b">
                <button className="btn pri" onClick={() => acct.checkVerify(true)}><LuCheck size={12} />Doğruladım</button>
                <button className="btn" onClick={acct.resendVerify}><LuRefreshCw size={11} />Tekrar Gönder</button>
                <button className="btn" onClick={acct.signOut}><LuLogOut size={11} />Çıkış Yap</button>
              </div>
            </div>
          )}
        </> : (
          <div className="fr"><div className="l">Bulut eşitleme kapalı<small>{acct.avail === false ? "Bu sayfada Firebase yüklenemiyor; GitHub'daki Akış'ta giriş yapabilirsin." : "Giriş yapınca verilerin telefonla bilgisayar arasında eşitlenir."}</small></div><button className="btn pri" onClick={acct.open}><LuCloud size={12} />Giriş Yap</button></div>
        )}
        {acct.status.k === "err" && (
          <div className="fr imp"><div className="acct-err" style={{ margin: 0 }}>{acct.status.m}</div>
            {acct.status.code === "permission-denied" && <>
              <small style={{ color: "var(--tx2)" }}>Firebase konsolunda Firestore → Kurallar bölümüne, <code>match /databases/{"{database}"}/documents</code> bloğunun içine şunu ekle ve yayınla:</small>
              <pre className="rule">{RULE}</pre>
              <div style={{ display: "flex", gap: 8 }}><button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(RULE); } catch {} }}><LuCopy size={11} />Kuralı Kopyala</button><button className="btn pri" onClick={acct.push}>Tekrar Dene</button></div>
            </>}
          </div>
        )}
      </div>
      <h2 className="rise" style={dly(0.08)}>Görünüm</h2>
      <div className="box form rise" style={dly(0.1)}>
        <div className="fr"><div className="l">Görünüm</div><div className="seg">{[["auto", "Otomatik"], ["light", "Açık"], ["dark", "Koyu"]].map(([k, l]) => <button key={k} className={prefs.theme === k ? "on" : ""} onClick={() => set("theme", k)}>{l}</button>)}</div></div>
        <div className="fr"><div className="l">Vurgu rengi<small>{ACCENTS.find((a) => a[1] === prefs.accent)?.[0]}</small></div><div className="accs">{ACCENTS.map(([n, c]) => <button key={c} className={`acc ${prefs.accent === c ? "on" : ""}`} style={{ background: c }} aria-label={n} title={n} onClick={() => set("accent", c)} />)}</div></div>
        <div className="fr"><div className="l">Kenar çubuğu rengi<small>Soldaki menü</small></div><div className="seg">{[["tint", "Renkli"], ["black", "Siyah"]].map(([k, l]) => <button key={k} className={(prefs.sideTone || "tint") === k ? "on" : ""} onClick={() => set("sideTone", k)}>{l}</button>)}</div></div>
        <div className="fr"><div className="l">Ana alan rengi<small>Sağdaki içerik alanı</small></div><div className="seg">{[["black", "Siyah"], ["tint", "Renkli"]].map(([k, l]) => <button key={k} className={(prefs.mainTone || "black") === k ? "on" : ""} onClick={() => set("mainTone", k)}>{l}</button>)}</div></div>
        <div className="fr only-narrow"><div className="l">Alt menü saydamlığı<small>Telefondaki alt sekme çubuğunun cam görünümü</small></div><div className="seg">{[["cam", "Cam"], ["yari", "Yarı"], ["opak", "Opak"]].map(([k, l]) => <button key={k} className={(prefs.glass || "cam") === k ? "on" : ""} onClick={() => set("glass", k)}>{l}</button>)}</div></div>
        <div className="fr"><div className="l">Açılış animasyonu<small>Pencere açılırken bloklar sırayla gelir</small></div><button className={`sw ${prefs.motion ? "on" : ""}`} aria-label="Açılış animasyonu" aria-pressed={prefs.motion} onClick={() => set("motion", !prefs.motion)} /></div>
        <div className="fr"><div className="l">“Plan Ekle” kartı<small>Bugün sayfasında yaklaşan plan kalmayınca “Sırada bir şey yok · Plan Ekle” kartını göster</small></div><button className={`sw ${prefs.planCard ? "on" : ""}`} aria-label="Plan Ekle kartı" aria-pressed={!!prefs.planCard} onClick={() => set("planCard", !prefs.planCard)} /></div>
      </div>
      <h2 className="rise" style={dly(0.12)}>Hatırlatmalar</h2>
      <div className="box form rise" style={dly(0.14)}>
        <div className="fr"><div className="l">Uygulama içi hatırlatma<small>Sayfa açıkken, başlamadan önce ve başladığında uyarı gösterir</small></div><button className={`sw ${prefs.remind ? "on" : ""}`} aria-label="Uygulama içi hatırlatma" aria-pressed={prefs.remind} onClick={() => set("remind", !prefs.remind)} /></div>
        <div className="fr"><div className="l">Uygulama kapalıyken de bildir<small>{!VAPID ? "Bildirim servisi kuruluyor; birazdan açılabilecek." : !push.user ? "Önce hesabınla giriş yap ve e-posta adresini doğrula; bildirimler hesabına bağlı çalışır." : push.ios ? "iPhone'da önce Akış'ı ana ekrana ekle, oradan açıp bunu aç." : push.ok === false ? "Bu tarayıcı ya da sayfa anlık bildirimi desteklemiyor; GitHub'daki Akış'ı Chrome ile aç." : push.perm === "denied" ? "Bildirim izni kapalı; tarayıcı ya da telefon ayarlarından Akış'a izin ver." : "Görevin saati gelince telefonuna bildirim gelir, uygulama kapalı olsa bile."}</small></div><button className={`sw ${push.on ? "on" : ""}`} aria-label="Uygulama kapalıyken de bildir" aria-pressed={push.on} disabled={!VAPID || push.busy || (push.user && push.ok === false)} onClick={() => push.set(!push.on)} /></div>
        <div className="fr"><div className="l">Varsayılan görev süresi<small>Saat seçilen yeni görevler bu süreyle eklenir; görevi düzenlerken değiştirebilirsin</small></div><div className="seg">{[15, 30, 45, 60].map((m) => <button key={m} className={(prefs.dur || 30) === m ? "on" : ""} onClick={() => set("dur", m)}>{relMin(m)}</button>)}</div></div>
        <div className="fr"><div className="l">Ne kadar önce</div><div className="seg">{[5, 10, 15, 30].map((m) => <button key={m} className={prefs.lead === m ? "on" : ""} onClick={() => set("lead", m)}>{m} dk</button>)}</div></div>
      </div>
      <h2 className="rise" style={dly(0.15)}>Arşiv</h2>
      <ArchiveBox archive={archive} />
      <h2 className="rise" style={dly(0.16)}>Veriler</h2>
      <div className="box form rise" style={dly(0.18)}>
        <div className="fr"><div className="l">Örnek verileri temizle<small>Başlangıçtaki örnek görevleri ve geçmişi kaldırır, seninkiler kalır</small></div><button className="btn" onClick={clearSample}>Temizle</button></div>
        <div className="fr"><div className="l">Yedeği kopyala<small>Tüm verileri panoya JSON olarak kopyalar</small></div><button className="btn" onClick={exportData}><LuCopy size={11} />Kopyala</button></div>
        <div className="fr"><div className="l">Yedekten geri yükle<small>Kopyaladığın yedeği yapıştır</small></div><button className="btn" onClick={() => setImp("")}><LuUpload size={11} />Yükle</button></div>
        {imp != null && <div className="fr imp"><textarea autoFocus value={imp} onChange={(e) => setImp(e.target.value)} placeholder="Yedek JSON'unu buraya yapıştır" /><div style={{ display: "flex", gap: 8 }}><button className="btn" onClick={() => setImp(null)}>Vazgeç</button><button className="btn pri" disabled={!imp.trim()} onClick={() => { if (importData(imp)) setImp(null); }}>Geri Yükle</button></div></div>}
        <div className="fr"><div className="l" style={{ color: "var(--red)" }}>Her şeyi sıfırla<small>Örnek verilerle baştan başlar</small></div><button className="btn" onClick={resetAll}>Sıfırla</button></div>
        <div className="fr"><div className="l">Sürüm<small>Yeni sürüm uygulama açılınca kendiliğinden yüklenir</small></div><span className="ver-tag">{APP_VER}</span></div>
      </div>
    </>
  );
}

/* Ayarlar › Arşiv: seçilen tarihten önce tamamlanan görevleri sıkıştırıp kaldır; geri yükle ya da sil */
function ArchiveBox({ archive }) {
  const [before, setBefore] = useState(() => addDays(today(), -90));
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const n = archive.candidates(before).length;
  const kb = (c) => Math.max(1, Math.round(((c.z || c.j || "").length * 0.75) / 1024));
  const fmt = (d) => new Date(d + "T12:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  const run = async () => { setBusy(true); try { await archive.make(before); } finally { setBusy(false); } };
  return (
    <div className="box form rise" style={dly(0.155)}>
      <div className="fr arc-pick">
        <div className="l">Eski görevleri arşivle<small>Bu tarihten önce tamamlanan görevler listelerden kaldırılır, sıkıştırılıp saklanır. Verimlilik istatistiklerin olduğu gibi kalır.</small></div>
        <div className="arc-ctl">
          <label className="arc-date"><LuCalendarDays size={14} /><input type="date" aria-label="Arşiv tarihi" value={before} max={today()} onChange={(e) => e.target.value && setBefore(e.target.value)} /></label>
          <div className="seg sm">{[[30, "30 gün"], [90, "90 gün"], [365, "1 yıl"]].map(([g, l]) => <button key={g} className={before === addDays(today(), -g) ? "on" : ""} onClick={() => setBefore(addDays(today(), -g))}>{l}</button>)}</div>
        </div>
      </div>
      <div className="fr">
        <div className="l">{n ? <><b>{n}</b> görev arşivlenecek</> : "Bu tarihten önce tamamlanmış görev yok"}<small>{fmt(before)} öncesi</small></div>
        <button className="btn pri" disabled={!n || busy} onClick={run}><LuArchive size={12} />{busy ? "Arşivleniyor…" : "Arşivle"}</button>
      </div>
      {archive.list.length > 0 && archive.list.slice().sort((a, b) => b.at - a.at).map((c) => (
        <div key={c.id} className="fr arc-row">
          <div className="l"><span className="arc-ic"><LuArchive size={14} /></span>{fmt(c.before)} öncesi · {c.n} görev<small>{new Date(c.at).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })} tarihinde arşivlendi · {kb(c)} KB</small></div>
          <div className="arc-act">
            <button className="btn" onClick={() => archive.restore(c)}><LuRotateCcw size={11} />Geri yükle</button>
            {confirm === c.id
              ? <button className="btn danger" onClick={() => { setConfirm(null); archive.remove(c); }}>Kalıcı sil?</button>
              : <button className="btn" aria-label="Arşivi sil" onClick={() => setConfirm(c.id)}><LuTrash2 size={11} /></button>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═════════ SHEETS & SPOTLIGHT ═════════ */
function TaskSheet({ init, lists, close, onSave, onDelete }) {
  const editing = !!init.id;
  const [f, setF] = useState({ title: "", date: today(), time: null, dur: 60, list: "kisisel", prio: 0, repeat: "none", note: "", ...init });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.title.trim().length > 0;
  const save = () => ok && onSave({ ...f, title: f.title.trim() });
  const lc = lists.find((l) => l.id === f.list)?.color;
  const [ipOpen, setIpOpen] = useState(false);
  return (
    <>
      <div className="sheet-scrim" onMouseDown={close} />
      <div className="sheet wide" role="dialog" onKeyDown={(e) => { if (e.key === "Escape") close(); if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save(); }}>
        <div className="sheet-b">
          <h3><TaskIcon x={f} color={lc || "#8E8E93"} />{editing ? "Planı Düzenle" : "Yeni Plan"}</h3>
          <p>{editing ? "Değişiklikler kaydedince uygulanır." : "Görev ya da saatli etkinlik ekle."}</p>
          <div className="fld"><label>Başlık:</label><input autoFocus value={f.title} onChange={(e) => set("title", e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} placeholder="Ne yapılacak?" /></div>
          <div className="fld"><label>Tarih:</label>
            <div className="frow"><input type="date" value={f.date || ""} onChange={(e) => set("date", e.target.value || null)} />
              <div className="seg sm">{[[today(), "Bugün"], [addDays(today(), 1), "Yarın"], [null, "Yok"]].map(([v, l]) => <button key={l} className={f.date === v ? "on" : ""} onClick={() => set("date", v)}>{l}</button>)}</div></div>
          </div>
          <div className="fld"><label>Saat:</label>
            <div className="frow">
              <button className={`sw ${f.time ? "on" : ""}`} aria-label="Saatli" aria-pressed={!!f.time} onClick={() => set("time", f.time ? null : (f.date === today() ? mhm(Math.min(23 * 60, Math.ceil((nowMin() + 1) / 30) * 30)) : "09:00"))} />
              {f.time ? <><TimeWheel value={f.time} onChange={(v) => set("time", v)} />
                <select value={f.dur} onChange={(e) => set("dur", +e.target.value)}>{[15, 30, 45, 60, 90, 120, 180].map((m) => <option key={m} value={m}>{relMin(m)}</option>)}</select></> : <small style={{ color: "var(--tx2)" }}>Tüm gün</small>}
            </div>
          </div>
          <div className="fld top"><label>İkon:</label>
            <div className="ifield">
              <button className={`ichoose ${ipOpen ? "open" : ""}`} onClick={() => setIpOpen((o) => !o)} aria-expanded={ipOpen}>
                {f.icon && ICONS[f.icon] ? <><IconTile k={f.icon} size={22} /><span>{ICONS[f.icon].l}</span></> : <><span className="inone"><LuPlus size={13} /></span><span>İkon seç</span></>}
                <LuChevronDown size={13} className="ich-c" />
              </button>
              {ipOpen && <IconPicker value={f.icon} onPick={(k) => { set("icon", k); setIpOpen(false); }} />}
            </div>
          </div>
          <div className="fld"><label>Liste:</label><div className="lpick">{lists.map((l) => <button key={l.id} className={f.list === l.id ? "on" : ""} style={{ "--lc": l.color }} onClick={() => set("list", l.id)}><span className="dot" style={{ background: l.color }} />{l.name}</button>)}</div></div>
          <div className="fld"><label>Öncelik:</label><div className="prio-seg">{PRIOS.map(([n, l, , c]) => <button key={n} className={(f.prio || 0) === n ? "on" : ""} style={{ "--pc": c }} onClick={() => set("prio", n)}><PrioIcon n={n} size={12} />{l}</button>)}</div></div>
          <div className="fld"><label>Tekrar:</label><div className="seg sm">{Object.entries(REPEAT_L).map(([k, l]) => <button key={k} className={f.repeat === k ? "on" : ""} onClick={() => set("repeat", k)}>{l}</button>)}</div></div>
          <div className="fld top"><label>Not:</label><textarea value={f.note} onChange={(e) => set("note", e.target.value)} rows={2} placeholder="İsteğe bağlı" /></div>
        </div>
        <div className="sheet-f">
          {editing && <button className="btn danger-t" style={{ marginRight: "auto" }} onClick={() => onDelete(init.id)}><LuTrash2 size={12} />Sil</button>}
          <button className="btn" onClick={close}>Vazgeç</button><button className="btn pri" disabled={!ok} onClick={save}>{editing ? "Kaydet" : "Ekle"}</button>
        </div>
      </div>
    </>
  );
}

const VIEWS = {
  bugun: { label: "Bugün", icon: LuSun },
  takvim: { label: "Takvim", icon: LuCalendar },
  gorevler: { label: "Görevler", icon: LuListTodo },
  aliskanliklar: { label: "Alışkanlıklar", icon: LuFlame },
  verimlilik: { label: "Verimlilik", icon: LuActivity },
  notlar: { label: "Notlar", icon: LuNotebookPen },
  ipuclari: { label: "İpuçları", icon: LuLightbulb },
  ayarlar: { label: "Ayarlar", icon: LuSettings },
};
const ORDER = ["bugun", "takvim", "gorevler", "aliskanliklar", "verimlilik", "notlar", "ipuclari", "ayarlar"];

function Spotlight({ close, tasks, lists, go, act, inline, q: qIn }) {
  const [q1, setQ] = useState("");
  const q = inline ? qIn || "" : q1;
  const [sel, setSel] = useState(0);
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const res = useMemo(() => {
    const m = (s) => lower(s).includes(lower(q.trim()));
    const out = [];
    const p = q.trim() ? parseQuick(q, lists, "kisisel") : null;
    if (p && p.title) out.push({ g: "Ekle", label: `“${p.title}”`, sub: [p.date && dayLabel(p.date, true), p.time, L[p.list]?.name].filter(Boolean).join(" · "), icon: <LuPlus size={16} style={{ color: "var(--acc)" }} />, run: () => act.add(p) });
    tasks.filter((x) => q.trim() && m(x.title)).sort(sortTasks).slice(0, 7).forEach((x) => out.push({ g: "Görevler", label: x.title, sub: x.date ? `${dayLabel(x.date, true)}${x.time ? " " + x.time : ""}` : "", icon: <Check on={x.done} color={L[x.list]?.color} />, run: () => act.edit(x.id) }));
    Object.entries(VIEWS).filter(([, v]) => m(v.label)).forEach(([k, v]) => out.push({ g: "Sayfalar", label: v.label, icon: <v.icon size={16} style={{ color: "var(--acc)" }} />, run: () => go(k) }));
    lists.filter((l) => m(l.name)).forEach((l) => out.push({ g: "Listeler", label: l.name, icon: <span className="dot" style={{ background: l.color, width: 10, height: 10 }} />, run: () => go("gorevler:" + l.id) }));
    return out;
  }, [q, tasks, lists]);
  useEffect(() => setSel(0), [q]);
  const pick = (r) => { close(); setTimeout(r.run, 0); };
  // telefonda üst çubuktaki kutudan yazılırken ok tuşları ve Enter burada dinlenir
  useEffect(() => {
    if (!inline) return;
    const k = (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(res.length - 1, s + 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
      if (e.key === "Enter" && res[sel]) { e.preventDefault(); pick(res[sel]); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [inline, res, sel]);
  let last = "";
  return (
    <>
      <div className={inline ? "spot-scrim inline" : "spot-scrim"} onMouseDown={close} />
      <div className={inline ? "spot inline" : "spot"} role="dialog" aria-label="Spotlight">
        {!inline && <div className="spot-h">
          <LuSearch size={20} style={{ color: "var(--tx2)" }} />
          <input autoFocus placeholder="Ara ya da ekle: “cuma 10:00 sunum”" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(res.length - 1, s + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
            if (e.key === "Enter" && res[sel]) pick(res[sel]);
          }} />
        </div>}
        <div className="spot-r">
          {res.map((r, i) => {
            const h = r.g !== last ? <div className="g">{r.g}</div> : null; last = r.g;
            return (
              <React.Fragment key={i}>{h}
                <button className={i === sel ? "on" : ""} onMouseEnter={() => setSel(i)} onClick={() => pick(r)}>
                  {r.icon}<span className="sl">{r.label}</span>{r.sub && <span className="ss">{r.sub}</span>}{i === sel && <span className="k"><LuCornerDownLeft size={12} /></span>}
                </button>
              </React.Fragment>
            );
          })}
          {!res.length && <div className="empty">{q ? "Sonuç yok" : "Yazmaya başla — görev ara, sayfaya git ya da yeni plan ekle"}</div>}
        </div>
      </div>
    </>
  );
}

/* ═════════ SIDEBAR ═════════ */
function Sidebar({ route, go, tasks, lists, setLists, habits, counts, openLists, setOpenLists, lights, notify, acct }) {
  const [view, sub] = route.split(":");
  const t = today();
  const box = useRef(null);
  const [act, setAct] = useState(null);
  const [hov, setHov] = useState(null);
  const [adding, setAdding] = useState(false);
  const [ctx, setCtx] = useState(null);
  const measure = useCallback(() => {
    const el = box.current?.querySelector(".row.on");
    if (!el || el.closest(".tree.closed")) { setAct(null); return; }
    setAct({ top: el.offsetTop, h: el.offsetHeight });
  }, []);
  useLayoutEffect(measure, [route, openLists, lists, adding, measure]);
  useEffect(() => { const x = setTimeout(measure, 400); return () => clearTimeout(x); }, [openLists, measure]);
  useEffect(() => { addEventListener("resize", measure); return () => removeEventListener("resize", measure); }, [measure]);
  useEffect(() => { if (!ctx) return; const off = () => setCtx(null); addEventListener("pointerdown", off); return () => removeEventListener("pointerdown", off); }, [ctx]);
  const over = (e) => { const el = e.target.closest?.(".row"); if (el && box.current.contains(el) && !el.closest(".tree.closed")) setHov({ top: el.offsetTop, h: el.offsetHeight }); };
  const nm = nowMin();
  const todayLeft = tasks.filter((x) => x.date === t && !x.done).length;
  const late = tasks.filter((x) => status(x, t, nm) === "m").length;
  const open = tasks.filter((x) => !x.done).length;
  const hDone = habits.filter((h) => h.log[t]).length;
  const row = (k, delay, badge, on = view === k && !sub) => {
    const V = VIEWS[k], I = V.icon;
    return <button key={k} className={`row rise ${on ? "on" : ""}`} style={dly(delay)} onClick={() => go(k)}><I size={16} strokeWidth={1.8} /><span>{V.label}</span>{badge}</button>;
  };
  return (
    <aside className="side">
      {lights}
      <div className="side-in" ref={box} onMouseOver={over} onMouseLeave={() => setHov(null)}>
        {hov && <div className="pill hov" style={{ top: hov.top, height: hov.h }} />}
        {act && <div className="pill act" style={{ top: act.top, height: act.h }} />}
        <div className="sec rise" style={dly(0.3)}>Akış</div>
        {row("bugun", 0.35, <span className="badge">{late > 0 && <span className="bdg warn" title="Geciken"><Num v={late} /></span>}<Num v={todayLeft} /></span>)}
        {row("takvim", 0.4, null)}
        {row("gorevler", 0.45, <span className="badge"><Num v={open} /></span>, view === "gorevler" && !sub)}
        {row("aliskanliklar", 0.5, <span className="badge">{`${hDone}/${habits.length}`}</span>)}
        {row("verimlilik", 0.52, <span className="badge"><Num v={counts[t] || 0} /></span>)}
        {row("notlar", 0.55)}
        <div className="sec rise" style={dly(0.6)}>
          <span>Listeler</span>
          <button className="sec-add" onClick={() => { setOpenLists(true); setAdding(true); }} aria-label="Yeni liste"><LuPlus size={13} /></button>
          <button className={openLists ? "" : "closed"} onClick={() => setOpenLists((o) => !o)} aria-expanded={openLists} aria-label="Göster/Gizle"><LuChevronDown size={13} /></button>
        </div>
        <div className={`tree ${openLists ? "" : "closed"}`} onTransitionEnd={measure}>
          <div>
            {lists.map((l, i) => (
              <button key={l.id} className={`row rise ${view === "gorevler" && sub === l.id ? "on" : ""}`} style={dly(0.65 + i * 0.05)} onClick={() => go("gorevler:" + l.id)}
                onContextMenu={(e) => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, l }); }}>
                <span className="ldot" style={{ background: l.color }} /><span>{l.name}</span><span className="badge"><Num v={tasks.filter((x) => x.list === l.id && !x.done).length} /></span>
              </button>
            ))}
            {adding && (
              <div className="row newlist">
                <span className="ldot" style={{ background: LIST_COLORS[lists.length % LIST_COLORS.length] }} />
                <input autoFocus placeholder="Liste adı" onBlur={() => setAdding(false)} onKeyDown={(e) => {
                  if (e.key === "Escape") setAdding(false);
                  if (e.key === "Enter" && e.target.value.trim()) { const name = e.target.value.trim(); const id = lower(name).replace(/[^a-z0-9çğıöşü]+/g, "-") + "-" + uid().slice(-3); setLists((ls) => [...ls, { id, name, color: LIST_COLORS[ls.length % LIST_COLORS.length] }]); setAdding(false); go("gorevler:" + id); }
                }} />
              </div>
            )}
          </div>
        </div>
        <div className="side-foot">
          {row("ipuclari", 0.9)}
          {row("ayarlar", 0.95)}
        </div>
      </div>
      {ctx && <MenuList cls="ctx" style={{ left: Math.min(ctx.x, innerWidth - 220), top: ctx.y }} close={() => setCtx(null)} items={[
        ...LIST_COLORS.slice(0, 6).map((c) => ({ label: <><span className="dot" style={{ background: c, width: 10, height: 10 }} />{c === ctx.l.color ? "Geçerli renk" : "Bu renge boya"}</>, run: () => setLists((ls) => ls.map((x) => (x.id === ctx.l.id ? { ...x, color: c } : x))) })),
        { sep: true },
        { label: "Listeyi Sil", danger: true, disabled: lists.length <= 1 || tasks.some((x) => x.list === ctx.l.id && !x.done), run: () => { setLists((ls) => ls.filter((x) => x.id !== ctx.l.id)); notify(`“${ctx.l.name}” listesi silindi`); if (sub === ctx.l.id) go("gorevler"); } },
      ]} />}
    </aside>
  );
}

/* ═════════ APP ═════════ */
const readHash = () => { const h = location.hash.slice(1); return VIEWS[h.split(":")[0]] ? h : "bugun"; };
const useClock = () => {
  const f = () => { const d = new Date(); return `${GUN[(d.getDay() + 6) % 7]} ${d.getDate()} ${AY[d.getMonth()]} ${hhmm(d)}`; };
  const [c, setC] = useState(f);
  useEffect(() => { const t = setInterval(() => setC(f()), 15e3); return () => clearInterval(t); }, []);
  return c;
};
const useSystemDark = () => {
  const q = () => { try { return matchMedia("(prefers-color-scheme: dark)").matches; } catch { return true; } };
  const [d, setD] = useState(q);
  useEffect(() => { try { const m = matchMedia("(prefers-color-scheme: dark)"); const f = () => setD(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); } catch {} }, []);
  return d;
};
const nextRepeat = (x) => {
  if (!x.date || x.repeat === "none") return null;
  let d = addDays(x.date, x.repeat === "weekly" ? 7 : 1);
  if (x.repeat === "weekdays") while (dow(d) >= 5) d = addDays(d, 1);
  return d;
};
function sampleHistory() {
  const h = {}, t = today();
  for (let i = 1; i < 480; i++) { const d = addDays(t, -i), v = hash(Math.floor(pd(d).getTime() / 864e5), 7, 3); const n = v < 0.62 ? 0 : v < 0.78 ? 1 + (v * 100 % 2 | 0) : v < 0.9 ? 3 + (v * 100 % 2 | 0) : v < 0.97 ? 5 + (v * 100 % 3 | 0) : 8 + (v * 100 % 4 | 0); if (n) h[d] = n; }
  return h;
}

function App() {
  const [hist, setHist] = useState({ list: [readHash()], i: 0, dir: 1 });
  const route = hist.list[hist.i];
  const [view, sub] = route.split(":");
  const [tasks, setTasks] = usePersist("tasks", seedTasks);
  useEffect(() => { if (tasks.some((t) => t.prio > 2)) setTasks((ts) => ts.map((t) => (t.prio > 2 ? { ...t, prio: 2 } : t))); }, []);
  const [lists, setLists] = usePersist("lists", LISTS0);
  const [habits, setHabits] = usePersist("habits", seedHabits);
  const [archive, setArchive] = usePersist("archive", () => []);
  const [notes, setNotes] = usePersist("notes", () => ({ [today()]: "Sabah koşusu iyi geçti. Öğleden sonraki sunum için son slaytları gözden geçir.\n\n— Haftaya: diş hekimi, atölye." }));
  const [sample, setSample] = usePersist("sample", sampleHistory);
  const [openLists, setOpenLists] = usePersist("openLists", true);
  const [side, setSide] = usePersist("side", true);
  const [zoom, setZoom] = usePersist("zoom", false);
  const [calMode, setCalMode] = usePersist("calMode", "hafta");
  const [prefs, setPrefs] = usePersist("prefs", { theme: "dark", accent: "#0A84FF", motion: true, remind: true, lead: 10 });
  const [focus, setFocus] = useState(today());
  const [noteDay, setNoteDay] = useState(null);
  const [min, setMin] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const openDrawer = useCallback(() => setDrawer(true), []);
  const [spot, setSpot] = useState(false);
  const [meMenu, setMeMenu] = useState(null);
  const [sq, setSq] = useState(""), [sInline, setSInline] = useState(false);
  const sRef = useRef(null);
  const [sheet, setSheet] = useState(null);
  const [note, setNote] = useState(null);
  const [settled, setSettled] = useState(false);
  const undo = useRef([]);
  const sysDark = useSystemDark();
  const clock = useClock();
  const dark = prefs.theme === "auto" ? sysDark : prefs.theme === "dark";
  const nRef = useRef();
  const st = useRef({});
  st.current = { tasks, prefs };

  const notify = useCallback((m, action, kind = "app", title = "Akış") => {
    setNote({ m, action, kind, title, id: Date.now() });
    clearTimeout(nRef.current); nRef.current = setTimeout(() => setNote(null), action ? 6000 : 3200);
  }, []);
  const pwa = usePWA(notify);
  /* ── bulut eşitleme ── */
  const bundle = useMemo(() => ({ tasks, lists, habits, notes, archive }), [tasks, lists, habits, notes, archive]);
  const applyCloud = useCallback((m) => { setTasks(m.tasks || []); m.lists?.length && setLists(m.lists); setHabits(m.habits || []); setNotes(m.notes || {}); if (Array.isArray(m.archive)) setArchive(m.archive); }, []);
  const resetLocal = () => { undo.current = []; setArchive([]); setTasks(seedTasks()); setLists(LISTS0); setHabits(seedHabits()); setNotes({}); setSample(sampleHistory()); };
  const sync = useCloudSync({ state: bundle, apply: applyCloud, notify, reset: resetLocal });
  const [acctOpen, setAcctOpen] = useState(false), [acctSet, setAcctSet] = useState(false);
  const acct = { ...sync, open: () => setAcctOpen(true), settings: () => setAcctSet(true), signOut: async () => { try { await sync.signOut(); notify("Çıkış yapıldı · hesabının verileri bu cihazdan kaldırıldı", null, "ok"); } catch (e) { notify(fbErr(e), null, "err"); } } };
  const nav = useCallback((key) => {
    setHist((h) => {
      if (h.list[h.i] === key) return h;
      const list = [...h.list.slice(0, h.i + 1), key];
      const a = ORDER.indexOf(h.list[h.i].split(":")[0]), b = ORDER.indexOf(key.split(":")[0]);
      return { list, i: list.length - 1, dir: b >= a ? 1 : -1 };
    });
    setDrawer(false);
    try { history.replaceState(null, "", key === "bugun" ? location.pathname + location.search : "#" + key.split(":")[0]); } catch {}
  }, []);
  const go = (v) => nav(v);
  const back = () => setHist((h) => ({ ...h, i: Math.max(0, h.i - 1), dir: -1 }));
  const fwd = () => setHist((h) => ({ ...h, i: Math.min(h.list.length - 1, h.i + 1), dir: 1 }));

  /* ── task actions ── */
  const pushUndo = (label, prev) => undo.current.push({ label, prev });
  const restore = () => { const u = undo.current.pop(); if (!u) return; setTasks(u.prev); notify(`Geri alındı: ${u.label}`, null, "ok"); };
  const act = {
    defDur: prefs.dur || 30,
    notify,
    aiOn: !!sync.user?.verified && sync.avail === true,
    aiOrganize: (text) => aiApi.organize(text, { lists, icons: ICON_GROUPS.flatMap(([, a]) => a.map(([k, , , l]) => k + ": " + l)).join(", ") }),
    add: (p) => {
      const x = { ...(p.icon ? { icon: p.icon } : {}), id: uid(), title: p.title, date: p.date ?? null, time: p.time || null, dur: p.time ? p.dur || st.current.prefs.dur || 30 : 0, list: p.list || "kisisel", prio: p.prio || 0, repeat: p.repeat || "none", note: p.note || "", done: false, doneAt: null };
      setTasks((ts) => [...ts, x]);
      notify(`Eklendi: ${x.title}`, { label: "Düzenle", run: () => setSheet({ ...x }) }, "ok", x.date ? `${dayLabel(x.date, true)}${x.time ? " · " + x.time : ""}` : "Tarihsiz");
    },
    create: (pre = {}) => setSheet({ date: today(), dur: st.current.prefs.dur || 30, ...pre }),
    addNote: (text, d = today()) => {
      const prev = notes;
      setNotes((n) => ({ ...n, [d]: (n[d] ? n[d].replace(/\s+$/, "") + "\n" : "") + "• " + text }));
      navigator.vibrate?.(8);
      notify(text, { label: "Notlara Git", run: () => { setNoteDay(d); go("notlar"); } }, "ok", `Nota eklendi · ${dayLabel(d)}`);
    },
    edit: (id) => { const x = st.current.tasks.find((y) => y.id === id); if (x) setSheet({ ...x }); },
    update: (id, patch, msg) => {
      const prev = st.current.tasks;
      setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, ...patch, seed: false } : x)));
      if (msg) { pushUndo("taşıma", prev); notify(msg, { label: "Geri Al", run: restore }); }
    },
    toggle: (id) => {
      const prev = st.current.tasks;
      const x = prev.find((y) => y.id === id); if (!x) return;
      const done = !x.done;
      let next = prev.map((y) => (y.id === id ? { ...y, done, doneAt: done ? Date.now() : null, seed: false } : y));
      const nd = done && nextRepeat(x);
      if (nd && !prev.some((y) => y.title === x.title && y.date === nd && y.list === x.list)) next = [...next, { ...x, id: uid(), date: nd, done: false, doneAt: null, seed: false }];
      setTasks(next);
      if (done) { navigator.vibrate?.(10); notify(nd ? `Tamamlandı · sonraki: ${dayLabel(nd, true)}` : "Tamamlandı", { label: "Geri Al", run: () => { setTasks(prev); } }, "ok", x.title); }
    },
    postpone: (list) => {
      const prev = st.current.tasks, ids = new Set(list.map((x) => x.id));
      setTasks((ts) => ts.map((x) => (ids.has(x.id) ? { ...x, date: addDays(x.date && x.date > today() ? x.date : today(), 1), seed: false } : x)));
      pushUndo("erteleme", prev);
      notify(list.length > 1 ? `${list.length} görev yarına ertelendi` : `“${list[0].title}” yarına ertelendi`, { label: "Geri Al", run: restore });
    },
    dup: (list) => {
      const copies = list.map((x) => ({ ...x, id: uid(), title: x.title + " (kopya)", done: false, doneAt: null, seed: false }));
      setTasks((ts) => [...ts, ...copies]);
      notify(list.length > 1 ? `${list.length} görev çoğaltıldı` : `“${list[0].title}” çoğaltıldı`, null, "ok");
    },
    remove: (list) => {
      if (!list.length) return;
      const prev = st.current.tasks, ids = new Set(list.map((x) => x.id));
      setTasks((ts) => ts.filter((x) => !ids.has(x.id)));
      pushUndo("silme", prev); navigator.vibrate?.(12);
      notify(list.length > 1 ? `${list.length} görev silindi` : `“${list[0].title}” silindi`, { label: "Geri Al", run: restore });
    },
  };
  const saveSheet = (f) => {
    if (f.id) {
      const prev = st.current.tasks;
      setTasks((ts) => ts.map((x) => (x.id === f.id ? { ...x, ...f, dur: f.time ? f.dur || st.current.prefs.dur || 30 : 0, seed: false } : x)));
      pushUndo("düzenleme", prev);
      notify("Değişiklikler kaydedildi", { label: "Geri Al", run: restore }, "ok", f.title);
    } else act.add({ ...f, dur: f.time ? f.dur : 0 });
    setSheet(null);
  };

  /* ── productivity counts: sample history + real completions + habits ── */
  const counts = useMemo(() => {
    const c = { ...(sample || {}) };
    tasks.forEach((x) => { if (x.done && x.doneAt) { const d = ymd(new Date(x.doneAt)); c[d] = (c[d] || 0) + 1; } });
    archive.forEach((a) => Object.entries(a.days || {}).forEach(([d, n]) => (c[d] = (c[d] || 0) + n)));
    habits.forEach((h) => Object.keys(h.log).forEach((d) => h.log[d] && (c[d] = (c[d] || 0) + 1)));
    return c;
  }, [tasks, habits, sample, archive]);

  /* ── reminders (while the page is open) ── */
  const fired = useRef(new Set());
  useEffect(() => {
    const tick = () => {
      const S = st.current; if (!S.prefs.remind) return;
      const t = today(), nm = nowMin();
      for (const x of S.tasks) {
        if (x.done || x.date !== t || !x.time) continue;
        const s = hm(x.time), lead = S.prefs.lead || 10;
        const k1 = x.id + "@lead", k2 = x.id + "@start";
        if (nm >= s - lead && nm < s && !fired.current.has(k1)) { fired.current.add(k1); notify(`${s - nm} dk sonra başlıyor · ${x.time}`, { label: "Ertele", run: () => act.postpone([x]) }, "bell", x.title); break; }
        if (nm >= s && nm < s + 2 && !fired.current.has(k2)) { fired.current.add(k2); fired.current.add(k1); notify(`Şimdi başlıyor · ${relMin(x.dur)}`, { label: "Tamamla", run: () => act.toggle(x.id) }, "bell", x.title); break; }
      }
    };
    // tasks already started at load shouldn't fire
    const nm = nowMin(), t = today();
    st.current.tasks.forEach((x) => { if (x.date === t && x.time && hm(x.time) <= nm) { fired.current.add(x.id + "@lead"); fired.current.add(x.id + "@start"); } });
    const iv = setInterval(tick, 10000); const first = setTimeout(tick, 4500);
    return () => { clearInterval(iv); clearTimeout(first); };
  }, []);

  /* ── anlık bildirim: uygulama kapalıyken de görev saatinde haber ver ── */
  const uidNow = sync.user?.verified ? sync.user.uid : undefined;
  const [pushOk, setPushOk] = useState(null);
  const [pushBusy, setPushBusy] = useState(false);
  useEffect(() => { pushApi.supported().then(setPushOk); }, []);
  // varsayılan açık: kullanıcı kapatmadıysa (prefs.push !== false) ve izin verilmişse cihaz sessizce kaydolur
  const pushWanted = prefs.push !== false;
  const [pushPerm, setPushPerm] = useState(pushApi.perm());
  useEffect(() => { if (pushWanted && uidNow && pushOk) pushApi.enable(uidNow, false).catch(() => {}); }, [uidNow, pushOk]);
  // hesapla ilk girişte (bu cihazda, bu hesap için bir kez) bildirim iznini isteyen pencere
  const [pushAsk, setPushAsk] = useState(false);
  useEffect(() => {
    if (!uidNow || !pushOk || !pushWanted || pushApi.perm() !== "default") return;
    const k = "pushAsked:" + uidNow;
    if (store.get(k, false)) return;
    const t = setTimeout(() => { setPushAsk(true); store.set(k, true); }, 1200);
    return () => clearTimeout(t);
  }, [uidNow, pushOk]);
  const setPush = async (on) => {
    if (!uidNow) { notify("Önce hesabınla giriş yap", { label: "Giriş Yap", run: () => setAcctOpen(true) }, "err"); return; }
    setPushBusy(true);
    try {
      if (on) { await pushApi.enable(uidNow, true); setPushPerm(pushApi.perm()); setPrefs((p) => ({ ...p, push: true })); notify("Görev saati gelince bu cihaza bildirim gelecek", null, "ok", "Bildirimler açıldı"); }
      else { await pushApi.disable(uidNow); setPrefs((p) => ({ ...p, push: false })); notify("Bu cihaza bildirim gönderilmeyecek", null, "ok", "Bildirimler kapatıldı"); }
    } catch (e) { setPushPerm(pushApi.perm()); notify(fbErr(e), null, "err"); }
    setPushBusy(false);
  };
  const push = { ok: pushOk, on: pushWanted && !!uidNow && pushPerm === "granted", busy: pushBusy, user: !!uidNow, perm: pushApi.perm(), set: setPush, ios: /iP(hone|ad|od)/.test(navigator.userAgent) && !isStandalone() };
  // bildirimdeki "Tamamla" düğmesi
  const pendingDone = useRef(null);
  useEffect(() => {
    try { const u = new URL(location.href); const id = u.searchParams.get("tamamla"); if (id) { pendingDone.current = id; u.searchParams.delete("tamamla"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch {}
    const onMsg = (e) => { if (e.data?.type === "tamamla" && e.data.id) { const x = st.current.tasks.find((y) => y.id === e.data.id); if (x) { if (!x.done) act.toggle(x.id); } else pendingDone.current = e.data.id; } };
    navigator.serviceWorker?.addEventListener?.("message", onMsg);
    return () => navigator.serviceWorker?.removeEventListener?.("message", onMsg);
  }, []);
  useEffect(() => {
    const id = pendingDone.current; if (!id) return;
    const x = tasks.find((y) => y.id === id); if (!x) return;
    pendingDone.current = null; if (!x.done) act.toggle(id);
  });

  /* ── data tools ── */
  const clearSample = () => { const prev = tasks; setTasks((ts) => ts.filter((x) => !x.seed)); setSample({}); pushUndo("örnek verileri temizleme", prev); notify("Örnek veriler temizlendi", { label: "Geri Al", run: () => { setTasks(prev); setSample(sampleHistory()); } }); };
  /* ── arşiv: belli bir tarihten önce tamamlanan görevleri sıkıştırıp kenara kaldır ── */
  const archiveApi = {
    list: archive,
    candidates: (before) => tasks.filter((x) => x.done && x.doneAt && ymd(new Date(x.doneAt)) < before),
    make: async (before) => {
      const pick = archiveApi.candidates(before); if (!pick.length) return;
      const days = {}, byList = {};
      pick.forEach((x) => { const d = ymd(new Date(x.doneAt)); days[d] = (days[d] || 0) + 1; byList[x.list] = (byList[x.list] || 0) + 1; });
      const packed = await gzPack(pick);
      const chunk = { id: "a" + Date.now().toString(36), at: Date.now(), before, n: pick.length, days, lists: byList, ...packed };
      const ids = new Set(pick.map((x) => x.id));
      setTasks((ts) => ts.filter((x) => !ids.has(x.id)));
      setArchive((a) => [...a, chunk]);
      notify(`${pick.length} görev arşivlendi`, { label: "Geri Al", run: () => { setTasks((ts) => [...ts, ...pick.filter((x) => !ts.some((y) => y.id === x.id))]); setArchive((a) => a.filter((c) => c.id !== chunk.id)); } }, "ok");
    },
    restore: async (c) => {
      try {
        const back = await gzUnpack(c);
        setTasks((ts) => { const have = new Set(ts.map((x) => x.id)); return [...ts, ...back.filter((x) => !have.has(x.id))]; });
        setArchive((a) => a.filter((y) => y.id !== c.id));
        notify(`${back.length} görev arşivden geri geldi`, null, "ok");
      } catch { notify("Arşiv açılamadı"); }
    },
    remove: (c) => { setArchive((a) => a.filter((y) => y.id !== c.id)); notify(`Arşiv silindi · ${c.n} görev`, { label: "Geri Al", run: () => setArchive((a) => [...a, c]) }); },
  };
  const exportData = async () => { const json = JSON.stringify({ v: 1, tasks, lists, habits, notes, archive }); try { await navigator.clipboard.writeText(json); notify("Yedek panoya kopyalandı", null, "ok"); } catch { notify("Panoya kopyalanamadı"); } };
  const importData = (txt) => { try { const d = JSON.parse(txt); if (!Array.isArray(d.tasks)) throw 0; setTasks(d.tasks); d.lists && setLists(d.lists); d.habits && setHabits(d.habits); d.notes && setNotes(d.notes); Array.isArray(d.archive) && setArchive(d.archive); setSample({}); notify("Yedek geri yüklendi", null, "ok"); return true; } catch { notify("Bu metin geçerli bir yedek değil", null, "err"); return false; } };
  const resetAll = () => { const prev = { tasks, lists, habits, notes, archive }; setArchive([]); setTasks(seedTasks()); setLists(LISTS0); setHabits(seedHabits()); setSample(sampleHistory()); notify("Her şey sıfırlandı", { label: "Geri Al", run: () => { setTasks(prev.tasks); setLists(prev.lists); setHabits(prev.habits); setNotes(prev.notes); setArchive(prev.archive); } }); };
  const refresh = () => { setFocus(today()); notify("Güncellendi", null, "ok"); };

  useEffect(() => { try { document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? ((prefs.mainTone || "black") === "black" ? "#000000" : "#2a282f") : "#ffffff"); document.documentElement.style.background = document.body.style.background = dark ? "#000" : "#fff"; } catch {} }, [dark, prefs.mainTone]);
  useEffect(() => {
    const onK = (e) => {
      const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
      const typing = /input|textarea|select/i.test(e.target.tagName);
      if (mod && k === "k") { e.preventDefault(); setSpot((s) => !s); }
      else if (mod && k === "n") { e.preventDefault(); act.create(); }
      else if (mod && k === ",") { e.preventDefault(); go("ayarlar"); }
      else if (mod && e.key === "[") { e.preventDefault(); back(); }
      else if (mod && e.key === "]") { e.preventDefault(); fwd(); }
      else if (mod && k === "z" && !typing) { e.preventDefault(); restore(); }
      else if (mod && /^[1-8]$/.test(e.key)) { e.preventDefault(); go(ORDER[+e.key - 1]); }
      else if (e.key === "Escape") { setSpot(false); setSheet(null); setDrawer(false); }
    };
    addEventListener("keydown", onK);
    const onH = () => nav(readHash());
    addEventListener("hashchange", onH);
    const t = setTimeout(() => setSettled(true), 3500);
    const pm = (e) => {
      if (e.pointerType !== "mouse") return;
      const b = e.target.closest?.(".box"); if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty("--mx", `${e.clientX - r.left}px`); b.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    addEventListener("pointermove", pm, { passive: true });
    return () => { removeEventListener("keydown", onK); removeEventListener("hashchange", onH); removeEventListener("pointermove", pm); clearTimeout(t); };
  }, []);

  const menus = [
    { label: "Akış", items: [{ label: "Akış Hakkında", run: () => notify("Akış · Sürüm 1.0") }, { sep: true }, { label: "Ayarlar…", k: "⌘,", run: () => go("ayarlar") }, { sep: true }, { label: "Akış'ı Gizle", k: "⌘H", run: () => setMin(true) }] },
    { label: "Dosya", items: [{ label: "Yeni Plan", k: "⌘N", run: () => act.create() }, { label: "Bugüne Plan Ekle", run: () => act.create({ date: today() }) }, { sep: true }, { label: "Yedeği Kopyala", run: exportData }] },
    { label: "Düzen", items: [{ label: "Geri Al", k: "⌘Z", disabled: !undo.current.length, run: restore }, { sep: true }, { label: "Ara…", k: "⌘K", run: () => setSpot(true) }] },
    { label: "Görünüm", items: [{ label: "Hafta", check: view === "takvim" && calMode === "hafta", run: () => { setCalMode("hafta"); go("takvim"); } }, { label: "Ay", check: view === "takvim" && calMode === "ay", run: () => { setCalMode("ay"); go("takvim"); } }, { sep: true },
      { label: side ? "Kenar Çubuğunu Gizle" : "Kenar Çubuğunu Göster", run: () => setSide((s) => !s) }, { sep: true },
      { label: "Açık Görünüm", check: !dark, run: () => setPrefs({ ...prefs, theme: "light" }) }, { label: "Koyu Görünüm", check: dark, run: () => setPrefs({ ...prefs, theme: "dark" }) }, { sep: true },
      { label: "Kenar Çubuğu: Renkli", check: (prefs.sideTone || "tint") === "tint", run: () => setPrefs({ ...prefs, sideTone: "tint" }) }, { label: "Kenar Çubuğu: Siyah", check: prefs.sideTone === "black", run: () => setPrefs({ ...prefs, sideTone: "black" }) }, { sep: true },
      { label: "Ana Alan: Siyah", check: (prefs.mainTone || "black") === "black", run: () => setPrefs({ ...prefs, mainTone: "black" }) }, { label: "Ana Alan: Renkli", check: prefs.mainTone === "tint", run: () => setPrefs({ ...prefs, mainTone: "tint" }) }] },
    { label: "Git", items: [{ label: "Geri", k: "⌘[", disabled: hist.i === 0, run: back }, { label: "İleri", k: "⌘]", disabled: hist.i >= hist.list.length - 1, run: fwd }, { sep: true },
      ...ORDER.slice(0, 6).map((k, i) => ({ label: VIEWS[k].label, k: `⌘${i + 1}`, check: view === k, run: () => go(k) }))] },
    { label: "Pencere", items: [{ label: "Küçült", k: "⌘M", run: () => setMin(true) }, { label: zoom ? "Önceki Boyuta Dön" : "Büyüt", run: () => setZoom((z) => !z) }] },
    { label: "Yardım", items: [{ label: "İpuçları", run: () => go("ipuclari") }, { label: "Klavye Kısayolları", run: () => notify("⌘K Ara/Ekle · ⌘N Yeni · ⌘Z Geri Al · ⌘1–8 Sayfalar") }] },
  ];

  const lights = <Lights onClose={() => setMin(true)} onMin={() => setMin(true)} onZoom={() => setZoom((z) => !z)} />;
  const openDay = (d) => { setFocus(d); setCalMode("hafta"); go("takvim"); };
  const page = {
    bugun: <TodayPage tasks={tasks} lists={lists} act={act} go={go} counts={counts} openDay={openDay} prefs={prefs} />,
    takvim: <CalendarPage tasks={tasks} lists={lists} act={act} focus={focus} setFocus={setFocus} mode={calMode} setMode={setCalMode} />,
    gorevler: <TasksPage tasks={tasks} lists={lists} act={act} listId={sub} />,
    aliskanliklar: <HabitsPage habits={habits} setHabits={setHabits} notify={notify} />,
    verimlilik: <ProductivityPage counts={counts} tasks={tasks} lists={lists} openDay={openDay} archive={archive} />,
    notlar: <NotesPage notes={notes} setNotes={setNotes} tasks={tasks} lists={lists} noteDay={noteDay} setNoteDay={setNoteDay} />,
    ipuclari: <Tips />,
    ayarlar: <Settings pwa={pwa} push={push} acct={acct} prefs={prefs} setPrefs={setPrefs} clearSample={clearSample} exportData={exportData} importData={importData} resetAll={resetAll} archive={archiveApi} />,
  }[view];
  const V = VIEWS[view];
  const title = view === "gorevler" && sub ? lists.find((l) => l.id === sub)?.name || V.label : V.label;
  const subtitle = view === "bugun" ? `${pd(today()).getDate()} ${AY_L[pd(today()).getMonth()]} ${GUN_L[dow(today())]}` : view === "takvim" ? (calMode === "ay" ? "Ay görünümü" : "Hafta görünümü") : "Akış";

  return (
    <div className={`desk ${dark ? "theme-dark" : "theme-light"} ${settled ? "settled" : ""} ${prefs.motion ? "" : "nomotion"} ${drawer ? "drawer" : ""} ${pwa.standalone ? "standalone" : ""} side-${prefs.sideTone || "tint"} main-${prefs.mainTone || "black"} glass-${prefs.glass || "cam"}`} style={{ "--acc": prefs.accent }}>
      <MenuBar menus={menus} clock={clock} />
      <div className={`window ${zoom ? "zoom" : ""} ${side ? "" : "noside"} ${min ? "min" : ""}`}>
        <Sidebar route={route} go={go} tasks={tasks} lists={lists} setLists={setLists} habits={habits} counts={counts} openLists={openLists} setOpenLists={setOpenLists} lights={lights} notify={notify} acct={acct} />
        <div className="scrim" onClick={() => setDrawer(false)} />
        <DrawerCtx.Provider value={openDrawer}><main className="main">
          <div className="toolbar">
            {!side && <div className="hide-narrow" style={{ marginRight: 6 }}>{lights}</div>}
            <button className="tb menu-btn" onClick={() => setDrawer(true)} aria-label="Menü"><LuMenu size={17} /></button>
            <button className="tb hide-narrow" onClick={() => setSide((s) => !s)} aria-label="Kenar çubuğu"><LuPanelLeft size={16} /></button>
            <button className={`tb ${hist.i === 0 ? "hide-narrow" : ""}`} onClick={back} disabled={hist.i === 0} aria-label="Geri"><LuChevronLeft size={18} /></button>
            <button className="tb hide-narrow" onClick={fwd} disabled={hist.i >= hist.list.length - 1} aria-label="İleri"><LuChevronRight size={18} /></button>
            {!(spot && sInline) && !sq && <button className="tsearch-ic only-narrow" aria-label="Ara ya da ekle" onClick={() => { setSInline(true); setSpot(true); setTimeout(() => sRef.current?.focus(), 0); }}><LuSearch size={18} strokeWidth={2.2} /></button>}
            <label className={`tsearch-in only-narrow ${(spot && sInline) || sq ? "open" : ""}`}><LuSearch size={15} />
              <input ref={sRef} type="search" enterKeyHint="search" autoComplete="off" value={sq} placeholder="Ara / ekle" aria-label="Ara ya da ekle"
                onFocus={() => { setSInline(true); setSpot(true); }} onChange={(e) => { setSq(e.target.value); setSInline(true); setSpot(true); }} />
            </label>
            <button className="tsearch hide-narrow" onClick={() => { setSInline(false); setSpot(true); }} aria-label="Ara ya da ekle"><LuSearch size={14} /><span>Ara ya da ekle</span><span className="k">⌘K</span></button>
            {view !== "bugun" && <div className="ttl" key={title}><b>{title}</b></div>}
            <div className="tb-right">
              {acct.user ? (
                <button className={`acct-btn ${!acct.user.verified || acct.status.k === "err" ? "warn" : ""}`} aria-label="Hesap" title={acct.user.email || acct.user.name}
                  onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMeMenu({ left: Math.max(8, r.right - 240), top: r.bottom + 6 }); }}>
                  <span className="av-ring"><span className="av pro">{acct.user.photo ? <img src={acct.user.photo} alt="" referrerPolicy="no-referrer" /> : initialsOf(acct.user)}</span></span>
                  <span className="acct-n hide-narrow">{acct.user.name || acct.user.email}</span>
                  <LuChevronDown className="acct-chev hide-narrow" size={13} strokeWidth={2.4} />
                </button>
              ) : (
                <button className="acct-btn guest" onClick={acct.open} aria-label="Giriş yap"><span className="av-ring"><span className="av pro"><LuUser size={14} strokeWidth={2.2} /></span></span><span className="acct-n">{acct.user === undefined ? "…" : "Giriş yap"}</span></button>
              )}
            </div>
          </div>
          <Scroller key={view === "takvim" ? "takvim" : route} dir={hist.dir} onRefresh={refresh}>{page}</Scroller>
          <TabBar view={view} go={go} badge={tasks.filter((x) => x.date === today() && !x.done).length} />
          {sheet && <TaskSheet init={sheet} lists={lists} close={() => setSheet(null)} onSave={saveSheet} onDelete={(id) => { act.remove(tasks.filter((x) => x.id === id)); setSheet(null); }} />}
        </main></DrawerCtx.Provider>
      </div>
      {min && <div className="dock"><button onClick={() => setMin(false)} aria-label="Akış'ı aç"><div className="appicon logo"><AppLogo size={48} /></div><span className="run" /></button></div>}
      {acctOpen && <AccountSheet close={() => setAcctOpen(false)} avail={sync.avail} notify={notify} />}
      {pushAsk && <PushAskSheet close={() => setPushAsk(false)} enable={async () => { setPushAsk(false); await setPush(true); }} />}
      {acctSet && sync.user && <AccountSettingsSheet user={sync.user} close={() => setAcctSet(false)} notify={notify} signOut={acct.signOut} />}
      {meMenu && acct.user && (
        <>
          <div className="spot-scrim" style={{ zIndex: 119 }} onMouseDown={() => setMeMenu(null)} />
          <MenuList cls="ctx mectx" style={meMenu} close={() => setMeMenu(null)} items={[
            { label: acct.user.email || acct.user.name, disabled: true },
            { sep: true },
            { label: "Hesap Ayarları…", run: acct.settings },
            { label: "Çıkış Yap", danger: true, run: acct.signOut },
          ]} />
        </>
      )}
      {spot && <Spotlight close={() => { setSpot(false); if (sInline) { setSInline(false); setSq(""); document.activeElement?.blur?.(); } }} tasks={tasks} lists={lists} go={go} act={act} inline={sInline} q={sq} />}
      {note && (
        <div className="notif" role="status" key={note.id}>
          <div className="nicon" data-k={note.kind}>{note.kind === "err" ? <LuTriangleAlert size={17} /> : note.kind === "ok" ? <LuCheck size={18} strokeWidth={2.6} /> : note.kind === "bell" ? <LuBell size={17} /> : <AppLogo size={34} />}</div>
          <div style={{ minWidth: 0, flex: 1 }}><b>{note.title}</b><span>{note.m}</span></div>
          {note.action && <button className="btn" onClick={() => { note.action.run(); setNote(null); }}>{note.action.label}</button>}
          <button className="nclose" aria-label="Bildirimi kapat" onClick={() => { clearTimeout(nRef.current); setNote(null); }}><LuX size={15} strokeWidth={2.4} /></button>
          <div className="ntimer" style={{ animationDuration: note.action ? "6s" : "3.2s" }} />
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);


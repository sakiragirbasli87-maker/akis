import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback, Suspense, useDeferredValue } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import {
  LuSun, LuCalendar, LuListTodo, LuFlame, LuNotebookPen, LuList, LuLightbulb, LuSettings, LuCircleHelp,
  LuPanelLeft, LuUser, LuMail, LuChevronDown, LuChevronLeft, LuChevronRight, LuChevronUp, LuShare, LuPlus, LuMenu, LuCheck, LuMic,
  LuSearch, LuCornerDownLeft, LuBell, LuX, LuTrash2, LuTriangleAlert, LuClock, LuFlag, LuRepeat, LuArrowRight,
  LuCalendarDays, LuPartyPopper, LuActivity, LuCloud, LuCloudOff, LuLogOut, LuRefreshCw, LuCopy, LuDownload, LuUpload, LuPencil,
  LuArchive, LuRotateCcw, LuSunMedium, LuDatabase, LuHardDrive, LuPause, LuPlay, LuSquare, LuLayoutTemplate, LuReceiptText,
} from "react-icons/lu";
import { LuSlidersHorizontal, LuHand, LuCalendarClock, LuEllipsis } from "react-icons/lu";
import { LuAlarmClock, LuBadgeDollarSign, LuBanana, LuBandage, LuBattery, LuBedDouble, LuBeef, LuBone, LuBot, LuBug, LuBuilding2, LuBus, LuCakeSlice, LuCalendarHeart, LuCandy, LuCaravan, LuCarrot, LuChartPie, LuChefHat, LuCherry, LuCigaretteOff, LuCitrus, LuClipboardList, LuCloudRain, LuClover, LuCompass, LuCookie, LuCpu, LuCroissant, LuCrown, LuCupSoda, LuDice5, LuDoorOpen, LuDrama, LuDribbble, LuDrill, LuDrum, LuDrumstick, LuEar, LuEgg, LuEye, LuFan, LuFingerprint, LuFlaskConical, LuFlower, LuFolder, LuFuel, LuGavel, LuGem, LuGlassWater, LuGlasses, LuGoal, LuGrape, LuHammer, LuHandCoins, LuHeadphones, LuHeartHandshake, LuHeater, LuHospital, LuHotel, LuHourglass, LuInbox, LuKey, LuLamp, LuLandmark, LuLaugh, LuListChecks, LuLock, LuLuggage, LuMap, LuMartini, LuMedal, LuMicroscope, LuMilk, LuMountainSnow, LuPaintRoller, LuPaintbrush, LuPercent, LuPersonStanding, LuPiano, LuPillBottle, LuPopcorn, LuPrinter, LuPuzzle, LuRabbit, LuRadio, LuRecycle, LuRefrigerator, LuRocket, LuSailboat, LuSandwich, LuScale, LuSend, LuShield, LuShip, LuShoppingBasket, LuShowerHead, LuSignature, LuSnowflake, LuSparkle, LuSprayCan, LuSquareParking, LuStamp, LuSunrise, LuSunset, LuTag, LuTerminal, LuTicket, LuTimer, LuTrainFront, LuTreePalm, LuTrees, LuTurtle, LuTv, LuVolleyball, LuWatch, LuWheat, LuWifi, LuZap } from "react-icons/lu";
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
// tarih yardımcıları sık çağrılır (binlerce görevde her çizimde); sonuçlar önbelleklenir
const PD = new Map(), AD = new Map();
const pd = (s) => { let t = PD.get(s); if (t === undefined) { const [y, m, d] = s.split("-").map(Number); t = new Date(y, m - 1, d).getTime(); if (PD.size > 5000) PD.clear(); PD.set(s, t); } return new Date(t); };
const addDays = (s, n) => { const k = s + "|" + n; let r = AD.get(k); if (r === undefined) { const d = pd(s); d.setDate(d.getDate() + n); r = ymd(d); if (AD.size > 20000) AD.clear(); AD.set(k, r); } return r; };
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
const isNarrow = () => { try { return matchMedia("(max-width: 860px)").matches; } catch { return false; } }; // liste sütunu bu genişlikte gizli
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
// örnek alışkanlıkların adları: "seed" işareti olmadan kaydedilmiş eski kayıtları da tanımak için
const SEED_HABITS = ["8 bardak su", "Kitap oku", "Yürüyüş", "Meditasyon"];
// Örnek verileri temizle: örnek alışkanlıklar (kayıtları, pas hakları ve rozetleriyle birlikte) tamamen kaldırılır
// örnek günlük not: temizlenince yalnızca bu metin çıkar, kullanıcının eklediği satırlar kalır
const SAMPLE_NOTE = "Sabah koşusu iyi geçti. Öğleden sonraki sunum için son slaytları gözden geçir.\n\n— Haftaya: diş hekimi, atölye.";
const clearSampleNote = (n) => {
  const m = { ...n };
  for (const k of Object.keys(m)) if (typeof m[k] === "string" && m[k].includes(SAMPLE_NOTE)) { const v = m[k].replace(SAMPLE_NOTE, "").replace(/^\s+/, ""); if (v.trim()) m[k] = v; else delete m[k]; }
  return m;
};
const clearSeedHabits = (hs) => hs.filter((h) => !(h.seed || SEED_HABITS.includes(h.name)));
function seedHabits() {
  const t = today();
  const mk = (name, color, rate, k) => {
    const log = {};
    for (let i = 1; i < 120; i++) if (hash(i, k, 3) < rate) log[addDays(t, -i)] = true;
    return { id: uid() + k, name, color, log, seed: true };
  };
  return [mk("8 bardak su", "#64D2FF", 0.8, 1), mk("Kitap oku", "#BF5AF2", 0.65, 2), mk("Yürüyüş", "#30D158", 0.55, 3), mk("Meditasyon", "#FF9F0A", 0.4, 4)];
}
const LVL = ["var(--cell0)", "color-mix(in srgb, var(--acc) 30%, var(--cell0))", "color-mix(in srgb, var(--acc) 60%, var(--cell0))", "var(--acc)", "var(--l4)"];
const ACCENTS = [["Mavi", "#0A84FF"], ["Mor", "#BF5AF2"], ["Pembe", "#FF375F"], ["Kırmızı", "#FF453A"], ["Turuncu", "#FF9F0A"], ["Sarı", "#E6B800"], ["Yeşil", "#30D158"], ["Grafit", "#8E8E93"]];
const LIST_COLORS = ["#0A84FF", "#FF9F0A", "#30D158", "#BF5AF2", "#FF375F", "#64D2FF", "#E6B800", "#8E8E93"];

/* ───────── alt görevler ───────── */
// x.subs: [{ id, t: metin, d: yapıldı mı }]
const subsOf = (x) => (Array.isArray(x?.subs) ? x.subs : []);
const subDone = (x) => subsOf(x).filter((s) => s.d).length;
const freshSubs = (x) => (subsOf(x).length ? { subs: x.subs.map((s) => ({ ...s, d: false })) } : {});
// tekrarlayan görevin sonraki örneği: alt görevler baştan başlar, harcanan odak süresi eski örnekte kalır
const nextOf = (x, date) => { const n = { ...x, id: uid(), date, done: false, doneAt: null, seed: !!x.seed, ...freshSubs(x) }; delete n.foc; return n; };
// yapıştırılan ya da yazılan metinden maddeler: satır başındaki "•", "- ", "1. " atılır
const subLines = (txt) => String(txt || "").split("\n").map((s) => s.replace(/^\s*(?:[•☐✓]\s*|[-–*]\s+|\d+[.)]\s+)/, "").trim()).filter(Boolean).map((t) => t.slice(0, 140));

/* ───────── task status ───────── */
function status(t, nowD = today(), nm = nowMin()) {
  if (t.done) return "d";
  if (!t.date) return "u";
  if (t.gcal) { if (t.date === nowD && t.time) { const s = hm(t.time); if (nm >= s && nm < s + (t.dur || 30)) return "r"; } return "u"; } // Google etkinlikleri hiç "gecikmez"
  if (t.date < nowD) return "m";
  if (t.date > nowD) return "u";
  if (t.time) { const s = hm(t.time), e = s + (t.dur || 30); if (nm >= e) return "m"; if (nm >= s) return "r"; }
  return "u";
}
const ST_LABEL = { d: "Tamamlandı", m: "Gecikti", r: "Şimdi", u: "Bekliyor" };
const ST_COLOR = { d: "var(--acc)", m: "var(--orange)", r: "var(--green)", u: "var(--tx2)" };
const sortTasks = (a, b) => (a.date || "9999").localeCompare(b.date || "9999") || (a.time ? 0 : 1) - (b.time ? 0 : 1) || (a.time || "").localeCompare(b.time || "") || b.prio - a.prio;
// bir kaydın verilen günde görünüp görünmediği: kendi günü, çok günlü aralık (end) ya da yıllık tekrarın yıldönümü
// tekrarlayan bir görevin [from, to] aralığındaki SONRAKİ örnekleri (kaydedilmez; yalnızca takvimde gösterilir)
function repeatOcc(x, from, to) {
  if (!x.date || !x.repeat || x.repeat === "none" || x.gcal) return [];
  const [y0, m0, d0] = x.date.split("-").map(Number), sk = new Set(x.skip || []), out = [];
  let d = x.date;
  for (let k = 1; k < 800; k++) {
    if (x.repeat === "yearly") { const y = y0 + k; d = `${y}-${pad(m0)}-${pad(m0 === 2 && d0 === 29 && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 28 : d0)}`; }
    else if (x.repeat === "monthly") { const mi = m0 - 1 + k, y = y0 + Math.floor(mi / 12), m = (mi % 12) + 1; d = `${y}-${pad(m)}-${pad(Math.min(d0, new Date(y, m, 0).getDate()))}`; }
    else {
      d = addDays(d, x.repeat === "weekly" ? 7 : 1);
      if (x.repeat === "weekdays") while (dow(d) >= 5) d = addDays(d, 1);
      if (x.repeat === "weekend") while (dow(d) < 5) d = addDays(d, 1);
    }
    if (d > to || (x.until && d > x.until)) break;
    if (d >= from && !sk.has(d)) out.push(d);
  }
  return out;
}
const withRepeats = (tasks, from, to) => {
  // aynı seri: başlık + liste + tekrar. Tamamlanmış örnekten yalnızca serinin açık bir örneği yoksa yansıt;
  // gerçek bir kaydın olduğu güne sanal örnek koyma
  const key = (x) => `${x.title}|${x.list}|${x.repeat}`, open = new Set(), real = new Set(), v = [];
  for (const x of tasks) { if (x.repeat && x.repeat !== "none" && !x.done) open.add(key(x)); real.add(key(x) + "|" + x.date); }
  for (const x of tasks) if (!x.done || !open.has(key(x))) for (const d of repeatOcc(x, from, to)) if (!real.has(key(x) + "|" + d)) real.add(key(x) + "|" + d), v.push({ ...x, id: `${x.id}@${d}`, date: d, virt: true, src: x.id, done: false, doneAt: null, end: undefined, foc: undefined, ...freshSubs(x) });
  return v.length ? tasks.concat(v) : tasks;
};
/* ── yedek dosyası: oluştur, doğrula, birleştir ── */
const backupOf = (d) => ({ app: "akis", v: 2, at: new Date().toISOString(), tasks: d.tasks || [], lists: d.lists || [], habits: d.habits || [], notes: d.notes || {}, archive: d.archive || [], focus: d.focus || {}, tpls: d.tpls || [] });
function parseBackup(txt) {
  let d; try { d = JSON.parse(txt); } catch { throw new Error("Dosya okunamadı: geçerli bir JSON değil."); }
  if (!d || typeof d !== "object" || !Array.isArray(d.tasks)) throw new Error("Bu dosya bir Akış yedeği değil (görev listesi bulunamadı).");
  if (d.app && d.app !== "akis") throw new Error("Bu dosya başka bir uygulamaya ait.");
  const bad = d.tasks.find((x) => !x || typeof x.id !== "string" || typeof x.title !== "string"); if (bad) throw new Error("Yedekte bozuk bir görev kaydı var.");
  return { tasks: d.tasks, lists: Array.isArray(d.lists) ? d.lists : null, habits: Array.isArray(d.habits) ? d.habits : null, notes: d.notes && typeof d.notes === "object" ? d.notes : null, archive: Array.isArray(d.archive) ? d.archive : null, focus: d.focus && typeof d.focus === "object" && !Array.isArray(d.focus) ? d.focus : null, tpls: Array.isArray(d.tpls) ? d.tpls : null, at: d.at };
}
const backupSummary = (b) => { const nd = Object.keys(b.notes || {}).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).length; return `${b.tasks.length} görev, ${(b.habits || []).length} alışkanlık, ${nd} günlük not`; };
// birleştir: kimliği aynı olan kayıtta yedekteki sürüm kazanır, yinelenen kayıt oluşmaz; notlarda satırlar birleşir
function mergeBackup(cur, inc) {
  const byId = (a = [], b = []) => { const m = new Map(a.map((x) => [x.id, x])); (b || []).forEach((x) => x && x.id != null && m.set(x.id, { ...m.get(x.id), ...x })); return [...m.values()]; };
  const notes = { ...(cur.notes || {}) };
  for (const [k, v] of Object.entries(inc.notes || {})) {
    if (!notes[k] || !/^\d{4}-\d{2}-\d{2}$/.test(k)) { notes[k] = v; continue; }
    if (notes[k] === v) continue;
    const have = new Set(String(notes[k]).split("\n")); const add = String(v).split("\n").filter((l) => l.trim() && !have.has(l));
    if (add.length) notes[k] = notes[k].replace(/\s+$/, "") + "\n" + add.join("\n");
  }
  return { tasks: byId(cur.tasks, inc.tasks), lists: inc.lists ? byId(cur.lists, inc.lists) : cur.lists, habits: inc.habits ? byId(cur.habits, inc.habits) : cur.habits, notes, archive: inc.archive ? byId(cur.archive, inc.archive) : cur.archive,
    focus: mergeFocus(null, cur.focus, inc.focus), tpls: byId(cur.tpls || [], inc.tpls || []) };
}
// odak süresi (gün → dakika): iki cihazda aynı gün çalışıldıysa süreler toplanır; ortak geçmiş (b) bilinmiyorsa büyük olan alınır
function mergeFocus(b, l = {}, r = {}) {
  const out = {}; l = l || {}; r = r || {};
  for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) { const v = b ? (l[k] || 0) + (r[k] || 0) - (b[k] || 0) : Math.max(l[k] || 0, r[k] || 0); if (v > 0) out[k] = v; }
  return out;
}
// çoklu seçim modu ve uzun basma (app sağlar, satırlar okur)
const SelCtx = React.createContext({ on: false, ids: null, toggle() {}, long() {} });
// açılır pencereler için: geri tuşu/hareketi önce pencereyi kapatır; sayfa değişince pencere kapanır
// Bir pencere kapanıp hemen yerine başkası açılırsa (ör. alışkanlık ayrıntısı → Düzenle) geri gitme yapılmaz,
// geçmiş kaydı yeni pencereye devredilir; yoksa gecikmeli history.back yeni pencereyi de kapatıyordu.
let backPend = null; // { id, t }
function useBackClose(close) {
  const cRef = useRef(close); cRef.current = close;
  useEffect(() => {
    const id = Math.random().toString(36).slice(2); let gone = false;
    try {
      const p = history.state || {};
      if (backPend && p.akisLayer === backPend.id) { clearTimeout(backPend.t); backPend = null; history.replaceState({ ...p, akisLayer: id }, ""); }
      else history.pushState({ ...p, akisLayer: id, akisUp: [...(p.akisUp || []), ...(p.akisLayer ? [p.akisLayer] : [])] }, "");
    } catch {}
    const onPop = () => { if (!gone && history.state?.akisLayer !== id && !(history.state?.akisUp || []).includes(id)) { gone = true; cRef.current(); } };
    const onNav = () => { if (!gone) { gone = true; cRef.current(); } };
    addEventListener("popstate", onPop); addEventListener("akis:nav", onNav);
    return () => {
      removeEventListener("popstate", onPop); removeEventListener("akis:nav", onNav);
      if (!gone && history.state?.akisLayer === id) { gone = true; if (backPend) clearTimeout(backPend.t); backPend = { id, t: setTimeout(() => { backPend = null; try { if (history.state?.akisLayer === id) history.back(); } catch {} }, 0) }; }
    };
  }, []);
}
// yapay zekâ yokken basit yazım düzeni: boşluklar, noktalama, cümle başı büyük harf; dikte edilen metne son nokta
function tidyText(t, spoken) {
  let s = String(t).replace(/\S+/g, (w) => (/[@/:]|www|\.(com|net|org|tr|io)\b/i.test(w) ? w : w.replace(/([a-zçğıöşü]{2})([.!?])([a-zçğıöşü]{2})/gi, "$1$2 $3"))).replace(/[ \t]+/g, " ").replace(/ +([,.;:!?…])/g, "$1").replace(/([,;:!?])(?=[^\s\d"')\]])/g, "$1 ").replace(/(^|[.!?…]\s+|\n\s*)([a-zçğıöşü])/g, (m, a, c) => a + c.toLocaleUpperCase("tr"));
  s = s.replace(/^[ ]+|[ ]+$/g, "");
  if (spoken && s && !/[.!?…:]$/.test(s)) s += ".";
  return s;
}
const occursOn = (x, d) => {
  if (!x.date) return false;
  if (x.date === d) return true;
  if (!x.time && x.end && d > x.date && d <= x.end) return true;
  if (x.repeat === "yearly" && d > x.date && d.slice(5) === x.date.slice(5)) return true;
  return false;
};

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
    `(^|[,;.]\\s*|(?:^|\\s)(?:saat|yarın|bugün|ve|sonra|her|gün|günü|içi|sonu|ay|${GUN_TOK.join("|")})[a-zçğıöşü]*\\s+)` +
    `(?:(sabah|öğleden\\s+sonra|öğlen?|akşam|gece)(?:ları|leri)?\\s+)?(?:saat\\s+)?(${TNW})` +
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
  const GUN = GUN_TOK.join("|"), gi = (w) => GUN_TOK.indexOf(lower(w));
  const nextMon = addDays(t, 7 - dow(t)); // gelecek haftanın pazartesisi
  const monthDay = (k, d) => { const [y0, m0] = t.split("-").map(Number); const mi = m0 - 1 + k, y = y0 + Math.floor(mi / 12), m = (mi % 12) + 1; return `${y}-${pad(m)}-${pad(Math.min(d, new Date(y, m, 0).getDate()))}`; };
  // ── göreli zaman: "2 saat sonra", "10 dakika sonra", "3 gün sonra", "yarım saat sonra" ──
  take(new RegExp(`\\s(\\d{1,3}(?:[.,]5)?|yarım|bir\\s+buçuk|${TNW})\\s*(dk|dakika|sa|saat|gün|hafta|ay|yıl)\\s+(?:sonra|içinde)(?=\\s)`, "i"), (m) => {
    const w = lower(m[1]), n = w === "yarım" ? 0.5 : /buçuk/.test(w) ? 1.5 : /^\d/.test(w) ? parseFloat(w.replace(",", ".")) : tNum(w), u = lower(m[2]);
    if (/^(dk|dakika|sa|saat)$/.test(u)) { const at = new Date(Date.now() + Math.round(n * (/^(dk|dakika)$/.test(u) ? 1 : 60)) * 6e4); out.date = ymd(at); out.time = `${pad(at.getHours())}:${pad(at.getMinutes())}`; }
    else if (u === "gün") out.date = addDays(t, Math.round(n));
    else if (u === "hafta") out.date = addDays(t, Math.round(n * 7));
    else if (u === "ay") out.date = monthDay(Math.round(n), +t.slice(8));
    else out.date = `${+t.slice(0, 4) + Math.round(n)}${t.slice(4)}`;
  });
  // ── "9-11 arası", "9 ile 11 arası", "14:30-16:00 arası": başlangıç saati + süre ──
  take(/\s([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\s*(?:-|–|ile)\s*([01]?\d|2[0-3])(?:[:.]([0-5]\d))?(?:['’]?(?:e|a|ye|ya))?\s+(?:arası|arasında)(?=\s)/i, (m) => {
    let h1 = +m[1], h2 = +m[3]; const m1 = +(m[2] || 0), m2 = +(m[4] || 0);
    if (h1 >= 1 && h1 <= 6) h1 += 12; if (h2 * 60 + m2 <= h1 * 60 + m1 && h2 < 12) h2 += 12;
    const d = h2 * 60 + m2 - (h1 * 60 + m1); if (d <= 0 || h1 > 23) return;
    out.time = `${pad(h1)}:${pad(m1)}`; out.dur = d;
  });
  // ── "haftaya salı", "gelecek cuma", "önümüzdeki pazartesi" → gelecek haftanın o günü ──
  take(new RegExp(`\\s(?:haftaya|gelecek|önümüzdeki)\\s+(${GUN})(?:\\s*günü)?(?=\\s)`, "i"), (m) => (out.date = addDays(nextMon, gi(m[1]))));
  take(/\s(?:gelecek|önümüzdeki)\s+hafta(?=\s)/i, () => (out.date = nextMon)) ||
    take(/\s(?:gelecek|önümüzdeki)\s+ay(?=\s)/i, () => (out.date = monthDay(1, 1)));
  // ── "ayın 15'inde", "her ayın 1'i", "ayın son günü" ──
  take(/\s(her\s+)?ayın\s+son\s+günü(?:nde)?(?=\s)/i, (m) => { if (m[1]) out.repeat = "monthly"; out.date = monthDay(0, 31); }) ||
    take(/\s(her\s+)?ayın\s+(\d{1,2})(?:['’]?(?:si|sı|i|ı|u|ü|inde|ında|unda|ünde|sinde|sında|nde|nda|de|da|te|ta))?(?=\s)/i, (m) => {
      const d = +m[2]; if (d < 1 || d > 31) return; if (m[1]) out.repeat = "monthly";
      const a = monthDay(0, d); out.date = a >= t ? a : monthDay(1, d);
    });
  // ── birden çok gün: "pazartesi ve çarşamba yüzme", "her salı ve perşembe" ──
  take(new RegExp(`\\s(her\\s+)?(${GUN})(?:\\s*,\\s*|\\s+ve\\s+)(${GUN})(?:(?:\\s*,\\s*|\\s+ve\\s+)(${GUN}))?(?:\\s*günleri)?(?=\\s)`, "i"), (m) => {
    const ds = [m[2], m[3], m[4]].filter(Boolean).map((w) => addDays(t, (gi(w) - dow(t) + 7) % 7));
    if (m[1]) out.repeat = "weekly";
    out.date = ds[0]; out.alsoDates = ds.slice(1);
  });
  let dflt = null; // "her sabah" gibi saatsiz tekrarlar için varsayılan saat
  take(/\s(?:her\s+yıl|yılda\s+bir|yıllık)(?=\s)/i, () => (out.repeat = "yearly"));
  if (/\sdoğum\s*günü/i.test(s) && out.repeat === "none") { out.repeat = "yearly"; out.icon = "pasta"; }
  take(/\s(?:her\s+ay|ayda\s+bir)(?=\s)/i, () => (out.repeat = "monthly"));
  take(/\s(?:her\s+)?hafta\s+sonu?(?:ları|leri)?(?=\s)/i, () => (out.repeat = "weekend"));
  take(new RegExp(`\\sher(?=\\s+(?:${GUN_TOK.join("|")}))`, "i"), () => (out.repeat = "weekly"));
  take(new RegExp(`\\s(${GUN_TOK.join("|")})(?:ları|leri)(?=\\s)`, "i"), (m) => { out.repeat = "weekly"; s = s + " " + m[1] + " "; });
  take(/\sher\s+(sabah|akşam|gece)(?:ları|leri)?(?=\s)/i, (m) => { out.repeat = "daily"; dflt = { sabah: "08:00", akşam: "19:00", gece: "22:00" }[lower(m[1])]; });
  take(/\s(sabah|akşam|gece)(?:ları|leri)(?=\s)/i, (m) => { out.repeat = "daily"; dflt = { sabah: "08:00", akşam: "19:00", gece: "22:00" }[lower(m[1])]; });
  take(/\sher(?=\s+saat\s)/i, () => (out.repeat = "daily"));
  take(/\s(?:her\s+gün|hergün|günlük|her\s+günü)(?=\s)/i, () => (out.repeat = "daily"));
  take(/\sher\s+hafta(?=\s)/i, () => (out.repeat = "weekly"));
  take(/\shafta\s+içi(?=\s)/i, () => (out.repeat = "weekdays"));
  take(/\s(\d+(?:[.,]\d)?)\s*(dk|dakika|saat|sa)(?=\s)(?!\s*\d)/i, (m) => { const v = parseFloat(m[1].replace(",", ".")); out.dur = /^(dk|dakika)$/i.test(m[2]) ? Math.round(v) : Math.round(v * 60); });
  take(/\s(?:saat\s*)?([01]?\d|2[0-3])[:.]([0-5]\d)(?:['’]?(?:de|da|te|ta)|\s+(?:de|da|te|ta))?(?=\s)/i, (m) => (out.time = `${pad(+m[1])}:${m[2]}`)) ||
    take(/\ssaat\s*([01]?\d|2[0-3])(?:'?(?:de|da|te|ta))?(?=\s)/i, (m) => (out.time = `${pad(+m[1])}:00`));
  take(/\s(bugün|bu\s+akşam)(?=\s)/i, (m) => { out.date = t; if (/akşam/i.test(m[1]) && !out.time) out.time = "19:00"; }) ||
    take(/\s(yarın)(?=\s)/i, () => (out.date = addDays(t, 1))) ||
    take(/\s(öbür\s+gün|ertesi\s+gün)(?=\s)/i, () => (out.date = addDays(t, 2))) ||
    take(/\shaftaya(?=\s)/i, () => (out.date = addDays(t, 7))) ||
    take(new RegExp(`\\s(\\d{1,2})(?:\\s+(${AY_TOK.join("|")})[a-zçğıöşü]*)?\\s*[-–]\\s*(\\d{1,2})\\s+(${AY_TOK.join("|")})[a-zçğıöşü]*(?:\\s+arası)?(?=\\s)`, "i"), (m) => {
      const mi = (w) => AY_TOK.findIndex((a) => lower(w).startsWith(a.slice(0, 3)));
      const y = new Date().getFullYear(), m2 = mi(m[4]), m1 = m[2] ? mi(m[2]) : m2;
      let a1 = `${y}-${pad(m1 + 1)}-${pad(+m[1])}`, a2 = `${y}-${pad(m2 + 1)}-${pad(+m[3])}`;
      if (a2 < a1) a2 = `${y + 1}-${pad(m2 + 1)}-${pad(+m[3])}`;
      if (a2 < t) { a1 = `${y + 1}${a1.slice(4)}`; a2 = `${y + 1}${a2.slice(4)}`; }
      out.date = a1; if (a2 > a1) out.end = a2;
    }) ||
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
  // gün bölümü: "yarın sabah", "cuma akşam", "akşam annemi ara" (tek başına akşam → bugün)
  const PART = /\s(sabah|öğleden\s+sonra|akşam|gece)(?=\s)/i, pm = !out.time && !dflt && s.match(PART);
  if (pm && (out.date || lower(pm[1]) === "akşam")) take(PART, (m) => { // tarihsiz "sabah koşusu iyi geçti" not olarak kalır
    const P = lower(m[1]);
    out.time = /sabah/.test(P) ? "09:00" : /öğle/.test(P) ? "15:00" : /akşam/.test(P) ? "19:00" : "22:00"; out.date ??= t;
  });
  if (!out.time && dflt) out.time = dflt;
  if (out.repeat !== "none" && !out.date) out.date = out.repeat === "weekend" ? (dow(t) >= 5 ? t : addDays(t, 5 - dow(t))) : t;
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
const ICON_BASE = [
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
const ICON_MORE = {
  "İş & Okul": [["klasor", LuFolder, "#64D2FF", "Klasör"], ["yazici", LuPrinter, "#8E8E93", "Yazıcı"], ["liste", LuClipboardList, "#30D158", "Yapılacaklar"], ["kalem", LuPencil, "#FF9F0A", "Yazı"], ["defter", LuNotebookPen, "#BF5AF2", "Defter"], ["imza", LuSignature, "#5E5CE6", "İmza"], ["damga", LuStamp, "#FF453A", "Resmi işlem"], ["terazi", LuScale, "#AC8E68", "Hukuk"], ["tokmak", LuGavel, "#8E8E93", "Mahkeme"], ["gelen", LuInbox, "#0A84FF", "Gelen kutusu"], ["gonder", LuSend, "#0A84FF", "Gönder"], ["arsiv", LuArchive, "#AC8E68", "Arşiv"], ["robot", LuBot, "#5AC8FA", "Yapay zekâ"], ["terminal", LuTerminal, "#30D158", "Terminal"], ["cip", LuCpu, "#64D2FF", "Elektronik"], ["simsek", LuZap, "#FFD60A", "Elektrik işi"], ["deney", LuFlaskConical, "#30D158", "Laboratuvar"], ["mikroskop", LuMicroscope, "#5E5CE6", "Araştırma"], ["roket", LuRocket, "#FF453A", "Lansman"], ["bina", LuBuilding2, "#8E8E93", "Ofis"]],
  "Ev & Günlük": [["sepet", LuShoppingBasket, "#30D158", "Sepet"], ["etiket", LuTag, "#FF375F", "İndirim"], ["boya", LuPaintRoller, "#FF9F0A", "Boya"], ["cekic", LuHammer, "#8E8E93", "Tadilat"], ["matkap", LuDrill, "#FF9F0A", "Montaj"], ["dus", LuShowerHead, "#5AC8FA", "Duş"], ["lamba", LuLamp, "#FFD60A", "Aydınlatma"], ["buzdolabi", LuRefrigerator, "#64D2FF", "Mutfak"], ["cop", LuTrash2, "#8E8E93", "Çöp"], ["geri", LuRecycle, "#30D158", "Geri dönüşüm"], ["sprey", LuSprayCan, "#5AC8FA", "Temizlik"], ["kapi", LuDoorOpen, "#AC8E68", "Kapı"], ["fan", LuFan, "#64D2FF", "Klima"], ["isitici", LuHeater, "#FF453A", "Isıtma"], ["kilit", LuLock, "#8E8E93", "Kilit"], ["zil", LuBell, "#FFD60A", "Hatırlat"], ["wifi", LuWifi, "#0A84FF", "İnternet"], ["pil", LuBattery, "#30D158", "Şarj"]],
  "Sağlık & Spor": [["aktivite", LuActivity, "#FF375F", "Aktivite"], ["madalya", LuMedal, "#FFD60A", "Madalya"], ["voleybol", LuVolleyball, "#FF9F0A", "Voleybol"], ["basket", LuDribbble, "#FF6B3D", "Basketbol"], ["ilacsise", LuPillBottle, "#FF6482", "İlaç kutusu"], ["bandaj", LuBandage, "#FF9F0A", "İlk yardım"], ["goz", LuEye, "#5AC8FA", "Göz"], ["kulak", LuEar, "#FF9F0A", "Kulak"], ["yatak", LuBedDouble, "#5E5CE6", "Dinlenme"], ["esneme", LuPersonStanding, "#30D158", "Esneme"], ["sigarasiz", LuCigaretteOff, "#FF453A", "Sigarasız"], ["bardak", LuGlassWater, "#0A84FF", "Su bardağı"], ["hastane", LuHospital, "#FF453A", "Hastane"]],
  "Yemek": [["kruvasan", LuCroissant, "#FF9F0A", "Kahvaltı"], ["sandvic", LuSandwich, "#FF9F0A", "Sandviç"], ["yumurta", LuEgg, "#FFD60A", "Yumurta"], ["havuc", LuCarrot, "#FF9F0A", "Sebze"], ["kiraz", LuCherry, "#FF453A", "Kiraz"], ["uzum", LuGrape, "#BF5AF2", "Üzüm"], ["muz", LuBanana, "#FFD60A", "Muz"], ["narenciye", LuCitrus, "#FF9F0A", "Narenciye"], ["sut", LuMilk, "#64D2FF", "Süt"], ["icecek", LuCupSoda, "#FF453A", "İçecek"], ["kokteyl", LuMartini, "#BF5AF2", "Kokteyl"], ["tavuk", LuDrumstick, "#FF9F0A", "Tavuk"], ["et", LuBeef, "#FF453A", "Et"], ["ekmek", LuWheat, "#FF9F0A", "Fırın"], ["kurabiye", LuCookie, "#AC8E68", "Kurabiye"], ["seker", LuCandy, "#FF6482", "Şeker"], ["dilim", LuCakeSlice, "#FF6482", "Tatlı dilimi"], ["sef", LuChefHat, "#8E8E93", "Şef"], ["misir", LuPopcorn, "#FFD60A", "Atıştırmalık"]],
  "Para": [["borc", LuHandCoins, "#30D158", "Borç, alacak"], ["yuzde", LuPercent, "#FF453A", "Faiz"], ["butce", LuChartPie, "#5E5CE6", "Bütçe"], ["doviz", LuBadgeDollarSign, "#34C759", "Döviz"], ["banka", LuLandmark, "#8E8E93", "Banka"]],
  "Seyahat & Dışarı": [["otobus", LuBus, "#FF9F0A", "Otobüs"], ["tren", LuTrainFront, "#FF453A", "Tren"], ["gemi", LuShip, "#0A84FF", "Gemi"], ["tekne", LuSailboat, "#5AC8FA", "Tekne"], ["karavan", LuCaravan, "#30D158", "Karavan"], ["benzin", LuFuel, "#FF453A", "Benzin"], ["otopark", LuSquareParking, "#0A84FF", "Otopark"], ["otel", LuHotel, "#BF5AF2", "Otel"], ["bavul", LuLuggage, "#AC8E68", "Bavul"], ["bilet", LuTicket, "#FF375F", "Bilet"], ["pusula", LuCompass, "#FF9F0A", "Keşif"], ["harita", LuMap, "#30D158", "Harita"], ["gunes", LuSun, "#FFD60A", "Güneş"], ["kar", LuSnowflake, "#64D2FF", "Kar"], ["yagmur", LuCloudRain, "#5AC8FA", "Yağış"], ["kayak", LuMountainSnow, "#64D2FF", "Kayak"], ["palmiye", LuTreePalm, "#30D158", "Tatil"], ["sabah", LuSunrise, "#FF9F0A", "Sabah"], ["aksam", LuSunset, "#FF6B3D", "Akşam"]],
  "Eğlence & Sosyal": [["kulaklik", LuHeadphones, "#FF375F", "Podcast"], ["mikrofon", LuMic, "#FF453A", "Kayıt"], ["tv", LuTv, "#5E5CE6", "Televizyon"], ["radyo", LuRadio, "#FF9F0A", "Radyo"], ["piyano", LuPiano, "#8E8E93", "Piyano"], ["davul", LuDrum, "#FF453A", "Davul"], ["zar", LuDice5, "#FF453A", "Kutu oyunu"], ["yapboz", LuPuzzle, "#30D158", "Yapboz"], ["tiyatro", LuDrama, "#BF5AF2", "Tiyatro"], ["resim", LuPaintbrush, "#FF6482", "Resim"], ["tac", LuCrown, "#FFD60A", "Özel gün"], ["mucevher", LuGem, "#5AC8FA", "Takı"], ["gozluk", LuGlasses, "#8E8E93", "Gözlük"], ["kolsaati", LuWatch, "#8E8E93", "Kol saati"], ["kahkaha", LuLaugh, "#FFD60A", "Eğlence"]],
  "Doğa & Aile": [["park", LuTrees, "#30D158", "Park"], ["yonca", LuClover, "#30D158", "Şans"], ["buket", LuFlower, "#FF375F", "Buket"], ["tavsan", LuRabbit, "#AC8E68", "Tavşan"], ["kaplumbaga", LuTurtle, "#30D158", "Kaplumbağa"], ["bocek", LuBug, "#FF9F0A", "Böcek"], ["kemik", LuBone, "#AC8E68", "Mama"], ["kisi", LuUser, "#0A84FF", "Kişi"], ["gonullu", LuHeartHandshake, "#FF375F", "Gönüllülük"], ["yildonumu", LuCalendarHeart, "#FF375F", "Yıl dönümü"]],
  "Hedef & Zaman": [["alarm", LuAlarmClock, "#FF453A", "Alarm"], ["zamanlayici", LuTimer, "#FF9F0A", "Zamanlayıcı"], ["kumsaati", LuHourglass, "#AC8E68", "Bekleme"], ["takvim", LuCalendarDays, "#0A84FF", "Takvim"], ["kontrol", LuListChecks, "#30D158", "Kontrol listesi"], ["yeni", LuSparkle, "#FFD60A", "Yeni"], ["kalkan", LuShield, "#0A84FF", "Koruma"], ["kimlik", LuFingerprint, "#5E5CE6", "Kimlik"], ["sifre", LuKey, "#FFD60A", "Şifre"], ["gol", LuGoal, "#30D158", "Gol"]]
};
const ICON_GROUPS = ICON_BASE.map(([g, a]) => [g, [...a, ...(ICON_MORE[g] || [])]]);
const ICONS = Object.fromEntries(ICON_GROUPS.flatMap(([, a]) => a.map(([k, I, c, l]) => [k, { I, c, l }])));
/* ikonu seçilmemiş görev için başlıktaki kelimelerden ikon tahmini */
const ICON_KW = [
  ["cip", /devre|elektronik|lehim|pcb|arduino/], ["simsek", /elektrik|\spano|kablo|sigorta/], ["robot", /yapay zek|claude|gemini|chatgpt/], ["terminal", /terminal|sunucu|deploy/],
  ["toplanti", /toplant|görüşme|mülakat|meeting|zoom|teams/], ["telefon", /\bara\b|arama|telefon|aramak/], ["eposta", /e-?posta|mail|ileti/],
  ["sunum", /\ssunum|\ssunu\s|slayt/], ["laptop", /kod|bilgisayar|yazılım|rapor yaz/], ["grafik", /rapor|analiz/], ["is", /\siş\s|ofis|müşteri|proje|işe/],
  ["doktor", /doktor|hekim|hastane|muayene|klinik|diş/], ["ilac", /ilaç|hap\b|vitamin/], ["asi", /aşı/], ["nabiz", /tahlil|kontrol|sağlık/],
  ["spor", /spor|salon|antrenman|fitness|gym|ağırlık/], ["yuruyus", /yürü|koşu|\skoş\s|koşmak/], ["bisiklet", /bisiklet/], ["su", /\bsu\b|su iç/], ["zihin", /meditasyon|nefes/],
  ["kahve", /kahve|kahvaltı|çay/], ["pasta", /doğum günü|pasta/], ["yemek", /yemek|öğle|akşam yemeği|lokanta|restoran|yemeğ/], ["tencere", /pişir|yemek yap/],
  ["sepet", /market|alışveriş|bakkal|manav|\bal\b|almak|satın/], ["kargo", /kargo|paket|postane|posta/], ["fatura", /fatura|elektrik|doğalgaz/],
  ["kart", /ödeme|\söde\s|ödemek|kira|banka|taksit/], ["camasir", /çamaşır|ütü/], ["ev", /temizlik|temizle|ev\b|evde/], ["tamir", /tamir|usta|servis/],
  ["ucak", /uçak|uçuş|havalimanı|bilet/], ["araba", /araba|araç|muayene|benzin|otopark|lastik/], ["konum", /git\b|gitmek|buluş/],
  ["kitap", /kitap|oku\b|okumak|sayfa/], ["okul", /ders|okul|sınav|ödev|kurs|çalış/], ["muzik", /müzik|konser|şarkı/], ["film", /film|dizi|sinema/],
  ["hediye", /hediye/], ["parti", /parti|kutlama|düğün/], ["kalp", /anne|baba|\seş\s|sevgili|aile/], ["pati", /köpek|kedi|veteriner|mama/],
  ["uyku", /uyu|uyku|yat\b/], ["cicek", /çiçek|bitki|sula/],
  ["sabah", /erken kalk|erken uyan|uyan\b/], ["otobus", /otobüs|metrobüs|servis/], ["tren", /tren|metro|marmaray/], ["otel", /otel|konaklama|rezervasyon/], ["bavul", /bavul|valiz|tatil hazırl/], ["palmiye", /tatil|plaj/],
  ["benzin", /benzin|yakıt|mazot/], ["banka", /banka|kredi/], ["butce", /bütçe|harcama/], ["doviz", /döviz|dolar|euro/],
  ["boya", /boya/], ["cekic", /tadilat|duvar/], ["matkap", /matkap|montaj|kur\b|kurmak/], ["cop", /çöp/], ["sprey", /sil\b|silmek|toz al/], ["zil", /hatırlat/],
  ["damga", /noter|nüfus|tapu|resmi|vergi|e-devlet/], ["terazi", /avukat|dava|hukuk/], ["imza", /imza|sözleşme/],
  ["kruvasan", /kahvaltı/], ["sut", /süt\b/], ["ekmek", /ekmek|fırın/], ["et", /kasap|köfte|kıyma|biftek/], ["tavuk", /tavuk/], ["havuc", /sebze|pazar/], ["muz", /meyve/],
  ["kulaklik", /podcast/], ["tiyatro", /tiyatro|oyun izle/], ["zar", /kutu oyunu|tavla|okey/], ["piyano", /piyano/], ["gozluk", /gözlük|optik/],
  ["goz", /göz doktor/], ["hastane", /hastane|acil/], ["alarm", /alarm|uyan/], ["yildonumu", /yıl ?dönüm/], ["park", /park/], ["kisi", /randevu ver|görüş/],
];
const isEmo = (k) => typeof k === "string" && !ICONS[k] && k.length <= 16 && /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(k);
const hasIcon = (k) => !!(k && (ICONS[k] || isEmo(k)));
const iconLabel = (k) => ICONS[k]?.l || (isEmo(k) ? "Emoji" : "");
const fold = (s) => String(s || "").toLocaleLowerCase("tr").replace(/[çğıöşüâ]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a" }[c]));
/* başlığa uyan birkaç ikon: düzenle ekranındaki "Önerilen" satırı için */
const iconSuggest = (title, n = 8) => {
  const s = " " + String(title || "").toLocaleLowerCase("tr") + " ", out = [];
  for (const [k, re] of ICON_KW) if (ICONS[k] && re.test(s) && !out.includes(k)) out.push(k);
  const words = fold(title).split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  if (words.length) for (const [k, v] of Object.entries(ICONS)) { const l = fold(v.l + " " + k); if (!out.includes(k) && words.some((w) => l.includes(w) || (w.length >= 4 && l.includes(w.slice(0, 4))))) out.push(k); }
  return out.slice(0, n);
};
const iconGuess = (title) => { const s = " " + String(title || "").toLocaleLowerCase("tr") + " "; for (const [k, re] of ICON_KW) if (ICONS[k] && re.test(s)) return k; return null; };
const taskIcon = (x) => (x.gcal ? ICONS[iconGuess(x.title)] || ICONS.takvim : null) || (isEmo(x.icon) ? { emo: x.icon } : null) || ICONS[x.icon] || ICONS[iconGuess(x.title)] || ICONS.randevu || null;
const IconTile = ({ k, sm, size }) => {
  if (isEmo(k)) return <div className={`appi emo ${sm ? "sm" : ""}`} style={size ? { width: size, height: size, borderRadius: size * 0.26, fontSize: size * 0.62 } : null}>{k}</div>;
  const ic = ICONS[k]; if (!ic) return null; const { I, c } = ic;
  return <div className={`appi ${sm ? "sm" : ""}`} style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${c} 72%, #fff), ${c})`, ...(size ? { width: size, height: size, borderRadius: size * 0.26 } : null) }}><I size={size ? size * 0.56 : sm ? 12 : 17} strokeWidth={2.2} /></div>;
};
const IconGlyph = ({ k, size = 14 }) => { if (isEmo(k)) return <span className="iglyph emo" style={{ fontSize: size + 1 }}>{k}</span>; const ic = ICONS[k]; if (!ic) return null; const { I, c } = ic; return <I className="iglyph" size={size} strokeWidth={2.2} style={{ color: c }} />; };
const TaskIcon = ({ x, color, sm }) => (hasIcon(x?.icon) ? <IconTile k={x.icon} sm={sm} /> : <ListIcon color={color} sm={sm} />);
const EMOJI = [
  ["Sık", "✅ ⭐ ❤️ 🔥 🎯 📌 📅 ⏰ 💡 🎉 🙏 👍 💪 🧠 ✨ 🚀 📝 📞 🛒 💊"],
  ["Yüzler", "😀 😃 😄 😁 😆 😅 😂 🤣 🙂 😉 😊 😇 🥰 😍 🤩 😘 😋 😜 🤓 😎 🥳 🤔 🤗 😴 😌 😐 😬 🙄 😮 😢 😭 😤 😡 🤯 😱 🥶 🥵 🤒 🤕 😷"],
  ["İnsanlar", "👋 👏 🙌 🤝 ✌️ 🤞 👌 👀 👶 🧒 👦 👧 🧑 👨 👩 🧓 👴 👵 👪 👫 💑 🧑‍💻 👨‍🍳 👩‍⚕️ 🧑‍🏫 🧑‍🔧 🏃 🚶 🧘 🏋️ 🚴 🏊 💃 🕺"],
  ["Yemek", "☕ 🍵 🥤 🧃 🥛 🍺 🍷 🍳 🥐 🥖 🧀 🥗 🍲 🍝 🍕 🍔 🌯 🥙 🍣 🍜 🍎 🍌 🍇 🍓 🍉 🍊 🥑 🥕 🍅 🥦 🍰 🎂 🍪 🍫 🍦 🍩 🍯 🥜 🫖 🧆"],
  ["Etkinlik", "⚽ 🏀 🏐 🎾 🏓 🏸 🥊 🏆 🥇 🎮 🎲 🧩 ♟️ 🎨 🎬 🎤 🎧 🎸 🎹 🥁 🎻 📚 📖 🎭 🎟️ 🎁 🎈 🎊 🪅 🏕️ 🎣 🧶"],
  ["Seyahat", "🚗 🚕 🚌 🚆 🚇 ✈️ 🛫 🚢 ⛵ 🚲 🛵 ⛽ 🅿️ 🗺️ 🧭 🏖️ 🏝️ 🏔️ ⛰️ 🏕️ 🏙️ 🏠 🏡 🏢 🏥 🏦 🏫 🕌 ⛪ 🏛️ 🌍 🧳 🛎️ 🎡"],
  ["Nesneler", "💼 💻 🖥️ 📱 ⌚ 📷 🔋 🔌 💡 🔦 🧯 🛠️ 🔧 🔨 🪛 ⚙️ 🧲 🔑 🔒 🛏️ 🛋️ 🚿 🛁 🧺 🧹 🧼 🪴 📦 ✉️ 📧 📄 📊 📈 🗂️ 📎 ✂️ 🖊️ 💳 💰 🧾 💸 🩺 💉 🩹 🦷 👓 👕 👗 👟 🎒"],
  ["Doğa", "🌞 🌙 ⭐ ☁️ 🌧️ ⛈️ ❄️ 🌈 🌊 🔥 🌱 🌿 🍀 🌳 🌲 🌴 🌵 🌸 🌹 🌻 🌷 🍁 🐶 🐱 🐰 🐻 🐼 🦊 🐦 🐟 🐢 🦋 🐝 🐞"],
  ["Semboller", "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💯 ✔️ ❌ ⚠️ ❗ ❓ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🔺 🔷 ⭕ 🆕 🆗 🔝 ♻️ ☮️ ☪️ 🇹🇷"],
];
const splitEmo = (str) => str.split(" ").filter(Boolean);
function IconPicker({ value, onPick, hint }) {
  const [tab, setTab] = useState(isEmo(value) ? "emo" : "ic");
  const [q, setQ] = useState("");
  const [typed, setTyped] = useState("");
  const sug = useMemo(() => iconSuggest(hint), [hint]);
  const fq = fold(q.trim());
  const groups = fq ? [["Sonuçlar", ICON_GROUPS.flatMap(([g, a]) => a.filter(([k, , , l]) => fold(l + " " + k + " " + g).includes(fq)))]] : ICON_GROUPS;
  const pickTyped = () => { const m = typed.match(/(\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*)/u); if (m) onPick(m[0]); };
  const Btn = ({ k, l }) => <button className={`ipk ${value === k ? "on" : ""}`} onClick={() => onPick(k)} title={l} aria-label={l}><IconTile k={k} size={30} /></button>;
  return (
    <div className="ipick">
      <div className="ip-top">
        <div className="seg sm ip-tab" role="tablist">
          <button role="tab" aria-selected={tab === "ic"} className={tab === "ic" ? "on" : ""} onClick={() => setTab("ic")}>Simgeler</button>
          <button role="tab" aria-selected={tab === "emo"} className={tab === "emo" ? "on" : ""} onClick={() => setTab("emo")}>Emoji</button>
        </div>
        <button className={`ipk none ${!value ? "on" : ""}`} onClick={() => onPick(null)} aria-label="İkon yok" title="İkon yok"><LuX size={15} /></button>
      </div>
      {sug.length > 0 && !fq && <div className="ipg ip-sug"><small>Önerilen</small><div className="ipgrid">{sug.map((k) => <Btn key={k} k={k} l={ICONS[k].l} />)}</div></div>}
      {tab === "ic" ? <>
        <label className="ip-q"><LuSearch size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Simge ara: kahve, uçak, fatura…" aria-label="Simge ara" />{q && <button onClick={() => setQ("")} aria-label="Aramayı temizle"><LuX size={12} /></button>}</label>
        {groups.map(([g, a]) => (
          <div key={g} className="ipg"><small>{g}</small>
            {a.length ? <div className="ipgrid">{a.map(([k, , , l]) => <Btn key={k} k={k} l={l} />)}</div> : <p className="ip-none">Bu aramaya uyan simge yok. Emoji sekmesine bakabilirsin.</p>}
          </div>
        ))}
      </> : <>
        <label className="ip-q"><span className="ip-emo-prev">{typed.trim() ? typed.trim().slice(0, 8) : "🙂"}</span><input value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === "Enter" && pickTyped()} placeholder="Klavyeden bir emoji yaz" aria-label="Emoji yaz" /><button className="ip-use" onClick={pickTyped} disabled={!typed.trim()}>Kullan</button></label>
        {EMOJI.map(([g, str]) => (
          <div key={g} className="ipg"><small>{g}</small>
            <div className="ipgrid emo">{splitEmo(str).map((e, i) => <button key={g + i} className={`ipk emo ${value === e ? "on" : ""}`} onClick={() => onPick(e)} aria-label={e}>{e}</button>)}</div>
          </div>
        ))}
      </>}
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
    // kaydırma sürerken süs animasyonlarını duraklat (nabız, alev, parıltı): kareler takılmasın
    let moving = false, tm = 0;
    const stop = () => { moving = false; m?.classList.remove("scrolling"); };
    const f = () => {
      const v = el.scrollTop > 28; if (v !== on) { on = v; m?.classList.toggle("scrolled", v); }
      if (!moving) { moving = true; m?.classList.add("scrolling"); }
      clearTimeout(tm); tm = setTimeout(stop, 180);
    };
    f(); stop(); el.addEventListener("scroll", f, { passive: true });
    return () => { el.removeEventListener("scroll", f); clearTimeout(tm); m?.classList.remove("scrolled", "scrolling"); };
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

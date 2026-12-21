// Göreli ve takvimsel zaman ifadeleri (QA Ö1/B4): node tests/goreli-zaman.test.js
// Saat sabit: 21 Aralık 2026 Pazartesi 10:00 (yerel saat)
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(__dirname, "../src/core.jsx"), "utf8");
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const helpers =
  "const NOW=new RD(2026,11,21,10,0,0).getTime();" +
  "class Date extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}}" +
  "const lower=(s)=>s.toLocaleLowerCase('tr');const pad=(n)=>String(n).padStart(2,'0');" +
  "const ymd=(d)=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());const pd=(s)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};" +
  "const today=()=>ymd(new Date());const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};const dow=(s)=>(pd(s).getDay()+6)%7;" +
  "const AY=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];\n";
const code = helpers + cut("const GUN_TOK", "\n") + "\n" + cut("const AY_TOK", "\n") + "\n" + cut("const TNW", "function useNow") + "\nmodule.exports = { parseQuick };";
const m = { exports: {} }; new Function("module", "RD", code)(m, Date);
const { parseQuick } = m.exports;
const L = [{ id: "kisisel", name: "Kişisel" }, { id: "is", name: "İş" }];
// [metin, beklenen alanlar] — yalnızca verilen alanlar karşılaştırılır
const cases = [
  ["2 saat sonra ilacı al", { date: "2026-12-21", time: "12:00", title: "ilacı al" }],
  ["10 dakika sonra çamaşırı as", { date: "2026-12-21", time: "10:10", title: "çamaşırı as" }],
  ["yarım saat sonra çay demle", { time: "10:30", title: "çay demle" }],
  ["iki saat sonra toplantı", { time: "12:00", title: "toplantı" }],
  ["3 gün sonra kargo takip", { date: "2026-12-24", time: null, title: "kargo takip" }],
  ["2 hafta sonra diş kontrolü", { date: "2027-01-04", title: "diş kontrolü" }],
  ["1 ay sonra fatura itirazı", { date: "2027-01-21", title: "fatura itirazı" }],
  ["gelecek ay vize başvurusu", { date: "2027-01-01", title: "vize başvurusu" }],
  ["önümüzdeki hafta rapor", { date: "2026-12-28", title: "rapor" }],
  ["haftaya salı fatura öde", { date: "2026-12-29", title: "fatura öde" }],
  ["gelecek cuma sinema", { date: "2027-01-01", title: "sinema" }],
  ["haftaya toplantı", { date: "2026-12-28", title: "toplantı" }],
  ["ayın 15'inde kira öde her ay", { date: "2027-01-15", repeat: "monthly", title: "kira öde" }],
  ["ayın 25'i aidat", { date: "2026-12-25", repeat: "none", title: "aidat" }],
  ["her ayın 1'i kira", { date: "2027-01-01", repeat: "monthly", title: "kira" }],
  ["ayın son günü fatura", { date: "2026-12-31", title: "fatura" }],
  ["yarın 9 ile 11 arası atölye", { date: "2026-12-22", time: "09:00", dur: 120, title: "atölye" }],
  ["yarın 9-11 arası atölye", { date: "2026-12-22", time: "09:00", dur: 120, title: "atölye" }],
  ["cuma 14:30-16:00 arası sunum", { date: "2026-12-25", time: "14:30", dur: 90, title: "sunum" }],
  ["yarın sabah koşu", { date: "2026-12-22", time: "09:00", title: "koşu" }],
  ["yarın akşam annemi ara", { date: "2026-12-22", time: "19:00", title: "annemi ara" }],
  ["akşam annemi ara", { date: "2026-12-21", time: "19:00", title: "annemi ara" }],
  ["cuma akşam 8'de sinema", { date: "2026-12-25", time: "20:00", title: "sinema" }],
  ["pazartesi ve çarşamba yüzme", { date: "2026-12-21", alsoDates: ["2026-12-23"], repeat: "none", title: "yüzme" }],
  ["her salı ve perşembe pilates", { date: "2026-12-22", alsoDates: ["2026-12-24"], repeat: "weekly", title: "pilates" }],
  // gerileme: bunlar eskisi gibi kalmalı
  ["sabah koşusu iyi geçti", { date: null, time: null, title: "sabah koşusu iyi geçti" }],
  ["yarın 9'da diş hekimi", { date: "2026-12-22", time: "09:00", title: "diş hekimi" }],
  ["toplantı 2 saat", { dur: 120, time: null, title: "toplantı" }],
  ["bu akşam film", { date: "2026-12-21", time: "19:00", title: "film" }],
  ["25 aralık 14:30 doktor 45 dk", { date: "2026-12-25", time: "14:30", dur: 45, title: "doktor" }],
  ["28-30 aralık fuar", { date: "2026-12-28", end: "2026-12-30", title: "fuar" }],
  ["her pazartesi spor", { repeat: "weekly", date: "2026-12-21", title: "spor" }],
];
let bad = 0;
for (const [txt, want] of cases) {
  const r = parseQuick(txt, L, "kisisel");
  const diff = Object.entries(want).filter(([k, v]) => JSON.stringify(r[k] ?? null) !== JSON.stringify(v));
  if (diff.length) { bad++; console.log("✗", JSON.stringify(txt), diff.map(([k, v]) => `${k}: ${JSON.stringify(r[k] ?? null)} ≠ ${JSON.stringify(v)}`).join(", ")); }
}
console.log(bad ? `${bad}/${cases.length} HATA` : `${cases.length}/${cases.length} geçti`); process.exit(bad ? 1 : 0);

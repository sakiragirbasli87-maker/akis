// Sonraki tekrar örneği testleri: node tests/sonraki-tekrar.test.js
// Gecikmiş tekrarlayan görev tamamlanınca yenisi bugünden SONRA açılmalı (QA B1).
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(__dirname, "../src/app.jsx"), "utf8");
const a = s.indexOf("const nextRepeat = "), b = s.indexOf("\n};\n", a) + 3;
const helpers = "const pad=(n)=>String(n).padStart(2,'0');const ymd=(d)=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());" +
  "const pd=(s)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};const today=()=>ymd(new Date());" +
  "const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};const dow=(s)=>(pd(s).getDay()+6)%7;\n";
const m = { exports: {} }; new Function("module", helpers + s.slice(a, b) + "\nmodule.exports = nextRepeat;")(m);
const nr = m.exports;
const cases = [
  // [tarih, tekrar, bugün, beklenen]
  ["2026-12-21", "daily", "2026-12-21", "2026-12-22"],       // bugünkü günlük → yarın
  ["2026-12-17", "daily", "2026-12-21", "2026-12-22"],       // 4 gün gecikmiş günlük → yarın
  ["2026-12-25", "daily", "2026-12-21", "2026-12-26"],       // ileri tarihli erken tamamlanırsa → bir sonraki gün
  ["2026-12-07", "weekly", "2026-12-21", "2026-12-28"],      // Pzt haftalık, 2 hafta gecikmiş → gelecek Pzt
  ["2026-12-17", "weekly", "2026-12-21", "2026-12-24"],      // Prş haftalık → bu Prş
  ["2026-12-01", "monthly", "2026-12-21", "2027-01-01"],     // aylık 1'i → 1 Oca
  ["2026-10-31", "monthly", "2026-12-21", "2026-12-31"],     // ayın 31'i, gecikmiş → 31 Ara (Kas'ı atla)
  ["2026-01-31", "monthly", "2026-02-10", "2026-02-28"],     // 31 → Şubat son günü
  ["2026-01-31", "monthly", "2026-02-28", "2026-03-31"],     // kayan gün korunur: Mart 31
  ["2026-12-18", "weekdays", "2026-12-21", "2026-12-22"],    // Cuma hafta içi, Pzt tamamlandı → Salı
  ["2026-12-19", "weekend", "2026-12-21", "2026-12-26"],     // Cmt hafta sonu → gelecek Cmt
  ["2026-12-20", "weekend", "2026-12-20", "2026-12-26"],     // Paz tamamlandı → Cmt
  ["2024-02-29", "yearly", "2026-12-21", "2027-02-28"],      // artık yıl, gecikmiş → 2027 Şub 28
  ["2023-02-28", "yearly", "2026-12-21", "2027-02-28"],
  ["2026-12-21", "none", "2026-12-21", null],
];
// atlanan günler (tek seferlik düzenlenen örnekler) ve bitiş (bu ve sonrakiler ile bölünen seri)
cases.push(["2026-12-21", "daily", "2026-12-21", "2026-12-24", { skip: ["2026-12-22", "2026-12-23"] }]);
cases.push(["2026-12-21", "weekly", "2026-12-21", null, { until: "2026-12-27" }]);
cases.push(["2026-12-21", "weekly", "2026-12-21", "2026-12-28", { until: "2026-12-28" }]);
let bad = 0;
for (const [date, repeat, now, want, extra] of cases) {
  const got = nr({ date, repeat, ...extra }, now);
  if (got !== want) { bad++; console.log("✗", date, repeat, "bugün", now, "→", got, "beklenen", want); }
}
console.log(bad ? `${bad}/${cases.length} HATA` : `${cases.length}/${cases.length} geçti`); process.exit(bad ? 1 : 0);

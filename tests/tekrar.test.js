// Akıllı tekrar testleri: node tests/tekrar.test.js
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(__dirname, "../src/core.jsx"), "utf8");
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const helpers = "const lower=(s)=>s.toLocaleLowerCase('tr');const pad=(n)=>String(n).padStart(2,'0');" +
  "const ymd=(d)=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());const pd=(s)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};" +
  "const today=()=>ymd(new Date());const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};const dow=(s)=>(pd(s).getDay()+6)%7;const AY=['Oca'];\n";
const code = helpers + cut("const GUN_TOK", "\n") + "\n" + cut("const AY_TOK", "\n") + "\n" + cut("const TNW", "function useNow") + "\nmodule.exports = { parseQuick, GUN_TOK, today, addDays, dow };";
const m = { exports: {} }; new Function("module", code)(m);
const { parseQuick, GUN_TOK, today, addDays, dow } = m.exports;
const t = today(), want = (k) => k === "bugun" ? t : k === "yarin" ? addDays(t, 1) : k === "haftasonu" ? (dow(t) >= 5 ? t : addDays(t, 5 - dow(t))) : addDays(t, (GUN_TOK.indexOf(k) - dow(t) + 7) % 7);
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "tekrar.json"), "utf8"));
let bad = 0;
for (const [txt, rep, time, day, title] of cases) {
  const r = parseQuick(txt, [{ id: "kisisel", name: "Kişisel" }], "kisisel");
  const ok = r.repeat === rep && (r.time || "") === time && r.date === want(day) && r.title === title;
  if (!ok) { bad++; console.log("✗", txt, "→", JSON.stringify({ repeat: r.repeat, time: r.time, date: r.date, title: r.title }), "beklenen", JSON.stringify({ rep, time, date: want(day), title })); }
}
console.log(bad ? `${bad}/${cases.length} HATA` : `${cases.length}/${cases.length} geçti`); process.exit(bad ? 1 : 0);

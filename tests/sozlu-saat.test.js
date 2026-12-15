// Sözlü/yazılı saat ayrıştırma testleri: node tests/sozlu-saat.test.js
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(__dirname, "../src/core.jsx"), "utf8");
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const helpers =
  "const lower=(s)=>s.toLocaleLowerCase('tr');const pad=(n)=>String(n).padStart(2,'0');" +
  "const today=()=>new Date().toISOString().slice(0,10);" +
  "const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};" +
  "const dow=(d)=>(new Date(d).getDay()+6)%7;const AY=['Oca'];\n";
const code = helpers + cut("const GUN_TOK", "\n", 0) + "\n" + cut("const AY_TOK", "\n") + "\n" + cut("const TNW", "function useNow") + "\nmodule.exports = { parseQuick };";
const m = { exports: {} };
new Function("module", code)(m);
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "sozlu-saat.json"), "utf8"));
let bad = 0;
for (const [t, exp] of cases) {
  const r = m.exports.parseQuick(t, [{ id: "kisisel", name: "Kişisel" }], "kisisel");
  if ((r.time || "") !== exp) { bad++; console.log("✗", t, "→", r.time || "-", "beklenen", exp || "-"); }
}
console.log(bad ? `${bad}/${cases.length} HATA` : `${cases.length}/${cases.length} geçti`);
process.exit(bad ? 1 : 0);

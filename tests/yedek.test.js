// Yedek dosyası testleri (QA Ö29): node tests/yedek.test.js
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(__dirname, "../src/core.jsx"), "utf8");
const code = s.slice(s.indexOf("const backupOf ="), s.indexOf("// çoklu seçim modu")) + "\nmodule.exports = { backupOf, parseBackup, mergeBackup, backupSummary };";
const m = { exports: {} }; new Function("module", code)(m);
const { backupOf, parseBackup, mergeBackup, backupSummary } = m.exports;
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.log("✗", msg); } };
const data = { tasks: [{ id: "a", title: "Süt al", date: "2026-12-21" }, { id: "b", title: "Rapor", done: true }], lists: [{ id: "kisisel", name: "Kişisel" }], habits: [{ id: "h", name: "Su", log: { "2026-12-20": true } }], notes: { "2026-12-21": "satır 1\nsatır 2", "icon:2026-12-21": "kitap" }, archive: [] };
// gidiş-dönüş: indirilen dosya geri yüklenince birebir aynı
const rt = parseBackup(JSON.stringify(backupOf(data)));
ok(JSON.stringify([rt.tasks, rt.lists, rt.habits, rt.notes, rt.archive]) === JSON.stringify([data.tasks, data.lists, data.habits, data.notes, data.archive]), "gidiş-dönüş birebir aynı değil");
ok(backupSummary(rt) === "2 görev, 1 alışkanlık, 1 günlük not", "özet: " + backupSummary(rt));
// birleştir: yinelenen kayıt yok, yedekteki sürüm kazanır, notlar satır satır birleşir
const cur = { tasks: [{ id: "a", title: "Süt al (eski)" }, { id: "c", title: "Yerel" }], lists: data.lists, habits: [], notes: { "2026-12-21": "satır 1\nyerel satır" }, archive: [] };
const mg = mergeBackup(cur, rt);
ok(mg.tasks.length === 3 && new Set(mg.tasks.map((x) => x.id)).size === 3, "birleştirmede yinelenen görev");
ok(mg.tasks.find((x) => x.id === "a").title === "Süt al", "aynı id'de yedekteki sürüm kazanmalı");
ok(mg.notes["2026-12-21"] === "satır 1\nyerel satır\nsatır 2", "not birleşimi: " + JSON.stringify(mg.notes["2026-12-21"]));
const mg2 = mergeBackup(mg, rt); ok(mg2.tasks.length === 3 && mg2.notes["2026-12-21"] === mg.notes["2026-12-21"], "ikinci birleştirme değişiklik yapmamalı");
// bozuk dosyalar anlaşılır hata verir
for (const [txt, re] of [["{bozuk", /JSON/], ['{"foo":1}', /yedeği değil/], ['{"app":"baska","tasks":[]}', /başka bir uygulama/], ['{"tasks":[{"x":1}]}', /bozuk/]]) {
  try { parseBackup(txt); bad++; console.log("✗ hata vermedi:", txt); } catch (e) { ok(re.test(e.message), "hata mesajı: " + e.message); }
}
console.log(bad ? `${bad} HATA` : "10/10 geçti"); process.exit(bad ? 1 : 0);

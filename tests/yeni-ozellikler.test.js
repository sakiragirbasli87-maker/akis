// Alt görev, şablon, paylaşma ve odak süresi testleri: node tests/yeni-ozellikler.test.js
const fs = require("fs"), path = require("path");
const rd = (f) => fs.readFileSync(path.join(__dirname, "../src/" + f), "utf8");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error("bulunamadı: " + a); return s.slice(i, j); };
const core = rd("core.jsx"), views = rd("views.jsx"), cloud = rd("cloud.jsx");
const code = 'let _n=0;const uid=()=>"n"+(++_n);const pad=(n)=>String(n).padStart(2,"0");const today=()=>"2026-12-25";' +
  'let PQ=(s)=>({title:s,date:null,time:null,prio:0,repeat:"none"});const parseQuick=(...a)=>PQ(...a);const setPQ=(f)=>{PQ=f};' +
  cut(core, "const subsOf =", "/* ───────── task status") + cut(core, "function mergeFocus", "// çoklu seçim modu") + cut(cloud, "const jeq =", "function mergeMap") +
  cut(views, "const tplText =", "function Templates") + cut(views, "function sharedToPlan", "const VIEWS =") +
  "\nmodule.exports={subLines,nextOf,mergeFocus,mergeById,tplText,tplParse,sharedToPlan,setPQ};";
const m = { exports: {} }; new Function("module", code)(m); const X = m.exports;
let bad = 0, n = 0; const eq = (a, b, msg) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log("✗", msg, "\n  çıktı   ", JSON.stringify(a), "\n  beklenen", JSON.stringify(b)); } };
// yapıştırılan liste
eq(X.subLines("• Süt\n- Ekmek\n1. Yumurta\n2) Peynir\n\n  Zeytin  "), ["Süt", "Ekmek", "Yumurta", "Peynir", "Zeytin"], "madde işaretleri atılır");
eq(X.subLines("2.5 kg un\n3 elma\n-5 derece"), ["2.5 kg un", "3 elma", "-5 derece"], "sayıyla başlayan madde bozulmaz");
// tekrarlayan görev: sonraki örnekte maddeler sıfırlanır, eskisi değişmez
const t = { id: "a", title: "Rutin", date: "2026-12-25", repeat: "daily", done: false, foc: 25, subs: [{ id: "s1", t: "Su", d: true }] }, nx = X.nextOf(t, "2026-12-26");
eq([nx.date, nx.subs[0].d, nx.foc, nx.id !== "a", t.subs[0].d], ["2026-12-26", false, undefined, true, true], "sonraki örnek");
// odak süresi birleştirme
eq(X.mergeFocus({ d1: 25 }, { d1: 50 }, { d1: 40, d2: 15 }), { d1: 65, d2: 15 }, "iki cihazda çalışılan süre toplanır");
eq(X.mergeFocus(undefined, { d1: 25 }, { d1: 25 }), { d1: 25 }, "ortak geçmiş yoksa iki kez sayılmaz");
eq(X.mergeFocus({ d1: 25 }, {}, { d1: 25 }), {}, "silinen kayıt geri gelmez");
// şablon metni
const src = "07:00 Kahvaltı\nÇantayı hazırla\n- Defter\n- Kalem\n8.30 Yola çık", it = X.tplParse(src);
eq(it.map((i) => [i.t, i.tm, i.subs]), [["Kahvaltı", "07:00", undefined], ["Çantayı hazırla", undefined, ["Defter", "Kalem"]], ["Yola çık", "08:30", undefined]], "metinden şablon");
eq(X.tplParse(X.tplText(it), it), it, "gidiş-dönüş aynı");
eq(X.tplParse("09:00 Sunum", [{ t: "Sunum", list: "is", icon: "sunum", tm: "08:00", dur: 45 }]), [{ t: "Sunum", list: "is", icon: "sunum", tm: "09:00", dur: 45 }], "düzenlerken liste, ikon ve süre korunur");
eq(X.tplParse("Süt al", [{ t: "Süt al", tm: "10:00", dur: 15 }]), [{ t: "Süt al" }], "silinen saat geri gelmez");
eq(X.tplParse("25:00 saatlik iş").map((i) => [i.t, i.tm]), [["25:00 saatlik iş", undefined]], "geçersiz saat metin kalır");
// paylaşma
eq(X.sharedToPlan({ t: "", x: "", l: "" }, []), null, "boş paylaşım");
eq(X.sharedToPlan({ t: "Güzel yazı", x: "https://ornek.com/a", l: "" }, []), { title: "Güzel yazı", note: "https://ornek.com/a" }, "bağlantı nota gider");
eq(X.sharedToPlan({ t: "", x: "https://ornek.com/a", l: "" }, []), { title: "https://ornek.com/a", note: "" }, "yalnız bağlantı");
X.setPQ(() => ({ title: "ofiste buluşalım", date: "2026-12-26", time: "15:00", prio: 0, repeat: "none" }));
eq(X.sharedToPlan({ t: "", x: "Yarın 15:00'te ofiste buluşalım", l: "" }, []), { title: "Ofiste buluşalım", date: "2026-12-26", time: "15:00", dur: 30, note: "" }, "mesajdan tarih ve saat");
X.setPQ((s) => ({ title: s, date: null, time: null, prio: 0, repeat: "none" }));
const lg = X.sharedToPlan({ t: "", x: "kelime ".repeat(40).trim(), l: "" }, []); eq([lg.title.length <= 90, lg.title.endsWith("…"), lg.note.length], [true, true, 279], "uzun mesaj: başlık kısalır, tamamı notta");
console.log(bad ? `${bad} HATA` : `${n}/${n} geçti`); process.exit(bad ? 1 : 0);

/* ═════════ SIDEBAR ═════════ */
// Liquid Glass kenar çubuğunda her bölümün simgesi kendi renginde (iOS/macOS 27 yaklaşımı)
const SIDE_IC = { bugun: "#FF9F0A", takvim: "#8E8CFF", gorevler: "#409CFF", aliskanliklar: "#FF6482", verimlilik: "#64D2FF", notlar: "#30D158", ipuclari: "#FFD60A", ayarlar: "#98989D" };
function Sidebar({ route, go, tasks, lists, setLists, habits, counts, openLists, setOpenLists, lights, notify, acct, editList }) {
  const lp = useRef(null), lpFired = useRef(false); // listeye uzun basma (telefon) → Listeyi düzenle
  const [view, sub] = route.split(":");
  const t = today();
  const box = useRef(null);
  const [act, setAct] = useState(null);
  const [hov, setHov] = useState(null);
  const [adding, setAdding] = useState(false);
  const [ctx, setCtx] = useState(null);
  const [lip, setLip] = useState(null);
  const measure = useCallback(() => {
    const el = box.current?.querySelector(".row.on");
    if (!el || el.closest(".tree.closed")) { setAct(null); return; }
    setAct({ top: el.offsetTop, h: el.offsetHeight, c: el.style.getPropertyValue("--ic") || "" });
  }, []);
  // ölçüm çizimden sonra: düzen hazırken okumak ucuz; geçişte tüm sayfanın düzenini zorla hesaplatmaz
  useEffect(() => { const f = requestAnimationFrame(() => requestAnimationFrame(measure)); return () => cancelAnimationFrame(f); }, [route, openLists, lists, adding, measure]);
  useEffect(() => { const x = setTimeout(measure, 400); return () => clearTimeout(x); }, [openLists, measure]);
  useEffect(() => { addEventListener("resize", measure); return () => removeEventListener("resize", measure); }, [measure]);
  useEffect(() => { if (!ctx) return; const off = () => setCtx(null); addEventListener("pointerdown", off); return () => removeEventListener("pointerdown", off); }, [ctx]);
  const over = (e) => { const el = e.target.closest?.(".row"); if (el && box.current.contains(el) && !el.closest(".tree.closed")) setHov({ top: el.offsetTop, h: el.offsetHeight }); };
  const nm = nowMin();
  // rozet sayıları tek geçişte (her çizimde görevleri tekrar tekrar taramak yerine)
  const cnt = useMemo(() => {
    const c = { todayLeft: 0, late: 0, open: 0, list: {} };
    for (const x of tasks) {
      if (x.done) continue;
      c.open++; c.list[x.list] = (c.list[x.list] || 0) + 1;
      if (x.date === t) c.todayLeft++;
      if (status(x, t, nm) === "m") c.late++;
    }
    return c;
  }, [tasks, t, nm]);
  const { todayLeft, late, open } = cnt;
  const hDone = habits.filter((h) => h.log[t]).length;
  const row = (k, delay, badge, on = view === k && !sub) => {
    const V = VIEWS[k], I = V.icon;
    return <button key={k} className={`row rise ${on ? "on" : ""}`} style={{ ...dly(delay), "--ic": SIDE_IC[k] }} onClick={() => go(k)}><I size={16} strokeWidth={1.8} /><span>{V.label}</span>{badge}</button>;
  };
  return (
    <aside className="side">
      {lights}
      <div className="side-in" ref={box} onMouseOver={over} onMouseLeave={() => setHov(null)}>
        {hov && <div className="pill hov" style={{ top: hov.top, height: hov.h }} />}
        {act && <div className="pill act" style={{ top: act.top, height: act.h, ...(act.c ? { "--pc": act.c } : {}) }} />}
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
              <button key={l.id} className={`row rise ${view === "gorevler" && sub === l.id ? "on" : ""}`} style={dly(0.65 + i * 0.05)}
                onClick={(e) => { if (lpFired.current) { lpFired.current = false; e.preventDefault(); return; } go("gorevler:" + l.id); }}
                onPointerDown={(e) => { if (e.pointerType !== "touch") return; lpFired.current = false; const x0 = e.clientX, y0 = e.clientY; clearTimeout(lp.current?.t); lp.current = { x0, y0, t: setTimeout(() => { lpFired.current = true; navigator.vibrate?.(15); editList(l.id); }, 500) }; }}
                onPointerMove={(e) => { const p = lp.current; if (p && (Math.abs(e.clientX - p.x0) > 8 || Math.abs(e.clientY - p.y0) > 8)) { clearTimeout(p.t); lp.current = null; } }}
                onPointerUp={() => { clearTimeout(lp.current?.t); lp.current = null; }} onPointerCancel={() => { clearTimeout(lp.current?.t); lp.current = null; }}
                onContextMenu={(e) => { e.preventDefault(); if (!lpFired.current) editList(l.id); }}>
                {hasIcon(l.icon) ? <span className="licon"><IconGlyph k={l.icon} size={15} /></span> : <span className="ldot" style={{ background: l.color }} />}<span>{l.name}</span><span className="badge"><Num v={cnt.list[l.id] || 0} /></span>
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
        { label: <><LuSmile size={14} />{hasIcon(ctx.l.icon) ? "İkonu değiştir" : "İkon seç"}</>, run: () => setLip({ l: ctx.l, x: Math.min(ctx.x, innerWidth - 330), y: Math.min(ctx.y, innerHeight - 440) }) },
        { label: "Listeyi Sil", danger: true, disabled: lists.length <= 1 || tasks.some((x) => x.list === ctx.l.id && !x.done), run: () => { setLists((ls) => ls.filter((x) => x.id !== ctx.l.id)); notify(`“${ctx.l.name}” listesi silindi`); if (sub === ctx.l.id) go("gorevler"); } },
      ]} />}
      {lip && <><div className="lip-scrim" onMouseDown={() => setLip(null)} /><div className="lip" style={{ left: Math.max(8, lip.x), top: Math.max(8, lip.y) }}>
        <IconPicker value={lip.l.icon} hint={lip.l.name} onPick={(k) => { setLists((ls) => ls.map((x) => (x.id === lip.l.id ? { ...x, icon: k || undefined } : x))); setLip(null); }} />
      </div></>}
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
// tekrarlayan görevin sonraki örneği: kuraldan, ama her zaman bugünden SONRAKİ ilk uygun gün
// (gecikmiş bir görev tamamlanınca yenisi geçmişte açılmasın)
// çakışma: aynı gün, saatleri kesişen ve bitmemiş başka bir plan
const clashWith = (x, all) => {
  if (!x.time || !x.date) return null;
  const a = hm(x.time), b = a + Math.max(x.dur || 30, 5);
  return all.find((y) => y.id !== x.id && !y.done && y.date === x.date && y.time && hm(y.time) < b && hm(y.time) + Math.max(y.dur || 30, 5) > a) || null;
};
const nextRepeat = (x, now = today()) => {
  if (!x.date || x.repeat === "none") return null;
  const [y0, m0, d0] = x.date.split("-").map(Number);
  const step = (d, k) => {
    if (x.repeat === "yearly") { const y = y0 + k; return `${y}-${pad(m0)}-${pad(m0 === 2 && d0 === 29 && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 28 : d0)}`; }
    if (x.repeat === "monthly") { const mi = m0 - 1 + k, y = y0 + Math.floor(mi / 12), m = (mi % 12) + 1, last = new Date(y, m, 0).getDate(); return `${y}-${pad(m)}-${pad(Math.min(d0, last))}`; }
    let n = addDays(d, x.repeat === "weekly" ? 7 : 1);
    if (x.repeat === "weekdays") while (dow(n) >= 5) n = addDays(n, 1);
    if (x.repeat === "weekend") while (dow(n) < 5) n = addDays(n, 1);
    return n;
  };
  let d = x.date, k = 0;
  const sk = new Set(x.skip || []);
  do { k++; d = step(d, k); } while ((d <= now || sk.has(d)) && k < 4000);
  return x.until && d > x.until ? null : d;
};
function sampleHistory() {
  const h = {}, t = today();
  for (let i = 1; i < 480; i++) { const d = addDays(t, -i), v = hash(Math.floor(pd(d).getTime() / 864e5), 7, 3); const n = v < 0.62 ? 0 : v < 0.78 ? 1 + (v * 100 % 2 | 0) : v < 0.9 ? 3 + (v * 100 % 2 | 0) : v < 0.97 ? 5 + (v * 100 % 3 | 0) : 8 + (v * 100 % 4 | 0); if (n) h[d] = n; }
  return h;
}

/* Bugün dışındaki sayfalar ayrı parçada: ilk açılışta yüklenmez */
let lazyP = null;
const lazyPages = () => (lazyP ??= import("./lazy.jsx").catch((e) => { lazyP = null; throw e; }));
const LZ = Object.fromEntries(["Templates", "Receipt", "CalendarPage", "TasksPage", "HabitsRing", "ProductivityPage", "NotesPage", "Tips", "Settings"]
  .map((n) => [n, React.lazy(() => lazyPages().then((m) => ({ default: m[n] })))]));

function App() {
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  useEffect(() => { const up = () => setOnline(true), dn = () => setOnline(false); addEventListener("online", up); addEventListener("offline", dn); return () => { removeEventListener("online", up); removeEventListener("offline", dn); }; }, []);
  const [hist, setHist] = useState({ list: [readHash()], i: 0, dir: 1 });
  const route = hist.list[hist.i];
  const [view, sub] = route.split(":");
  const [tasks, setTasks] = usePersist("tasks", seedTasks);
  useEffect(() => { if (tasks.some((t) => t.prio > 2)) setTasks((ts) => ts.map((t) => (t.prio > 2 ? { ...t, prio: 2 } : t))); }, []);
  const [lists, setLists] = usePersist("lists", LISTS0);
  // 57–62 sürümlerinde "İş" listesi kırmızıya çevrilmişti; 55'teki turuncuya bir kereliğine geri döner
  useEffect(() => { if (!store.get("isRed", false) || store.get("isRedUndo", false)) return; const l = lists.find((x) => x.id === "is"); if (!l) return; store.set("isRedUndo", true); if (String(l.color).toUpperCase() === "#FF453A") setLists((ls) => ls.map((x) => (x.id === "is" ? { ...x, color: "#FF9F0A" } : x))); }, [lists]);
  const [habits, setHabits] = usePersist("habits", seedHabits);
  const [archive, setArchive] = usePersist("archive", () => []);
  const [focusLog, setFocusLog] = usePersist("focus", () => ({})); // gün → odaklanılan dakika
  const [tpls, setTpls] = usePersist("tpls", () => []); // kullanıcının kendi şablonları
  const [notes, setNotes] = usePersist("notes", () => ({ [today()]: SAMPLE_NOTE }));
  const [sample, setSample] = usePersist("sample", sampleHistory);
  const [openLists, setOpenLists] = usePersist("openLists", true);
  const [side, setSide] = usePersist("side", true);
  const [zoom, setZoom] = usePersist("zoom", false);
  const [calMode, setCalMode] = usePersist("calMode", "hafta");
  const [prefs, setPrefs] = usePersist("prefs", { theme: "dark", accent: "#0A84FF", motion: true, remind: true, lead: 10 });
  const [focus, setFocus] = useState(today());
  const [noteDay, setNoteDay] = useState(null);
  // aramadan nota git: o günü aç, eşleşen satırı seç
  const openNote = (d, line) => {
    setNoteDay(d); go("notlar");
    let n = 0; const tryIt = () => {
      const ta = document.querySelector(".notes-page textarea, textarea[placeholder^='Bugün neler']");
      if (!ta || !ta.value.includes(line)) { if (++n < 20) setTimeout(tryIt, 100); return; }
      const a = ta.value.indexOf(line); ta.focus({ preventScroll: true }); ta.setSelectionRange(a, a + line.length);
      const lh = parseFloat(getComputedStyle(ta).lineHeight) || 24; ta.scrollTop = Math.max(0, ta.value.slice(0, a).split("\n").length * lh - ta.clientHeight / 2);
      ta.classList.add("hl-flash"); setTimeout(() => ta.classList.remove("hl-flash"), 1400);
    };
    setTimeout(tryIt, 150);
  };
  const [min, setMin] = useState(false);
  const [drawer, setDrawer] = useState(false);
  // ilk açılışta bir kez: menünün yerini gösteren baloncuk (telefonda); menü açılınca, dokununca ya da 9 sn sonra kaybolur
  const [menuTip, setMenuTip] = useState(false);
  const hideTip = () => { setMenuTip(false); try { localStorage.setItem("akis:menuTip", "1"); } catch {} };
  useEffect(() => { let a, b; try { if (localStorage.getItem("akis:menuTip") || innerWidth > 860) return; } catch { return; } a = setTimeout(() => setMenuTip(true), 1800); b = setTimeout(hideTip, 1800 + 9000); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  useEffect(() => { if (drawer && menuTip) hideTip(); }, [drawer]);
  // telefonda kenar çubuğu: ekranın sol kenarından sağa çekince açılır (parmağı izler), açıkken sola itince kapanır
  const drawerRef = useRef(false); drawerRef.current = drawer;
  useEffect(() => {
    const narrow = () => innerWidth <= 860;
    let g = null; // { x0, y0, open, dir, w, side, scrim }
    const start = (e) => {
      if (!narrow() || e.touches.length !== 1) return;
      const t = e.touches[0], open = drawerRef.current;
      if (!open && t.clientX > 28) return;                     // kapalıyken yalnız sol kenardan
      if (open && e.target.closest?.("input,textarea,[contenteditable]")) return;
      const side = document.querySelector(".side"); if (!side) return;
      g = { x0: t.clientX, y0: t.clientY, open, dir: 0, w: side.getBoundingClientRect().width + 16, side };
    };
    const move = (e) => {
      if (!g) return;
      const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0;
      if (!g.dir) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; g.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? 1 : -1; if (g.dir < 0) { g = null; return; } }
      if (g.open && dx > 0) return;
      e.preventDefault();
      const p = Math.max(0, Math.min(1, g.open ? 1 + dx / g.w : dx / g.w)); const now = performance.now(); g.p = p; if (g.lt) g.v = (dx - g.lx) / Math.max(1, now - g.lt); g.lx = dx; g.lt = now; // hız: px/ms
      g.side.style.transition = "none"; g.side.style.transform = `translateX(${(p - 1) * g.w}px)`;
      document.querySelector(".desk")?.style.setProperty("--dp", p);
      if (!drawerRef.current) { document.querySelector(".desk")?.classList.add("drawer-drag"); }
    };
    const end = () => {
      if (!g) return; const p = g.p, v = g.v || 0, was = g.open, side = g.side; g = null;
      if (p == null) return;
      const open = v > 0.45 ? true : v < -0.45 ? false : p > 0.4; // hızlı fiske ya da yarıdan fazla
      side.style.transition = ""; side.style.transform = "";
      document.querySelector(".desk")?.classList.remove("drawer-drag");
      if (open !== was) setDrawer(open);
    };
    addEventListener("touchstart", start, { passive: true }); addEventListener("touchmove", move, { passive: false }); addEventListener("touchend", end); addEventListener("touchcancel", end);
    return () => { removeEventListener("touchstart", start); removeEventListener("touchmove", move); removeEventListener("touchend", end); removeEventListener("touchcancel", end); };
  }, []);
  const openDrawer = useCallback(() => setDrawer(true), []);
  const [spot, setSpot] = useState(false);
  const [resched, setResched] = useState(false); // gecikmişleri yeniden planlama penceresi
  const [actSheet, setActSheet] = useState(null); // uzun basma eylem penceresi: görev id listesi
  const [editL, setEditL] = useState(null); // Listeyi düzenle penceresi
  const [pickIds, setPickIds] = useState(null); // çoklu seçim modu: null | Set
  const [meMenu, setMeMenu] = useState(null);
  const [sq, setSq] = useState(""), [sInline, setSInline] = useState(false);
  const sRef = useRef(null);
  const [sheet, setSheet] = useState(null);
  const [note, setNote] = useState(null);
  const [settled, setSettled] = useState(false);
  const undo = useRef([]);
  const clock = useClock();
  const dark = true; // görünüm her zaman koyu (açık/otomatik seçeneği kaldırıldı)
  const nRef = useRef();
  const st = useRef({});
  st.current = { tasks, prefs };

  const notify = useCallback((m, action, kind = "app", title = "Akış", choices) => {
    setNote({ m, action, kind, title, choices, id: Date.now() });
    clearTimeout(nRef.current); nRef.current = setTimeout(() => setNote(null), choices ? 12000 : action ? 6000 : 3200);
  }, []);
  // B12: telefonda sayfa kaydırılınca bildirim kapanır (içeriği örtmesin); seçenekli hatırlatmalar hariç
  useEffect(() => {
    if (!note || note.choices || innerWidth > 860) return;
    let y0 = null; const f = (e) => { const el = e.target; if (!el?.classList?.contains("page")) return; if (y0 == null) y0 = el.scrollTop; else if (Math.abs(el.scrollTop - y0) > 40) setNote(null); };
    addEventListener("scroll", f, true); return () => removeEventListener("scroll", f, true);
  }, [note]);
  const pwa = usePWA(notify);
  /* ── bulut eşitleme ── */
  const bundle = useMemo(() => ({ tasks, lists, habits, notes, archive, focus: focusLog, tpls }), [tasks, lists, habits, notes, archive, focusLog, tpls]);

  const applyCloud = useCallback((m) => { setTasks(m.tasks || []); m.lists?.length && setLists(m.lists); setHabits(m.habits || []); setNotes(m.notes || {}); if (Array.isArray(m.archive)) setArchive(m.archive); if (m.focus && typeof m.focus === "object") setFocusLog(m.focus); if (Array.isArray(m.tpls)) setTpls(m.tpls); }, []);
  const resetLocal = () => { undo.current = []; setArchive([]); setFocusLog({}); setTpls([]); setTasks(seedTasks()); setLists(LISTS0); setHabits(seedHabits()); setNotes({}); setSample(sampleHistory()); };
  const sync = useCloudSync({ state: bundle, apply: applyCloud, notify, reset: resetLocal });
  const cloudSize = sync.size; // bulut belgesinin yaklaşık boyutu (Firestore sınırı 1 MB)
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
    dispatchEvent(new Event("akis:nav")); // açık pencereler kapanır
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
    // Gemini'ye kısa ref'lerle açık görevler gider (id'ler gitmez); dönen ref'ler burada gerçek görevlere çözülür
    aiOrganize: async (text) => {
      const lo = addDays(today(), -7), open = st.current.tasks.filter((x) => !x.done && (!x.date || x.date >= lo))
        .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || (a.time || "").localeCompare(b.time || "")).slice(0, 80);
      const refs = Object.fromEntries(open.map((x, i) => ["t" + (i + 1), x]));
      const raw = await aiApi.organize(text, { lists, tasks: Object.entries(refs).map(([ref, x]) => ({ ref, title: x.title, date: x.date, time: x.time })), icons: ICON_GROUPS.flatMap(([, a]) => a.map(([k, , , l]) => k + ": " + l)).join(", ") });
      return { raw, refs };
    },
    aiProofread: (text, spoken) => aiApi.proofread(text, spoken),
    add: (p) => {
      const x = { ...(p.icon ? { icon: p.icon } : {}), id: uid(), title: p.title, date: p.date ?? null, time: p.time || null, dur: p.time ? p.dur || st.current.prefs.dur || 30 : 0, list: p.list || "kisisel", prio: p.prio || 0, repeat: p.repeat || "none", ...(p.end && !p.time ? { end: p.end } : {}), ...(p.subs?.length ? { subs: p.subs } : {}), note: p.note || "", done: false, doneAt: null };
      setTasks((ts) => [...ts, x]);
      const cf = clashWith(x, st.current.tasks);
      notify(cf ? `Eklendi · aynı saatte “${cf.title}” var (${cf.time})` : `Eklendi: ${x.title}`, { label: "Düzenle", run: () => setSheet({ ...x }) }, cf ? "app" : "ok", cf ? x.title : x.date ? `${dayLabel(x.date, true)}${x.time ? " · " + x.time : ""}` : "Tarihsiz");
      return x;
    },
    // şablondan ekleme: hepsi tek Geri Al ile döner
    addMany: (arr, name) => {
      if (!arr.length) return;
      const prev = st.current.tasks, has = new Set(lists.map((l) => l.id));
      const xs = arr.map((p) => ({ ...(p.icon ? { icon: p.icon } : {}), id: uid(), title: p.title, date: p.date ?? null, time: p.time || null, dur: p.time ? p.dur || st.current.prefs.dur || 30 : 0, list: has.has(p.list) ? p.list : has.has("kisisel") ? "kisisel" : lists[0]?.id, prio: p.prio || 0, repeat: "none", ...(p.subs?.length ? { subs: p.subs } : {}), note: p.note || "", done: false, doneAt: null }));
      setTasks((ts) => [...ts, ...xs]); pushUndo("şablon", prev);
      notify(xs.length > 1 ? `${xs.length} görev eklendi · ${dayLabel(arr[0].date, true)}` : `Eklendi: ${xs[0].title}`, { label: "Geri Al", run: restore }, "ok", name);
    },
    templates: (init) => setTplOpen(init || {}),
    receipt: (init) => setFis(init || { k: "gun" }),
    focus: (id) => { const x = id ? st.current.tasks.find((y) => y.id === id) : null; setFpop(runRef.current ? "run" : { id: x?.id || null, title: x?.title || "" }); },
    subToggle: (id, sid) => {
      const x = st.current.tasks.find((y) => y.id === id); if (!x) return;
      const subs = subsOf(x).map((s) => (s.id === sid ? { ...s, d: !s.d } : s));
      const next = st.current.tasks.map((y) => (y.id === id ? { ...y, subs } : y));
      st.current = { ...st.current, tasks: next }; setTasks(next); navigator.vibrate?.(6);
      if (!x.done && subs.every((s) => s.d)) notify("Alt görevlerin hepsi bitti", { label: "Tamamla", run: () => act.toggle(id) }, "ok", x.title);
    },
    create: (pre = {}) => setSheet({ date: today(), dur: st.current.prefs.dur || 30, ...pre }),
    addNote: (text, d = today()) => {
      const prev = notes;
      setNotes((n) => ({ ...n, [d]: (n[d] ? n[d].replace(/\s+$/, "") + "\n" : "") + "• " + text }));
      navigator.vibrate?.(8);
      notify(text, { label: "Notlara Git", run: () => { setNoteDay(d); go("notlar"); } }, "ok", `Nota eklendi · ${dayLabel(d)}`);
    },
    edit: (id) => { const x = st.current.tasks.find((y) => y.id === id); if (x) setSheet({ ...x }); },
    // tekrarlayan serinin tek bir gününe işlem: "one" yalnız bu gün, "rest" bu ve sonrakiler, "done" bu günü tamamla
    occur: (srcId, date, how) => {
      const prev = st.current.tasks, x = prev.find((y) => y.id === srcId); if (!x) return;
      const nid = uid();
      if (how === "rest") {
        const n = { ...x, id: nid, date, done: false, doneAt: null, foc: undefined, ...freshSubs(x), skip: (x.skip || []).filter((d) => d > date) };
        setTasks((ts) => [...ts.map((y) => (y.id === srcId ? { ...y, until: addDays(date, -1) } : y)), n]);
        setSheet({ ...n });
      } else {
        const n = { ...x, id: nid, date, repeat: "none", done: how === "done", doneAt: how === "done" ? Date.now() : null, foc: undefined, ...freshSubs(x) }; delete n.skip; delete n.until;
        setTasks((ts) => [...ts.map((y) => (y.id === srcId ? { ...y, skip: [...(y.skip || []), date] } : y)), n]);
        if (how === "done") { navigator.vibrate?.(10); notify(`Tamamlandı · ${dayLabel(date, true)}`, { label: "Geri Al", run: () => setTasks(prev) }, "ok", x.title); }
        else setSheet({ ...n });
      }
    },
    update: (id, patch, msg) => {
      const prev = st.current.tasks;
      setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, ...patch } : x)));
      const o = prev.find((x) => x.id === id), cf = o && ("time" in patch || "date" in patch || "dur" in patch) ? clashWith({ ...o, ...patch }, prev) : null;
      if (msg || cf) { if (msg) pushUndo("taşıma", prev); notify((msg || "Kaydedildi") + (cf ? ` · aynı saatte “${cf.title}” var` : ""), msg ? { label: "Geri Al", run: restore } : null); }
    },
    toggle: (id) => {
      const prev = st.current.tasks;
      const x = prev.find((y) => y.id === id); if (!x) return;
      const done = !x.done;
      let next = prev.map((y) => (y.id === id ? { ...y, done, doneAt: done ? Date.now() : null } : y));
      const nd = done && nextRepeat(x);
      if (nd && !prev.some((y) => y.title === x.title && y.date === nd && y.list === x.list)) next = [...next, nextOf(x, nd)];
      setTasks(next);
      if (done) { navigator.vibrate?.(10); notify(nd ? `Tamamlandı · sonraki: ${dayLabel(nd, true)}` : "Tamamlandı", { label: "Geri Al", run: () => { setTasks(prev); } }, "ok", x.title); }
    },
    postpone: (list) => {
      const prev = st.current.tasks, ids = new Set(list.map((x) => x.id));
      setTasks((ts) => ts.map((x) => (ids.has(x.id) ? { ...x, date: addDays(x.date && x.date > today() ? x.date : today(), 1) } : x)));
      pushUndo("erteleme", prev);
      notify(list.length > 1 ? `${list.length} görev yarına ertelendi` : `“${list[0].title}” yarına ertelendi`, { label: "Geri Al", run: restore });
    },
    dup: (list) => {
      const copies = list.map((x) => ({ ...x, id: uid(), title: x.title + " (kopya)", done: false, doneAt: null, foc: undefined, ...freshSubs(x) }));
      setTasks((ts) => [...ts, ...copies]);
      notify(list.length > 1 ? `${list.length} görev çoğaltıldı` : `“${list[0].title}” çoğaltıldı`, null, "ok");
    },
    undo: () => restore(),
    // akşam kapanışı: { id: { done: true } | { date } } — hepsi tek Geri Al ile döner
    closeDay: (map) => {
      const prev = st.current.tasks, ids = Object.keys(map); if (!ids.length) return;
      let next = prev.map((x) => { const m = map[x.id]; if (!m) return x; return m.done ? { ...x, done: true, doneAt: Date.now() } : { ...x, date: m.date }; });
      prev.filter((x) => map[x.id]?.done && !x.done).forEach((x) => { const nd = nextRepeat(x); if (nd && !next.some((y) => y.title === x.title && y.date === nd && y.list === x.list)) next = [...next, nextOf(x, nd)]; });
      setTasks(next); pushUndo("günü kapatma", prev);
      const d = ids.filter((k) => map[k].done).length, m = ids.length - d;
      notify(`Gün kapandı · ${d ? d + " tamamlandı" : ""}${d && m ? ", " : ""}${m ? m + " taşındı" : ""}`, { label: "Geri Al", run: restore }, "ok");
    },
    // Bugün sayfasındaki alışkanlık şeridinden işaretleme (Alışkanlıklar sayfasıyla aynı kayıt)
    habitToggle: (id) => {
      const d = today(); let nm = "", on = false;
      setHabits((hs) => hs.map((h) => { if (h.id !== id) return h; nm = h.name; on = !h.log?.[d]; return { ...h, log: { ...h.log, [d]: on || undefined } }; }));
      navigator.vibrate?.(on ? 10 : 8);
      setTimeout(() => notify(on ? `“${nm}” bugün yapıldı` : `“${nm}” işareti kaldırıldı`, { label: "Geri Al", run: () => setHabits((hs) => hs.map((h) => (h.id === id ? { ...h, log: { ...h.log, [d]: on ? undefined : true } } : h))) }, "ok"), 0);
    },
    // uzun basma eylemleri ve çoklu seçim
    actions: (ids) => setActSheet([].concat(ids)),
    bulkPatch: (ids, patch, msg) => {
      const set = new Set(ids), prev = st.current.tasks;
      setTasks((ts) => ts.map((x) => (set.has(x.id) ? { ...x, ...(typeof patch === "function" ? patch(x) : patch) } : x)));
      pushUndo("toplu değişiklik", prev); notify(msg, { label: "Geri Al", run: restore }, "ok");
    },
    bulkDone: (ids) => {
      const prev = st.current.tasks, set = new Set(ids); let next = prev.map((y) => (set.has(y.id) && !y.done ? { ...y, done: true, doneAt: Date.now() } : y));
      prev.filter((x) => set.has(x.id) && !x.done).forEach((x) => { const nd = nextRepeat(x); if (nd && !next.some((y) => y.title === x.title && y.date === nd && y.list === x.list)) next = [...next, nextOf(x, nd)]; });
      setTasks(next); navigator.vibrate?.(10); pushUndo("tamamlama", prev);
      notify(`${ids.length} görev tamamlandı`, { label: "Geri Al", run: restore }, "ok");
    },
    // toplu yeniden planlama: { id: "YYYY-MM-DD" | null } — tek Geri Al hepsini geri alır
    reschedule: () => setResched(true),
    bulkDates: (map) => {
      const ids = Object.keys(map); if (!ids.length) return;
      const prev = st.current.tasks, t = today(), nm = nowMin();
      setTasks((ts) => ts.map((x) => {
        if (!(x.id in map)) return x;
        const d = map[x.id], n = { ...x, date: d };
        if (!d || (d === t && x.time && hm(x.time) <= nm)) { n.time = null; n.dur = 0; } // saati geçmişse/ tarihsizse saatsiz olsun
        return n;
      }));
      pushUndo("yeniden planlama", prev);
      notify(`${ids.length} görev yeniden planlandı`, { label: "Geri Al", run: restore }, "ok");
    },
    remove: (list) => {
      if (!list.length) return;
      const prev = st.current.tasks, ids = new Set(list.map((x) => x.id));
      setTasks((ts) => ts.filter((x) => !ids.has(x.id)));
      pushUndo("silme", prev); navigator.vibrate?.(12);
      notify(list.length > 1 ? `${list.length} görev silindi` : `“${list[0].title}” silindi`, { label: "Geri Al", run: restore });
    },
  };
  /* ── Google Takvim: salt okunur etkinlikler yalnızca Takvim ve Bugün akışına eklenir (görevlere, eşitlemeye, istatistiğe girmez) ── */
  const gcal = useGcal(notify);
  const bkRef = useRef(null); // Drive yedeği için o anki verinin metni (aşağıda doldurulur)
  const drive = useDrive(notify, () => bkRef.current?.() || "{}", sync.user?.email || gcal.email || "");
  const gLists = useMemo(() => gcal.cals.map((c) => ({ id: "gcal:" + c.i, name: c.name, color: c.color, gcal: true })), [gcal.cals]);
  const tasksG = useMemo(() => (gcal.events.length ? tasks.concat(gcal.events) : tasks), [tasks, gcal.events]);
  const listsG = useMemo(() => (gLists.length ? lists.concat(gLists) : lists), [lists, gLists]);
  const isG = (id) => typeof id === "string" && id.startsWith("g:");
  const openG = (id) => { const x = gcal.events.find((y) => y.id === id); if (x?.link) window.open(x.link, "_blank", "noopener"); else notify("Bu etkinlik Google Takvim'de düzenlenir", null, "app", "Google Takvim"); };
  const roG = () => notify("Google Takvim etkinlikleri burada değiştirilemez; Google Takvim'de düzenle", null, "app", "Salt okunur");
  const actG = {
    ...act,
    edit: (id) => (isG(id) ? openG(id) : act.edit(id)),
    toggle: (id) => (isG(id) ? openG(id) : act.toggle(id)),
    update: (id, ...r) => (isG(id) ? roG() : act.update(id, ...r)),
    postpone: (id, ...r) => (isG(id) ? roG() : act.postpone(id, ...r)),
    dup: (id, ...r) => (isG(id) ? roG() : act.dup(id, ...r)),
    remove: (ids, ...r) => { const a = [].concat(ids); if (a.some(isG)) { roG(); const rest = a.filter((x) => !isG(x)); if (!rest.length) return; return act.remove(Array.isArray(ids) ? rest : rest[0], ...r); } return act.remove(ids, ...r); },
  };
  const saveSheet = (f) => {
    if (f.id) {
      const prev = st.current.tasks;
      setTasks((ts) => ts.map((x) => (x.id === f.id ? { ...x, ...f, dur: f.time ? f.dur || st.current.prefs.dur || 30 : 0 } : x)));
      pushUndo("düzenleme", prev);
      notify("Değişiklikler kaydedildi", { label: "Geri Al", run: restore }, "ok", f.title);
    } else act.add({ ...f, dur: f.time ? f.dur : 0 });
    setSheet(null);
  };

  /* ── productivity counts: sample history + real completions + habits ── */
  const habitsA = useMemo(() => habits.filter((h) => !h.archived), [habits]); // arşivlenmemiş alışkanlıklar
  const counts = useMemo(() => {
    const c = { ...(sample || {}) };
    tasks.forEach((x) => { if (x.done && x.doneAt) { const d = ymd(new Date(x.doneAt)); c[d] = (c[d] || 0) + 1; } });
    archive.forEach((a) => Object.entries(a.days || {}).forEach(([d, n]) => (c[d] = (c[d] || 0) + n)));
    habits.forEach((h) => Object.keys(h.log).forEach((d) => h.log[d] && (c[d] = (c[d] || 0) + 1)));
    return c;
  }, [tasks, habits, sample, archive]);

  /* ── odak sayacı: bitiş anı saklanır; sayfa uyusa ya da kapansa da dönünce doğru sayar ── */
  const [run, setRunS] = useState(() => store.get("focusRun", null)); // { k: "odak" | "mola", id, title, ms, end | left }
  const runRef = useRef(null); runRef.current = run;
  const setRun = (r) => { store.set("focusRun", r); runRef.current = r; setRunS(r); };
  const [fpop, setFpop] = useState(null); // null | "run" | { id, title } (süre seçimi) | { fin, m } (bitti)
  const [tplOpen, setTplOpen] = useState(null);
  const [fis, setFis] = useState(null); // günün/haftanın özeti fişi
  const addFocus = (r, ms, day) => {
    const m = Math.round(ms / 6e4); if (r.k !== "odak" || m < 1) return 0;
    setFocusLog((f) => ({ ...f, [day]: (f[day] || 0) + m }));
    if (r.id) { const next = st.current.tasks.map((x) => (x.id === r.id ? { ...x, foc: (x.foc || 0) + m } : x)); st.current = { ...st.current, tasks: next }; setTasks(next); }
    return m;
  };
  const focusCtl = {
    start: ({ id = null, title = "", min = 25, k = "odak" }) => {
      focusSound.arm(); navigator.vibrate?.(10);
      if (k === "odak") setPrefs((p) => (p.focusMin === min ? p : { ...p, focusMin: min }));
      setRun({ k, id, title, ms: min * 6e4, end: Date.now() + min * 6e4 }); setFpop("run");
    },
    pause: () => { const r = runRef.current; if (r?.end) setRun({ ...r, end: null, left: runLeft(r) }); },
    resume: () => { const r = runRef.current; if (r && !r.end) { focusSound.arm(); setRun({ ...r, end: Date.now() + r.left, left: null }); } },
    stop: (complete) => {
      const r = runRef.current; if (!r) return;
      const m = addFocus(r, r.ms - runLeft(r), today()); setRun(null); setFpop(null);
      if (complete && r.id && st.current.tasks.some((x) => x.id === r.id && !x.done)) { act.toggle(r.id); return; }
      if (r.k === "odak") notify(m ? `${relMin(m)} odak süresi kaydedildi` : "Bir dakikadan kısa olduğu için kaydedilmedi", null, m ? "ok" : "app", r.title || "Odak");
    },
  };
  const finishRun = () => {
    const r = runRef.current; if (!r?.end || Date.now() < r.end) return;
    const s = store.get("focusRun", null); if (!s || s.end !== r.end) { runRef.current = s; setRunS(s); return; } // başka sekme zaten bitirdi
    setRun(null);
    const m = addFocus(r, r.ms, ymd(new Date(r.end))), late = Date.now() - r.end;
    if (late > 2 * 3600e3) { if (m) notify(`${relMin(m)} odak süresi kaydedildi`, null, "ok", r.title || "Odak"); setFpop(null); return; }
    setFpop({ fin: r, m }); focusSound.play(); navigator.vibrate?.([200, 90, 200]);
    if (document.visibilityState === "hidden" && typeof Notification !== "undefined" && Notification.permission === "granted")
      navigator.serviceWorker?.ready.then((g) => g.showNotification(r.k === "mola" ? "Mola bitti" : "Odak süresi doldu", { body: r.k === "mola" ? "Hazırsan yeni bir tura başla." : `${r.title ? r.title + " · " : ""}${relMin(m)}`, tag: "odak", renotify: true, icon: "./icons/icon-192.png", badge: "./icons/badge-96.png", vibrate: [180, 80, 180] })).catch(() => {});
  };
  useEffect(() => {
    if (!run?.end) return;
    const t = setTimeout(finishRun, Math.min(2 ** 31 - 1, Math.max(0, run.end - Date.now()) + 60)), iv = setInterval(finishRun, 5000);
    document.addEventListener("visibilitychange", finishRun);
    return () => { clearTimeout(t); clearInterval(iv); document.removeEventListener("visibilitychange", finishRun); };
  }, [run?.end]);
  useEffect(() => { const f = (e) => { if (e.key === "plan:focusRun") { const s = store.get("focusRun", null); runRef.current = s; setRunS(s); } }; addEventListener("storage", f); return () => removeEventListener("storage", f); }, []);

  /* ── ana ekran simgesinde bugün kalan görev sayısı (iPhone ve bilgisayar; Android desteklemiyor) ── */
  const openToday = tasks.reduce((n, x) => n + (x.date === today() && !x.done ? 1 : 0), 0);
  useEffect(() => {
    if (!navigator.setAppBadge) return;
    try { (prefs.badge !== false && openToday ? navigator.setAppBadge(openToday) : navigator.clearAppBadge()).catch(() => {}); } catch {}
  }, [openToday, prefs.badge]);

  /* ── başka uygulamadan "Paylaş › Akış": metni service worker saklar, burada yeni plan penceresi açılır ── */
  useEffect(() => {
    let u; try { u = new URL(location.href); } catch { return; }
    if (!u.searchParams.has("paylas")) return;
    u.searchParams.delete("paylas"); history.replaceState(null, "", u.pathname + u.search + u.hash);
    (async () => {
      const c = await caches.open("akis-paylas"), r = await c.match("./paylas-veri"); if (!r) return;
      const d = await r.json(); await c.delete("./paylas-veri");
      const p = sharedToPlan(d, lists); if (p) setTimeout(() => act.create(p), 350);
    })().catch(() => {});
  }, []);

  /* ── reminders (while the page is open) ── */
  const fired = useRef(new Set());
  const snoozed = useRef(new Map()); // görev id → hatırlatmanın tekrar geleceği dakika (bugün)
  // Ertele seçenekleri: ilk üçü yalnızca hatırlatmayı erteler; "Bu akşam" ve "Yarın" görevi taşır (Geri Al'lı)
  const snoozeChoices = (x) => {
    const nm = nowMin(), later = (m) => () => { snoozed.current.set(x.id, nm + m); notify(`${m < 60 ? m + " dk" : m / 60 + " saat"} sonra tekrar hatırlatacağım`, null, "bell", x.title); };
    const c = [{ label: "10 dk", run: later(10) }, { label: "30 dk", run: later(30) }, { label: "1 sa", run: later(60) }];
    if (nm < 19 * 60 - 15 && (!x.time || hm(x.time) < 19 * 60)) c.push({ label: "Bu akşam", run: () => act.update(x.id, { date: today(), time: "19:00" }, `“${x.title}” bu akşam 19:00'a taşındı`) });
    c.push({ label: "Yarın", run: () => act.postpone([x]) });
    return c;
  };
  useEffect(() => {
    const tick = () => {
      const S = st.current; if (!S.prefs.remind) return;
      const t = today(), nm = nowMin();
      // ertelenen hatırlatmalar: görevin saati değişmez, yalnızca hatırlatma tekrar gelir
      for (const [id, at] of snoozed.current) {
        if (nm < at) continue;
        snoozed.current.delete(id);
        const x = S.tasks.find((y) => y.id === id && !y.done); if (!x) continue;
        const s = x.time ? hm(x.time) - nm : null;
        if (s != null && s <= 2) fired.current.add(x.id + "@start"); // aynı anda ikinci "başlıyor" bildirimi gelmesin
        notify(s == null ? "Hatırlatma" : s > 0 ? `${s} dk sonra başlıyor · ${x.time}` : s === 0 ? `Şimdi başlıyor · ${x.time}` : `${-s} dk önce başladı · ${x.time}`, { label: "Ertele" }, "bell", x.title, snoozeChoices(x));
        return;
      }
      for (const x of S.tasks) {
        if (x.done || x.date !== t || !x.time) continue;
        const s = hm(x.time), lead = S.prefs.lead || 10;
        const k1 = x.id + "@lead", k2 = x.id + "@start";
        if (nm >= s - lead && nm < s && !fired.current.has(k1)) { fired.current.add(k1); notify(`${s - nm} dk sonra başlıyor · ${x.time}`, { label: "Ertele" }, "bell", x.title, snoozeChoices(x)); break; }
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
  // cihaz kaydının gerçek sonucu: { k: "ok" | "err" | "wait", at, m } — sessizce başarısız olmasın, Ayarlar'da görünsün
  const [pushReg, setPushReg] = useState(null);
  const regAt = useRef(0);
  const regPush = useCallback(async (ask) => {
    setPushReg((s) => (s?.k === "ok" ? s : { k: "wait" }));
    try {
      const h = await pushApi.enable(uidNow, ask); if (!h) { setPushReg(null); return null; }
      regAt.current = Date.now(); setPushReg({ k: "ok", at: Date.now() }); return h;
    } catch (e) { regAt.current = 0; setPushReg({ k: "err", m: fbErr(e) }); throw e; }
  }, [uidNow]);
  useEffect(() => {
    if (!pushWanted || !uidNow || !pushOk) return;
    const go = () => { if (document.visibilityState === "visible" && Date.now() - regAt.current > 6 * 3600e3) regPush(false).catch(() => {}); };
    regAt.current = 0; go();
    document.addEventListener("visibilitychange", go); addEventListener("online", go);
    return () => { document.removeEventListener("visibilitychange", go); removeEventListener("online", go); };
  }, [uidNow, pushOk, pushWanted, regPush]);
  // hesapla ilk girişte (bu cihazda, bu hesap için bir kez) bildirim iznini isteyen pencere
  const [pushAsk, setPushAsk] = useState(false);
  useEffect(() => {
    if (!uidNow || !pushOk || !pushWanted || pushApi.perm() !== "default") return;
    const k = "pushAsked:" + uidNow;
    if (store.get(k, false)) return;
    const t = setTimeout(() => { setPushAsk(true); store.set(k, true); }, 1200);
    return () => clearTimeout(t);
  }, [uidNow, pushOk]);
  // ilk açılışta (giriş yapılmamış olsa da) bildirim iznini isteyen pencere; izin verilirse girişte cihaz sessizce kaydolur
  useEffect(() => {
    if (uidNow || store.get("notifIntro", false) || typeof Notification === "undefined" || Notification.permission !== "default") return;
    if (/iP(hone|ad|od)/.test(navigator.userAgent) && !isStandalone()) return; // iPhone'da önce ana ekrana eklenmeli
    const t = setTimeout(() => { store.set("notifIntro", true); setPushAsk(true); }, 4000);
    return () => clearTimeout(t);
  }, [uidNow]);
  const setPush = async (on) => {
    if (!uidNow) { notify("Önce hesabınla giriş yap", { label: "Giriş Yap", run: () => setAcctOpen(true) }, "err"); return; }
    setPushBusy(true);
    try {
      if (on) { await regPush(true); setPushPerm(pushApi.perm()); setPrefs((p) => ({ ...p, push: true })); notify("Görev saati gelince bu cihaza bildirim gelecek", null, "ok", "Bildirimler açıldı"); }
      else { await pushApi.disable(uidNow); setPushReg(null); setPrefs((p) => ({ ...p, push: false })); notify("Bu cihaza bildirim gönderilmeyecek", null, "ok", "Bildirimler kapatıldı"); }
    } catch (e) { setPushPerm(pushApi.perm()); notify(fbErr(e), null, "err"); }
    setPushBusy(false);
  };
  const push = { ok: pushOk, on: pushWanted && pushPerm !== "denied" && (uidNow ? pushPerm === "granted" : true), busy: pushBusy, user: !!uidNow, uid: uidNow, reg: pushReg, retry: () => regPush(true).then(() => setPushPerm(pushApi.perm())).catch((e) => notify(fbErr(e), null, "err")), perm: pushApi.perm(), set: setPush, ios: /iP(hone|ad|od)/.test(navigator.userAgent) && !isStandalone() };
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
  const [sampleDone, setSampleDone] = useState(() => store.get("sampleDone", false));
  const clearSample = () => { const prev = tasks, prevH = habits, prevN = notes; store.set("sampleDone", true); setSampleDone(true); setTasks((ts) => ts.filter((x) => !x.seed)); setHabits((hs) => clearSeedHabits(hs)); setSample({}); setNotes(clearSampleNote); pushUndo("örnek verileri temizleme", prev); notify("Örnek veriler temizlendi", { label: "Geri Al", run: () => { setTasks(prev); setHabits(prevH); setNotes(prevN); setSample(sampleHistory()); } }); };
  /* ── arşiv: belli bir tarihten önce tamamlanan görevleri sıkıştırıp kenara kaldır ── */
  const archiveApi = {
    list: archive,
    candidates: (before) => tasks.filter((x) => x.done && x.doneAt && ymd(new Date(x.doneAt)) < before),
    make: async (before, auto) => {
      const pick = archiveApi.candidates(before); if (!pick.length) return;
      const days = {}, byList = {};
      pick.forEach((x) => { const d = ymd(new Date(x.doneAt)); days[d] = (days[d] || 0) + 1; byList[x.list] = (byList[x.list] || 0) + 1; });
      const packed = await gzPack(pick);
      const chunk = { id: "a" + Date.now().toString(36), at: Date.now(), before, n: pick.length, days, lists: byList, ...packed };
      const ids = new Set(pick.map((x) => x.id));
      setTasks((ts) => ts.filter((x) => !ids.has(x.id)));
      setArchive((a) => [...a, chunk]);
      notify(auto ? `${pick.length} eski tamamlanmış görev arşivlendi` : `${pick.length} görev arşivlendi`, { label: "Geri Al", run: () => { setTasks((ts) => [...ts, ...pick.filter((x) => !ts.some((y) => y.id === x.id))]); setArchive((a) => a.filter((c) => c.id !== chunk.id)); } }, "ok");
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
  /* ── güvenlik ağı: belge %60'ı geçince eski tamamlananları otomatik arşivle, %85'te uyar ── */
  const CLOUD_MAX = 1000000;
  useEffect(() => {
    if (cloudSize < CLOUD_MAX * 0.6) return;
    const tm = setTimeout(() => {
      const last = store.get("autoArc", 0);
      if (Date.now() - last > 6 * 3600e3) {
        for (const days of [60, 30, 14]) {
          const before = addDays(today(), -days);
          if (archiveApi.candidates(before).length >= 20) { store.set("autoArc", Date.now()); archiveApi.make(before, true); return; }
        }
      }
      if (cloudSize >= CLOUD_MAX * 0.85 && store.get("sizeWarn", "") !== today()) {
        store.set("sizeWarn", today());
        notify(`Bulut alanı %${Math.round((cloudSize / CLOUD_MAX) * 100)} dolu. Eski görevleri arşivle ya da uzun notları kısalt; %95 dolunca eşitleme durur.`, { label: "Ayarlar", run: () => go("ayarlar") }, "err", "Bulut alanı doluyor");
      }
    }, 4000);
    return () => clearTimeout(tm);
  }, [cloudSize]);
  const exportData = async () => { const json = JSON.stringify({ v: 1, tasks, lists, habits, notes, archive, focus: focusLog, tpls }); try { await navigator.clipboard.writeText(json); notify("Yedek panoya kopyalandı", null, "ok"); } catch { notify("Panoya kopyalanamadı"); } };
  const importData = (txt) => { try { const d = JSON.parse(txt); if (!Array.isArray(d.tasks)) throw 0; setTasks(d.tasks); d.lists && setLists(d.lists); d.habits && setHabits(d.habits); d.notes && setNotes(d.notes); Array.isArray(d.archive) && setArchive(d.archive); d.focus && typeof d.focus === "object" && setFocusLog(d.focus); Array.isArray(d.tpls) && setTpls(d.tpls); setSample({}); notify("Yedek geri yüklendi", null, "ok"); return true; } catch { notify("Bu metin geçerli bir yedek değil", null, "err"); return false; } };
  // dosya ile yedek: indir / dosyadan yükle (önce özet, sonra Birleştir ya da Değiştir; tek Geri Al)
  bkRef.current = () => JSON.stringify(backupOf({ tasks, lists, habits, notes, archive, focus: focusLog, tpls }), null, 1);
  const downloadBackup = () => {
    try {
      const blob = new Blob([JSON.stringify(backupOf({ tasks, lists, habits, notes, archive, focus: focusLog, tpls }), null, 1)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `akis-yedek-${today()}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      store.set("lastBackup", Date.now()); notify(`Yedek indirildi · akis-yedek-${today()}.json`, null, "ok");
    } catch { notify("Yedek dosyası oluşturulamadı", null, "err"); }
  };
  // giriş yapmamış kullanıcıya haftada bir yedek hatırlatması (Ayarlar'dan kapatılabilir)
  useEffect(() => {
    if (acct?.user || prefs.backupNag !== true || !sampleDone) return; // varsayılan kapalı
    const last = store.get("lastBackup", 0), seen = store.get("backupNagAt", 0), wk = 7 * 864e5;
    if (Date.now() - Math.max(last, seen) < wk) return;
    const k = setTimeout(() => { store.set("backupNagAt", Date.now()); notify("Verilerin yalnızca bu cihazda. Haftalık yedeğini almak ister misin?", { label: "Yedek al", run: downloadBackup }, "app", "Yedek zamanı"); }, 8000);
    return () => clearTimeout(k);
  }, [acct?.user, prefs.backupNag, sampleDone]);
  const applyBackup = (b, mode) => {
    const prev = { tasks, lists, habits, notes, archive, focus: focusLog, tpls };
    const n = mode === "merge" ? mergeBackup(prev, b) : { tasks: b.tasks, lists: b.lists || lists, habits: b.habits || [], notes: b.notes || {}, archive: b.archive || [], focus: b.focus || {}, tpls: b.tpls || [] };
    setTasks(n.tasks); setLists(n.lists?.length ? n.lists : LISTS0); setHabits(n.habits || []); setNotes(n.notes || {}); setArchive(n.archive || []); setFocusLog(n.focus || {}); setTpls(n.tpls || []); setSample({});
    store.set("sampleDone", true); setSampleDone(true);
    notify(mode === "merge" ? "Yedek birleştirildi" : "Veriler yedekle değiştirildi", { label: "Geri Al", run: () => { setTasks(prev.tasks); setLists(prev.lists); setHabits(prev.habits); setNotes(prev.notes); setArchive(prev.archive); setFocusLog(prev.focus); setTpls(prev.tpls); } }, "ok");
  };
  // her şeyi sıfırla: bütün veriler silinir, örnek veriler yüklenmez (tek Geri Al ile döner)
  const resetAll = () => {
    const prev = { tasks, lists, habits, notes, archive, sample, sampleDone, focusLog, tpls };
    setFocusLog({}); setTpls([]); setArchive([]); setTasks([]); setLists(LISTS0); setHabits([]); setNotes({}); setSample({}); store.set("sampleDone", true); setSampleDone(true); undo.current = [];
    notify("Her şey silindi", { label: "Geri Al", run: () => { setTasks(prev.tasks); setLists(prev.lists); setHabits(prev.habits); setNotes(prev.notes); setArchive(prev.archive); setFocusLog(prev.focusLog); setTpls(prev.tpls); setSample(prev.sample); store.set("sampleDone", prev.sampleDone); setSampleDone(prev.sampleDone); } }, "ok");
  };
  // örnek verileri yükle: mevcut verilere dokunmadan örnek görevler, alışkanlıklar, not ve Verimlilik geçmişi eklenir
  const loadSample = () => {
    const prev = { tasks, habits, notes, sample }, t = today();
    const st = seedTasks().map((x) => ({ ...x, id: uid(), seed: true }));
    const sh = seedHabits().filter((h) => !habits.some((y) => y.name === h.name)).map((h) => ({ ...h, id: uid(), seed: true }));
    setTasks((ts) => [...ts.filter((x) => !x.seed), ...st]); setHabits((hs) => [...hs, ...sh]);
    setNotes((n) => (String(n[t] || "").includes(SAMPLE_NOTE) ? n : { ...n, [t]: n[t] ? SAMPLE_NOTE + "\n" + n[t] : SAMPLE_NOTE }));
    setSample(sampleHistory()); store.set("sampleDone", false); setSampleDone(false);
    notify("Örnek veriler yüklendi · Bugün sayfasından tek dokunuşla temizleyebilirsin", { label: "Geri Al", run: () => { setTasks(prev.tasks); setHabits(prev.habits); setNotes(prev.notes); setSample(prev.sample); store.set("sampleDone", true); setSampleDone(true); } }, "ok");
  };
  const refresh = () => { setFocus(today()); notify("Güncellendi", null, "ok"); };

  useEffect(() => { try { document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#000000" : "#ffffff"); document.documentElement.style.background = document.body.style.background = dark ? "#000" : "#fff"; } catch {} }, [dark]);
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
    { label: "Dosya", items: [{ label: "Yeni Plan", k: "⌘N", run: () => act.create() }, { label: "Bugüne Plan Ekle", run: () => act.create({ date: today() }) }, { label: "Şablonlar…", run: () => act.templates() }, { label: "Odak Sayacı…", run: () => act.focus() }, { sep: true }, { label: "Yedeği Kopyala", run: exportData }] },
    { label: "Düzen", items: [{ label: "Geri Al", k: "⌘Z", disabled: !undo.current.length, run: restore }, { sep: true }, { label: "Ara…", k: "⌘K", run: () => setSpot(true) }] },
    { label: "Görünüm", items: [{ label: "Hafta", check: view === "takvim" && calMode === "hafta", run: () => { setCalMode("hafta"); go("takvim"); } }, { label: "Ay", check: view === "takvim" && calMode === "ay", run: () => { setCalMode("ay"); go("takvim"); } }, { sep: true },
      { label: side ? "Kenar Çubuğunu Gizle" : "Kenar Çubuğunu Göster", run: () => setSide((s) => !s) }] },
    { label: "Git", items: [{ label: "Geri", k: "⌘[", disabled: hist.i === 0, run: back }, { label: "İleri", k: "⌘]", disabled: hist.i >= hist.list.length - 1, run: fwd }, { sep: true },
      ...ORDER.slice(0, 6).map((k, i) => ({ label: VIEWS[k].label, k: `⌘${i + 1}`, check: view === k, run: () => go(k) }))] },
    { label: "Pencere", items: [{ label: "Küçült", k: "⌘M", run: () => setMin(true) }, { label: zoom ? "Önceki Boyuta Dön" : "Büyüt", run: () => setZoom((z) => !z) }] },
    { label: "Yardım", items: [{ label: "İpuçları", run: () => go("ipuclari") }, { label: "Klavye Kısayolları", run: () => notify("⌘K Ara/Ekle · ⌘N Yeni · ⌘Z Geri Al · ⌘1–8 Sayfalar") }] },
  ];

  const lights = <Lights onClose={() => setMin(true)} onMin={() => setMin(true)} onZoom={() => setZoom((z) => !z)} />;
  const openDay = (d) => { setFocus(d); setCalMode("hafta"); go("takvim"); };
  const page = {
    bugun: <TodayPage onClearSample={!sampleDone && (tasks.some((x) => x.seed) || habits.some((h) => h.seed || SEED_HABITS.includes(h.name) && Object.keys(h.log || {}).length > 3)) ? clearSample : null} tasks={tasks} lists={lists} act={act} gev={{ tasks: tasksG, lists: listsG, act: actG }} go={go} counts={counts} openDay={openDay} prefs={prefs} habits={habitsA} notes={notes} />,
    takvim: <LZ.CalendarPage tasks={tasksG} lists={listsG} act={actG} focus={focus} setFocus={setFocus} mode={calMode} setMode={setCalMode} />,
    gorevler: <LZ.TasksPage tasks={tasks} lists={lists} act={act} listId={sub} />,
    aliskanliklar: <LZ.HabitsRing habits={habits} setHabits={setHabits} notify={notify} oneTap={!!prefs.hbOneTap} />,
    verimlilik: <LZ.ProductivityPage counts={counts} tasks={tasks} lists={lists} openDay={openDay} archive={archive} habits={habitsA} notes={notes} focusLog={focusLog} act={act} />,
    notlar: <LZ.NotesPage notes={notes} setNotes={setNotes} tasks={tasks} lists={lists} noteDay={noteDay} setNoteDay={setNoteDay} act={act} />,
    ipuclari: <LZ.Tips />,
    ayarlar: <LZ.Settings pwa={pwa} push={push} acct={acct} gcal={gcal} drive={drive} prefs={prefs} setPrefs={setPrefs} clearSample={clearSample} loadSample={loadSample} exportData={exportData} importData={importData} downloadBackup={downloadBackup} applyBackup={applyBackup} resetAll={resetAll} archive={archiveApi} cloudSize={cloudSize} />,
  }[view];
  const V = VIEWS[view];
  const title = view === "gorevler" && sub ? lists.find((l) => l.id === sub)?.name || V.label : V.label;
  const subtitle = view === "bugun" ? `${pd(today()).getDate()} ${AY_L[pd(today()).getMonth()]} ${GUN_L[dow(today())]}` : view === "takvim" ? (calMode === "ay" ? "Ay görünümü" : "Hafta görünümü") : "Akış";

  const selV = { on: !!pickIds, ids: pickIds, toggle: (id) => setPickIds((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n.size ? n : null; }), long: (id) => (pickIds ? null : setActSheet([id])) };
  return (
    <SelCtx.Provider value={selV}>
    <div className={`desk ts-${prefs.textSize || "m"} pg-${String(route || "bugun").split(":")[0]} cb-${prefs.cardBorder || "ince"} ${dark ? "theme-dark" : "theme-light"} ${settled ? "settled" : ""} ${run ? "focusing" : ""} ${drawer ? "drawer" : ""} ${pwa.standalone ? "standalone" : ""} side-tint main-black glass-cam side-glass`} style={{ "--acc": "#0A84FF" }}>
      <MenuBar menus={menus} clock={clock} />
      <div className={`window ${zoom ? "zoom" : ""} ${side ? "" : "noside"} ${min ? "min" : ""}`}>
        <Sidebar route={route} go={go} tasks={tasks} lists={lists} setLists={setLists} habits={habitsA} counts={counts} openLists={openLists} setOpenLists={setOpenLists} lights={lights} notify={notify} acct={acct} editList={(id) => { setDrawer(false); setEditL(id); }} />
        <div className="scrim" onClick={() => setDrawer(false)} />
        <DrawerCtx.Provider value={openDrawer}><main className="main">
          <div className="toolbar">
            {!side && <div className="hide-narrow" style={{ marginRight: 6 }}>{lights}</div>}
            <button className="tb menu-btn" onClick={() => { setDrawer(true); hideTip(); }} aria-label="Menü"><LuMenu size={17} /></button>
            {menuTip && <div className="menu-tip" role="note" onClick={hideTip}><b>Listeler ve Ayarlar burada</b><span>Dokun ya da ekranın solundan çek · Ayarlar sağ üstteki profilde de var</span></div>}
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
              {!online && <span className="off-ind" role="status" aria-label="Çevrimdışı" title="Çevrimdışısın — değişiklikler bu cihazda saklanıyor"><LuCloudOff size={17} /></span>}
              {acct.user ? (
                <>{acct.user.verified && (acct.status.k === "err" || !online) && <button className="acct-alert" onClick={(e) => { const r = e.currentTarget.nextSibling.getBoundingClientRect(); setMeMenu({ left: Math.max(8, r.right - 240), top: r.bottom + 6 }); }} title={!online ? "İnternet bağlantısı yok; değişiklikler bu cihazda saklanıyor, bağlanınca eşitlenir" : acct.status.m || "Bulutla eşitlenemedi"}><LuCloudOff size={13} strokeWidth={2.4} /><span>{!online ? "Çevrimdışı" : "Eşitlenemedi"}</span></button>}
                <button className={`acct-btn ${!acct.user.verified || acct.status.k === "err" || !online ? "warn" : ""}`} aria-label="Hesap" title={acct.user.email || acct.user.name}
                  onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMeMenu({ left: Math.max(8, r.right - 240), top: r.bottom + 6 }); }}>
                  <span className="av-ring"><span className="av pro">{acct.user.photo ? <img src={acct.user.photo} alt="" referrerPolicy="no-referrer" /> : initialsOf(acct.user)}</span></span>
                  <span className="acct-n hide-narrow">{acct.user.name || acct.user.email}</span>
                  <LuChevronDown className="acct-chev hide-narrow" size={13} strokeWidth={2.4} />
                </button></>
              ) : (
                <button className="acct-btn guest" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMeMenu({ left: Math.max(8, r.right - 240), top: r.bottom + 6 }); }} aria-label="Giriş yap ve ayarlar"><span className="av-ring"><span className="av pro"><LuUser size={14} strokeWidth={2.2} /></span></span><span className="acct-n">{acct.user === undefined ? "…" : "Giriş yap"}</span></button>
              )}
            </div>
          </div>
          <Scroller key={view === "takvim" ? "takvim" : route} dir={hist.dir} onRefresh={refresh}><Suspense fallback={<div className="lz-wait" aria-busy="true" />}>{page}</Suspense></Scroller>
          <TabBar view={view} go={go} badge={openToday} />
          {run && fpop !== "run" && <FocusBar run={run} ctl={focusCtl} open={() => setFpop("run")} />}
          {sheet && <TaskSheet onTemplates={() => { setSheet(null); act.templates(); }} ai={{ on: act.aiOn, organize: act.aiOrganize }} init={sheet} lists={lists} close={() => setSheet(null)} onSave={saveSheet} onDelete={(id) => { act.remove(tasks.filter((x) => x.id === id)); setSheet(null); }} />}
        </main></DrawerCtx.Provider>
      </div>
      {min && <div className="dock"><button onClick={() => setMin(false)} aria-label="Akış'ı aç"><div className="appicon logo"><AppLogo size={48} /></div><span className="run" /></button></div>}
      {acctOpen && <AccountSheet close={() => setAcctOpen(false)} avail={sync.avail} notify={notify} />}
      {pushAsk && <PushAskSheet close={() => setPushAsk(false)} enable={async () => {
        setPushAsk(false);
        if (uidNow) { await setPush(true); return; }
        try { const r = await Notification.requestPermission(); setPushPerm(r); setPrefs((p) => ({ ...p, push: true }));
          notify(r === "granted" ? "Hesabınla giriş yapınca görev saatlerinde bu cihaza bildirim gelecek" : "Bildirim izni verilmedi; Ayarlar › Hatırlatmalar'dan sonra açabilirsin", r === "granted" ? { label: "Giriş Yap", run: () => setAcctOpen(true) } : null, r === "granted" ? "ok" : "app", r === "granted" ? "Bildirim izni verildi" : "Bildirimler kapalı");
        } catch { notify("Bu tarayıcı bildirim iznini desteklemiyor", null, "err"); }
      }} />}
      {acctSet && sync.user && <AccountSettingsSheet user={sync.user} close={() => setAcctSet(false)} notify={notify} signOut={acct.signOut} />}
      {meMenu && (
        <>
          <div className="spot-scrim" style={{ zIndex: 119 }} onMouseDown={() => setMeMenu(null)} />
          <MenuList cls="ctx mectx" style={meMenu} close={() => setMeMenu(null)} items={acct.user ? [
            { label: acct.user.email || acct.user.name, disabled: true },
            { sep: true },
            { label: "Ayarlar", run: () => go("ayarlar") },
            { label: "İpuçları", run: () => go("ipuclari") },
            { sep: true },
            { label: "Hesap Ayarları…", run: acct.settings },
            { label: "Çıkış Yap", danger: true, run: acct.signOut },
          ] : [
            { label: <span className="me-local"><LuSmartphone size={14} />Veriler yalnızca bu cihazda</span>, disabled: true },
            { label: "Yedek al (dosya)", run: downloadBackup },
            { label: "Giriş Yap…", run: acct.open },
            { sep: true },
            { label: "Ayarlar", run: () => go("ayarlar") },
            { label: "İpuçları", run: () => go("ipuclari") },
          ]} />
        </>
      )}
      {editL && lists.some((l) => l.id === editL) && <ListEdit id={editL} lists={lists} setLists={setLists} tasks={tasks} act={act} notify={notify} close={() => setEditL(null)}
        onDeleted={(id) => { if (route === "gorevler:" + id) go("gorevler"); }} />}
      {sync.mig && <GlassPop label="Verileri hesabına taşı" close={sync.skipMig}>
        <div className="bk">
          <b className="bk-t">Bu cihazdaki verileri hesabına taşıyalım mı?</b>
          <p className="bk-s">Giriş yapmadan önce bu cihaza {[sync.mig.n.t && `${sync.mig.n.t} görev`, sync.mig.n.h && `${sync.mig.n.h} alışkanlık`, sync.mig.n.d && `${sync.mig.n.d} günlük not`].filter(Boolean).join(", ")} girmişsin.{sync.mig.newAcct ? " Taşırsan hesabın örnek veriler yerine bunlarla başlar." : " Taşırsan hesabındaki verilerle birleştirilir, hiçbir şey silinmez."}</p>
          <button className="btn pri" onClick={sync.migrate}>Hesabıma taşı<small>Diğer cihazlarında da görünür</small></button>
          <button className="btn" onClick={sync.skipMig}>Taşıma<small>{sync.mig.newAcct ? "Hesap örnek verilerle başlar" : "Yalnızca hesaptaki veriler görünür"}</small></button>
        </div>
      </GlassPop>}
      {actSheet && <TaskActions ids={actSheet} tasks={tasks} lists={lists} act={act} close={(done) => { setActSheet(null); if (done === true) setPickIds(null); }} onPick={(id) => { setActSheet(null); setPickIds(new Set([id])); }} />}
      {pickIds && !actSheet && <SelBar ids={pickIds} tasks={tasks} act={act} clear={() => setPickIds(null)} more={() => setActSheet([...pickIds])} />}
      {fis && <Suspense fallback={null}><LZ.Receipt init={fis} tasks={tasks} habits={habitsA} notes={notes} lists={lists} counts={counts} focusLog={focusLog} act={act} notify={notify} close={() => setFis(null)} /></Suspense>}
      {tplOpen && <Suspense fallback={null}><LZ.Templates init={tplOpen} lists={lists} tpls={tpls} setTpls={setTpls} act={act} notify={notify} close={() => setTplOpen(null)} /></Suspense>}
      {fpop && (fpop !== "run" || run) && <FocusPanel run={fpop === "run" ? run : null} setup={fpop !== "run" ? fpop : null} def={prefs.focusMin || 25} task={tasks.find((x) => x.id === (run?.id || fpop.id || fpop.fin?.id))} ctl={focusCtl} act={act} close={() => setFpop(null)} />}
      {resched && <Reschedule tasks={tasks} lists={lists} act={act} close={() => setResched(false)} />}
      {spot && <Spotlight close={() => { setSpot(false); if (sInline) { setSInline(false); setSq(""); document.activeElement?.blur?.(); } }} tasks={tasks} lists={lists} go={go} act={act} inline={sInline} q={sq}  notes={notes} habits={habitsA} openNote={openNote} />}
      {note && (
        <div className="notif" role="status" key={note.id}>
          <div className="nicon" data-k={note.kind}>{note.kind === "err" ? <LuTriangleAlert size={17} /> : note.kind === "ok" ? <LuCheck size={18} strokeWidth={2.6} /> : note.kind === "bell" ? <LuBell size={17} /> : <AppLogo size={34} />}</div>
          <div style={{ minWidth: 0, flex: 1 }}><b>{note.title}</b><span>{note.m}</span></div>
          {note.action && !note.choices && <button className="btn" onClick={() => { const a = note.action; clearTimeout(nRef.current); setNote(null); a.run(); }}>{note.action.label}</button>}
          {note.choices && !note.open && <button className="btn" aria-expanded="false" onClick={() => { clearTimeout(nRef.current); setNote((n) => n && { ...n, open: true }); }}>{note.action.label}</button>}
          <button className="nclose" aria-label="Bildirimi kapat" onClick={() => { clearTimeout(nRef.current); setNote(null); }}><LuX size={15} strokeWidth={2.4} /></button>
          {note.choices && note.open && (
            <div className="nchoices" role="group" aria-label="Erteleme seçenekleri">
              {note.choices.map((c) => <button key={c.label} className="btn" onClick={() => { clearTimeout(nRef.current); setNote(null); c.run(); }}>{c.label}</button>)}
            </div>
          )}
          {!note.open && <div className="ntimer" style={{ animationDuration: note.choices ? "12s" : note.action ? "6s" : "3.2s" }} />}
        </div>
      )}
    </div>
    </SelCtx.Provider>
  );
}

createRoot(document.getElementById("root")).render(<App />);
// boşta kalınca diğer sayfaları önceden yükle, geçişte bekleme olmasın
(window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(() => lazyPages().catch(() => {}), { timeout: 4000 });

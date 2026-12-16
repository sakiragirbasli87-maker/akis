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
const REPEAT_L = { none: "Yok", daily: "Her gün", weekdays: "Hafta içi", weekend: "Hafta sonu", weekly: "Her hafta", monthly: "Her ay", yearly: "Her yıl" };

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

// @lazy{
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
// @lazy}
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
      const { raw, refs } = await act.aiOrganize(spokenTime(text));
      const ids = new Set(lists.map((l) => l.id));
      const RP = { gunluk: "daily", haftaici: "weekdays", haftasonu: "weekend", haftalik: "weekly", aylik: "monthly", yillik: "yearly" };
      const okD = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : null), okT = (v) => (/^\d{2}:\d{2}$/.test(v || "") ? v : null);
      const items = raw.map((r, i) => {
        const date = okD(r.tarih), time = okT(r.saat), prio = Math.max(-1, Math.min(2, Math.round(+r.oncelik) || 0));
        if (["degistir", "tamamla", "sil"].includes(r.tur)) {
          const x = refs[String(r.hedef || "").trim()]; if (!x) return null;
          const patch = {};
          if (r.tur === "degistir") {
            if (date && date !== x.date) patch.date = date;
            if (time && time !== x.time) { patch.time = time; if (!x.dur) patch.dur = act.defDur || 30; }
            const nb = String(r.yeni_baslik || "").trim(); if (nb && nb !== x.title) patch.title = nb.slice(0, 140);
            if (r.oncelik !== undefined && r.oncelik !== "" && prio !== (x.prio || 0)) patch.prio = prio;
            if (!Object.keys(patch).length) return null;
          }
          return { k: i, on: true, tur: r.tur, target: x, patch, title: x.title };
        }
        let tur = r.tur === "not" ? "not" : "gorev";
        const repeat = RP[r.tekrar] || "none"; if (repeat !== "none") tur = "gorev";
        const end = !time && date && okD(r.bitis) && r.bitis > date ? r.bitis : undefined; if (end) tur = "gorev";
        return { k: i, on: true, tur, end, dateSet: !!date, title: String(r.baslik || "").trim().slice(0, 140), date: date || (tur === "gorev" && (time || repeat !== "none") ? today() : null), time, repeat,
          dur: Math.max(0, Math.min(600, +r.sure || 0)), list: ids.has(r.liste) ? r.liste : (defList || "kisisel"), prio, icon: ICONS[r.ikon] ? r.ikon : null };
      }).filter((x) => x && x.title);
      const loc = parseQuick(text, lists, defList), g = items.filter((x) => x.tur === "gorev");
      if (loc.time && g.length === 1 && !g[0].time) { g[0].time = loc.time; g[0].date = g[0].date || loc.date; }
      if (loc.repeat !== "none" && g.length === 1 && (g[0].repeat === "none" || g[0].repeat === loc.repeat)) { g[0].repeat = loc.repeat; if (!g[0].dateSet && loc.date) g[0].date = loc.date; if (!g[0].time && loc.time) g[0].time = loc.time; }
      if (loc.time && !g.length && items.length === 1) Object.assign(items[0], { tur: "gorev", time: loc.time, date: items[0].date || loc.date, title: loc.title ? loc.title[0].toLocaleUpperCase("tr") + loc.title.slice(1) : items[0].title });
      items.forEach((x) => { if (x.tur === "gorev" && !x.time && !x.date) x.tur = "not"; }); // kural: saati ve günü olmayan şey nottur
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
      if (x.tur === "degistir") act.update(x.target.id, x.patch, `“${x.target.title}” güncellendi`);
      else if (x.tur === "tamamla") { if (!x.target.done) act.toggle(x.target.id); }
      else if (x.tur === "sil") act.remove([x.target]);
      else if (x.tur === "not") act.addNote(x.title, x.date || date || today());
      else act.add({ title: x.title, date: x.date || date || today(), time: x.time, dur: x.time ? x.dur || act.defDur || 30 : 0, list: x.list, prio: x.prio, repeat: x.repeat || "none", icon: x.icon, end: x.end });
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
            <button className={`chip btn-chip ${menu?.k === "date" ? "open" : ""}`} onClick={open("date")}><LuCalendar size={11} />{p.date ? dayLabel(p.date, true) + (p.end ? " – " + dayLabel(p.end, true) : "") : "Tarih yok"}<LuChevronDown size={10} className="cv" /></button>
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
            <div className="ai-h"><span className="ai-badge"><LuSparkles size={14} /></span><div><b>{ai.err ? "Düzenlenemedi" : `${ai.items.length} öneri`}</b><small>“{v.trim().slice(0, 80)}{v.trim().length > 80 ? "…" : ""}”</small></div></div>
            {ai.err && <p className="ai-err">{ai.err}<br /><span>Metni yine de normal şekilde ekleyebilirsin.</span>{ai.detail && <code className="ai-det">{ai.detail}</code>}</p>}
            {ai.items && <div className="ai-list">{ai.items.map((x) => ["degistir", "tamamla", "sil"].includes(x.tur) ? (
              <div key={x.k} className={`ai-row act ${x.tur} ${x.on ? "" : "off"}`}>
                <span className="ai-op">{{ degistir: "Değiştir", tamamla: "Tamamla", sil: "Sil" }[x.tur]}</span>
                <div className="ai-main">
                  <div className="ai-title"><span className="dot" style={{ background: L[x.target.list]?.color }} /><b className="ai-tt">{x.target.title}</b></div>
                  <div className="ai-meta">{x.tur === "degistir"
                    ? <>{[x.patch.title && "“" + x.patch.title + "”", (x.patch.date || x.patch.time) && `${dayLabel(x.patch.date || x.target.date || today(), true)}${(x.patch.time || x.target.time) ? " · " + (x.patch.time || x.target.time) : ""}`, x.patch.prio !== undefined && prioOf(x.patch.prio)[1]].filter(Boolean).join(" · ")}<span className="ai-was"> (önce: {x.target.date ? dayLabel(x.target.date, true) : "tarihsiz"}{x.target.time ? " · " + x.target.time : ""})</span></>
                    : x.tur === "tamamla" ? (x.target.done ? "Zaten tamamlanmış" : "Tamamlandı olarak işaretlenecek") : "Görev silinecek (Geri Al ile dönebilirsin)"}</div>
                </div>
                <button className="ai-x" onClick={() => aiSet(x.k, { on: !x.on })} aria-label={x.on ? "Çıkar" : "Geri al"}>{x.on ? <LuX size={14} /> : <LuRotateCcw size={13} />}</button>
              </div>) : (
              <div key={x.k} className={`ai-row ${x.on ? "" : "off"}`}>
                <div className="seg sm ai-kind">{[["gorev", "Görev"], ["not", "Not"]].map(([t, l]) => <button key={t} className={x.tur === t ? "on" : ""} onClick={() => aiSet(x.k, { tur: t })}>{l}</button>)}</div>
                <div className="ai-main">
                  <div className="ai-title">{x.tur === "gorev" && x.icon ? <IconTile k={x.icon} size={22} /> : <span className="dot" style={{ background: x.tur === "not" ? "var(--red)" : L[x.list]?.color }} />}
                    <input value={x.title} onChange={(e) => aiSet(x.k, { title: e.target.value })} aria-label="Başlık" /></div>
                  <div className="ai-meta">{x.tur === "gorev"
                    ? <>{dayLabel(x.date || date || today(), true)}{x.time ? " · " + x.time : ""} · {L[x.list]?.name || "Kişisel"}{x.end ? " – " + dayLabel(x.end, true) : ""}{x.repeat && x.repeat !== "none" ? " · ↻ " + REPEAT_L[x.repeat] : ""}{x.prio ? " · " + prioOf(x.prio)[1] : ""}</>
                    : <>{dayLabel(x.date || date || today(), true)} notuna eklenecek</>}</div>
                </div>
                <button className="ai-x" onClick={() => aiSet(x.k, { on: !x.on })} aria-label={x.on ? "Çıkar" : "Geri al"}>{x.on ? <LuX size={14} /> : <LuRotateCcw size={13} />}</button>
              </div>))}</div>}
            <div className="ai-f">
              <span className="ai-quota">Bugün {aiApi.stats().today.use}/{aiApi.stats().limit}</span>
              <button className="btn" onClick={() => setAi(null)}>Vazgeç</button>
              {ai.items ? <button className="btn pri" disabled={!ai.items.some((x) => x.on && x.title.trim())} onClick={aiAdd}>{(() => { const n = ai.items.filter((x) => x.on).length; const acts = ai.items.filter((x) => x.on && ["degistir", "tamamla", "sil"].includes(x.tur)).length; return acts && acts === n ? (n > 1 ? `${n} işlemi uygula` : "Uygula") : n > 1 ? `${n} kaydı uygula` : "Ekle"; })()}</button>
                : <button className="btn pri" onClick={() => { setAi(null); submit(); }}>Normal ekle</button>}
            </div>
          </div>
        </div>, box.current?.closest("[class*='theme-']") || document.body)}
    </div>
  );
}

/* Haftalık rapor: pazartesi–pazar; yerelde hesaplanır */
function weekReport({ tasks, habits = [], notes = {}, lists, counts = {}, ws }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i)), t = today(), we = days[6];
  const prevWs = addDays(ws, -7), cnt = (d) => counts[d] || 0;
  const doneBy = days.map(cnt), done = doneBy.reduce((a, b) => a + b, 0);
  const prevDone = Array.from({ length: 7 }, (_, i) => cnt(addDays(prevWs, i))).reduce((a, b) => a + b, 0);
  const inWeek = tasks.filter((x) => x.date >= ws && x.date <= we), due = inWeek.filter((x) => x.date <= t);
  const planned = due.length, plannedDone = due.filter((x) => x.done).length;
  const left = inWeek.filter((x) => !x.done && x.date <= t).sort(sortTasks);
  const busiest = doneBy.indexOf(Math.max(...doneBy));
  const byList = lists.map((l) => ({ ...l, n: inWeek.filter((x) => x.done && x.list === l.id).length })).filter((l) => l.n).sort((a, b) => b.n - a.n).slice(0, 3);
  const past = days.filter((d) => d <= t).length || 1;
  const hab = habits.map((h) => ({ name: h.name, color: h.color, n: days.filter((d) => h.log?.[d]).length })).sort((a, b) => b.n - a.n);
  const perfect = habits.length ? days.filter((d) => d <= t && habits.every((h) => h.log?.[d])).length : 0;
  const noteDays = days.filter((d) => (notes[d] || "").trim()).length;
  const nextWs = addDays(ws, 7), next = tasks.filter((x) => !x.done && x.date >= nextWs && x.date <= addDays(nextWs, 6)).sort(sortTasks);
  return { days, done, prevDone, doneBy, planned, plannedDone, rate: planned ? Math.round((plannedDone / planned) * 100) : null, left, busiest, byList, hab, past, perfect, noteDays, next, ws, we };
}
function WeeklyReport({ tasks, habits, notes, lists, counts, ws: ws0, onClose, act, inline }) {
  const [ws, setWs] = useState(ws0 || weekStart(today()));
  const r = weekReport({ tasks, habits, notes, lists, counts, ws });
  const max = Math.max(1, ...r.doneBy), cur = ws === weekStart(today());
  const diff = r.done - r.prevDone;
  const range = `${pd(r.ws).getDate()} ${AY_L[pd(r.ws).getMonth()]} – ${pd(r.we).getDate()} ${AY_L[pd(r.we).getMonth()]}`;
  const copy = () => {
    const txt = [`Haftalık rapor · ${range}`, `${r.done} görev tamamlandı${r.prevDone || r.done ? ` (geçen hafta ${r.prevDone})` : ""}`, r.rate != null ? `Planlananların %${r.rate}'i bitti (${r.plannedDone}/${r.planned})` : "", r.hab.length ? "Alışkanlıklar: " + r.hab.map((h) => `${h.name} ${h.n}/7`).join(", ") : "", r.left.length ? `Bitmeyen: ${r.left.slice(0, 5).map((x) => x.title).join(", ")}` : ""].filter(Boolean).join("\n");
    navigator.clipboard?.writeText(txt).then(() => act?.notify?.("Rapor kopyalandı", null, "ok")).catch(() => {});
  };
  return (
    <div className={`box wrep rise ${inline ? "inline" : ""}`} role="region" aria-label="Haftalık rapor">
      <div className="wr-h">
        <b><LuActivity size={15} />Haftalık rapor</b>
        <span className="wr-nav">
          <button className="dsum-b" onClick={() => setWs(addDays(ws, -7))} aria-label="Önceki hafta"><LuChevronLeft size={15} /></button>
          <em>{range}</em>
          <button className="dsum-b" disabled={cur} onClick={() => setWs(addDays(ws, 7))} aria-label="Sonraki hafta"><LuChevronRight size={15} /></button>
          <button className="dsum-b" onClick={copy} aria-label="Raporu kopyala" title="Kopyala"><LuCopy size={14} /></button>
          {onClose && <button className="dsum-b" onClick={onClose} aria-label="Raporu kapat"><LuX size={15} /></button>}
        </span>
      </div>
      <p className="dsum-hi">{r.done ? <>{cur ? "Bu hafta" : "O hafta"} <b>{r.done}</b> görev tamamladın{r.prevDone ? <>, geçen haftaya göre <span className={diff >= 0 ? "up" : "down"}>{diff >= 0 ? `${diff} fazla` : `${-diff} eksik`}</span></> : ""}.</> : cur ? "Bu hafta henüz tamamlanan görev yok." : "O hafta tamamlanan görev yok."}</p>
      <div className="wr-grid">
        <div className="wr-stat"><small>{cur ? "Bugüne kadar planlanan" : "Planlanan"}</small><b>{r.rate != null ? `%${r.rate}` : "—"}</b><span>{r.plannedDone}/{r.planned} bitti</span></div>
        <div className="wr-stat"><small>En verimli gün</small><b>{r.done ? GUN_L[r.busiest] : "—"}</b><span>{r.done ? `${r.doneBy[r.busiest]} görev` : ""}</span></div>
        <div className="wr-stat"><small>Tam alışkanlık günü</small><b>{habits?.length ? r.perfect : "—"}</b><span>{habits?.length ? `${r.past} günde` : ""}</span></div>
      </div>
      <div className="wr-bars" aria-label="Günlere göre tamamlanan">{r.days.map((d, i) => <span key={d} className={d === today() ? "is-today" : d > today() ? "future" : ""} title={`${GUN_L[i]}: ${r.doneBy[i]}`}><em style={{ height: Math.max(r.doneBy[i] ? 6 : 2, Math.round((r.doneBy[i] / max) * 44)) + "px" }} /><small>{GUN[i]}</small></span>)}</div>
      {r.hab.length > 0 && <div className="wr-sec"><h4>Alışkanlıklar</h4>{r.hab.map((h) => <div key={h.name} className="wr-hab"><span className="dot" style={{ background: h.color }} /><span className="nm">{h.name}</span><span className="pips">{r.days.map((d) => <i key={d} className={habits.find((x) => x.name === h.name)?.log?.[d] ? "on" : d > today() ? "fut" : ""} style={{ "--c": h.color }} />)}</span><b>{h.n}/7</b></div>)}</div>}
      {r.byList.length > 0 && <div className="wr-sec"><h4>Listeler</h4><div className="wr-lists">{r.byList.map((l) => <span key={l.id}><i style={{ background: l.color }} />{l.name} <b>{l.n}</b></span>)}</div></div>}
      {r.left.length > 0 && <div className="wr-sec"><h4>Bitmeyenler ({r.left.length})</h4><ul>{r.left.slice(0, 5).map((x) => <li key={x.id} onClick={() => act?.edit(x.id)}>{x.title}<small>{dayLabel(x.date, true)}</small></li>)}</ul>{act && cur && <button className="wr-act" onClick={() => act.postpone(r.left)}>Hepsini yarına ertele</button>}</div>}
      {r.next.length > 0 && <div className="wr-sec"><h4>Gelecek hafta</h4><p className="wr-p">{r.next.length} görev planlı{r.next[0] ? `; ilki ${dayLabel(r.next[0].date, true)}${r.next[0].time ? " " + r.next[0].time : ""} · ${r.next[0].title}` : ""}.</p></div>}
      {r.noteDays > 0 && <p className="wr-p muted">{r.noteDays} gün not yazdın.</p>}
    </div>
  );
}
/* Günün özeti: tamamen yerelde üretilir (Gemini/ses yok) */
function daySummary({ tasks, habits = [], notes = {}, lists }) {
  const t = today(), nm = nowMin(), hr = new Date().getHours();
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const td = tasks.filter((x) => x.date === t), open = td.filter((x) => !x.done), done = td.length - open.length;
  const timed = open.filter((x) => x.time).sort((a, b) => hm(a.time) - hm(b.time));
  const up = timed.filter((x) => hm(x.time) + (x.dur || 0) >= nm), missed = timed.filter((x) => hm(x.time) + (x.dur || 0) < nm);
  const loose = open.filter((x) => !x.time);
  const late = tasks.filter((x) => !x.done && x.date && x.date < t);
  const names = (arr, n = 3) => arr.slice(0, n).map((x) => x.title).join(", ") + (arr.length > n ? ` ve ${arr.length - n} tane daha` : "");
  const lines = [];
  lines.push({ k: "hi", text: (hr < 12 ? "Günaydın" : hr < 18 ? "İyi günler" : "İyi akşamlar") + "! " + (open.length ? `Bugün ${open.length} görevin var${done ? `, ${done} tanesini bitirdin` : ""}.` : td.length ? `Bugünün ${td.length} görevinin hepsini bitirdin. 🎉` : "Bugün için planlanmış görevin yok.") });
  if (up.length) {
    const [n0, ...rest] = up, s0 = hm(n0.time) - nm;
    lines.push({ k: "next", ic: "clock", text: `Sıradaki: ${n0.title}, saat ${n0.time}${s0 > 0 ? ` (${relMin(s0)} sonra)` : " (şimdi)"}.`, task: n0 });
    if (rest.length) lines.push({ k: "after", ic: "list", text: "Ardından: " + rest.slice(0, 3).map((x) => `${x.time} ${x.title}`).join(", ") + (rest.length > 3 ? ` ve ${rest.length - 3} tane daha` : "") + "." });
  }
  if (missed.length) lines.push({ k: "missed", ic: "warn", text: `Saati geçen ${missed.length} görev: ${names(missed, 2)}.` });
  if (loose.length) lines.push({ k: "loose", ic: "list", text: `Saati belirsiz: ${names(loose)}.` });
  if (late.length) lines.push({ k: "late", ic: "warn", text: `Önceki günlerden geciken ${late.length} görev var${late.length <= 2 ? ": " + names(late, 2) : ""}.` });
  if (habits.length) { const p = habits.filter((h) => !h.log?.[t]); lines.push({ k: "hab", ic: "flame", text: p.length ? `Bekleyen alışkanlıklar: ${p.slice(0, 4).map((h) => h.name).join(", ")}.` : "Bugünkü bütün alışkanlıklarını tamamladın." }); }
  const note = (notes[t] || "").split("\n").filter((l) => l.trim()).length;
  if (note) lines.push({ k: "note", ic: "note", text: `Bugünün notunda ${note} satır var.` });
  const tm = tasks.filter((x) => !x.done && x.date === addDays(t, 1)).sort(sortTasks);
  if (tm.length && hr >= 15) lines.push({ k: "tom", ic: "cal", text: `Yarın ${tm.length} görev var${tm[0].time ? `; ilki ${tm[0].time} ${tm[0].title}` : ""}.` });
  return lines;
}
function DaySummary({ tasks, habits, notes, lists, act, onClose }) {
  const lines = daySummary({ tasks, habits, notes, lists });
  const IC = { clock: LuClock, list: LuList, warn: LuTriangleAlert, flame: LuFlame, note: LuNotebookPen, cal: LuCalendar };
  const copy = () => { navigator.clipboard?.writeText(lines.map((l) => l.text).join("\n")).then(() => act.notify?.("Özet kopyalandı", null, "ok")).catch(() => {}); };
  return (
    <div className="box dsum rise" role="region" aria-label="Günün özeti">
      <div className="dsum-h"><b><LuSun size={15} />Günün özeti</b><span><button className="dsum-b" onClick={copy} aria-label="Özeti kopyala" title="Kopyala"><LuCopy size={14} /></button><button className="dsum-b" onClick={onClose} aria-label="Özeti kapat"><LuX size={15} /></button></span></div>
      <p className="dsum-hi">{lines[0].text}</p>
      {lines.length > 1 && <ul>{lines.slice(1).map((l) => { const I = IC[l.ic] || LuList; return <li key={l.k} className={l.ic === "warn" ? "warn" : ""} onClick={l.task ? () => act.edit(l.task.id) : undefined}><I size={14} /><span>{l.text}</span></li>; })}</ul>}
    </div>
  );
}
function TodayPage({ tasks, lists, act, go, counts, openDay, prefs, habits, notes }) {
  const t = today(), d = pd(t);
  const [sum, setSum] = useState(false);
  const hr = new Date().getHours(), lastWs = dow(t) === 0 && hr < 12 ? addDays(weekStart(t), -7) : weekStart(t);
  const repDue = (dow(t) === 6 && hr >= 17) || (dow(t) === 0 && hr < 12);
  const [rep, setRep] = useState(() => repDue && !store.get("wrSeen:" + lastWs, false));
  const closeRep = () => { store.set("wrSeen:" + lastWs, true); setRep(false); };
  return (
    <>
      <h1 className="rise" style={dly(0.5)}><PageMenu />Bugün</h1>
      <p className="sub-h rise" style={dly(0.55)}>{GUN_L[dow(t)]}, {d.getDate()} {AY_L[d.getMonth()]}{HOL[t] ? <> · <span style={{ color: "var(--red)" }}>{HOL[t]}</span></> : null}
        <button className={`sum-btn ${sum ? "on" : ""}`} onClick={() => setSum((v) => !v)} aria-expanded={sum}><LuSun size={13} />Günün özeti</button>{repDue && !rep && <button className="sum-btn wk" onClick={() => setRep(true)}><LuActivity size={13} />Haftalık rapor</button>}</p>
      {sum && <DaySummary tasks={tasks} habits={habits} notes={notes} lists={lists} act={act} onClose={() => setSum(false)} />}
      {rep && <WeeklyReport tasks={tasks} habits={habits} notes={notes} lists={lists} counts={counts} ws={lastWs} act={act} onClose={closeRep} />}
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
// @lazy{
function ProductivityPage({ counts, tasks, lists, openDay, archive = [], habits = [], notes = {} }) {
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
      <WeeklyReport tasks={tasks} habits={habits} notes={notes} lists={lists} counts={counts} inline />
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
  const allDay = (d) => tasks.filter((x) => !x.time && occursOn(x, d)).sort((a, b) => (b.end ? 1 : 0) - (a.end ? 1 : 0) || (a.date < b.date ? -1 : 1));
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
            {allDay(d).map((x) => <button key={x.id} className={`adt ${x.done ? "isdone" : ""} ${x.end ? `span ${d === x.date ? "s0" : ""} ${d === x.end ? "s1" : ""}` : ""} ${x.repeat === "yearly" ? "yearly" : ""}`} style={{ "--lc": L[x.list]?.color }} onClick={() => act.edit(x.id)}><Check on={x.done} color={L[x.list]?.color} onClick={() => act.toggle(x.id)} />{x.title}</button>)}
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
  const by = useMemo(() => {
    const m = {}, lo = addDays(first, 0), hi = addDays(first, 41);
    tasks.forEach((x) => {
      if (!x.date) return;
      (m[x.date] = m[x.date] || []).push(x);
      if (!x.time && x.end) for (let d = addDays(x.date, 1); d <= x.end && d <= hi; d = addDays(d, 1)) if (d >= lo) (m[d] = m[d] || []).push(x);
      if (x.repeat === "yearly") for (let y = +lo.slice(0, 4); y <= +hi.slice(0, 4); y++) { const d = y + x.date.slice(4); if (d > x.date && d >= lo && d <= hi) (m[d] = m[d] || []).push(x); }
    });
    Object.values(m).forEach((a) => a.sort((p, q) => (p.time ? 1 : 0) - (q.time ? 1 : 0) || sortTasks(p, q))); return m;
  }, [tasks, first]);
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
              {list.slice(0, 3).map((x) => <span key={x.id} className={`mi ${x.done ? "isdone" : ""} ${!x.time ? "allday" : ""}`} style={{ "--lc": L[x.list]?.color }}><i />{x.time && <em>{x.time}</em>}{x.icon && !x.time && <IconGlyph k={x.icon} size={10} />}{x.title}</span>)}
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
/* ═════════ ORTAK LİSTELER ═════════ */
const shId = () => Math.random().toString(36).slice(2, 10);
const initials = (n) => (n || "?").replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toLocaleUpperCase("tr")).join("") || "?";
function SharedList({ l, sa, me }) {
  const [txt, setTxt] = useState(""), [menu, setMenu] = useState(false), [open, setOpen] = useState(true);
  const items = l.items || [], left = items.filter((x) => !x.d), done = items.filter((x) => x.d);
  const add = () => {
    const parts = txt.split(/\s*[,;\n]\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 30); if (!parts.length) return;
    setTxt("");
    sa.edit(l.id, (d) => ({ items: [...(d.items || []), ...parts.map((t) => ({ id: shId(), t: t.slice(0, 200), d: false, by: me, at: Date.now() }))].slice(-300) }));
  };
  const toggle = (it) => sa.edit(l.id, (d) => ({ items: (d.items || []).map((x) => (x.id === it.id ? { ...x, d: !x.d, dby: !x.d ? me : null } : x)) }));
  const del = (it) => sa.edit(l.id, (d) => ({ items: (d.items || []).filter((x) => x.id !== it.id) }));
  const clear = () => { setMenu(false); sa.edit(l.id, (d) => ({ items: (d.items || []).filter((x) => !x.d) })); };
  const share = async () => {
    const url = sa.link(l.id), text = `“${l.name}” listesine katıl (Akış):`;
    try { if (navigator.share) { await navigator.share({ title: l.name, text, url }); return; } } catch (e) { if (e?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); sa.notify?.("Listeyi paylaşmak istediğin kişiye gönder", null, "ok", "Davet bağlantısı kopyalandı"); } catch { prompt("Davet bağlantısı:", url); }
  };
  const owner = l.owner === me, names = l.names || {};
  return (
    <div className="box shl rise">
      <div className="shl-h">
        <button className="shl-t" onClick={() => setOpen((o) => !o)} aria-expanded={open}><LuShoppingCart size={15} /><b>{l.name}</b><span className="shl-n">{left.length}</span></button>
        <span className="shl-av">{l.members.slice(0, 4).map((u) => <i key={u} title={names[u] || "Üye"} className={u === me ? "me" : ""}>{initials(names[u])}</i>)}</span>
        <button className="shl-b" onClick={share} aria-label="Davet et" title="Davet et"><LuUserPlus size={15} /></button>
        <span className="shl-menu"><button className="shl-b" onClick={() => setMenu((m) => !m)} aria-label="Liste seçenekleri"><LuEllipsis size={16} /></button>
          {menu && <div className="pop shl-pop" onMouseLeave={() => setMenu(false)}>
            {done.length > 0 && <button onClick={clear}>Alınanları temizle ({done.length})</button>}
            <button onClick={() => { setMenu(false); share(); }}>Davet bağlantısı</button>
            {owner ? <button className="danger" onClick={() => { setMenu(false); if (confirm(`“${l.name}” herkes için silinsin mi?`)) sa.remove(l.id); }}>Listeyi sil</button>
              : <button className="danger" onClick={() => { setMenu(false); if (confirm(`“${l.name}” listesinden ayrılmak istiyor musun?`)) sa.leave(l.id); }}>Listeden ayrıl</button>}
          </div>}</span>
      </div>
      {open && <>
        <div className="shl-add"><LuPlus size={15} /><input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Ekle — virgülle birden çok: süt, ekmek" aria-label={`${l.name} listesine ekle`} />{txt.trim() && <button className="btn pri sm" onClick={add}>Ekle</button>}</div>
        {!items.length && <p className="shl-empty">Liste boş. Eklediğin her şey diğer üyelerde anında görünür.</p>}
        <div className="shl-items">{[...left, ...done].map((it) => (
          <div key={it.id} className={`shl-it ${it.d ? "isdone" : ""}`}>
            <Check on={it.d} color="#30D158" onClick={() => toggle(it)} />
            <span className="shl-tx" onClick={() => toggle(it)}>{it.t}</span>
            {it.by !== me && names[it.by] && <small title={`${names[it.by]} ekledi`}>{initials(names[it.by])}</small>}
            <button className="shl-x" onClick={() => del(it)} aria-label={`${it.t} sil`}><LuX size={13} /></button>
          </div>))}</div>
      </>}
    </div>
  );
}
function SharedLists({ shared, sa, signIn }) {
  const [name, setName] = useState(""), [adding, setAdding] = useState(false), [busy, setBusy] = useState(false);
  const me = sa?.user?.uid;
  const create = async () => { if (busy) return; setBusy(true); try { await sa.create(name || "Alışveriş"); setName(""); setAdding(false); } catch {} setBusy(false); };
  return (
    <section className="shls">
      <div className="shls-h"><h3><LuUsers size={15} />Ortak listeler</h3>
        {sa?.on && !adding && <button className="sum-btn sh" onClick={() => setAdding(true)}><LuPlus size={13} />Yeni ortak liste</button>}</div>
      {!sa?.on ? <p className="shl-empty">Alışveriş listeni eşinle ya da arkadaşınla birlikte kullanmak için <button className="linkish" onClick={signIn}>giriş yap</button>. Diğer kişinin de Akış hesabı olmalı.</p>
        : <>
          {adding && <div className="box shl-new"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="Liste adı — örn. Ev alışverişi" maxLength={60} />
            <button className="btn" onClick={() => setAdding(false)}>Vazgeç</button><button className="btn pri" disabled={busy} onClick={create}>Oluştur</button></div>}
          {shared === null && <p className="shl-empty">Yükleniyor…</p>}
          {shared?.length === 0 && !adding && <p className="shl-empty">Henüz ortak listen yok. Bir liste oluştur, davet bağlantısını gönder; katılan herkes aynı listeyi anlık görür.</p>}
          {shared?.map((l) => <SharedList key={l.id} l={l} sa={sa} me={me} />)}
        </>}
    </section>
  );
}
function TasksPage({ tasks, lists, act, listId, shared, sharedAct, signIn }) {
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
      {(!list || list.id === "alisveris") && sharedAct && <SharedLists shared={shared} sa={{ ...sharedAct, notify: act.notify }} signIn={signIn} />}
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
function NotesPage({ notes, setNotes, tasks, lists, noteDay, setNoteDay, act }) {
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
  const taRef = useRef(null);
  // imleçteki satırı (ya da seçili metni) saat/gün çözümleyerek göreve çevirir, satırı nottan kaldırır
  const toTask = () => {
    const ta = taRef.current, v = val; if (!ta || !act) return;
    let a = ta.selectionStart ?? v.length, b = ta.selectionEnd ?? a, start, end;
    if (a !== b) { start = a; end = b; } else { start = v.lastIndexOf("\n", a - 1) + 1; end = v.indexOf("\n", a); if (end < 0) end = v.length; }
    const clean = v.slice(start, end).replace(/^\s*[•\-*–]\s*/, "").trim();
    if (!clean) { act.notify?.("Göreve çevirmek için bir satıra dokun ya da metin seç"); return; }
    const p = parseQuick(clean, lists, "kisisel");
    const title = (p.title || clean).replace(/^./, (c) => c.toLocaleUpperCase("tr"));
    const x = act.add({ ...p, title, date: p.date || d, dur: p.dur || 0 });
    const rest = (v.slice(0, start) + v.slice(end)).replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "");
    change(rest);
    act.notify?.(`Göreve çevrildi: ${title}`, { label: "Geri Al", run: () => { change(v); if (x) act.remove([x]); } }, "ok", x?.time ? `${dayLabel(x.date, true)} · ${x.time}` : dayLabel(x?.date || d, true));
  };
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
          <textarea ref={taRef} value={val} onChange={(e) => change(e.target.value)} placeholder="Bugün neler oldu? Aklındakileri yaz…" />
          <div className="ne-f"><span>{words} kelime</span>{act && val.trim() && <button className="ne-totask" onMouseDown={(e) => e.preventDefault()} onClick={toTask} title="İmleçteki satırı ya da seçili metni göreve çevirir"><LuListTodo size={14} />Satırı göreve çevir</button>}</div>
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
        <GeminiUsage />
        <div className="fr"><div className="l" style={{ color: "var(--red)" }}>Her şeyi sıfırla<small>Örnek verilerle baştan başlar</small></div><button className="btn" onClick={resetAll}>Sıfırla</button></div>
        <div className="fr"><div className="l">Sürüm<small>Yeni sürüm uygulama açılınca kendiliğinden yüklenir</small></div><span className="ver-tag">{APP_VER}</span></div>
      </div>
    </>
  );
}

/* Ayarlar › Arşiv: seçilen tarihten önce tamamlanan görevleri sıkıştırıp kaldır; geri yükle ya da sil */
function GeminiUsage() {
  const [st, setSt] = useState(() => aiApi.stats());
  useEffect(() => { const f = () => document.visibilityState === "visible" && setSt(aiApi.stats()); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  const max = Math.max(1, ...st.week.map((x) => x.req));
  const pct = Math.min(100, Math.round((st.today.use / st.limit) * 100));
  return (
    <div className="fr gem-use">
      <div className="l">Gemini kullanımı<small>Bu cihazdan giden istekler · günlük düzenleme sınırı {st.limit}</small></div>
      <div className="gu">
        <div className="gu-top"><b>{st.today.use}</b><span>/ {st.limit} bugün</span><i>{st.today.req} istek{st.today.err ? ` · ${st.today.err} hata` : ""}</i></div>
        <div className="gu-bar" aria-label={`Bugün ${st.today.use} / ${st.limit}`}><span style={{ width: pct + "%", background: pct > 85 ? "var(--red)" : pct > 60 ? "var(--orange)" : undefined }} /></div>
        <div className="gu-week" aria-label="Son 7 gün">{st.week.map((x) => <span key={x.d} title={`${dayLabel(x.d)}: ${x.req} istek`}><em style={{ height: Math.max(x.req ? 8 : 2, Math.round((x.req / max) * 34)) + "px" }} /><small>{GUN_L[dow(x.d)].slice(0, 2)}</small></span>)}</div>
        <div className="gu-m">Bu ay: {st.month.req} istek · {st.month.use} düzenleme{st.month.err ? ` · ${st.month.err} hata` : ""}</div>
      </div>
    </div>
  );
}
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
// @lazy}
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
          {!f.time && <div className="fld"><label>Bitiş:</label><div className="end-pick">
            <input type="date" aria-label="Bitiş günü" min={f.date || undefined} value={f.end || ""} onChange={(e) => set("end", e.target.value && e.target.value > f.date ? e.target.value : undefined)} />
            {f.end ? <><span className="end-n">{Math.round((pd(f.end) - pd(f.date)) / 864e5) + 1} gün</span><button className="end-x" onClick={() => set("end", undefined)} aria-label="Bitişi kaldır"><LuX size={13} /></button></> : <small>Birkaç gün sürüyorsa (tatil, seyahat)</small>}
          </div></div>}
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

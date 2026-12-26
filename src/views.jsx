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
  // 1 saatten az kalan görev: kare yanıp söner
  const soon = (x) => { if (x.done || x.date !== t || !x.time) return false; const d = hm(x.time) - nm; return d > 0 && d <= 60; };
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
            <button key={key} className={`sq v2 ${st} ${cur ? "cur" : ""} ${x.prio >= 2 ? "urg" : ""} arrive ${x.date !== t ? "other" : ""} ${hot === idx || pinIdx === idx ? "hot" : ""} ${leaving ? "leave" : ""} ${soon(x) ? "soon" : ""}`}
              style={{ ...dly(tick > 0 ? 0 : 1.0 + Math.max(0, idx) * 0.07), left: idx * step, "--lc": L[x.list]?.color, "--from": `${(N - idx) * step + 40}px` }} tabIndex={leaving ? -1 : 0}
              aria-label={`${x.title} ${dayLabel(x.date, true)} ${x.time || ""}`} onMouseEnter={() => setHot(idx)} onFocus={() => setHot(idx)} onBlur={() => setHot(-1)} onClick={() => setPin(pin === key ? null : key)}>
              <span className="sq-in" key={st}>{(() => {
                // kare içi: görevin ikonu; seçilmemişse başlıktan tahmin edilir
                const ic = taskIcon(x);
                if (ic?.emo) return <span className="sqemo">{ic.emo}</span>;
                if (ic) { const I = ic.I; return <I size={Math.round(SQ * 0.5)} strokeWidth={2.1} />; }
                return <span className="sqt big">{(x.title || "?").trim().charAt(0).toLocaleUpperCase("tr")}</span>;
              })()}</span>
              <span className="sqtime" aria-hidden="true">{x.time || (x.date !== t ? dayLabel(x.date, true).slice(0, 3) : "")}</span>
              {st === "d" && <span className="sqb ok" aria-hidden="true"><LuCheck size={10} strokeWidth={3.6} /></span>}
              {st === "m" && <span className="sqb tri" aria-hidden="true"><svg viewBox="0 0 24 22" width="18" height="17"><path d="M10.27 1.5a2 2 0 0 1 3.46 0l9.5 16.5a2 2 0 0 1-1.73 3H2.5a2 2 0 0 1-1.73-3z" fill="var(--orange)" stroke="var(--content)" strokeWidth="1.6" strokeLinejoin="round" /><path d="M12 7.2v6" stroke="#1c1c1f" strokeWidth="2.6" strokeLinecap="round" /><circle cx="12" cy="17" r="1.45" fill="#1c1c1f" /></svg></span>}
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
        {pinned && <TaskPop x={pinned} L={L} st={status(pinned, t, nm)} left={Math.max(24, Math.min(pinIdx * step + 8, rw - Math.min(rw < 500 ? 300 : 280, innerWidth - 24) + 24))} act={act} close={() => setPin(null)} />}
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
        <span>{x.gcal ? "Takvim" : "Liste"}</span><b>{x.gcal ? `Google · ${L[x.list]?.name || "Takvim"}` : L[x.list]?.name}</b>
        {x.repeat !== "none" && <><span>Tekrar</span><b>{REPEAT_L[x.repeat]}</b></>}
        {x.note && <><span>Not</span><b style={{ fontWeight: 400 }}>{x.note}</b></>}
        {x.foc > 0 && <><span>Odak</span><b>{relMin(x.foc)}</b></>}
      </div>
      {subsOf(x).length > 0 && <SubList x={x} act={act} color={L[x.list]?.color} ro={!!x.virt} />}
      {st === "r" && <div className="prog"><span style={{ width: `${Math.min(100, ((nowMin() - hm(x.time)) / x.dur) * 100)}%` }} /></div>}
      {x.gcal ? <div className="pop-f"><button className="btn" onClick={close}>Kapat</button>{x.link && <button className="btn pri" onClick={() => { close(); act.edit(x.id); }}>Google'da aç</button>}</div> :
      <div className="pop-f">
        <button className="btn" onClick={() => { close(); act.edit(x.id); }}><LuPencil size={11} />Düzenle</button>
        {!x.done && !x.virt && <button className="btn" onClick={() => { close(); act.postpone([x]); }}>Yarına</button>}
        <button className="btn pri" onClick={() => { close(); act.toggle(x.id); }}>{x.done ? "Geri Al" : "Tamamla"}</button>
      </div>}
      {!x.gcal && !x.done && !x.virt && act.focus && <button className="pop-foc" onClick={() => { close(); act.focus(x.id); }}><LuTimer size={14} />Odaklan</button>}
    </div>
  );
}
/* işaretlenebilir alt görevler: görev satırında, görev kutusunda */
const stopE = (e) => e.stopPropagation();
function SubList({ x, act, color, ro }) {
  return (
    <ul className="subl" onPointerDown={stopE} onClick={stopE} onDoubleClick={stopE} onContextMenu={stopE}>
      {subsOf(x).map((s) => <li key={s.id}><button className={s.d ? "on" : ""} disabled={ro} role="checkbox" aria-checked={!!s.d} onClick={() => act.subToggle(x.id, s.id)} style={{ "--cc": color || "var(--acc)" }}>
        <span className={`ck ${s.d ? "on" : ""}`} aria-hidden="true"><LuCheck size={11} strokeWidth={3.6} /></span><span className="sb-t">{s.t}</span></button></li>)}
    </ul>
  );
}
const SubChip = ({ x, open, onClick }) => { const n = subsOf(x).length; if (!n) return null; const d = subDone(x); return <button className={`subc ${d === n ? "full" : ""} ${open ? "open" : ""}`} onPointerDown={stopE} onDoubleClick={stopE} onClick={(e) => { e.stopPropagation(); onClick(); }} aria-expanded={open} aria-label={`Alt görevler: ${n} maddeden ${d} tamam`}><LuListChecks size={13} />{d}/{n}<LuChevronDown size={12} className="cv" /></button>; };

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
            <div className="rc-h"><TaskIcon x={x} color={L[x.list]?.color || "#8E8E93"} /><div style={{ minWidth: 0 }}><b>{x.title}</b><small>{x.time}–{mhm(s + x.dur)} · {L[x.list]?.name}</small></div>{act.focus && !x.gcal && <button className="rc-foc" onClick={() => act.focus(x.id)} aria-label={`${x.title}: odaklan`} title="Odaklan"><LuTimer size={18} /></button>}</div>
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
function useSwipe(onLeft, onRight, onLong) {
  const [dx, setDxS] = useState(0);
  const dxr = useRef(0), drag = useRef(null), lt = useRef(null), longed = useRef(false);
  const setDx = (v) => { dxr.current = v; setDxS(v); };
  const stopLong = () => { clearTimeout(lt.current); lt.current = null; };
  const h = {
    onPointerDown: (e) => {
      if (e.pointerType !== "touch") return;
      drag.current = { x: e.clientX, y: e.clientY, on: false }; longed.current = false;
      // 500 ms basılı tutma → eylem penceresi (iOS Safari contextmenu tetiklemediği için zamanlayıcı)
      if (onLong) { stopLong(); lt.current = setTimeout(() => { lt.current = null; longed.current = true; drag.current = null; navigator.vibrate?.(15); onLong(); }, 500); }
    },
    onPointerMove: (e) => {
      const d = drag.current; if (!d) return;
      const mx = e.clientX - d.x, my = e.clientY - d.y;
      if (Math.abs(mx) > 8 || Math.abs(my) > 8) stopLong();
      if (!d.on) { if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2) { d.on = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} } else if (Math.abs(my) > 10) { drag.current = null; return; } }
      if (d.on) { const v = Math.max(onLeft ? -140 : 0, Math.min(onRight ? 140 : 0, mx)); if (Math.abs(v) > 90 && Math.abs(dxr.current) <= 90) navigator.vibrate?.(8); setDx(v); }
    },
    onPointerUp: () => {
      stopLong();
      const d = drag.current; drag.current = null; if (!d?.on) return;
      if (dxr.current < -90) { setDx(-600); setTimeout(() => { onLeft(); setDx(0); }, 180); }
      else if (dxr.current > 90) { setDx(0); onRight(); }
      else setDx(0);
    },
  };
  h.onPointerCancel = h.onPointerUp;
  h.onContextMenu = onLong ? (e) => { if (e.nativeEvent?.pointerType === "touch" || longed.current || isTouch()) { e.preventDefault(); } } : undefined;
  // uzun basmadan sonra gelen tıklama yutulur
  const ate = () => { if (longed.current) { longed.current = false; return true; } return false; };
  return [dx, h, () => drag.current?.on, ate];
}

function TRow({ x, i, base, selected, q, L, st, act, onPointerSel, onCtx }) {
  const sc = React.useContext(SelCtx), picked = sc.on && sc.ids?.has(x.id);
  const [dx, h, dragging, ate] = useSwipe(sc.on ? null : () => act.remove([x]), sc.on ? null : () => act.toggle(x.id), () => sc.long(x.id));
  // saati yaklaşan (30 dk içinde) görev yavaşça yanıp söner; şu an süren görev hafif vurgulu kalır
  const until = !x.done && x.time && x.date === today() ? hm(x.time) - nowMin() : null;
  const hot = st === "r" ? "nowrow" : until != null && until >= 0 && until <= 30 ? "soonrow" : "";
  const [so, setSo] = useState(false);
  return (<>
    <tr className={`${selected || picked ? "sel" : ""} ${sc.on ? "picking" : ""} ${picked ? "picked" : ""} ${x.done ? "isdone" : ""} ${hot}`} style={{ "--rc": L[x.list]?.color || "var(--acc)",  ...(i < 24 ? dly(base + Math.min(i, 8) * 0.04) : { animation: "none" }), transform: dx ? `translateX(${dx}px)` : undefined, transition: dragging() ? "none" : undefined, "--sw": Math.min(1, -dx / 90), "--swr": Math.min(1, dx / 90) }}
      {...h} onClickCapture={(e) => { if (ate()) { e.stopPropagation(); e.preventDefault(); return; } if (sc.on) { e.stopPropagation(); e.preventDefault(); sc.toggle(x.id); } }}
      onClick={(e) => { if (dx) return; isTouch() ? act.edit(x.id) : onPointerSel(e, x.id); }} onDoubleClick={() => act.edit(x.id)}
      onContextMenu={(e) => { e.preventDefault(); if (isTouch()) return; onCtx(e, x); }}>
      <td className="firstc"><span className="swok"><LuCheck size={15} strokeWidth={3} />{x.done ? "Geri Al" : "Tamamla"}</span>
        <div className="nm"><Check on={x.done} color={L[x.list]?.color} onClick={() => act.toggle(x.id)} /><span className="nmt">{x.icon && <IconGlyph k={x.icon} />}<Hl text={x.title} q={q} /></span><SubChip x={x} open={so} onClick={() => setSo((o) => !o)} /><Prio n={x.prio} />{x.repeat !== "none" && <LuRepeat size={11} className="rep" />}</div>
      </td>
      <td className="col-hide"><span className="lchip"><span className="dot" style={{ background: L[x.list]?.color }} />{L[x.list]?.name}</span></td>
      <td className={`lastc ${st === "m" ? "late" : ""}`}>{x.date ? `${dayLabel(x.date, true)}${x.time ? " " + x.time : ""}` : "—"}<span className="swdel"><LuTrash2 size={15} />Sil</span></td>
    </tr>
    {so && subsOf(x).length > 0 && <tr className="sub-tr"><td colSpan={isNarrow() ? 2 : 3}><SubList x={x} act={act} color={L[x.list]?.color} /></td></tr>}
  </>);
}

const TABS = [["bugun", "Bugün"], ["tumu", "Tümü"], ["bitti", "Tamamlanan"]];
function TaskTable({ tasks, lists, act, base = 2.2, defTab = "bugun" }) {
  useNow(20000);
  const [tab, setTab] = useState(defTab === "yakin" || defTab === "gecikmis" ? "bugun" : defTab);
  const [sel, setSel] = useState([]);
  const [anchor, setAnchor] = useState(null);
  const [q, setQ] = useState("");
  const [ctx, setCtx] = useState(null);
  const wrap = useRef(null);
  const t = today(), nm = nowMin();
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const rows = useMemo(() => tasks.filter((x) => {
    const st = status(x, t, nm);
    const ok = { bugun: x.date === t && !x.done, yakin: !x.done && x.date && x.date > t && x.date <= addDays(t, 7), gecikmis: st === "m", tumu: true, bitti: x.done }[tab];
    return ok && (!q || lower(x.title).includes(lower(q)));
  }).sort(tab === "bitti" ? (a, b) => (b.doneAt || 0) - (a.doneAt || 0) : sortTasks), [tasks, tab, q]);
  const ids = rows.map((r) => r.id);
  useEffect(() => setSel((s) => s.filter((id) => ids.includes(id))), [tasks, tab, q]);
  // büyük listelerde hepsini birden çizme: önce 60 satır, sonra "Daha fazla göster"
  const [lim, setLim] = useState(60);
  useEffect(() => setLim(60), [tab, q]);
  useEffect(() => { if (!ctx) return; const off = () => setCtx(null); addEventListener("pointerdown", off); addEventListener("scroll", off, true); return () => { removeEventListener("pointerdown", off); removeEventListener("scroll", off, true); }; }, [ctx]);
  const counts = useMemo(() => Object.fromEntries(TABS.map(([k]) => [k, tasks.filter((x) => { const st = status(x, t, nm); return { bugun: x.date === t && !x.done, yakin: !x.done && x.date && x.date > t && x.date <= addDays(t, 7), gecikmis: st === "m", tumu: true, bitti: x.done }[k]; }).length])), [tasks]);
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
      wrap.current?.querySelectorAll("tbody tr:not(.sub-tr)")[n]?.scrollIntoView({ block: "nearest" });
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
        { label: "Odaklan…", disabled: ctx.r.done, run: () => act.focus(ctx.r.id) }, { label: "Yarına Ertele", disabled: ctx.r.done, run: () => act.postpone([ctx.r]) }, { label: "Çoğalt", run: () => act.dup([ctx.r]) }, { sep: true },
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
  // görev ↔ not geçişinde boy sıçramasın: çip alanı yumuşakça büyür/küçülür
  const chipsRef = useRef(null), chipsH = useRef(0), prevNote = useRef(isNote);
  useLayoutEffect(() => {
    const el = chipsRef.current; if (!el) { chipsH.current = 0; return; }
    const h = el.offsetHeight, from = chipsH.current;
    if (prevNote.current !== isNote && from && from !== h && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.overflow = "hidden"; el.style.height = from + "px"; el.offsetHeight;
      el.style.transition = "height .26s cubic-bezier(.2,.8,.2,1)"; el.style.height = h + "px";
      const done = () => { el.style.height = el.style.transition = el.style.overflow = ""; el.removeEventListener("transitionend", done); };
      el.addEventListener("transitionend", done); setTimeout(done, 400);
    }
    prevNote.current = isNote; chipsH.current = h;
  });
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
    else {
      const { alsoDates, ...one } = p;
      act.add({ ...one, dur: p.time ? p.dur || act.defDur || 30 : 0 });
      // "pazartesi ve çarşamba yüzme": her gün için ayrı görev (aynı saat ve tekrar)
      if (alsoDates?.length && p.date === p0?.date) alsoDates.forEach((d) => act.add({ ...one, date: d, dur: p.time ? p.dur || act.defDur || 30 : 0 }));
    }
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
        <div className="qa-chips" ref={chipsRef}>
          <button className={`chip btn-chip ${menu?.k === "list" ? "open" : ""}`} onClick={open("list")}><span className="dot" style={{ background: L[curK]?.color }} />{L[curK]?.name}<LuChevronDown size={10} className="cv" /></button>
          {!isNote && <>
            <button className={`chip btn-chip ${menu?.k === "date" ? "open" : ""}`} onClick={open("date")}><LuCalendar size={11} />{p.date ? dayLabel(p.date, true) + (p.end ? " – " + dayLabel(p.end, true) : "") + (p.alsoDates?.length && p.date === p0?.date ? " + " + p.alsoDates.map((d) => GUN[dow(d)]).join(", ") : "") : "Tarih yok"}<LuChevronDown size={10} className="cv" /></button>
            <button className={`chip btn-chip ${p.time ? "" : "ghost"} ${menu?.k === "time" ? "open" : ""}`} onClick={open("time")}><LuClock size={11} />{p.time ? `${p.time} · ${relMin(p.dur || act.defDur || 30)}` : "Saat"}<LuChevronDown size={10} className="cv" /></button>
            <button className="chip btn-chip qa-adv" onClick={() => { act.create({ ...p, title: p.title || v.trim(), dur: p.time ? p.dur || act.defDur || 30 : act.defDur || 30 }); setV(""); setOv({}); setMenu(null); setKind(null); }} title="Tüm ayarlar: ikon, süre, liste, öncelik, tekrar, not" aria-label="Gelişmiş seçenekler"><LuSlidersHorizontal size={11} />Gelişmiş</button>
            <button className={`chip btn-chip ${menu?.k === "prio" ? "open" : ""}`} onClick={open("prio")}><PrioIcon n={p.prio} size={11} />{prioOf(p.prio)[1]}<LuChevronDown size={10} className="cv" /></button>
            <button className={`chip btn-chip ${p.repeat !== "none" ? "" : "ghost"} ${menu?.k === "repeat" ? "open" : ""}`} onClick={open("repeat")}><LuRepeat size={11} />{p.repeat !== "none" ? REPEAT_L[p.repeat] : "Tekrar"}<LuChevronDown size={10} className="cv" /></button>
          </>}
          <button className="btn pri qa-add" onClick={submit}>{isNote ? "Nota Ekle" : "Ekle"}</button>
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
  // yalnızca görevler: günlük sayılardan alışkanlık işaretleri çıkarılır (alışkanlıklar ayrı satırda)
  const prevWs = addDays(ws, -7), cnt = (d) => Math.max(0, (counts[d] || 0) - habits.filter((h) => h.log?.[d]).length);
  const doneBy = days.map(cnt), done = doneBy.reduce((a, b) => a + b, 0);
  // süren haftada geçen haftanın yalnızca aynı günleriyle kıyasla (Pazartesi sabahı yarım günü tam haftayla kıyaslama)
  const span = t >= ws && t <= we ? dow(t) + 1 : 7;
  const prevDone = Array.from({ length: span }, (_, i) => cnt(addDays(prevWs, i))).reduce((a, b) => a + b, 0);
  const inWeek = tasks.filter((x) => x.date >= ws && x.date <= we), due = inWeek.filter((x) => x.date <= t);
  const planned = due.length, plannedDone = due.filter((x) => x.done).length;
  const left = inWeek.filter((x) => !x.done && (x.date < t || (x.date === t && status(x, t, nowMin()) === "m"))).sort(sortTasks); // saati gelmemiş bugünkü görevler sayılmaz
  const busiest = doneBy.indexOf(Math.max(...doneBy));
  const byList = lists.map((l) => ({ ...l, n: inWeek.filter((x) => x.done && x.list === l.id).length })).filter((l) => l.n).sort((a, b) => b.n - a.n).slice(0, 3);
  const past = days.filter((d) => d <= t).length || 1;
  const hab = habits.map((h) => ({ name: h.name, color: h.color, n: days.filter((d) => h.log?.[d]).length })).sort((a, b) => b.n - a.n);
  const perfect = habits.length ? days.filter((d) => d <= t && habits.every((h) => h.log?.[d])).length : 0;
  const noteDays = days.filter((d) => (notes[d] || "").trim()).length;
  const nextWs = addDays(ws, 7), next = tasks.filter((x) => !x.done && x.date >= nextWs && x.date <= addDays(nextWs, 6)).sort(sortTasks);
  return { span, days, done, prevDone, doneBy, planned, plannedDone, rate: planned ? Math.round((plannedDone / planned) * 100) : null, left, busiest, byList, hab, past, perfect, noteDays, next, ws, we };
}
// alttan açılan pencere açıkken sabit menü gizlenir; iOS'ta klavye açılınca pencere klavyenin üstüne çıkar
let sheetsUp = 0;
function useSwipeClose(close) {
  useBackClose(close);
  const ref = useRef(null), st = useRef(null);
  useEffect(() => {
    sheetsUp++; document.documentElement.classList.add("sheet-up");
    const vv = window.visualViewport;
    const lift = () => { const el = ref.current; if (!el || !vv) return; const kb = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)); el.style.setProperty("--kb", (kb > 60 ? kb : 0) + "px"); };
    vv?.addEventListener("resize", lift); vv?.addEventListener("scroll", lift);
    return () => { vv?.removeEventListener("resize", lift); vv?.removeEventListener("scroll", lift); if (--sheetsUp <= 0) { sheetsUp = 0; document.documentElement.classList.remove("sheet-up"); } };
  }, []);
  const end = (dy) => {
    const el = ref.current; st.current = null; if (!el) return;
    el.style.transition = "transform .22s cubic-bezier(.2,.8,.2,1)";
    if (dy > 90) { el.style.transform = "translateY(100%)"; setTimeout(close, 180); }
    else el.style.transform = "";
  };
  const h = {
    onPointerDown: (e) => { if (e.pointerType === "mouse" || e.target.closest("button")) return; st.current = { y: e.clientY, id: e.pointerId }; },
    onPointerMove: (e) => { const s0 = st.current, el = ref.current; if (!s0 || !el) return; const dy = Math.max(0, e.clientY - s0.y); if (dy > 4 && !s0.cap) { s0.cap = 1; try { e.currentTarget.setPointerCapture(s0.id); } catch {} } el.style.transition = "none"; el.style.transform = `translateY(${dy}px)`; },
    onPointerUp: (e) => { if (st.current) end(Math.max(0, e.clientY - st.current.y)); },
    onPointerCancel: () => st.current && end(0),
  };
  return [ref, h];
}
/* Günün özeti / haftalık rapor: Liquid Glass açılır pencere */
/* Listeyi düzenle: ad, renk, ikon, sıra; görevleri taşıyarak silme */
function ListEdit({ id, lists, setLists, tasks, act, notify, close, onDeleted }) {
  const l = lists.find((x) => x.id === id), i = lists.indexOf(l);
  const [name, setName] = useState(l.name), [del, setDel] = useState(false), [ip, setIp] = useState(false);
  const others = lists.filter((x) => x.id !== id && !x.gcal), [to, setTo] = useState(others[0]?.id);
  const open = tasks.filter((x) => x.list === id && !x.done), all = tasks.filter((x) => x.list === id);
  const patch = (p) => setLists((ls) => ls.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const saveName = () => { const v = name.trim(); if (v && v !== l.name) { patch({ name: v.slice(0, 40) }); notify(`Liste adı: ${v}`, null, "ok"); } };
  const moveBy = (d) => setLists((ls) => { const a = [...ls], j = a.findIndex((x) => x.id === id), k = j + d; if (k < 0 || k >= a.length) return ls; [a[j], a[k]] = [a[k], a[j]]; return a; });
  const remove = () => {
    const prevL = lists;
    if (all.length && to) act.bulkPatch(all.map((x) => x.id), { list: to }, `${all.length} görev “${lists.find((x) => x.id === to)?.name}” listesine taşındı`);
    setLists((ls) => ls.filter((x) => x.id !== id)); onDeleted?.(id); close();
    // tek Geri Al: liste ve taşınan görevler birlikte döner
    notify(all.length ? `“${l.name}” silindi · ${all.length} görev taşındı` : `“${l.name}” listesi silindi`, { label: "Geri Al", run: () => { setLists(prevL); if (all.length) act.undo(); } }, "ok");
  };
  return (
    <GlassPop label="Listeyi düzenle" close={() => { saveName(); close(); }}>
      <div className="le">
        <div className="le-h"><b>Listeyi düzenle</b></div>
        <label className="le-f"><span>Ad</span><input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /></label>
        <div className="le-l">Renk</div>
        <div className="le-c">{LIST_COLORS.map((c) => <button key={c} className={`le-sw ${c === l.color ? "on" : ""}`} style={{ background: c }} aria-label={`Renk ${c}`} aria-pressed={c === l.color} onClick={() => patch({ color: c })} />)}</div>
        <div className="le-l">İkon</div>
        <div className="le-r">
          <button className="chip le-ic" onClick={() => setIp((v) => !v)}>{hasIcon(l.icon) ? <IconGlyph k={l.icon} size={16} /> : <span className="dot" style={{ background: l.color }} />}{hasIcon(l.icon) ? "İkonu değiştir" : "İkon seç"}</button>
          {hasIcon(l.icon) && <button className="chip" onClick={() => patch({ icon: undefined })}>İkonu kaldır</button>}
        </div>
        {ip && <div className="le-ip"><IconPicker value={l.icon} hint={l.name} onPick={(k) => { patch({ icon: k || undefined }); setIp(false); }} /></div>}
        <div className="le-l">Sıra</div>
        <div className="le-r"><button className="chip" disabled={i <= 0} onClick={() => moveBy(-1)}><LuChevronUp size={16} />Yukarı</button><button className="chip" disabled={i >= lists.length - 1} onClick={() => moveBy(1)}><LuChevronDown size={16} />Aşağı</button></div>
        <div className="le-d">{!del
          ? <button className="btn danger-t" disabled={lists.length <= 1} onClick={() => setDel(true)}><LuTrash2 size={15} />Listeyi sil</button>
          : <div className="le-dq">
              {all.length ? <>
                <span>Bu listede {all.length} görev var{open.length ? ` (${open.length} açık)` : ""}. Görevler şu listeye taşınsın:</span>
                <div className="le-r">{others.map((o) => <button key={o.id} className={`chip ${to === o.id ? "on" : ""}`} aria-pressed={to === o.id} onClick={() => setTo(o.id)}><span className="dot" style={{ background: o.color }} />{o.name}</button>)}</div>
              </> : <span>“{l.name}” listesi silinsin mi?</span>}
              <div className="le-r end"><button className="btn" onClick={() => setDel(false)}>Vazgeç</button><button className="btn danger" onClick={remove}>{all.length ? "Taşı ve sil" : "Sil"}</button></div>
            </div>}</div>
      </div>
    </GlassPop>
  );
}
/* Uzun basma eylem penceresi (tek görev ya da seçili görevler) */
function TaskActions({ ids, tasks, lists, act, close, onPick }) {
  const xs = tasks.filter((x) => ids.includes(x.id)); if (!xs.length) return null;
  const one = xs.length === 1 ? xs[0] : null, t = today(), nm = nowMin(), wk = dow(t);
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const run = (f) => { close(true); f(); };
  const n = xs.length, lbl = one ? `“${one.title}”` : `${n} görev`;
  const move = (patch, msg) => run(() => act.bulkPatch(ids, patch, msg));
  const DATES = [...(nm < 18 * 60 + 45 ? [["Bu akşam", { date: t, time: "19:00", dur: 30 }]] : []), ["Yarın", { date: addDays(t, 1) }], ["Gelecek hafta", { date: addDays(t, 7 - wk) }]];
  const PR = [[2, "Yüksek"], [1, "Orta"], [0, "Normal"], [-1, "Düşük"]];
  return (
    <GlassPop label={one ? one.title : `${n} görev`} close={close}>
      <div className="ta">
        <div className="ta-h">{one ? <><span className="dot" style={{ background: L[one.list]?.color }} /><b>{one.title}</b></> : <b>{n} görev seçili</b>}</div>
        <div className="ta-row">
          <button className="ta-b" onClick={() => run(() => (one ? act.toggle(one.id) : act.bulkDone(ids)))}><LuCheck size={18} />{one?.done ? "Geri al" : "Tamamla"}</button>
          {one && <button className="ta-b" onClick={() => run(() => act.edit(one.id))}><LuPencil size={17} />Düzenle</button>}
          {one && !one.done && <button className="ta-b" onClick={() => run(() => act.focus(one.id))}><LuTimer size={17} />Odaklan</button>}
          <button className="ta-b" onClick={() => run(() => act.dup(xs))}><LuCopy size={17} />Çoğalt</button>
          <button className="ta-b del" onClick={() => run(() => act.remove(xs))}><LuTrash2 size={17} />Sil</button>
        </div>
        <div className="ta-l">Ertele</div>
        <div className="ta-c">
          {DATES.map(([l, p]) => <button key={l} className="chip" onClick={() => move((x) => ({ ...p, ...(p.time ? {} : { time: x.time }) }), `${lbl} → ${l.toLocaleLowerCase("tr")}`)}>{l}</button>)}
          <label className="chip rs-d">Tarih seç<input type="date" min={t} aria-label="Tarih seç" onChange={(e) => e.target.value && move({ date: e.target.value }, `${lbl} → ${dayLabel(e.target.value, true)}`)} /></label>
        </div>
        <div className="ta-l">Listeye taşı</div>
        <div className="ta-c">{lists.filter((l) => !l.gcal).map((l) => <button key={l.id} className={`chip ${one?.list === l.id ? "on" : ""}`} onClick={() => move({ list: l.id }, `${lbl} → ${l.name}`)}><span className="dot" style={{ background: l.color }} />{l.name}</button>)}</div>
        <div className="ta-l">Öncelik</div>
        <div className="ta-c">{PR.map(([p, l]) => <button key={p} className={`chip ${one && (one.prio || 0) === p ? "on" : ""}`} onClick={() => move({ prio: p }, `${lbl} · öncelik: ${l.toLocaleLowerCase("tr")}`)}>{l}</button>)}</div>
        {act.templates && <button className="btn ta-sel" onClick={() => run(() => act.templates({ from: xs }))}><LuLayoutTemplate size={16} />Şablon olarak kaydet</button>}
        {one && onPick && <button className="btn ta-sel" onClick={() => onPick(one.id)}><LuListChecks size={16} />Seç — birden çok görev için</button>}
      </div>
    </GlassPop>
  );
}
function SelBar({ ids, tasks, act, clear, more }) {
  const n = ids.size, xs = tasks.filter((x) => ids.has(x.id));
  return (
    <div className="selbar" role="toolbar" aria-label={`${n} görev seçili`}>
      <button className="sb-x" onClick={clear} aria-label="Seçimi bitir"><LuX size={18} /></button>
      <b>{n} seçili</b>
      <button className="sb-b" onClick={() => { act.bulkDone([...ids]); clear(); }}><LuCheck size={17} />Tamamla</button>
      <button className="sb-b" onClick={more}><LuEllipsis size={17} />Diğer</button>
      <button className="sb-b del" aria-label="Sil" onClick={() => { act.remove(xs); clear(); }}><LuTrash2 size={17} /></button>
    </div>
  );
}
/* Gecikmişleri yeniden planla: her satır için hızlı tarih seçimi, tek Geri Al */
function Reschedule({ tasks, lists, act, close }) {
  const t = today(), nm = nowMin();
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const [rows] = useState(() => tasks.filter((x) => !x.done && x.date && status(x, t, nm) === "m").sort(sortTasks));
  const [pick, setPick] = useState({});
  const wk = dow(t), weekend = wk < 5 ? addDays(t, 5 - wk) : wk === 5 ? addDays(t, 1) : addDays(t, 6), nextMon = addDays(t, 7 - wk);
  const OPTS = [["Bugün", t], ["Yarın", addDays(t, 1)], ["Hafta sonu", weekend], ["Gelecek hafta", nextMon], ["Tarihsiz", null]];
  const n = Object.keys(pick).length;
  const apply = (m) => { act.bulkDates(m); close(); };
  if (!rows.length) return <GlassPop label="Yeniden planla" close={close}><div className="rs-empty">Geciken görev yok, harika!</div></GlassPop>;
  return (
    <GlassPop label="Gecikmişleri yeniden planla" close={close}>
      <div className="rs">
        <div className="rs-h">
          <div><b>Yeniden planla</b><span>{rows.length} geciken görev</span></div>
          <button className="btn pri" onClick={() => apply(Object.fromEntries(rows.map((x) => [x.id, t])))}>Hepsini bugüne</button>
        </div>
        <ul className="rs-l">
          {rows.map((x) => {
            const v = x.id in pick ? pick[x.id] : undefined;
            return (
              <li key={x.id}>
                <div className="rs-t"><span className="dot" style={{ background: L[x.list]?.color }} /><b>{x.title}</b><em>{dayLabel(x.date, true)}{x.time ? ` · ${x.time}` : ""}</em></div>
                <div className="rs-o" role="group" aria-label={`${x.title} için yeni tarih`}>
                  {OPTS.map(([l, d]) => <button key={l} className={`chip ${v !== undefined && v === d ? "on" : ""}`} aria-pressed={v !== undefined && v === d} onClick={() => setPick((p) => ({ ...p, [x.id]: d }))}>{l}</button>)}
                  <label className={`chip rs-d ${v && !OPTS.some(([, d]) => d === v) ? "on" : ""}`}>
                    {v && !OPTS.some(([, d]) => d === v) ? dayLabel(v, true) : "Tarih seç"}
                    <input type="date" min={t} aria-label="Tarih seç" onChange={(e) => e.target.value && setPick((p) => ({ ...p, [x.id]: e.target.value }))} />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="rs-f">
          <button className="btn" onClick={close}>Vazgeç</button>
          <button className="btn pri" disabled={!n} onClick={() => apply(pick)}>{n ? `${n} görevi planla` : "Seçim yap"}</button>
        </div>
      </div>
    </GlassPop>
  );
}
function GlassPop({ label, close, children }) {
  const [swRef, swH] = useSwipeClose(close);
  const downOn = useRef(false); // uzun basmayı bırakınca gelen tıklama pencereyi kapatmasın: yalnızca arka planda başlayan dokunuş kapatır
  useEffect(() => { const k = (e) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [close]);
  return (
    <div className="gpop-wrap">
      <div className="gpop-scrim" onPointerDown={() => (downOn.current = true)} onClick={() => { if (downOn.current) close(); downOn.current = false; }} />
      <div ref={swRef} className="gpop" role="dialog" aria-modal="true" aria-label={label}>
        <div className="gpop-grab" {...swH}><span /></div>
        <div className="gpop-b">{children}</div>
      </div>
    </div>
  );
}
function WeeklyReport({ tasks, habits, notes, lists, counts, ws: ws0, act, inline, pop }) {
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
    <div className={pop ? "wrep in-pop" : `box wrep rise ${inline ? "inline" : ""}`} role={pop ? undefined : "region"} aria-label={pop ? undefined : "Haftalık rapor"}>
      <div className="wr-h">
        <b><LuActivity size={15} />Haftalık rapor</b>
        <span className="wr-nav">
          <button className="dsum-b" onClick={() => setWs(addDays(ws, -7))} aria-label="Önceki hafta"><LuChevronLeft size={15} /></button>
          <em>{range}</em>
          <button className="dsum-b" disabled={cur} onClick={() => setWs(addDays(ws, 7))} aria-label="Sonraki hafta"><LuChevronRight size={15} /></button>
          <button className="dsum-b" onClick={copy} aria-label="Raporu kopyala" title="Kopyala"><LuCopy size={14} /></button>
          {act?.receipt && <button className="dsum-b" onClick={() => act.receipt({ k: "hafta", ws })} aria-label="Fiş olarak göster" title="Fiş olarak göster"><LuReceiptText size={15} /></button>}
        </span>
      </div>
      <p className="dsum-hi">{r.done ? <>{cur ? "Bu hafta" : "O hafta"} <b>{r.done}</b> görev tamamladın{r.prevDone ? <>, {r.span < 7 ? "geçen haftanın aynı günlerine göre" : "geçen haftaya göre"} <span className={diff >= 0 ? "up" : "down"}>{diff >= 0 ? `${diff} fazla` : `${-diff} eksik`}</span></> : ""}.</> : cur ? "Bu hafta henüz tamamlanan görev yok." : "O hafta tamamlanan görev yok."}</p>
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
/* Akşam kapanışı: karar bekleyen her görev için Tamamla / Yarına / Tarih seç; "Günü kapat" hepsini uygular */
function DayClose({ tasks, act, onDone }) {
  const t = today(), nm = nowMin(), tm = addDays(t, 1);
  const [items] = useState(() => tasks.filter((x) => !x.done && x.date && !x.gcal && !x.virt && (x.date < t || (x.date === t && (!x.time || hm(x.time) + (x.dur || 0) < nm)))).sort(sortTasks));
  const [dec, setDec] = useState({});
  if (!items.length) return null;
  const set = (id, v) => setDec((d) => { const n = { ...d }; if (JSON.stringify(n[id]) === JSON.stringify(v)) delete n[id]; else n[id] = v; return n; });
  const close = () => { const m = {}; items.forEach((x) => (m[x.id] = dec[x.id] || { date: tm })); act.closeDay(m); onDone?.(); };
  const left = items.length - Object.keys(dec).length;
  return (
    <section className="dc" aria-label="Günü kapat">
      <div className="dc-h"><b>Karar bekleyenler</b><span>{items.length}</span></div>
      <ul className="dc-l">{items.map((x) => { const d = dec[x.id]; return (
        <li key={x.id} className={d?.done ? "ok" : d ? "mv" : ""}>
          <div className="dc-t"><b>{x.title}</b><em className={x.date < t ? "late" : ""}>{x.date < t ? dayLabel(x.date, true) : x.time ? `${x.time} geçti` : "bugün"}</em></div>
          <div className="dc-b">
            <button className={d?.done ? "on" : ""} aria-pressed={!!d?.done} onClick={() => set(x.id, { done: true })}><LuCheck size={16} strokeWidth={2.6} />Tamamla</button>
            <button className={d?.date === tm ? "on" : ""} aria-pressed={d?.date === tm} onClick={() => set(x.id, { date: tm })}>Yarına</button>
            <label className={d?.date && d.date !== tm ? "on" : ""}>{d?.date && d.date !== tm ? dayLabel(d.date, true) : "Tarih seç"}<input type="date" min={tm} aria-label={`${x.title} için tarih`} onChange={(e) => e.target.value && set(x.id, { date: e.target.value })} /></label>
          </div>
        </li>); })}</ul>
      <button className="btn pri dc-go" onClick={close}><LuMoon size={16} />Günü kapat</button>
      <p className="dc-n">{left ? `Karar vermediğin ${left} görev yarına taşınır.` : "Hepsi için karar verdin."} Tek dokunuşla geri alınabilir.</p>
    </section>
  );
}
/* Bugün sayfasında alışkanlık şeridi: tek dokunuşla işaretle */
function HabitStrip({ habits = [], act, go }) {
  const t = today();
  if (!habits.length || !act.habitToggle) return null;
  const done = habits.filter((h) => h.log?.[t]).length, all = done === habits.length;
  if (all) return (
    <button className="hstrip-done rise" onClick={() => go?.("aliskanliklar")}><LuCheck size={15} strokeWidth={3} />Hepsi tamam · {habits.length} alışkanlık</button>
  );
  return (
    <div className="hstrip rise" role="group" aria-label={`Bugünün alışkanlıkları: ${done}/${habits.length}`}>
      {habits.map((h) => { const on = !!h.log?.[t]; return (
        <button key={h.id} className={`hs ${on ? "on" : ""}`} style={{ "--c": h.color }} aria-pressed={on} aria-label={`${h.name}: ${on ? "yapıldı, geri almak için dokun" : "yapıldı olarak işaretle"}`} onClick={() => act.habitToggle(h.id)}>
          <span className="hs-r">{on ? <LuCheck size={18} strokeWidth={3} /> : <IconGlyph k={hasIcon(h.icon) ? h.icon : iconGuess(h.name) || "yildiz"} size={17} />}</span>
          <span className="hs-n">{h.name}</span>
        </button>); })}
    </div>
  );
}
function TodayPage({ tasks, lists, act, gev, go, counts, openDay, prefs, habits, notes, onClearSample }) {
  const t = today(), d = pd(t);
  // haftalık rapor yalnızca Pazar günü çıkar (o haftanın Pazartesi–Pazar özeti)
  const lastWs = weekStart(t);
  // boş rapor/özet ana sayfada hiç gösterilmez
  const wr = dow(t) === 6 ? weekReport({ tasks, habits, notes, lists, counts, ws: lastWs }) : null;
  const wrEmpty = !wr || (!wr.done && !wr.planned && !wr.hab.length && !wr.left.length && !wr.next.length);
  const repDue = dow(t) === 6 && !wrEmpty;
  // günün özeti her akşam 19:00–00:00 arası bir kez kendiliğinden açılır
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(i); }, []);
  const dsEmpty = !daySummary({ tasks, habits, notes, lists }).some((l) => l.k !== "hi" && l.k !== "note");
  const sumDue = new Date().getHours() >= 19 && !dsEmpty;
  const [rep, setRep] = useState(() => repDue && !store.get("wrSeen:" + lastWs, false));
  useEffect(() => { if (!repDue && rep) setRep(false); }, [repDue]);
  const [sum, setSum] = useState(false);
  useEffect(() => { if (!sumDue && sum) setSum(false); }, [sumDue]);
  useEffect(() => {
    if (!sumDue || rep || sum || store.get("dsSeen:" + t, false)) return;
    const k = setTimeout(() => setSum(true), 700); return () => clearTimeout(k);
  }, [sumDue, rep, sum, t]);
  const closeRep = () => { store.set("wrSeen:" + lastWs, true); setRep(false); };
  const closeSum = () => { store.set("dsSeen:" + t, true); setSum(false); };
  // özetler fiş olarak açılır (pencere app.jsx'te); kapanınca bu gün/hafta görüldü sayılır
  useEffect(() => { if (sum) act.receipt({ k: "gun", done: closeSum }); }, [sum]);
  useEffect(() => { if (rep) act.receipt({ k: "hafta", done: closeRep }); }, [rep]);
  return (
    <>
      <h1 className="rise" style={dly(0.5)}><PageMenu />Bugün</h1>
      <p className="sub-h rise" style={dly(0.55)}>{GUN_L[dow(t)]}, {d.getDate()} {AY_L[d.getMonth()]}{HOL[t] ? <> · <span style={{ color: "var(--red)" }}>{HOL[t]}</span></> : null}
        {sumDue && <button className={`sum-btn ${sum ? "on" : ""}`} onClick={() => setSum(true)} aria-haspopup="dialog"><LuSun size={13} />Günün özeti</button>}{repDue && !rep && <button className="sum-btn wk" onClick={() => setRep(true)}><LuActivity size={13} />Haftalık rapor</button>}</p>
      {onClearSample && <div className="sample-row rise" style={dly(0.58)}><span>Örnek verileri görüyorsun.</span><button className="sum-btn clr" onClick={onClearSample}><LuTrash2 size={13} />Örnek verileri temizle</button></div>}
      <div className="rise" style={{ ...dly(0.6), marginBottom: 20 }}><QuickAdd lists={lists} defList="kisisel" act={act} date={t} noteFirst placeholder="Bugüne ekle — örn. “16:30 kahve molası 15 dk”" /></div>
      <div className="row1">
        <DayFlow tasks={gev?.tasks || tasks} lists={gev?.lists || lists} act={gev?.act || act} go={go} />
        <UpNext tasks={gev?.tasks || tasks} lists={gev?.lists || lists} act={gev?.act || act} planCard={false} />
      </div>
      <TaskTable tasks={tasks} lists={lists} act={act} />
    </>
  );
}


/* ═════════ VERİMLİLİK ═════════ */
// @lazy{
/* Odak süresi: son 7 gün, bugünün ve haftanın toplamı, en çok çalışılan görevler */
function FocusBox({ log = {}, tasks, act }) {
  const t = today(), days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)), v = days.map((d) => log[d] || 0), max = Math.max(...v, 1);
  const wk = v.reduce((a, b) => a + b, 0), top = tasks.filter((x) => x.foc > 0).sort((a, b) => b.foc - a.foc).slice(0, 3);
  return (
    <div className="box chart-box foc-box rise" style={dly(0.28)}>
      <h2>Odak süresi <span>son 7 gün</span><button className="btn" onClick={() => act.focus()}><LuTimer size={14} />Başlat</button></h2>
      {wk ? <div className="foc-g">
        <div className="wbars sm" role="img" aria-label={`Son 7 günde ${relMin(wk)} odak`}>{days.map((d, i) => <div key={d} className={`wbar ${d === t ? "best" : ""}`} style={{ "--h": `${(v[i] / max) * 100}%`, "--i": i }}><em>{v[i] ? (v[i] < 60 ? v[i] : (Math.round(v[i] / 6) / 10).toString().replace(".", ",") + " sa") : ""}</em><span /><small>{GUN[dow(d)]}</small></div>)}</div>
        <div className="foc-s"><div><small>Bugün</small><b>{relMin(log[t] || 0)}</b></div><div><small>7 gün</small><b>{relMin(wk)}</b></div>
          {top.length > 0 && <ul>{top.map((x) => <li key={x.id}><span>{x.title}</span><b>{relMin(x.foc)}</b></li>)}</ul>}</div>
      </div> : <p className="foc-e">Bir görev için sayaç başlat; ne kadar odaklandığın burada birikir.</p>}
    </div>
  );
}
function ProductivityPage({ counts, tasks, lists, openDay, archive = [], habits = [], notes = {}, focusLog, act }) {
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
      <WeeklyReport tasks={tasks} habits={habits} notes={notes} lists={lists} counts={counts} act={act} inline />
      <div className="stat-row">
        {stats.map(([l, v, s, tr], i) => (
          <div key={l} className="box stat rise" style={dly(0.1 + i * 0.05)}>
            <small>{l}</small>
            <b>{Number.isInteger(v) ? <Num v={v} /> : String(v).replace(".", ",")}</b>
            <span className={tr || ""}>{s}</span>
          </div>
        ))}
      </div>
      <FocusBox log={focusLog} tasks={tasks} act={act} />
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
// resmî tatiller tek parça: "Kurban Bayramı Arifesi + 1–4. gün" → Kurban Bayramı, 15–19 Mayıs
const HOLS = (() => {
  const out = [];
  for (const d of Object.keys(HOL).sort()) for (const p of HOL[d].split(" · ")) {
    const n = p.replace(/ \d+\. Gün$/, "").replace(/ Arifesi \(yarım gün\)$/, ""), l = out.slice(-3).find((x) => x.n === n && diffDays(x.to, d) <= 1);
    if (l) l.to = d; else out.push({ n, from: d, to: d });
  }
  return out;
})();
function HolLine({ focus, start, mode, onPick }) {
  const t = today(), fd = pd(focus), m0 = `${fd.getFullYear()}-${pad(fd.getMonth() + 1)}-01`, m1 = addDays(m0, 31).slice(0, 8) + "01";
  const ref = mode === "ay" ? m0 : start > t ? start : t;
  const inMonth = mode === "ay" ? HOLS.filter((h) => h.to >= m0 && h.from < m1) : [];
  const show = inMonth.length ? inMonth : HOLS.filter((h) => h.to >= ref).slice(0, 1);
  const when = (h) => { const a = pd(h.from), b = pd(h.to); return h.from === h.to ? `${a.getDate()} ${AY_L[a.getMonth()]} ${GUN_L[dow(h.from)]}` : a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${AY_L[a.getMonth()]}` : `${a.getDate()} ${AY[a.getMonth()]} – ${b.getDate()} ${AY[b.getMonth()]}`; };
  const left = (h) => { const n = diffDays(t, h.from); return n > 1 && n <= 60 ? `${n} gün sonra` : n === 1 ? "yarın" : n <= 0 && h.to >= t ? "bugün" : ""; };
  if (!show.length) return null;
  return <div className="hol-line" aria-label="Resmî tatiller">{show.map((h) => <button key={h.n + h.from} onClick={() => onPick(h.from)}><i /><b>{h.n}</b><span>{when(h)}{left(h) && ` · ${left(h)}`}</span></button>)}</div>;
}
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
  // tekrarlayan görevler görünen aralıkta ileriye yansır (sanal örnekler; kaydedilmez, sayılara girmez)
  const [from, to] = mode === "ay" ? (() => { const d = pd(focus); d.setDate(1); const f = weekStart(ymd(d)); return [f, addDays(f, 41)]; })() : [start, addDays(start, cols - 1)];
  const tasksV = useMemo(() => withRepeats(tasks, from, to), [tasks, from, to]);
  const [vc, setVc] = useState(null); // sanal örnek için "Yalnız bu / Bu ve sonrakiler" seçimi
  const vid = (id) => typeof id === "string" && id.includes("@") && !id.startsWith("g:");
  const vx = (id) => tasksV.find((y) => y.id === id);
  const actV = {
    ...act,
    edit: (id) => (vid(id) ? setVc(vx(id)) : act.edit(id)),
    toggle: (id) => { if (!vid(id)) return act.toggle(id); const x = vx(id); if (x) act.occur(x.src, x.date, "done"); },
    postpone: (list) => (list.some((x) => x.virt) ? act.notify?.("Önce bu günü ayrı bir plan yap: Düzenle › Yalnız bu") : act.postpone(list)),
    update: (id, ...r) => (vid(id) ? setVc(vx(id)) : act.update(id, ...r)),
  };
  return (
    <div className="cal-page">
      <div className="cal-head rise">
        <h1 key={title} className="cal-title"><PageMenu />{title}</h1>
        <div className="cal-ctl">
          <div className="seg"><button className={mode === "hafta" ? "on" : ""} onClick={() => setMode("hafta")}>{cols === 7 ? "Hafta" : "3 Gün"}</button><button className={mode === "ay" ? "on" : ""} onClick={() => setMode("ay")}>Ay</button></div>
          <div className="navbtns"><button className="tb" onClick={() => step(-1)} aria-label="Önceki"><LuChevronLeft size={17} /></button><button className="btn" onClick={() => { setDir(today() < focus ? -1 : 1); setFocus(today()); }}>Bugün</button><button className="tb" onClick={() => step(1)} aria-label="Sonraki"><LuChevronRight size={17} /></button></div>
        </div>
      </div>
      <HolLine focus={focus} start={start} mode={mode} onPick={(d) => { setDir(d < focus ? -1 : 1); setFocus(d); }} />
      {mode === "ay" ? <MonthGrid key={title} dir={dir} focus={focus} tasks={tasksV} lists={lists} act={actV} openDay={(d) => { setFocus(d); setMode("hafta"); }} />
        : <WeekGrid key={start + cols} dir={dir} start={start} cols={cols} tasks={tasksV} lists={lists} act={actV} />}
      {vc && (
        <div className="gpop-wrap vchoice">
          <div className="gpop-scrim" onClick={() => setVc(null)} />
          <div className="gpop" role="dialog" aria-modal="true" aria-label="Tekrarlayan plan">
            <div className="gpop-b vc-b">
              <b className="vc-t"><LuRepeat size={15} /> {vc.title}</b>
              <span className="vc-s">{dayLabel(vc.date, true)}{vc.time ? ` · ${vc.time}` : ""} · {REPEAT_L[vc.repeat]}. Bu tekrarlayan bir plan; neyi değiştirmek istiyorsun?</span>
              <button className="btn" onClick={() => { setVc(null); act.occur(vc.src, vc.date, "one"); }}>Yalnız bu</button>
              <button className="btn" onClick={() => { setVc(null); act.occur(vc.src, vc.date, "rest"); }}>Bu ve sonrakiler</button>
              <button className="btn ghost" onClick={() => setVc(null)}>Vazgeç</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WeekGrid({ start, cols, tasks, lists, act, dir }) {
  // çakışan planlar (Apple/Google Takvim gibi): aynı anda başlayanlar yan yana bölünür,
  // sonradan başlayan çakışan plan biraz içeriden, tam genişlikte üste çizilir
  const lay = useMemo(() => {
    const m = {};
    for (let i = 0; i < cols; i++) {
      const d = addDays(start, i);
      const ev = tasks.filter((x) => x.time && x.date === d).map((x) => ({ id: x.id, s: hm(x.time), e: hm(x.time) + Math.max(x.dur || 30, 20) })).sort((a, b) => a.s - b.s || b.e - a.e);
      ev.forEach((x) => {
        const same = ev.filter((y) => Math.abs(y.s - x.s) < 15 && y.e > x.s && x.e > y.s);
        const under = ev.filter((y) => y.s <= x.s - 15 && y.e > x.s);
        x.dep = under.length ? Math.max(...under.map((y) => (m[y.id]?.d ?? 0) + 1)) : 0;
        m[x.id] = { l: same.indexOf(x), n: same.length, d: x.dep };
      });
    }
    return m;
  }, [tasks, start, cols]);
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
    if (x.gcal || x.virt) { if (!e.target.closest(".pop")) setPin(pin === x.id ? null : x.id); return; } // Google etkinliği: sürüklenmez, dokununca bilgi açılır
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
            {allDay(d).map((x) => <button key={x.id} className={`adt ${x.virt ? "virt" : ""} ${x.gcal ? "gc" : ""} ${x.done ? "isdone" : ""} ${x.end ? `span ${d === x.date ? "s0" : ""} ${d === x.end ? "s1" : ""}` : ""} ${x.repeat === "yearly" ? "yearly" : ""}`} style={{ "--lc": L[x.list]?.color }} onClick={() => act.edit(x.id)}>{x.gcal ? <LuCalendarDays size={11} className="gci" /> : <Check on={x.done} color={L[x.list]?.color} onClick={() => act.toggle(x.id)} />}{x.title}</button>)}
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
              const dg = drag && drag.id === x.id ? drag : null, ly = (!dg?.moved && lay[x.id]) || { l: 0, n: 1, d: 0 }, ind = Math.min(ly.d, 3) * (cols > 3 ? 12 : 10);
              const col = dg ? dg.col : days.indexOf(x.date), min = dg ? dg.min : hm(x.time), du = dg ? dg.dur : x.dur;
              const st = status(x, t, nm);
              const lc = L[x.list]?.color || "#8E8E93";
              return (
                <div key={x.id} className={`ev ${x.virt ? "virt" : ""} ${ly.n > 1 ? "split" : ""} ${ly.d ? "stacked" : ""} ${x.gcal ? "gc" : ""} ${x.done ? "isdone" : ""} ${dg?.moved ? "dragging" : ""} ${st === "r" ? "now" : ""} ${x.seed ? "" : "fresh"}`}
                  style={{ top: (min / 60) * HOUR_H + 1, height: Math.max(18, (Math.min(du, 1440 - min) / 60) * HOUR_H - 2), left: `calc(${(col / cols) * 100}% + 2px + ${ind}px + (${100 / cols}% - 5px - ${ind}px) * ${ly.l / ly.n})`, width: `calc((${100 / cols}% - 5px - ${ind}px) / ${ly.n} - ${ly.n > 1 ? 2 : 0}px)`, zIndex: 3 + ly.d, "--lc": lc }}
                  onPointerDown={(e) => down(e, x, "move")} onDoubleClick={() => act.edit(x.id)} onClick={(e) => e.stopPropagation()}>
                  <b>{x.virt && <LuRepeat size={11} className="vri" aria-label="Tekrar" />}{x.icon && <IconGlyph k={x.icon} size={12} />}{x.title}</b>
                  {du >= 40 && <small>{mhm(min)}–{mhm(min + du)}</small>}
                  {dg?.moved && <em className="evtime">{mhm(min)}</em>}
                  <span className="rz" onPointerDown={(e) => down(e, x, "resize")} />
                  {pin === x.id && !drag && <TaskPop x={x} L={L} st={st} left={0} act={act} close={() => setPin(null)} />}
                </div>
              );
            })}
            {tasks.filter((x) => x.time && hm(x.time) + (x.dur || 0) > 1440 && days.includes(addDays(x.date, 1))).map((x) => {
              const col = days.indexOf(addDays(x.date, 1)), rest = hm(x.time) + x.dur - 1440;
              return <div key={x.id + "@c"} className="ev cont" style={{ top: 1, height: Math.max(18, (rest / 60) * HOUR_H - 2), left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 5px)`, "--lc": L[x.list]?.color || "#8E8E93" }}
                onClick={(e) => { e.stopPropagation(); act.edit(x.id); }}><b>{x.title}</b>{rest >= 40 && <small>devamı · {mhm(rest)}'e kadar</small>}</div>;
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
              {list.slice(0, 3).map((x) => <span key={x.id} className={`mi ${x.virt ? "virt" : ""} ${x.gcal ? "gc" : ""} ${x.done ? "isdone" : ""} ${!x.time ? "allday" : ""}`} style={{ "--lc": L[x.list]?.color }}><i />{x.time && <em>{x.time}</em>}{x.icon && !x.time && <IconGlyph k={x.icon} size={10} />}{x.title}</span>)}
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
  const sc = React.useContext(SelCtx), picked = sc.on && sc.ids?.has(x.id);
  const [dx, h, dragging, ate] = useSwipe(sc.on ? null : () => act.remove([x]), sc.on ? null : () => act.toggle(x.id), () => sc.long(x.id));
  const st = status(x);
  const until = !x.done && x.time && x.date === today() ? hm(x.time) - nowMin() : null;
  const hot = st === "r" ? "nowrow" : until != null && until >= 0 && until <= 30 ? "soonrow" : "";
  const [so, setSo] = useState(false);
  const tog = () => { if (!x.done) { setLeaving(true); setTimeout(() => { act.toggle(x.id); setLeaving(false); }, 650); } else act.toggle(x.id); };
  return (
    <div className={`lrow ${so && subsOf(x).length ? "sub-open" : ""} ${leaving ? "leaving" : ""} ${sc.on ? "picking" : ""} ${picked ? "picked" : ""} ${x.done ? "isdone" : ""} ${hot}`} style={{ "--rc": L[x.list]?.color || "var(--acc)", transform: dx ? `translateX(${dx}px)` : undefined, transition: dragging() ? "none" : undefined, "--sw": Math.min(1, -dx / 90), "--swr": Math.min(1, dx / 90) }} {...h}
      onClickCapture={(e) => { if (ate()) { e.stopPropagation(); e.preventDefault(); return; } if (sc.on) { e.stopPropagation(); e.preventDefault(); sc.toggle(x.id); } }}
      onContextMenu={(e) => { if (!isTouch()) { e.preventDefault(); act.actions?.([x.id]); } }}
      onDoubleClick={() => act.edit(x.id)} onClick={() => isTouch() && act.edit(x.id)}>
      <span className="swok"><LuCheck size={15} strokeWidth={3} /></span>
      <Check on={x.done || leaving} color={L[x.list]?.color} onClick={tog} />
      <div className="lr-m">
        <div className="lr-t">{x.icon && <IconGlyph k={x.icon} />}{x.title}<Prio n={x.prio} /></div>
        <div className="lr-s">
          {x.date && <span className={st === "m" ? "late" : ""}>{dayLabel(x.date, true)}{x.time ? ` ${x.time}` : ""}</span>}
          {x.repeat !== "none" && <span><LuRepeat size={10} /> {REPEAT_L[x.repeat]}</span>}
          {x.foc > 0 && <span className="fo-m"><LuTimer size={12} />{relMin(x.foc)}</span>}
          {x.note && <span className="nt">{x.note}</span>}
        </div>
        {so && subsOf(x).length > 0 && <SubList x={x} act={act} color={L[x.list]?.color} />}
      </div>
      <SubChip x={x} open={so} onClick={() => setSo((o) => !o)} />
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
      </div>
      <div className="rise" style={{ ...dly(0.05), marginBottom: 18 }}><QuickAdd lists={lists} defList={list?.id || "kisisel"} act={act} /><button className="tp-open" onClick={() => act.templates()}><LuLayoutTemplate size={15} />Şablondan ekle</button></div>
      {GROUPS.map(([g, label], gi) => {
        const items = open.filter((x) => groupOf(x, t) === g).sort(sortTasks);
        if (!items.length) return null;
        return (
          <section key={g} className="grp rise" style={dly(0.08 + gi * 0.04)}>
            <h2 className={g === "gecikmis" ? "warn" : ""}>{label} <span><Num v={items.length} /></span>{g === "gecikmis" && act.reschedule && <button className="chip rs-btn" onClick={act.reschedule}><LuCalendarClock size={13} />Yeniden planla</button>}</h2>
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
/* ═════════ ALIŞKANLIKLAR · YENİ GÖRÜNÜM: halka ve rozetler ═════════ */
const HB_TIERS = [["b", "Bronz", "haftalık", "#E0A276", "#9C5B32"], ["s", "Gümüş", "aylık", "#E9ECF1", "#8E96A3"], ["g", "Altın", "3 aylık", "#F3D27A", "#B5821F"], ["p", "Platin", "yıllık", "#F4F8FB", "#9AB3C4"]];
const HB_COLORS = ["#40C8E0", "#0A84FF", "#5E5CE6", "#BF5AF2", "#FF375F", "#FF453A", "#FF9F0A", "#FFD60A", "#34C759", "#00C7BE", "#AC8E68", "#8E8E93"];
const HB_LV = [["Yeni", 0], ["Filizleniyor", 0.45], ["Güçleniyor", 0.68], ["Oturmuş", 0.86]];
const hbDone = (h, d) => !!h.log?.[d];
const hbWN = (h, ws, t) => { let n = 0; for (let k = 0; k < 7; k++) { const d = addDays(ws, k); if (d <= t && hbDone(h, d)) n++; } return n; };
const hbMedals = (h, ws, t) => { const weeks = []; for (let b = 104; b >= 0; b--) { const w = addDays(ws, -7 * b); if (hbWN(h, w, t) === 7) weeks.push(w); } const b = weeks.length, s = Math.floor(b / 4), g = Math.floor(s / 3), p = Math.floor(g / 4); return { b, s, g, p, weeks }; };
const hbStrength = (h, ws, t) => { let s = 0; const a = 0.28, today_ = dow(t); for (let w = 11; w >= 0; w--) { const x = addDays(ws, -7 * w), days = w > 0 ? 7 : today_ + 1; s = s * (1 - a) + Math.min(1, hbWN(h, x, t) / days) * a; } return Math.min(1, s / (1 - Math.pow(1 - a, 12))); };
const hbLevel = (p) => HB_LV.reduce((k, [n, th]) => (p >= th ? n : k), "Yeni");
const hbIcon = (h) => (hasIcon(h.icon) ? h.icon : iconGuess(h.name) || "yildiz");
const hbBuzz = (p) => { try { navigator.vibrate?.(p || 10); } catch {} };

function HbGlyph({ k, size, color = "currentColor", x = 0, y = 0, opacity = 1 }) {
  if (isEmo(k)) return <text x={x + size / 2} y={y + size * 0.82} textAnchor="middle" fontSize={size * 0.86} opacity={opacity}>{k}</text>;
  const ic = ICONS[k]; if (!ic) return null; const I = ic.I;
  return <g transform={`translate(${x} ${y})`} style={{ color }} opacity={opacity}><I size={size} strokeWidth={2.4} /></g>;
}
function HbMedal({ t, h, lock, size = 48 }) {
  const gid = React.useId().replace(/:/g, ""), tier = HB_TIERS.find((x) => x[0] === t), cx = size / 2, R = size / 2 - 1.5, k = hbIcon(h), isz = size * 0.32;
  if (lock) return <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`${tier?.[1] || ""} rozet: henüz kazanılmadı`}><circle cx={cx} cy={cx} r={R - 1} fill="none" stroke="var(--tx3)" strokeWidth="1.4" strokeDasharray="2.5 3" /><HbGlyph k={k} size={isz} color="var(--tx3)" x={cx - isz / 2} y={cx - isz / 2} /></svg>;
  let rim = null;
  if (t === "b") rim = <circle cx={cx} cy={cx} r={R - 3.2} fill="none" stroke="#000" strokeOpacity=".18" strokeWidth="1" />;
  if (t === "s") rim = <g fill="#000" opacity=".2">{Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI; return <circle key={i} cx={cx + (R - 2.8) * Math.cos(a)} cy={cx + (R - 2.8) * Math.sin(a)} r={size * 0.022} />; })}</g>;
  if (t === "g") { let d = ""; for (let i = 0; i < 16; i++) { const a0 = (i / 16) * 2 * Math.PI, a1 = ((i + 0.5) / 16) * 2 * Math.PI; d += `M${cx + (R - 1) * Math.cos(a0)} ${cx + (R - 1) * Math.sin(a0)} L${cx + (R - 5) * Math.cos(a1)} ${cx + (R - 5) * Math.sin(a1)} `; } rim = <path d={d} stroke="#000" strokeOpacity=".18" strokeWidth="1" fill="none" />; }
  if (t === "p") { let d = ""; for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + Math.PI / 8 + (i * Math.PI) / 4; d += (i ? "L" : "M") + (cx + (R - 4) * Math.cos(a)) + " " + (cx + (R - 4) * Math.sin(a)); } rim = <path d={d + "Z"} stroke="#000" strokeOpacity=".22" strokeWidth="1.1" fill="none" />; }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`${tier?.[1] || ""} rozet`}>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={tier[3]} /><stop offset="1" stopColor={tier[4]} /></linearGradient></defs>
      <circle cx={cx} cy={cx} r={R} fill={`url(#${gid})`} /><circle cx={cx} cy={cx} r={R - 0.5} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1" />{rim}
      <circle cx={cx} cy={cx} r={R * 0.56} fill="#000" fillOpacity=".07" />
      <HbGlyph k={k} size={isz} color="#000" x={cx - isz / 2} y={cx - isz / 2} opacity={isEmo(k) ? 1 : 0.62} />
    </svg>
  );
}
// Rozet kazanma anı: bronz/gümüş kısa ve sade; altın/platin ışınlar ve kıvılcımlarla, daha uzun
function HbCelebrate({ tier, h, msg, close }) {
  const big = tier === "g" || tier === "p", T = HB_TIERS.find((x) => x[0] === tier);
  // parmak kaldırılınca gelen dokunuş (basılı tutmanın sonu) ekranı hemen kapatmasın: ilk 900 ms dokunuşlar yok sayılır
  const born = useRef(performance.now()); const tapClose = () => { if (performance.now() - born.current > 900) close(); };
  useEffect(() => { const id = setTimeout(close, big ? 4200 : 2400); const k = (e) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => { clearTimeout(id); removeEventListener("keydown", k); }; }, []);
  return (
    <div className={`hbc hbc-${tier} ${big ? "big" : ""}`} role="alertdialog" aria-live="assertive" aria-label={`${T[1]} rozet kazandın: ${h.name}. ${msg}`} onClick={tapClose} style={{ "--t1": T[3], "--t2": T[4] }}>
      <div className="hbc-in">
        <div className="hbc-md">
          {big && <span className="hbc-rays" aria-hidden="true" />}
          {big && <span className="hbc-sp" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--a": `${(i / 14) * 360}deg`, "--d": `${0.15 + (i % 4) * 0.06}s`, "--r": `${78 + (i % 3) * 18}px` }} />)}</span>}
          <span className="hbc-coin"><HbMedal t={tier} h={h} size={big ? 148 : 120} /></span>
        </div>
        <small>{T[1]} rozet</small>
        <b>{h.name}</b>
        <p>{msg}</p>
        <button className="btn pri" onClick={(e) => { e.stopPropagation(); tapClose(); }}>{big ? "Harika" : "Tamam"}</button>
      </div>
    </div>
  );
}
function HbRing({ h, n, part = 0, size = 108 }) {
  const c = size / 2, R = size / 2 - 7, sw = size * 0.095, C = 2 * Math.PI * R, f = Math.max(0, Math.min(1, (n + part) / 7));
  return (
    <svg className="hb2-ring" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={c} cy={c} r={R} fill="none" stroke="var(--hb-track)" strokeWidth={sw} />
      {f > 0 && <circle cx={c} cy={c} r={R} fill="none" stroke={h.color} strokeWidth={sw} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform={`rotate(-90 ${c} ${c})`} />}
      <text x={c} y={c + size * 0.085} textAnchor="middle" className="rnum" fontSize={size * 0.27} fontWeight="600" fill="var(--tx)">{n}<tspan fontSize={size * 0.14} fill="var(--tx3)" fontWeight="500" dx="1">/7</tspan></text>
    </svg>
  );
}
const GUN2 = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"]; // kartta iki harf: dar alanda okunur ve her gün tek
function HbDots({ h, ws, t }) {
  return <div className="hb2-dots">{GUN.map((g, k) => { const d = addDays(ws, k), fut = d > t, v = h.log?.[d]; return <span key={k} className={`${d === t ? "td" : ""} ${fut ? "fut" : ""}`}><i className={!fut && v === "p" ? "pas" : !fut && v ? "on" : ""} />{GUN2[k]}</span>; })}</div>;
}

function HabitsRing({ habits: allH, setHabits, notify, oneTap }) {
  // arşivlenen alışkanlıklar listeden kalkar ama geçmişi ve rozetleri korunur
  const habits = useMemo(() => allH.filter((h) => !h.archived), [allH]);
  const arch = useMemo(() => allH.filter((h) => h.archived), [allH]);
  const setArch = (id, on) => setHabits((hs) => hs.map((x) => (x.id === id ? { ...x, archived: on || undefined, archivedAt: on ? Date.now() : undefined } : x)));
  useNow(60000);
  const t = today(), ws = weekStart(t), month = t.slice(0, 7);
  const [tab, setTab] = useState("w");
  const [sel, setSel] = useState(null);
  // tek seferlik "basılı tut" öğretici kartı (Anladım'a basınca ya da ilk işaretlemeden sonra kaybolur)
  const [coach, setCoach] = useState(() => { try { return !localStorage.getItem("akis:hbCoach"); } catch { return false; } });
  const hideCoach = () => { setCoach(false); try { localStorage.setItem("akis:hbCoach", "1"); } catch {} };
  const [edit, setEdit] = useState(null); // null | "new" | id
  const [press, setPress] = useState(null); // {id, k, undo}
  const raf = useRef(0), t0 = useRef(0), moved = useRef(false), start = useRef([0, 0]);
  const upd = (id, fn) => setHabits((hs) => hs.map((x) => (x.id === id ? fn(x) : x)));
  const setDay = (h, d, v) => upd(h.id, (x) => ({ ...x, log: { ...x.log, [d]: v || undefined } }));
  const [cel, setCel] = useState(null); // rozet kazanma anı: { tier, h, msg }
  const celebrate = (h, before, after) => {
    const left = 4 - (after.b % 4);
    const tier = after.p > before.p ? "p" : after.g > before.g ? "g" : after.s > before.s ? "s" : "b";
    const msg = { p: "Bir yılın emeği tek rozette.", g: "Üç ay boyunca sürdürdün.", s: "Dört bronz birleşti; bir ay tamam.", b: `Haftayı 7/7 kapattın. Gümüşe ${left} bronz kaldı.` }[tier];
    hbBuzz({ b: [14], s: [14, 70, 22], g: [16, 60, 22, 60, 40], p: [18, 50, 24, 50, 30, 50, 80] }[tier]);
    setCel({ tier, h, msg, k: Date.now() });
  };
  // bir günü değiştir; hafta 7/7 olursa rozeti duyur
  const toggle = (h, d, v) => {
    if (coach) hideCoach();
    const w = weekStart(d), before = hbMedals(h, ws, t), full = hbWN(h, w, t) === 7;
    const val = v === undefined ? (h.log?.[d] ? undefined : true) : v || undefined;
    const nh = { ...h, log: { ...h.log, [d]: val } };
    upd(h.id, (x) => ({ ...x, log: { ...x.log, [d]: val } })); hbBuzz(val ? 10 : 8);
    if (!full && hbWN(nh, w, t) === 7 && w === ws) celebrate(h, before, hbMedals(nh, ws, t));
  };
  const down = (e, h) => {
    t0.current = performance.now(); moved.current = false; start.current = [e.clientX, e.clientY];
    const undo = hbDone(h, t), dur = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 460;
    const step = () => {
      if (!t0.current) return;
      const k = Math.min(1, (performance.now() - t0.current - 220) / dur);
      setPress({ id: h.id, k: Math.max(0, k), undo });
      if (k < 1) raf.current = requestAnimationFrame(step);
      else { t0.current = 0; setPress(null); toggle(h, t); }
    };
    raf.current = requestAnimationFrame(step);
  };
  // kısa dokunuş: halkaya → düzenle, kartın geri kalanına → ayrıntı (basılı tutma tamamlanmadıysa)
  const up = (e, h) => {
    if (!t0.current) return;
    const dt = performance.now() - t0.current; t0.current = 0; cancelAnimationFrame(raf.current); setPress(null);
    if (moved.current || dt > 420) return;
    if (oneTap) { const was = hbDone(h, t); toggle(h, t); notify(was ? `“${h.name}” işareti kaldırıldı` : `“${h.name}” bugün yapıldı`, { label: "Geri Al", run: () => upd(h.id, (x) => ({ ...x, log: { ...x.log, [t]: was || undefined } })) }, "ok"); return; }
    setSel(h.id);
  };
  const cancel = () => { t0.current = 0; cancelAnimationFrame(raf.current); setPress(null); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const todo = habits.filter((h) => !hbDone(h, t)).length, full = habits.filter((h) => hbWN(h, ws, t) === 7).length;
  const sum = !habits.length ? "Her gün yapmak istediğin şeyleri ekle" : full === habits.length ? "Bu haftanın bütün halkaları kapandı." : full ? `${full} halka kapandı · ${todo} alışkanlık bugün bekliyor` : todo === habits.length ? `${todo} alışkanlık bugün bekliyor` : todo ? `${habits.length - todo} alışkanlık bugün tamam · ${todo} bekliyor` : "Bugünlük hepsi tamam";
  const selH = habits.find((h) => h.id === sel);
  return (
    <>
      <h1 className="rise"><PageMenu />Alışkanlıklar<button className="hb2-add" onClick={() => setEdit("new")} aria-label="Alışkanlık ekle"><LuPlus size={18} /></button></h1>
      <p className="sub-h rise" style={dly(0.05)}>{sum}</p>
      <div className="seg hb2-tabs rise" style={dly(0.08)} role="tablist">{[["w", "Bu hafta"], ["m", "Rozetler"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === "w" ? (habits.length ? (
        <>
          {coach && !oneTap && <div className="hb2-coach rise" role="note"><span className="ico"><LuHand size={18} /></span><p>İşaretlemek için karta basılı tut<small>Dokunursan ayrıntılar açılır.</small></p><button onClick={hideCoach}>Anladım</button></div>}
          <div className="hb2-cards">
            {habits.map((h, i) => {
              const n = hbWN(h, ws, t), p = press?.id === h.id ? press : null;
              return (
                <div key={h.id} className={`hb2-card rise ${n === 7 ? "met" : ""} ${p ? "press" : ""}`} style={{ ...dly(0.1 + i * 0.04), "--c": h.color }} role="button" tabIndex={0}
                  aria-label={`${h.name}, bu hafta ${n} / 7, ${hbLevel(hbStrength(h, ws, t)).toLowerCase()}, bugün ${hbDone(h, t) ? "yapıldı" : "bekliyor"}. ${oneTap ? "Dokun: işaretle." : "Basılı tut: işaretle. Dokun: ayrıntı."}`}
                  onPointerDown={(e) => { if (e.button === 0) down(e, h); }} onPointerUp={(e) => up(e, h)} onPointerCancel={cancel} onPointerLeave={(e) => e.pointerType === "mouse" && cancel()}
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerMove={(e) => { if (!moved.current && Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) > 10) { moved.current = true; cancel(); } }}
                  onKeyDown={(e) => { if (e.key === "Enter") setSel(h.id); if (e.key === " ") { e.preventDefault(); toggle(h, t); } }}>
                  <span className="hb2-hh"><span className="ic"><IconGlyph k={hbIcon(h)} size={18} /></span>{h.name}</span>
                  {oneTap && <button className="hb2-more" aria-label={`${h.name} ayrıntıları`} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setSel(h.id); }}><LuEllipsis size={18} /></button>}
                  <button className="sr-only" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); toggle(h, t); }}>{hbDone(h, t) ? `${h.name}: bugünkü işareti kaldır` : `${h.name}: bugün yapıldı olarak işaretle`}</button>
                  <span className="hb2-md"><HbMedal t="b" h={h} size={24} /></span>
                  <HbRing h={h} n={n} part={p ? (p.undo ? -p.k : hbDone(h, t) ? 0 : p.k) : 0} />
                  <HbDots h={h} ws={ws} t={t} />
                  <span className="hb2-lv">{hbLevel(hbStrength(h, ws, t))}</span>
                </div>
              );
            })}
          </div>
          <p className="hb2-foot">{oneTap ? "Dokun: işaretle · ⋯: ayrıntı" : "Basılı tut: işaretle · Dokun: ayrıntı"} · {(habits.some((h) => h.pas?.[month])) ? "Bu ayın pas hakkı kullanıldı" : "Bu ay 1 pas hakkın var"}</p>
        </>
      ) : (
        <div className="box hb2-empty rise"><b>Henüz alışkanlık yok</b><span>Her gün yapmak istediğin bir şey ekle; halkası haftanın 7 gününde dolsun.</span><button className="btn pri" onClick={() => setEdit("new")}>Alışkanlık ekle</button></div>
      )) : <HbMedalsTab habits={habits} arch={arch} ws={ws} t={t}
        onRestore={(h) => { setArch(h.id, false); notify(`“${h.name}” geri yüklendi`, null, "ok"); }}
        onPurge={(h) => { const prev = allH; setHabits((hs) => hs.filter((x) => x.id !== h.id)); notify(`“${h.name}” kalıcı olarak silindi`, { label: "Geri Al", run: () => setHabits(prev) }, "ok"); }} />}
      {cel && <HbCelebrate key={cel.k} {...cel} close={() => setCel(null)} />}
      {selH && !edit && <HbSheet h={selH} habits={habits} ws={ws} t={t} month={month} close={() => setSel(null)} toggle={toggle} upd={upd}
        onEdit={() => setEdit(selH.id)} onDelete={() => { const { id, name: nm } = selH; setSel(null); setArch(id, true); notify(`“${nm}” arşivlendi · rozetleri Rozetler › Arşivdekiler'de`, { label: "Geri Al", run: () => setArch(id, false) }, "ok", "Alışkanlık arşivlendi"); }} />}
      {edit && <HbEditor h={edit === "new" ? null : habits.find((x) => x.id === edit)} habits={habits} close={() => setEdit(null)}
        save={(f) => { if (edit === "new") { setHabits((hs) => [...hs, { id: uid(), name: f.name, color: f.color, icon: f.icon, log: {}, since: t }]); notify(`“${f.name}” bugünden itibaren takip ediliyor`, null, "ok", "Alışkanlık eklendi"); } else upd(edit, (x) => ({ ...x, name: f.name, color: f.color, icon: f.icon })); setEdit(null); }} />}
    </>
  );
}

function HbMedalsTab({ habits, arch = [], ws, t, onRestore, onPurge }) {
  const M = habits.map((h) => hbMedals(h, ws, t)), MA = arch.map((h) => hbMedals(h, ws, t)), tot = { b: 0, s: 0, g: 0, p: 0 };
  [...M, ...MA].forEach((m) => HB_TIERS.forEach(([k]) => (tot[k] += m[k]))); // arşivdekilerin rozetleri toplamda korunur
  const [purge, setPurge] = useState(null);
  const H0 = habits[0] || { name: "", icon: "yildiz" };
  const done = habits.reduce((s, h) => s + Object.values(h.log || {}).filter((v) => v === true).length, 0);
  const longest = Math.max(0, ...habits.map((h) => { let b = 0, c = 0; for (let i = 420; i >= 0; i--) { if (hbDone(h, addDays(t, -i))) { c++; b = Math.max(b, c); } else c = 0; } return b; }));
  const rate = habits.length ? Math.round((habits.reduce((s, h) => { let n = 0; for (let i = 0; i < 84; i++) if (hbDone(h, addDays(t, -i))) n++; return s + n / 84; }, 0) / habits.length) * 100) : 0;
  const A = hbAchievements(habits, M, tot, ws, t);
  return (
    <div className="hb2-mt">
      <div className="box hb2-cab rise" style={dly(0.1)}>{HB_TIERS.map(([k, l]) => <div key={k}><HbMedal t={k} h={H0} lock={!tot[k]} size={48} /><b className="rnum">{tot[k]}</b><small>{l}</small></div>)}</div>
      <div className="hb2-stats rise" style={dly(0.12)}><div className="box"><b className="rnum">{done}</b><small>toplam yapılış</small></div><div className="box"><b className="rnum">{longest}</b><small>en uzun seri</small></div><div className="box"><b className="rnum">%{rate}</b><small>son 12 hafta</small></div></div>
      {habits.length > 0 && <>
        <div className="hb2-hd"><span>Alışkanlıklar</span><span>sonraki rozet</span></div>
        <div className="box hb2-rows rise" style={dly(0.14)}>{habits.map((h, i) => { const m = M[i]; return (
          <div key={h.id} className="hb2-row" style={{ "--c": h.color }}>
            <div className="a"><span className="ic"><IconGlyph k={hbIcon(h)} size={16} /></span><b>{h.name}</b><span className="chips">{HB_TIERS.map(([k]) => <span key={k} className={`chip ${m[k] ? "" : "z"}`}><HbMedal t={k} h={h} lock={!m[k]} size={16} /><span className="rnum">{m[k]}</span></span>)}</span></div>
            <div className="nx"><span>Gümüşe {4 - (m.b % 4)} bronz</span><span className="pb"><i style={{ width: `${((m.b % 4) / 4) * 100}%` }} /></span><span className="rnum">{m.b % 4}/4</span></div>
          </div>); })}</div>
      </>}
      {arch.length > 0 && <>
        <div className="hb2-hd"><span>Arşivdekiler</span><span className="rnum">{arch.length}</span></div>
        <div className="box hb2-rows hb2-arch rise" style={dly(0.15)}>{arch.map((h, i) => { const m = MA[i]; return (
          <div key={h.id} className="hb2-row" style={{ "--c": h.color }}>
            <div className="a"><span className="ic"><IconGlyph k={hbIcon(h)} size={16} /></span><b>{h.name}</b><span className="chips">{HB_TIERS.map(([k]) => <span key={k} className={`chip ${m[k] ? "" : "z"}`}><HbMedal t={k} h={h} lock={!m[k]} size={18} /><span className="rnum">{m[k]}</span></span>)}</span></div>
            <div className="arch-b">{purge === h.id
              ? <><span className="arch-q">Geçmişi ve rozetleri silinsin mi?</span><button className="btn" onClick={() => setPurge(null)}>Vazgeç</button><button className="btn danger" onClick={() => { setPurge(null); onPurge(h); }}>Kalıcı sil</button></>
              : <><button className="btn" onClick={() => onRestore(h)}>Geri yükle</button><button className="btn danger-t" onClick={() => setPurge(h.id)}>Sil…</button></>}</div>
          </div>); })}</div>
      </>}
      <div className="hb2-hd"><span>Başarımlar</span><span className="rnum">{A.filter((a) => a.ok).length}/{A.length} açıldı</span></div>
      <div className="box hb2-ach rise" style={dly(0.16)}>{A.map((a) => (
        <div key={a.n} className={`r ${a.ok ? "" : "lock"}`}><HbMedal t={a.t} h={a.h} lock={!a.ok} size={34} /><div className="tx"><b>{a.n}</b><small>{a.d}</small>{!a.ok && <div className="pb"><i style={{ width: `${Math.min(100, (a.v / a.max) * 100)}%` }} /></div>}</div><span className="v">{a.ok ? <b>Açıldı</b> : <><b className="rnum">{a.v}/{a.max}</b>{a.unit}</>}</span></div>
      ))}</div>
    </div>
  );
}
function hbAchievements(habits, M, tot, ws, t) {
  const mx = (k) => Math.max(0, ...M.map((m) => m[k])), hi = M.reduce((a, m, i) => (m.b > (M[a]?.b ?? -1) ? i : a), 0), h0 = habits[hi] || { name: "", icon: "yildiz" };
  let same = 0; for (let b = 104; b >= 0; b--) { const w = addDays(ws, -7 * b); same = Math.max(same, habits.filter((h) => hbWN(h, w, t) === 7).length); }
  const comeback = M.some((m) => { for (let k = 1; k < m.weeks.length; k++) if ((pd(m.weeks[k]) - pd(m.weeks[k - 1])) / 864e5 >= 21) return true; return false; });
  const most = Math.max(0, ...habits.map((h) => Object.values(h.log || {}).filter((v) => v === true).length));
  const L = [["İlk bronz", "Bir alışkanlıkta haftayı 7/7 kapat", "b", mx("b"), 1, "hafta"], ["İlk gümüş", "Tek alışkanlıkta 4 bronz topla", "s", mx("b"), 4, "bronz"], ["İlk altın", "Tek alışkanlıkta 3 gümüş topla", "g", mx("s"), 3, "gümüş"], ["İlk platin", "Tek alışkanlıkta 4 altın topla", "p", mx("g"), 4, "altın"],
    ["Çifte bronz", "Aynı hafta iki alışkanlığı 7/7 kapat", "b", Math.min(2, same), 2, "alışkanlık"], ["Tam takım", "Aynı hafta bütün alışkanlıkları 7/7 kapat", "s", Math.min(habits.length, same), Math.max(2, habits.length), "alışkanlık"],
    ["Geri dönüş", "3 hafta aradan sonra yeniden bronz al", "b", comeback ? 1 : 0, 1, ""], ["Yüzüncü gün", "Bir alışkanlığı 100 kez yap", "s", Math.min(100, most), 100, "gün"],
    ["Koleksiyoncu", "Toplam 50 bronz", "g", Math.min(50, tot.b), 50, "bronz"], ["Dört mevsim", "Toplam 4 altın", "p", Math.min(4, tot.g), 4, "altın"]];
  return L.map(([n, d, tt, v, max, unit]) => ({ n, d, t: tt, v, max, unit, ok: v >= max, h: h0 }));
}

// Dokunmatikte parmak kalkınca tarayıcı bir "mousedown" daha üretir; o an yeni açılan
// perdenin örtüsüne düşüp pencereyi hemen kapatıyordu. Açılıştan sonraki ilk 350 ms yok say.
// Telefonda alttan açılan pencere: üstteki tutamaçtan/başlıktan aşağı sürükleyince kapanır
function ScrimClose({ close, z }) {
  const t0 = useRef(performance.now());
  return <div className="sheet-scrim" style={z ? { zIndex: z } : undefined} onMouseDown={() => { if (performance.now() - t0.current > 350) close(); }} />;
}
function HbSheet({ h, habits = [], ws, t, month, close, toggle, upd, onEdit, onDelete }) {
  const [confirm, setConfirm] = useState(false);
  const [swRef, swH] = useSwipeClose(close);
  const p = hbStrength(h, ws, t), m = hbMedals(h, ws, t), usedPas = habits.some((x) => x.pas?.[month]); // pas hakkı ayda bir, bütün alışkanlıklar için ortak
  const missed = GUN.map((_, k) => addDays(ws, k)).filter((d) => d < t && !h.log?.[d] && (!h.since || d >= h.since));
  const pts = Array.from({ length: 12 }, (_, w) => hbStrength(h, addDays(ws, -7 * (11 - w)), t)), W = 300, Hh = 92, pad = 6, y = (v) => pad + (1 - v) * (Hh - 2 * pad);
  const path = "M" + pts.map((v, k) => `${((k * W) / 11).toFixed(1)} ${y(v).toFixed(1)}`).join(" L");
  const usePas = (d) => { upd(h.id, (x) => ({ ...x, pas: { ...(x.pas || {}), [month]: d } })); toggle(h, d, "p"); };
  return (
    <>
      <ScrimClose close={close} />
      <div ref={swRef} className="sheet wide hb2-sheet hb2-bs" role="dialog" aria-label={`${h.name} ayrıntısı`} style={{ "--c": h.color }} onKeyDown={(e) => e.key === "Escape" && close()}>
        <div className="hb2-grab" {...swH}><span /></div>
        <div className="sheet-b ts">
          <div className="ts-head hb2-th" {...swH}><span className="ic"><IconGlyph k={hbIcon(h)} size={22} /></span><span className="tx"><b>{h.name}</b><small>{hbLevel(p)} · bu hafta {hbWN(h, ws, t)}/7</small></span><button className="hb2-edt" onClick={onEdit}>Düzenle</button></div>
          <div className="ts-lbl hb2-l"><span>Bu hafta</span><span>dokun: düzelt</span></div>
          <section className="ts-g pad">
            <div className="hb2-days">{GUN.map((g, k) => { const d = addDays(ws, k), v = h.log?.[d], fut = d > t; return (
              <button key={k} className={`${!fut && v === true ? "on" : ""} ${!fut && v === "p" ? "pas" : ""} ${d === t ? "td" : ""}`} disabled={fut} aria-label={`${g}${v === "p" ? ", pas" : ""}`}
                onClick={() => { if (v === "p") { upd(h.id, (x) => { const pp = { ...(x.pas || {}) }; delete pp[month]; return { ...x, pas: pp }; }); toggle(h, d, null); } else toggle(h, d); }}>
                <i>{!fut && v === true ? <LuCheck size={14} strokeWidth={3.4} /> : !fut && v === "p" ? "P" : ""}</i>{g}</button>); })}</div>
            <div className="hb2-pas">{usedPas ? "Bu ayın pas hakkı kullanıldı." : missed.length ? <>Bu ay 1 pas hakkın var.<button onClick={() => usePas(missed[0])}>{GUN[dow(missed[0])]} için kullan</button></> : "Bu ay 1 pas hakkın var; kaçırdığın bir günü kurtarır."}</div>
          </section>
          <div className="ts-lbl hb2-l"><span>Rozetler</span><span>Gümüşe {4 - (m.b % 4)} bronz</span></div>
          <section className="ts-g pad"><div className="hb2-ladder">{HB_TIERS.map(([k, l]) => <div key={k}><HbMedal t={k} h={h} lock={!m[k]} size={42} /><b className="rnum">{m[k]}</b>{l}</div>)}</div></section>
          <div className="ts-lbl hb2-l"><span>Alışkanlık gücü · son 12 hafta</span><span className="rnum">%{Math.round(p * 100)}</span></div>
          <section className="ts-g pad">
            <div className="hb2-chart"><div className="ax"><span>Oturmuş</span><span>Güçleniyor</span><span>Filizleniyor</span><span>Yeni</span></div>
              <svg viewBox={`0 0 ${W} ${Hh}`} preserveAspectRatio="none">{HB_LV.slice(1).map(([n, th]) => <line key={n} x1="0" x2={W} y1={y(th)} y2={y(th)} stroke="var(--sep)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />)}<path d={path} fill="none" stroke={h.color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
              <div className="xl"><span>12 hafta önce</span><span>bu hafta</span></div></div>
          </section>
        </div>
        <div className="sheet-f">
          {<><button className="btn danger-t ts-del" onClick={onDelete} aria-label="Alışkanlığı arşivle" title="Arşivle"><LuArchive size={19} strokeWidth={2.2} /></button>
              <button className="btn" onClick={close}>Kapat</button><button className="btn pri" onClick={() => toggle(h, t)}>{hbDone(h, t) ? "Bugünü geri al" : "Bugün yaptım"}</button></>}
        </div>
      </div>
    </>
  );
}

function HbEditor({ h, habits, close, save }) {
  const used = habits.map((x) => x.color);
  const [f, setF] = useState(() => ({ name: h?.name || "", color: h?.color || HB_COLORS.find((c) => !used.includes(c)) || HB_COLORS[0], icon: h ? hbIcon(h) : null }));
  const [ip, setIp] = useState(false);
  const nameRef = useRef(null);
  useEffect(() => { if (h || IS_IOS || matchMedia("(pointer:coarse)").matches) return; const id = setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 320); return () => clearTimeout(id); }, []);
  const [ask, setAsk] = useState(false); // kaydedilmemiş değişiklikle kapatılırken sor
  const ok = f.name.trim().length > 0;
  const dirty = h ? (f.name !== h.name || f.color !== h.color || (f.icon || null) !== (hbIcon(h) || null)) : f.name.trim().length > 0;
  const tryClose = () => (dirty ? setAsk(true) : close());
  const [swRef, swH] = useSwipeClose(() => (dirty ? (setAsk(true), swRef.current && (swRef.current.style.transform = "")) : close()));
  const icon = f.icon || iconGuess(f.name) || "yildiz";
  const ph = { name: f.name || "Yeni alışkanlık", color: f.color, icon, log: h?.log || {} };
  const t = today(), ws = weekStart(t);
  return (
    <>
      <ScrimClose close={tryClose} z={61} />
      <div ref={swRef} className="sheet wide hb2-ed hb2-bs" style={{ zIndex: 62, "--c": f.color }} role="dialog" aria-label={h ? "Alışkanlığı düzenle" : "Yeni alışkanlık"} onKeyDown={(e) => { if (e.key === "Escape") tryClose(); }}>
        <div className="hb2-grab" {...swH}><span /></div>
        <div className="sheet-b ts">
          <div className="ts-head hb2-cmph" {...swH}><b>{h ? "Alışkanlığı düzenle" : "Yeni alışkanlık"}</b></div>
          <section className="ts-g hb2-cmp" style={{ "--c": f.color }}>
            <div className="hb2-r1">
              <button className={`hb2-icb ${ip ? "open" : ""}`} onClick={() => setIp((o) => !o)} aria-expanded={ip} aria-label={`Simge: ${iconLabel(icon) || "seç"}, değiştir`} title="Simge seç">{f.icon || iconGuess(f.name) ? <IconGlyph k={icon} size={22} /> : <span className="hb2-ict">Simge</span>}</button>
              <input ref={nameRef} className="hb2-name" maxLength={28} value={f.name} placeholder="Örn. Erken kalk" aria-label="Ad" onChange={(e) => setF({ ...f, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && ok && save({ name: f.name.trim(), color: f.color, icon })} />
            </div>
            <div className="hb2-cols cmp" role="radiogroup" aria-label="Renk">{HB_COLORS.map((c) => <button key={c} role="radio" className={c === f.color ? "on" : ""} style={{ "--c": c }} aria-label={`Renk ${c}`} aria-checked={c === f.color} onClick={() => setF({ ...f, color: c })} />)}</div>
            {ip && <div className="hb2-ipw"><IconPicker value={f.icon} hint={f.name} onPick={(k) => { setF({ ...f, icon: k }); setIp(false); }} /></div>}
          </section>
          <p className="hb2-note cmp">{!f.icon && f.name.trim() ? `Simge addan seçildi (${iconLabel(icon) || "yıldız"}); değiştirmek için simgeye dokun. ` : "Simgeyi değiştirmek için simgeye dokun. "}Haftanın 7 günü takip edilir.{!h && habits.length >= 8 ? " 8'den fazlası ekranı kalabalıklaştırır." : ""}</p>
        </div>
        {ask ? <div className="sheet-f hb2-ask"><span>Değişiklikler kaydedilmedi.</span><button className="btn" onClick={() => setAsk(false)}>Düzenlemeye dön</button><button className="btn danger" onClick={close}>Sil</button></div> :
        <div className="sheet-f"><button className="btn" onClick={close}>Vazgeç</button><button className="btn pri" disabled={!ok} onClick={() => ok && save({ name: f.name.trim(), color: f.color, icon })}>{h ? "Kaydet" : "Ekle"}</button></div>}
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
  // ── sesle dikte: imlecin olduğu yere yazar; bitince (yapay zekâ açıksa) söylenen kısmın yazımı düzeltilir
  const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const recRef = useRef(null), [rec, setRec] = useState(false), [fx, setFx] = useState(null); // fx: { busy } | { prev, msg } | { err }
  const valRef = useRef(val); valRef.current = val;
  useEffect(() => () => recRef.current?.abort?.(), []);
  useEffect(() => { recRef.current?.abort?.(); setFx(null); }, [d]);
  const dictate = () => {
    if (recRef.current) { recRef.current.stop(); return; }
    let r; try { r = new SR(); } catch { act?.notify?.("Bu tarayıcı sesle yazmayı desteklemiyor."); return; }
    r.lang = "tr-TR"; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
    const ta = taRef.current, v0 = valRef.current, at = ta && document.activeElement === ta ? ta.selectionEnd ?? v0.length : v0.length;
    const pre = v0.slice(0, at), post = v0.slice(at);
    const gap = pre && !/\s$/.test(pre) ? " " : "";
    let fin = "", failed = false;
    const put = (said) => change(pre + gap + said + (post && said && !/^\s/.test(post) ? " " : "") + post);
    r.onresult = (e) => { let mid = ""; fin = ""; for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else mid += t; } put((fin + mid).trim()); };
    r.onerror = (e) => { if (e.error === "aborted") return; failed = true; const m = { "not-allowed": "Mikrofon izni verilmedi. Tarayıcı ayarlarından izin ver.", "service-not-allowed": "Bu cihazda sesle yazma kullanılamıyor.", "no-speech": "Ses duyulmadı, tekrar dene.", network: "Sesle yazma için internet bağlantısı gerekiyor." }; act?.notify?.(m[e.error] || "Sesle yazma durdu."); };
    r.onend = () => {
      recRef.current = null; setRec(false);
      const said = fin.trim(); put(said);
      if (!failed && said) fix({ text: said, pre: pre + gap, post: (post && !/^\s/.test(post) ? " " : "") + post, spoken: true });
    };
    recRef.current = r; setRec(true); setFx(null);
    try { r.start(); } catch { recRef.current = null; setRec(false); }
  };
  // ── yazım düzeltme: seçili metin, dikte edilen kısım ya da notun tamamı
  const fix = async (seg) => {
    if (fx?.busy) return;
    const v = valRef.current, ta = taRef.current;
    if (!seg) {
      const a = ta?.selectionStart ?? 0, b = ta?.selectionEnd ?? 0;
      seg = a !== b && ta && document.activeElement === ta ? { text: v.slice(a, b), pre: v.slice(0, a), post: v.slice(b) } : { text: v, pre: "", post: "" };
    }
    if (!seg.text.trim()) return;
    setFx({ busy: true });
    let out, how;
    try {
      if (act?.aiOn && act.aiProofread) { out = await act.aiProofread(seg.text, seg.spoken); how = "Yapay zekâ"; }
      else { out = tidyText(seg.text, seg.spoken); how = "Akış"; }
    } catch (e) { out = tidyText(seg.text, seg.spoken); how = "Akış"; if (!seg.spoken) { setFx({ err: (e?.user ? e.message : "Yapay zekâ şu an yanıt vermedi.") + " Basit düzeltme yapıldı." }); } }
    if (valRef.current !== seg.pre + seg.text + seg.post) { setFx(null); return; } // bu arada yazmaya devam edildiyse dokunma
    const next = seg.pre + out + seg.post;
    if (next === valRef.current) { setFx((f) => (f?.err ? f : seg.spoken ? null : { msg: "Düzeltilecek bir şey bulunamadı" })); return; }
    change(next);
    setFx((f) => ({ ...(f?.err ? f : {}), prev: v, msg: `${how} ${seg.spoken ? "söylediğini düzeltti" : "yazımı düzeltti"}` }));
  };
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
          {ipOpen && <div className="ne-ip"><IconPicker value={icon} hint={val.slice(0, 200)} onPick={setIcon} /></div>}
          {dayTasks.length > 0 && <div className="ne-tasks">{dayTasks.map((x) => <span key={x.id} className={`chip ${x.done ? "isdone" : ""}`}>{x.icon ? <IconGlyph k={x.icon} size={12} /> : <span className="dot" style={{ background: L[x.list]?.color }} />}{x.time && `${x.time} `}{x.title}</span>)}</div>}
          <textarea ref={taRef} value={val} onChange={(e) => { change(e.target.value); if (fx && !fx.busy) setFx(null); }} placeholder={rec ? "Dinliyorum… konuşmaya başla" : "Bugün neler oldu? Aklındakileri yaz ya da 🎤 ile söyle…"} />
          <div className="ne-tools">
            {SR && <button className={`vx-mic ${rec ? "on" : ""}`} onMouseDown={(e) => e.preventDefault()} onClick={dictate} aria-pressed={rec} aria-label={rec ? "Dikteyi durdur" : "Sesle yaz"} title={rec ? "Dinliyorum… durdurmak için dokun" : "Sesle yaz"}><LuMic size={20} strokeWidth={2.3} />{rec && <span>Dinliyor</span>}</button>}
            <button className={`vx-ai ${fx?.busy ? "busy" : ""}`} onMouseDown={(e) => e.preventDefault()} onClick={() => fix()} disabled={!val.trim() || rec || fx?.busy} title={act?.aiOn ? "Seçili metnin ya da notun yazım yanlışlarını yapay zekâyla düzeltir" : "Büyük harf, noktalama ve boşlukları düzeltir; yapay zekâ için giriş yap"}><LuSparkles size={19} /><span>{fx?.busy ? "Düzenleniyor…" : "Düzenle"}</span></button>
            {fx && !fx.busy && (fx.msg || fx.err) && <span className={`ne-fxmsg ${fx.err ? "err" : ""}`} role="status">{fx.err || fx.msg}{fx.prev != null && <button onClick={() => { change(fx.prev); setFx(null); }}>Geri al</button>}</span>}
            {act && val.trim() && <button className="ne-totask" onMouseDown={(e) => e.preventDefault()} onClick={toTask} title="İmleçteki satırı ya da seçili metni göreve çevirir"><LuListTodo size={15} /><span className="tt-l">Satırı göreve çevir</span><span className="tt-s">Göreve çevir</span></button>}
          </div>
          <div className="ne-f"><span>{words} kelime</span></div>
        </div>
      </div>
    </>
  );
}

/* ═════════ İPUÇLARI / AYARLAR ═════════ */
/* ═════════ ŞABLONLAR ═════════ */
// hazır şablonlar: t başlık, tm saat, dur süre, subs alt görevler
const TPL0 = [
  { id: "sabah", name: "Sabah rutini", icon: "sabah", items: [{ t: "Su iç, esne", tm: "07:00", dur: 10 }, { t: "Duş", tm: "07:15", dur: 15, icon: "dus" }, { t: "Kahvaltı", tm: "07:30", dur: 30 }, { t: "Günün planına bak", tm: "08:00", dur: 15, icon: "takvim" }] },
  { id: "aksam", name: "Akşam rutini", icon: "aksam", items: [{ t: "Yarını planla", tm: "21:00", dur: 15, icon: "takvim" }, { t: "Mutfağı topla", tm: "21:15", dur: 20, icon: "buzdolabi" }, { t: "Kitap oku", tm: "21:45", dur: 30 }, { t: "Uykuya hazırlan", tm: "22:30", dur: 15 }] },
  { id: "seyahat", name: "Seyahat hazırlığı", icon: "bavul", items: [{ t: "Belgeleri kontrol et", icon: "bilet", subs: ["Bilet", "Kimlik ya da pasaport", "Konaklama bilgisi"] }, { t: "Bavulu hazırla", subs: ["Kıyafet", "Şarj aleti", "Kişisel bakım", "İlaçlar"] }, { t: "Evi kapat", icon: "kapi", subs: ["Pencereler", "Ocak ve fişler", "Çöp"] }, { t: "Yola çıkış saatini belirle", icon: "saat" }] },
  { id: "temizlik", name: "Haftalık temizlik", icon: "sprey", items: [{ t: "Çamaşırları yıka" }, { t: "Evi süpür", icon: "sprey" }, { t: "Banyoyu temizle", icon: "banyo" }, { t: "Mutfağı temizle", icon: "buzdolabi" }, { t: "Çöpleri çıkar" }] },
  { id: "misafir", name: "Misafir hazırlığı", icon: "kahve", items: [{ t: "Market alışverişi", list: "alisveris", subs: ["İçecek", "Meyve", "Tatlı"] }, { t: "Evi topla", icon: "ev" }, { t: "Yemeği hazırla", icon: "tencere" }, { t: "Sofrayı kur", icon: "yemek" }] },
  { id: "toplanti", name: "Toplantı hazırlığı", icon: "toplanti", items: [{ t: "Gündemi yaz", list: "is", icon: "kalem" }, { t: "Gündemi katılımcılara gönder", list: "is", icon: "gonder" }, { t: "Sunumu gözden geçir", list: "is" }, { t: "Toplantı notlarını paylaş", list: "is", icon: "not" }] },
];
// düzenlenebilir metin: her satır bir görev, baştaki saat saati, "-" ile başlayan satır üstündeki görevin alt görevi
const tplText = (items) => items.map((i) => (i.tm ? i.tm + " " : "") + i.t + (i.subs || []).map((s) => "\n- " + s).join("")).join("\n");
const tplParse = (txt, old = []) => {
  const O = new Map(old.map((i) => [i.t, i])), out = [];
  for (const raw of String(txt).split("\n")) {
    const l = raw.trim(); if (!l) continue;
    const s = /^[-–•*]\s*(.+)$/.exec(l); if (s && out.length) { const o = out[out.length - 1]; (o.subs = o.subs || []).push(s[1].slice(0, 140)); continue; }
    const m = /^([01]?\d|2[0-3])[:.]([0-5]\d)\s+(.+)$/.exec(l), t = (m ? m[3] : s ? s[1] : l).slice(0, 140), { subs, tm, dur, ...rest } = O.get(t) || {};
    out.push({ ...rest, t, ...(m ? { tm: pad(+m[1]) + ":" + m[2], dur: dur || 30 } : {}) });
  }
  return out.slice(0, 40);
};
function Templates({ init, lists, tpls, setTpls, act, notify, close }) {
  // v: null liste · { pick: şablon } gün seçip ekle · { edit: şablon } yaz/düzenle
  const [v, setV] = useState(() => {
    const xs = init?.from; if (!xs?.length) return null;
    const d0 = xs.map((x) => x.date).filter(Boolean).sort()[0];
    return { edit: { name: xs.length === 1 ? xs[0].title : "", items: [...xs].sort(sortTasks).map((x) => ({ t: x.title, ...(x.time ? { tm: x.time, dur: x.dur } : {}), list: x.list, ...(x.icon ? { icon: x.icon } : {}), ...(x.prio ? { prio: x.prio } : {}), ...(subsOf(x).length ? { subs: x.subs.map((s) => s.t) } : {}), ...(x.date && d0 && x.date > d0 ? { off: diffDays(d0, x.date) } : {}) })) } };
  });
  const save = (t) => {
    const mine = tpls.some((x) => x.id === t.id), prev = tpls, n = { id: mine ? t.id : uid(), name: t.name, items: t.items, ...(t.icon ? { icon: t.icon } : {}) };
    setTpls(mine ? tpls.map((x) => (x.id === t.id ? n : x)) : [...tpls, n]); setV({ pick: n, mine: true });
    notify("Şablon kaydedildi", { label: "Geri Al", run: () => setTpls(prev) }, "ok", t.name);
  };
  const del = (t) => { const prev = tpls; setTpls(tpls.filter((x) => x.id !== t.id)); setV(null); notify("Şablon silindi", { label: "Geri Al", run: () => setTpls(prev) }, "app", t.name); };
  const row = (t, mine) => <button key={t.id} className="tp-c" onClick={() => setV({ pick: t, mine })}><IconTile k={t.icon || iconGuess(t.name) || "kontrol"} size={36} /><span><b>{t.name}</b><small>{t.items.length} görev · {t.items.slice(0, 3).map((i) => i.t).join(", ")}</small></span><LuChevronRight size={16} /></button>;
  return (
    <GlassPop label="Şablonlar" close={close}>
      <div className="tp">
        {!v ? <>
          <b className="tp-h">Şablondan ekle</b>
          {tpls.length > 0 && <><div className="ta-l">Şablonların</div><div className="tp-l">{tpls.map((t) => row(t, true))}</div></>}
          <div className="ta-l">Hazır şablonlar</div>
          <div className="tp-l">{TPL0.map((t) => row(t))}</div>
          <button className="btn tp-new" onClick={() => setV({ edit: { name: "", items: [] } })}><LuPlus size={16} />Kendi şablonunu yaz</button>
        </> : v.pick ? <TplPick key={v.pick.id} t={v.pick} mine={v.mine} act={act} back={() => setV(null)} close={close} edit={() => setV({ edit: v.pick, mine: v.mine })} del={() => del(v.pick)} />
          : <TplEdit t={v.edit} mine={v.mine} back={() => (v.edit.id ? setV({ pick: v.edit, mine: v.mine }) : init?.from ? close() : setV(null))} save={save} />}
      </div>
    </GlassPop>
  );
}
function TplPick({ t, mine, act, back, close, edit, del }) {
  const td = today(), tm = addDays(td, 1), first = t.items.map((i) => i.tm).filter(Boolean).sort()[0];
  const [day, setDay] = useState(first && hm(first) < nowMin() ? tm : td); // ilk saat geçtiyse yarın
  const [off, setOff] = useState(() => new Set());
  const sel = t.items.filter((_, i) => !off.has(i)), tog = (i) => setOff((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const add = () => { act.addMany(sel.map((i) => ({ title: i.t, date: addDays(day, i.off || 0), time: i.tm || null, dur: i.dur, list: i.list, prio: i.prio, icon: i.icon || iconGuess(i.t), subs: i.subs?.map((s) => ({ id: uid(), t: s, d: false })) })), t.name); close(); };
  return (
    <>
      <div className="tp-top"><button className="tb" onClick={back} aria-label="Şablonlara dön"><LuChevronLeft size={20} /></button><b>{t.name}</b><button className="btn" onClick={edit}><LuPencil size={13} />Düzenle</button></div>
      <div className="ta-c"><button className={`chip ${day === td ? "on" : ""}`} onClick={() => setDay(td)}>Bugün</button><button className={`chip ${day === tm ? "on" : ""}`} onClick={() => setDay(tm)}>Yarın</button>
        <label className={`chip rs-d ${day !== td && day !== tm ? "on" : ""}`}>{day !== td && day !== tm ? dayLabel(day, true) : "Tarih seç"}<input type="date" min={td} aria-label="Tarih seç" onChange={(e) => e.target.value && setDay(e.target.value)} /></label></div>
      <ul className="tp-i">{t.items.map((i, k) => <li key={k}><button role="checkbox" aria-checked={!off.has(k)} className={off.has(k) ? "off" : ""} onClick={() => tog(k)}><span className={`ck ${off.has(k) ? "" : "on"}`} style={{ "--cc": "var(--acc)" }} aria-hidden="true"><LuCheck size={11} strokeWidth={3.6} /></span><span><b>{i.t}</b>{(i.off > 0 || i.subs?.length > 0) && <small>{[i.off > 0 && `${i.off} gün sonra`, i.subs?.length && i.subs.join(", ")].filter(Boolean).join(" · ")}</small>}</span>{i.tm && <em>{i.tm}</em>}</button></li>)}</ul>
      <div className="tp-f">{mine && <button className="btn danger-t" onClick={del} aria-label="Şablonu sil"><LuTrash2 size={17} /></button>}<button className="btn pri" disabled={!sel.length} onClick={add}>{sel.length ? `${sel.length} görevi ekle` : "Görev seç"}</button></div>
    </>
  );
}
function TplEdit({ t, mine, back, save }) {
  const [name, setName] = useState(t.name), [txt, setTxt] = useState(() => tplText(t.items)), items = tplParse(txt, t.items), ok = name.trim() && items.length;
  return (
    <>
      <div className="tp-top"><button className="tb" onClick={back} aria-label="Geri"><LuChevronLeft size={20} /></button><b>{mine ? "Şablonu düzenle" : "Yeni şablon"}</b></div>
      <input className="tp-n" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Şablonun adı" aria-label="Şablonun adı" />
      <textarea className="tp-x" value={txt} onChange={(e) => setTxt(e.target.value)} rows={8} placeholder={"07:00 Kahvaltı\nÇantayı hazırla\n- Defter\n- Kalem"} aria-label="Görevler, her satıra bir tane" />
      <p className="tp-s">Her satır bir görev. Başına saat yazabilirsin. “-” ile başlayan satır, üstündeki görevin alt görevi olur.</p>
      <div className="tp-f"><button className="btn pri" disabled={!ok} onClick={() => save({ ...t, name: name.trim(), items })}>{items.length ? `Kaydet · ${items.length} görev` : "Kaydet"}</button></div>
    </>
  );
}

function Tips() {
  const tips = [
    ["Doğal dille ekle", "“yarın 14:00 diş hekimi 45 dk #kişisel acil” yaz: tarih, saat, süre, liste ve öncelik kendiliğinden ayrılır. Öncelik için acil, yüksek (ya da !) ve düşük kelimelerini kullanabilirsin. “her gün”, “hafta içi”, “cuma”, “12 aralık” da çalışır."],
    ["Takvimde sürükle", "Etkinliği tutup başka güne ya da saate sürükle; alt kenarından çekerek süresini uzat. Boş bir saate tıklayınca oraya plan eklenir."],
    ["Kaydır, tamamla", "Telefonda satırı sağa kaydırınca tamamlanır, sola kaydırınca silinir. Yanlışlıkla mı sildin? Bildirimdeki Geri Al ya da ⌘Z."],
    ["Klavyeyle takvim", "Takvimde ← → hafta değiştirir, T bugüne döner, H hafta, A ay görünümü."],
    ["Alt görevler", "Bir planı açıp Gelişmiş seçenekler'den maddeler ekle: “süt”, “ekmek”, “yumurta”. Çok satırlı bir metni yapıştırırsan her satır ayrı madde olur. Listede 2/5 yazan düğmeye dokununca maddeler açılır, oradan işaretlersin."],
    ["Şablonlar", "Sabah rutini ya da seyahat hazırlığı gibi hep aynı görevleri tek dokunuşla ekle. Kendi şablonunu yazabilir ya da bir göreve basılı tutup Şablon olarak kaydet'i seçebilirsin."],
    ["Odak sayacı", "Göreve basılı tutup Odaklan'a dokun, süreyi seç. Çalıştığın süre göreve ve Verimlilik sayfasına eklenir."],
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

/* bildirim zincirinin durumu: bu cihaz kayıtlı mı, sunucu en son ne zaman gönderdi, telefon gösterebiliyor mu */
function PushStatus({ push }) {
  const [last, setLast] = useState(undefined), [msg, setMsg] = useState("");
  const load = useCallback(() => { pushApi.lastSent(push.uid).then(setLast).catch(() => setLast(null)); }, [push.uid]);
  useEffect(() => { load(); const on = () => document.visibilityState === "visible" && load(); document.addEventListener("visibilitychange", on); return () => document.removeEventListener("visibilitychange", on); }, [load]);
  const R = push.reg, when = (t) => { const d = new Date(t), g = ymd(d); return (g === today() ? "bugün" : g === addDays(today(), -1) ? "dün" : d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" })) + " " + d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); };
  return (
    <div className="fr push-st"><div className="l">Bildirim durumu<small role="status">
      {R?.k === "ok" ? "Bu cihaz bildirim için kayıtlı." : R?.k === "err" ? `Bu cihaz kaydedilemedi: ${R.m}` : "Bu cihaz kaydediliyor…"}<br />
      {last === undefined ? "Sunucu denetleniyor…" : last?.err != null ? "Sunucu son bildirimi gönderemedi; Yeniden kaydet'e dokun." : last?.at ? `Sunucudan son gönderim: ${when(last.at)}` : "Sunucu son günlerde bildirim göndermedi."}
      {msg && <><br />{msg}</>}</small></div>
      <div className="push-bt"><button className="btn" onClick={() => { push.retry(); load(); }}>Yeniden kaydet</button>
        <button className="btn" onClick={() => pushApi.test().then(() => setMsg("Deneme gönderildi. Görmediysen telefonun ayarlarından Akış bildirimlerini aç.")).catch(() => setMsg("Telefon bildirimi göstermedi; bildirim iznini denetle."))}>Dene</button></div>
    </div>
  );
}

function Settings({ pwa, push, acct, gcal, drive, prefs, setPrefs, clearSample, loadSample, exportData, importData, downloadBackup, applyBackup, resetAll, archive, cloudSize = 0 }) {
  const [bk, setBk] = useState(null); // { b, sum } | { err }
  const [confirmReset, setConfirmReset] = useState(false);
  // Google Drive'dan indirilen yedek → aynı "Birleştir / Değiştir" penceresi
  useEffect(() => {
    if (!drive?.loaded) return;
    const nm = "Google Drive · " + new Date(drive.loaded.at).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    try { const b = parseBackup(drive.loaded.text); setBk({ b, sum: backupSummary(b), name: nm }); } catch (e) { setBk({ err: e.message, name: nm }); }
    drive.clearLoaded();
  }, [drive?.loaded]);
  const fileIn = useRef(null);
  const readFile = (f) => { if (!f) return; const r = new FileReader(); r.onload = () => { try { const b = parseBackup(String(r.result)); setBk({ b, sum: backupSummary(b), name: f.name }); } catch (e) { setBk({ err: e.message, name: f.name }); } }; r.onerror = () => setBk({ err: "Dosya okunamadı.", name: f.name }); r.readAsText(f); };
  const set = (k, v) => setPrefs({ ...prefs, [k]: v });
  const [imp, setImp] = useState(null);
  const [tab, setTabS] = useState(() => store.get("setTab", "hesap"));
  const setTab = (k) => { setTabS(k); store.set("setTab", k); };
  const TABS = [["hesap", "Hesap", LuUser], ["gorunum", "Görünüm", LuSunMedium], ["bildirim", "Bildirimler", LuBell], ["veriler", "Veriler", LuDatabase], ["arsiv", "Arşiv", LuArchive]];
  const tabKey = (e) => { const i = TABS.findIndex(([k]) => k === tab), n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!n) return; e.preventDefault(); const k = TABS[(i + n + TABS.length) % TABS.length][0]; setTab(k); e.currentTarget.parentElement.querySelector(`[data-k="${k}"]`)?.focus(); };
  return (
    <>
      <h1 className="rise"><PageMenu />Ayarlar</h1>
      <p className="sub-h rise" style={dly(0.05)}>Hesap, görünüm, bildirimler ve veriler</p>
      <div className="st-tabs rise" role="tablist" aria-label="Ayar bölümleri" style={dly(0.06)}>
        {TABS.map(([k, l, I]) => <button key={k} data-k={k} role="tab" id={`st-t-${k}`} aria-selected={tab === k} aria-controls="st-pane" tabIndex={tab === k ? 0 : -1} className={tab === k ? "on" : ""} onClick={() => setTab(k)} onKeyDown={tabKey}><I size={17} strokeWidth={2} /><span>{l}</span></button>)}
      </div>
      <div className="st-pane" id="st-pane" role="tabpanel" aria-labelledby={`st-t-${tab}`} key={tab}>
      {tab === "hesap" && <>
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
      {gcal && <>
        <h2 className="rise" style={dly(0.075)}>Bağlantılar</h2>
        <div className="box form rise" style={dly(0.078)}>
          <div className="fr gcal-row">
            <div className="appi" style={{ background: "#fff" }}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2.5" fill="#fff" stroke="#4285F4" strokeWidth="1.8" /><path d="M3 9h18" stroke="#4285F4" strokeWidth="1.8" /><path d="M8 2.8v3.4M16 2.8v3.4" stroke="#4285F4" strokeWidth="1.8" strokeLinecap="round" /><rect x="7" y="12" width="4" height="4" rx="1" fill="#EA4335" /><rect x="13" y="12" width="4" height="4" rx="1" fill="#34A853" /></svg></div>
            <div className="l">Google Takvim
              <small>{gcal.st === "off" ? (gcal.err ? <span style={{ color: "var(--orange)" }}>{gcal.err}</span> : "Google Takvim etkinliklerin Takvim ve Bugün sayfasında görünür. Yalnızca okunur; Google'daki takvimin değişmez.")
                : gcal.st === "loading" ? "Etkinlikler alınıyor…"
                : gcal.st === "error" ? (gcal.err || "Bağlanamadı.")
                : `${gcal.email ? gcal.email + " · " : ""}${gcal.cals.length} takvim, ${new Set(gcal.events.map((x) => x.id.split(":").slice(0, 3).join(":"))).size} etkinlik${gcal.at ? " · " + new Date(gcal.at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + "'de güncellendi" : ""}${gcal.st === "expired" ? " · yenilemek için Yenile'ye bas" : ""}`}</small>
            </div>
            {gcal.st === "off" || (gcal.st === "error" && !gcal.at) ? <button className="btn pri" onClick={gcal.connect}>Bağla</button>
              : <div className="gcal-b"><button className="btn" onClick={gcal.refresh} disabled={gcal.st === "loading"}><LuRefreshCw size={12} />Yenile</button><button className="btn danger-t" onClick={gcal.disconnect}>Kaldır</button></div>}
          </div>
        </div>
      </>}
      </>}
      {tab === "gorunum" && <>
      <div className="box form rise" style={dly(0.1)}>
<div className="fr"><div className="l">Metin boyutu<small>Sayfa içeriğindeki yazılar ve düğmeler</small></div><div className="seg">{[["s", "Küçük"], ["m", "Varsayılan"], ["l", "Büyük"]].map(([k, l]) => <button key={k} className={(prefs.textSize || "m") === k ? "on" : ""} aria-pressed={(prefs.textSize || "m") === k} onClick={() => set("textSize", k)}>{l}</button>)}</div></div>
        <div className="fr"><div className="l">Kart kenarlığı<small>Bugün sayfasındaki planlama kartlarının çerçevesi</small></div><div className="seg">{[["yok", "Yok"], ["ince", "İnce"], ["belirgin", "Belirgin"], ["renkli", "Renkli"]].map(([k, l]) => <button key={k} className={(prefs.cardBorder || "ince") === k ? "on" : ""} aria-pressed={(prefs.cardBorder || "ince") === k} onClick={() => set("cardBorder", k)}>{l}</button>)}</div></div>
        {"setAppBadge" in navigator && <div className="fr"><div className="l">Simgede kalan görev sayısı<small>Ana ekrandaki ya da görev çubuğundaki Akış simgesinde bugün kalan görevler; iPhone'da bildirim izni gerekir</small></div><button className={`sw ${prefs.badge !== false ? "on" : ""}`} aria-pressed={prefs.badge !== false} aria-label="Simgede kalan görev sayısı" onClick={() => set("badge", prefs.badge === false)} /></div>}
        <div className="fr"><div className="l">Alışkanlıkları tek dokunuşla işaretle<small>Basılı tutmak yerine kısa dokunuş işaretler; ayrıntı için ⋯ düğmesi</small></div><button className={`sw ${prefs.hbOneTap ? "on" : ""}`} aria-pressed={!!prefs.hbOneTap} aria-label="Alışkanlıkları tek dokunuşla işaretle" onClick={() => set("hbOneTap", !prefs.hbOneTap)} /></div>
      </div>
      </>}
      {tab === "bildirim" && <>
      <h2 className="rise" style={dly(0.12)}>Hatırlatmalar</h2>
      <div className="box form rise" style={dly(0.14)}>
        <div className="fr"><div className="l">Uygulama içi hatırlatma<small>Sayfa açıkken, başlamadan önce ve başladığında uyarı gösterir</small></div><button className={`sw ${prefs.remind ? "on" : ""}`} aria-label="Uygulama içi hatırlatma" aria-pressed={prefs.remind} onClick={() => set("remind", !prefs.remind)} /></div>
        <div className="fr"><div className="l">Uygulama kapalıyken de bildir<small>{!VAPID ? "Bildirim servisi kuruluyor; birazdan açılabilecek." : !push.user ? "Önce hesabınla giriş yap ve e-posta adresini doğrula; bildirimler hesabına bağlı çalışır." : push.ios ? "iPhone'da önce Akış'ı ana ekrana ekle, oradan açıp bunu aç." : push.ok === false ? "Bu tarayıcı ya da sayfa anlık bildirimi desteklemiyor; GitHub'daki Akış'ı Chrome ile aç." : push.perm === "denied" ? "Bildirim izni kapalı; tarayıcı ya da telefon ayarlarından Akış'a izin ver." : "Görevin saati gelince telefonuna bildirim gelir, uygulama kapalı olsa bile."}</small></div><button className={`sw ${push.on ? "on" : ""}`} aria-label="Uygulama kapalıyken de bildir" aria-pressed={push.on} disabled={!VAPID || push.busy || (push.user && push.ok === false)} onClick={() => push.set(!push.on)} /></div>
        {push.user && push.on && push.ok && <PushStatus push={push} />}
        <div className="fr"><div className="l">Varsayılan görev süresi<small>Saat seçilen yeni görevler bu süreyle eklenir; görevi düzenlerken değiştirebilirsin</small></div><div className="seg">{[15, 30, 45, 60].map((m) => <button key={m} className={(prefs.dur || 30) === m ? "on" : ""} onClick={() => set("dur", m)}>{relMin(m)}</button>)}</div></div>
        <div className="fr"><div className="l">Ne kadar önce</div><div className="seg">{[5, 10, 15, 30].map((m) => <button key={m} className={prefs.lead === m ? "on" : ""} onClick={() => set("lead", m)}>{m} dk</button>)}</div></div>
      </div>
      </>}
      {tab === "arsiv" && <>
      <ArchiveBox archive={archive} />
      </>}
      {bk && <GlassPop label="Yedekten yükle" close={() => setBk(null)}>
        <div className="bk">
          <b className="bk-t">{bk.err ? "Bu dosya yüklenemedi" : "Yedekten yükle"}</b>
          <span className="bk-f">{bk.name}</span>
          {bk.err ? <p className="bk-e">{bk.err}</p> : <>
            <p className="bk-s">{bk.sum}{bk.b.at ? ` · ${new Date(bk.b.at).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}` : ""}</p>
            <button className="btn pri" onClick={() => { applyBackup(bk.b, "merge"); setBk(null); }}>Birleştir<small>Mevcut verilerin kalır, yedektekiler eklenir</small></button>
            <button className="btn" onClick={() => { applyBackup(bk.b, "replace"); setBk(null); }}>Değiştir<small>Bu cihazdaki veriler yedektekilerle değişir</small></button>
          </>}
          <button className="btn ghost" onClick={() => setBk(null)}>{bk.err ? "Tamam" : "Vazgeç"}</button>
        </div>
      </GlassPop>}
      {tab === "veriler" && <>
      <h2 className="rise" style={dly(0.08)}>Yedekleme</h2>
      <div className="box form rise" style={dly(0.1)}>
        {drive && <div className="fr fr-drive"><div className="appi gd" aria-hidden="true"><LuHardDrive size={16} strokeWidth={2.2} /></div>
          <div className="l">Google Drive<small>{drive.busy === "backup" ? "Yedekleniyor…" : drive.busy === "restore" ? "Yedek indiriliyor…" : drive.meta ? `Son yedek: ${new Date(drive.meta.at).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Drive'ında “Akış yedeği.json” olarak saklanır"}</small></div>
          <div className="fr-btns"><button className="btn" disabled={!!drive.busy} onClick={drive.backup}><LuUpload size={12} />Yedekle</button><button className="btn" disabled={!!drive.busy} onClick={drive.restore}><LuDownload size={12} />Geri yükle</button></div></div>}
        {(downloadBackup || applyBackup) && <div className="fr"><div className="l">Dosya ile yedek<small>Tüm veriler tek .json dosyasında</small></div>
          <div className="fr-btns">{downloadBackup && <button className="btn" onClick={downloadBackup}><LuDownload size={12} />İndir</button>}{applyBackup && <button className="btn" onClick={() => fileIn.current?.click()}><LuUpload size={12} />Yükle</button>}</div>
          {applyBackup && <input ref={fileIn} type="file" accept=".json,application/json" hidden onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ""; }} />}</div>}
        <div className="fr"><div className="l">Haftalık yedek hatırlatması<small>Giriş yapmadıysan verilerin yalnızca bu cihazda; haftada bir yedek almanı hatırlatır</small></div><button className={`sw ${prefs.backupNag === true ? "on" : ""}`} aria-pressed={prefs.backupNag === true} aria-label="Haftalık yedek hatırlatması" onClick={() => set("backupNag", prefs.backupNag !== true)} /></div>
        <div className="fr"><div className="l">Pano ile yedek<small>JSON olarak kopyala, yapıştırıp yükle</small></div><div className="fr-btns"><button className="btn" onClick={exportData}><LuCopy size={11} />Kopyala</button><button className="btn" onClick={() => setImp("")}><LuUpload size={11} />Yükle</button></div></div>
        {imp != null && <div className="fr imp"><textarea autoFocus value={imp} onChange={(e) => setImp(e.target.value)} placeholder="Yedek JSON'unu buraya yapıştır" /><div style={{ display: "flex", gap: 8 }}><button className="btn" onClick={() => setImp(null)}>Vazgeç</button><button className="btn pri" disabled={!imp.trim()} onClick={() => { if (importData(imp)) setImp(null); }}>Geri Yükle</button></div></div>}
      </div>
      {acct?.user && <>
      <h2 className="rise" style={dly(0.12)}>Kullanım</h2>
      <div className="box form rise" style={dly(0.13)}>
        <div className="fr gem-use"><div className="l">Bulut alanı<small>Hesabının verileri tek belgede; %60'ta eski tamamlananlar kendiliğinden arşivlenir</small></div>
          <div className="gu"><div className="gu-top"><b>{cloudSize < 1e6 ? (cloudSize / 1024 < 10 ? (cloudSize / 1024).toFixed(1) : Math.round(cloudSize / 1024)) + " KB" : (cloudSize / 1048576).toFixed(2) + " MB"}</b><span>/ 1 MB</span><i>%{Math.max(cloudSize ? 1 : 0, Math.round(cloudSize / 1e4))}</i></div>
            <div className="gu-bar"><span style={{ width: Math.min(100, Math.max(1, cloudSize / 1e4)) + "%", background: cloudSize > 850000 ? "var(--red)" : cloudSize > 600000 ? "var(--orange)" : "linear-gradient(90deg,#30D158,#64D2FF)" }} /></div></div></div>
        <GeminiUsage />
      </div>
      </>}
      <h2 className="rise" style={dly(0.14)}>Örnek veriler ve sıfırlama</h2>
      <div className="box form rise" style={dly(0.15)}>
        <div className="fr fr-sample"><div className="l">Örnek veriler<small>Denemek için ekle ya da kaldır; senin verilerin kalır</small></div><div className="fr-btns">{loadSample && <button className="btn" onClick={loadSample}>Yükle</button>}<button className="btn" onClick={clearSample}>Sil</button></div></div>
        <div className="fr"><div className="l" style={{ color: "var(--red)" }}>Her şeyi sil<small>Bütün görevler, alışkanlıklar ve notlar silinir; örnek veri yüklenmez</small></div><button className="btn" onClick={() => (confirmReset ? (setConfirmReset(false), resetAll()) : setConfirmReset(true))}>{confirmReset ? "Emin misin? Sil" : "Sil"}</button></div>
      </div>
      </>}
      </div>
      <p className="st-ver">Akış · sürüm {APP_VER} · yeni sürüm uygulama açılınca kendiliğinden yüklenir</p>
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
        <div className="gu-week" aria-label="Son 7 gün">{st.week.map((x) => <span key={x.d} title={`${dayLabel(x.d)}: ${x.req} istek`}><em style={{ height: Math.max(x.req ? 8 : 2, Math.round((x.req / max) * 34)) + "px" }} /><small>{["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"][dow(x.d)]}</small></span>)}</div>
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

/* ═════════ FİŞ: günün ve haftanın özeti, yazıcıdan çıkan kasa fişi ═════════ */
const FIS_MAX = 12, FIS_W = 324, FIS_P = 22;
const fisUp = (s) => String(s).toLocaleUpperCase("tr");
const fisCode = (k, d, n) => `AKS${k}${d.replace(/-/g, "")}${String(n).padStart(3, "0")}`;
// barkod çizgileri koddan türetilir (süs; okutulmak için değil)
const fisBars = (code) => { let h = 7; const o = []; for (let i = 0; i < 83; i++) { h = (h * 31 + code.charCodeAt(i % code.length) + i) >>> 0; o.push(1 + ((h >>> 5) % 3)); } return o; };
function fisDay({ tasks, habits = [], lists, focusLog = {} }, t = today(), nm = nowMin()) {
  const L = Object.fromEntries(lists.map((l) => [l.id, l])), td = tasks.filter((x) => x.date === t).sort(sortTasks), dn = td.filter((x) => x.done).length;
  const late = tasks.filter((x) => !x.done && x.date && x.date < t).length, tm = tasks.filter((x) => !x.done && x.date === addDays(t, 1)).length, d = pd(t);
  const rows = td.slice(0, FIS_MAX).map((x) => { const st = status(x, t, nm); return { id: x.id, title: x.title, sub: `${L[x.list]?.name || "Görev"}${st === "m" ? " / Gecikti" : st === "r" ? " / Şimdi" : ""}`, val: x.time || "--:--", tone: st, done: !!x.done }; });
  return {
    head: "Günlük özet fişi", meta: [[`Tarih: ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`, GUN_L[dow(t)]]], no: `G-${String(diffDays(`${d.getFullYear()}-01-01`, t) + 1).padStart(4, "0")}`, cols: ["Görev", "Saat"], rows,
    more: td.length > FIS_MAX ? `+ ${td.length - FIS_MAX} görev daha` : td.length ? "" : "Bugün için planlı görev yok",
    sub: td.length ? [["Görev adedi", String(td.length)], ["Kalan", String(td.length - dn)]] : [], total: ["Biten", `${dn}/${td.length}`],
    lines: [late ? ["Önceki günlerden geciken", String(late), "m"] : null, habits.length ? ["Alışkanlık", `${habits.filter((h) => h.log?.[t]).length}/${habits.length}`] : null, focusLog[t] ? ["Odak süresi", relMin(focusLog[t])] : null, ["Yarınki görev", String(tm)]].filter(Boolean),
    stamp: !td.length ? "Boş gün" : dn === td.length ? "Tamamlandı" : `%${Math.round((dn / td.length) * 100)} bitti`, code: fisCode("G", t, td.length),
  };
}
function fisWeek({ tasks, habits = [], notes, lists, counts, focusLog = {} }, ws) {
  const r = weekReport({ tasks, habits, notes, lists, counts, ws }), t = today(), max = Math.max(1, ...r.doneBy), cur = t >= r.ws && t <= r.we, a = pd(r.ws), b = pd(r.we);
  const foc = r.days.reduce((n, d) => n + (focusLog[d] || 0), 0), diff = r.done - r.prevDone, f = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  return {
    r, cur, head: "Haftalık özet fişi", meta: [[`Dönem: ${f(a)} - ${f(b)}.${b.getFullYear()}`, ""]], no: `H-${r.ws.slice(2).replace(/-/g, "")}`, cols: ["Gün", "Biten"],
    rows: r.days.map((d, i) => ({ title: `${pad(pd(d).getDate())} ${GUN_L[i]}`, bar: r.doneBy[i] / max, val: d > t ? "-" : String(r.doneBy[i]), tone: d > t ? "f" : "d" })),
    more: "", sub: [r.prevDone ? [r.span < 7 ? "Geçen hafta (aynı günler)" : "Geçen hafta", String(r.prevDone)] : null, r.prevDone ? ["Fark", `${diff >= 0 ? "+" : "-"}${Math.abs(diff)}`] : null].filter(Boolean), total: ["Toplam biten", String(r.done)],
    lines: [
      r.rate != null ? ["Planlanandan biten", `${r.plannedDone}/${r.planned}`] : null, r.done ? ["En verimli gün", GUN_L[r.busiest]] : null,
      ...r.hab.slice(0, 5).map((h) => [h.name, `${h.n}/7`]), foc ? ["Odak süresi", relMin(foc)] : null,
      r.left.length ? ["Bitmeyen", String(r.left.length), "m"] : null, ["Gelecek haftaki görev", String(r.next.length)],
    ].filter(Boolean),
    stamp: !cur || dow(t) === 6 ? "Hafta tamam" : "Sürüyor", code: fisCode("H", ws, r.done),
  };
}
const fisText = (m) => [`Akış · ${m.head}`, m.meta[0].filter(Boolean).join(" "), "", ...m.rows.map((x) => `${x.id ? (x.done ? "[x] " : "[ ] ") : ""}${x.title} — ${x.val}${x.sub ? ` (${x.sub})` : ""}`), m.more, "", ...m.sub.map(([a, b]) => `${a}: ${b}`), `${m.total[0]}: ${m.total[1]}`, ...m.lines.map(([a, b]) => `${a}: ${b}`)].filter((x, i, a) => x || a[i - 1]).join("\n");
/* Fişi düz kâğıt olarak çizer. Ekrandaki animasyon da paylaşılan görsel de bu tek çizimi kullanır. */
function fisPaper(m, now, S) {
  const W = FIS_W, P = FIS_P, R = W - P, INK = "#26282E", DIM = "#5D6068", RED = "#B3261E", BLUE = "#0B63CE", hit = [];
  const F = (px, b) => `${b ? 700 : 400} ${px}px 'IBM Plex Mono',ui-monospace,Menlo,monospace`;
  const c = document.createElement("canvas"); let g = c.getContext("2d"), draw = false, y = 0;
  const T = (s, x, yy, f, col = INK, al = "left", mw = 0) => { if (!draw) return 0; g.font = f; g.fillStyle = col; g.textAlign = al; let v = String(s); if (mw && g.measureText(v).width > mw) { while (v.length > 1 && g.measureText(v + "…").width > mw) v = v.slice(0, -1); v = v.trimEnd() + "…"; } g.fillText(v, x, yy); return g.measureText(v).width; };
  const rule = (ch) => { y += 15; if (draw) { g.font = F(12.5); const n = Math.floor((W - 2 * P) / g.measureText(ch).width), w = n * g.measureText(ch).width; T(ch.repeat(n), P + (W - 2 * P - w) / 2, y, F(12.5), DIM); } y += 4; };
  const pair = (a, b, px = 13, bold = false, col = INK) => { y += Math.round(px * 1.55); const aw = T(fisUp(a), P, y, F(px, bold), col, "left", 208), bw = T(fisUp(b), R, y, F(px, bold), col, "right"); if (draw && !bold) { g.font = F(px); const dw = g.measureText(".").width, from = P + aw + dw, n = Math.floor((R - bw - dw - from) / dw); if (n > 1) T(".".repeat(n), R - bw - dw, y, F(px), "rgba(38,40,46,.38)", "right"); } };
  const body = () => {
    y = 50; T("AKIŞ", W / 2, y, F(34, true), INK, "center"); y += 22; T(fisUp(m.head), W / 2, y, F(13.5, true), INK, "center"); y += 8;
    rule("-");
    y += 16; T(fisUp(m.meta[0][0]), P, y, F(12.5)); T(fisUp(m.meta[0][1]), R, y, F(12.5), INK, "right");
    y += 18; T(`SAAT: ${pad(now.getHours())}:${pad(now.getMinutes())}`, P, y, F(12.5)); T(`FİŞ NO: ${m.no}`, R, y, F(12.5), INK, "right");
    rule("-"); y += 15; T(fisUp(m.cols[0]), P, y, F(12.5, true)); T(fisUp(m.cols[1]), R, y, F(12.5, true), INK, "right"); y += 4;
    for (const x of m.rows) {
      const col = x.tone === "m" ? RED : x.tone === "f" ? "#777A82" : INK, y0 = y;
      if (x.bar != null) { y += 23; T(fisUp(x.title), P, y, F(13), col); T(x.val, R, y, F(13, true), col, "right"); if (draw && x.bar) { g.fillStyle = INK; const n = Math.max(1, Math.round(x.bar * 12)); for (let i = 0; i < n; i++) g.fillRect(P + 128 + i * 9, y - 9.5, 7, 10); } }
      else {
        y += 19; if (draw) { g.strokeStyle = col; g.lineWidth = 1.3; g.strokeRect(P + 0.7, y - 10, 10.5, 10.5); if (x.done) { g.lineWidth = 1.9; g.beginPath(); g.moveTo(P + 3, y - 5); g.lineTo(P + 5.4, y - 2.4); g.lineTo(P + 9.4, y - 7.8); g.stroke(); } }
        T(fisUp(x.title), P + 20, y, F(13, true), col, "left", 206); T(x.val, R, y, F(13, true), col, "right");
        y += 15; T(fisUp(x.sub), P + 20, y, F(11), x.tone === "m" ? RED : DIM, "left", 206); y += 4;
      }
      if (x.id) hit.push({ id: x.id, y: y0, h: y - y0, t: x });
    }
    if (m.more) { y += 20; T(fisUp(m.more), W / 2, y, F(12), DIM, "center"); }
    rule("-"); for (const [a, b] of m.sub) pair(a, b);
    y += 31; T(fisUp(m.total[0]), P, y, F(19, true)); T(m.total[1], R, y, F(26, true), INK, "right"); y += 2;
    rule("="); for (const [a, b, tn] of m.lines) pair(a, b, 13, false, tn === "m" ? RED : INK);
    rule("-"); const sy = y + 34; y += 70; // kaşe yeri
    const bars = fisBars(m.code), un = (W - 2 * P) / bars.reduce((a, b) => a + b, 0); let bx = P; if (draw) bars.forEach((w, i) => { if (i % 2 === 0) { g.fillStyle = INK; g.fillRect(bx, y, w * un, 42); } bx += w * un; });
    y += 57; T(m.code.split("").join(" "), W / 2, y, F(11), INK, "center"); y += 25; T("MALİ DEĞERİ YOKTUR", W / 2, y, F(11.5), DIM, "center"); y += 17; T("İYİ GÜNLER DİLERİZ", W / 2, y, F(11.5), DIM, "center"); y += 28;
    return sy;
  };
  body(); const H = Math.ceil(y); hit.length = 0;
  c.width = W * S; c.height = H * S; g = c.getContext("2d"); g.scale(S, S); draw = true;
  // tırtıklı kesik kenarlar
  g.beginPath(); g.moveTo(0, 5); const z = W / 40; for (let i = 0; i < 40; i++) { g.lineTo((i + 0.5) * z, 0); g.lineTo((i + 1) * z, 5); } g.lineTo(W, H - 5); for (let i = 40; i > 0; i--) { g.lineTo((i - 0.5) * z, H); g.lineTo((i - 1) * z, H - 5); } g.closePath(); g.save(); g.clip();
  g.fillStyle = "#F6F5F0"; g.fillRect(0, 0, W, H);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < W * H / 90; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(90,80,60,.05)" : "rgba(255,255,255,.55)"; g.fillRect(rnd() * W, rnd() * H, 0.6 + rnd() * 1.6, 0.6); } // kâğıt lifi
  const sy = body();
  g.globalCompositeOperation = "lighten"; for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(246,245,240,${0.05 + rnd() * 0.12})`; g.fillRect(0, rnd() * H, W, 0.5 + rnd()); } // termal baskı izi
  g.restore();
  const sc = document.createElement("canvas"); sc.width = 190 * S; sc.height = 64 * S; const k = sc.getContext("2d"); k.scale(S, S); k.strokeStyle = k.fillStyle = BLUE; k.lineWidth = 2.4; k.beginPath(); k.roundRect(6, 6, 178, 52, 7); k.stroke(); k.lineWidth = 1; k.beginPath(); k.roundRect(10.5, 10.5, 169, 43, 4); k.stroke();
  k.font = F(20, true); k.textAlign = "center"; const st = fisUp(m.stamp), sw = k.measureText(st).width; k.save(); k.translate(95, 39); if (sw > 156) k.scale(156 / sw, 1); k.fillText(st, 0, 0); k.restore();
  k.globalCompositeOperation = "destination-out"; for (let i = 0; i < 420; i++) { k.fillStyle = `rgba(0,0,0,${0.25 + rnd() * 0.6})`; k.fillRect(rnd() * 190, rnd() * 64, 0.5 + rnd() * 1.3, 0.5 + rnd() * 1.1); } // mürekkep dökülmeleri
  return { c, sc, W, H, S, sy, hit };
}
const fisStamp = (g, p, x, y, q) => { if (q <= 0) return; const e = 1 - Math.pow(1 - Math.min(1, q), 3), s = 1.7 - 0.7 * e; g.save(); g.translate(x + p.W / 2 + 34, y + p.sy); g.rotate(-0.13); g.scale(s, s); g.globalAlpha = 0.9 * e; g.globalCompositeOperation = "multiply"; g.drawImage(p.sc, -95, -32, 190, 64); g.restore(); };
/* Kâğıt şeritler hâlinde bükülür: her şeridin açısı toplanarak derinliği bulunur; öne gelen şerit genişler, eğimli olan gölgelenir */
function fisFrame(g, p, o) {
  const { len, neck, tip, wave, ph, top, cx } = o, step = 2, f = 760; let y = top, z = 0;
  for (let d = 0; d < len && y < o.max; d += step) {
    const h = Math.min(step, len - d), v = p.H - len + d;
    const th = -neck * Math.exp(-d / 62) + tip * Math.exp(-(len - d) / 46) + wave * Math.sin(d / 74 - ph) * Math.min(1, d / 90);
    z += Math.sin(th) * h; const dy = Math.cos(th) * h, k = f / (f - (z + neck * 58)), w = p.W * k;
    g.drawImage(p.c, 0, v * p.S, p.c.width, h * p.S, cx - w / 2, y, w, dy * k + 0.7);
    const sh = Math.max(-0.12, Math.min(0.5, -th * 0.42)); // aşağı bakan yüz koyulaşır
    if (sh > 0.012) { g.fillStyle = `rgba(28,34,52,${sh})`; g.fillRect(cx - w / 2, y, w, dy * k + 0.1); }
    y += dy * k;
  }
  return y;
}
const FIS_PAD = 34, FIS_TOP = 22;
function Receipt({ init, close: close0, act, notify, ...data }) {
  const [k, setK] = useState(init.k || "gun"), [ws, setWs] = useState(init.ws || weekStart(today())), [busy, setBusy] = useState(false), [pap, setPap] = useState(null), [ready, setReady] = useState(false);
  const close = useCallback(() => { init.done?.(); close0(); }, []);
  const [swRef] = useSwipeClose(close), cv = useRef(null), body = useRef(null), slot = useRef(null), stampRef = useRef(null), runs = useRef(0);
  const [now] = useState(() => new Date());
  const m = k === "gun" ? fisDay(data) : fisWeek(data, ws), cur = ws === weekStart(today()), text = fisText(m);
  useEffect(() => { const h = (e) => e.key === "Escape" && close(); addEventListener("keydown", h); return () => removeEventListener("keydown", h); }, []);
  // veri, tür ya da hafta değişince yeni kâğıt basılır
  useEffect(() => { let off = false; setReady(false); body.current?.scrollTo(0, 0);
    const fonts = Promise.all(["400 13px 'IBM Plex Mono'", "700 13px 'IBM Plex Mono'"].map((f) => document.fonts?.load(f, "AŞİ"))).catch(() => {});
    Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))]).then(() => { if (!off) setPap(fisPaper(m, now, Math.min(3, Math.max(2, window.devicePixelRatio || 1)))); });
    return () => { off = true; };
  }, [text]);
  useEffect(() => {
    const c = cv.current; if (!c || !pap) return;
    const D = Math.min(3, window.devicePixelRatio || 1), CW = pap.W + FIS_PAD * 2, CH = pap.H + FIS_TOP + 40, g = c.getContext("2d"); let raf = 0, t0 = 0;
    c.width = Math.round(CW * D); c.height = Math.round(CH * D);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || !!document.querySelector(".nomotion"), PR = runs.current++ ? 1.35 : 2.1, LED = slot.current;
    const ease = (x) => { const a = 0.16, v = 1 / (1 - a); return x < a ? (v * x * x) / (2 * a) : x > 1 - a ? 1 - (v * (1 - x) * (1 - x)) / (2 * a) : v * (x - a / 2); }; // yumuşak kalkış ve duruş, arada sabit hız
    const final = () => { g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, CW, CH); g.drawImage(pap.c, FIS_PAD, FIS_TOP, pap.W, pap.H); LED?.classList.remove("on"); setReady(true); };
    if (still) { final(); return; }
    LED?.classList.add("on");
    const tick = (n) => {
      t0 = t0 || n; const t = (n - t0) / 1000 - 0.15;
      if (t > PR + 1.35) return final();
      raf = requestAnimationFrame(tick); if (t < 0) return;
      const pr = Math.min(1, t / PR), r = Math.max(0, t - PR - 0.12), len = Math.max(1, pap.H * ease(pr)); // r: kopup serbest kalma süresi
      const damp = Math.exp(-r * 4.6), sw = r ? damp * Math.cos(r * 8.5) : 1, drop = r ? FIS_TOP * (1 - Math.exp(-r * 6) * Math.cos(r * 7.5)) : 0, grow = Math.min(1, len / 110), end = Math.max(0, 1 - Math.max(0, r - 0.9) / 0.3);
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, CW, CH); g.imageSmoothingQuality = "high";
      fisFrame(g, pap, { len, neck: 0.62 * grow * sw * end, tip: 0.55 * grow * (r ? sw * 0.8 : 1) * end, wave: 0.075 * (r ? damp : 1) * end, ph: t * 3.4, top: drop, cx: CW / 2, max: body.current ? body.current.scrollTop + body.current.clientHeight + 8 : CH });
      if (damp > 0.03) { const s = g.createLinearGradient(0, 0, 0, 30); s.addColorStop(0, `rgba(6,9,18,${0.62 * (r ? damp : 1)})`); s.addColorStop(1, "rgba(6,9,18,0)"); g.globalCompositeOperation = "source-atop"; g.fillStyle = s; g.fillRect(0, 0, CW, 30); g.globalCompositeOperation = "source-over"; } // yazıcı ağzının gölgesi
      if (pr >= 1) LED?.classList.remove("on");
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [pap]);
  // kaşe, ekranda göründüğü anda vurulur (uzun fişte aşağı kaydırınca)
  useEffect(() => {
    const el = stampRef.current; if (!ready || !el || !pap) return;
    el.width = pap.sc.width; el.height = pap.sc.height; el.getContext("2d").drawImage(pap.sc, 0, 0);
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { el.classList.add("hit"); io.disconnect(); } }, { root: body.current, threshold: 0.9 });
    io.observe(el); return () => io.disconnect();
  }, [ready, pap]);
  const save = async () => {
    if (busy) return; setBusy(true);
    try {
      const p = fisPaper(m, now, 3), M = 30, o = document.createElement("canvas"); o.width = (p.W + 2 * M) * 3; o.height = (p.H + 2 * M) * 3;
      const g = o.getContext("2d"); g.scale(3, 3); g.fillStyle = "#0A0C12"; g.fillRect(0, 0, o.width, o.height); g.drawImage(p.c, M, M, p.W, p.H); fisStamp(g, p, M, M, 1);
      const b = await new Promise((ok) => o.toBlob(ok, "image/png")), name = `akis-${k === "gun" ? "gun" : "hafta"}-${k === "gun" ? today() : ws}.png`, f = new File([b], name, { type: "image/png" });
      if (isTouch() && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
      else { const u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); notify("Fiş görsel olarak indirildi", null, "ok"); }
    } catch (e) { if (e?.name !== "AbortError") notify("Fiş görsele çevrilemedi"); }
    setBusy(false);
  };
  const copy = () => navigator.clipboard?.writeText(text).then(() => notify("Fiş metin olarak kopyalandı", null, "ok")).catch(() => {});
  return (
    <div className="fis-wrap" ref={swRef} role="dialog" aria-modal="true" aria-label={k === "gun" ? "Günün özeti" : "Haftalık özet"}>
      <div className="fis-scrim" onClick={close} />
      <div className="fis-top">
        <div className="fis-seg" role="group" aria-label="Fiş türü">{[["gun", "Gün"], ["hafta", "Hafta"]].map(([v, l]) => <button key={v} className={k === v ? "on" : ""} aria-pressed={k === v} onClick={() => setK(v)}>{l}</button>)}</div>
        {k === "hafta" && <span className="fis-nav"><button onClick={() => setWs(addDays(ws, -7))} aria-label="Önceki hafta"><LuChevronLeft size={18} /></button><button disabled={cur} onClick={() => setWs(addDays(ws, 7))} aria-label="Sonraki hafta"><LuChevronRight size={18} /></button></span>}
        <button className="fis-x" onClick={close} aria-label="Kapat"><LuX size={18} /></button>
      </div>
      <div className="fis-slot" ref={slot} aria-hidden="true"><i /></div>
      <div className="fis-body" ref={body} onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="fis-stage" style={pap ? { width: pap.W + FIS_PAD * 2, height: pap.H + FIS_TOP + 40 } : { height: 400 }}>
          <canvas ref={cv} aria-hidden="true" /><p className="fis-sr">{text}</p>
          {ready && pap && <canvas ref={stampRef} className="fis-st" aria-hidden="true" style={{ left: FIS_PAD + pap.W / 2 + 34 - 95, top: FIS_TOP + pap.sy - 32 }} />}
          {ready && pap?.hit.map((h) => <button key={h.id} className="fis-hit" style={{ top: h.y + FIS_TOP + 1, height: h.h, left: FIS_PAD + 12, right: FIS_PAD + 12 }} aria-label={`${h.t.title} görevini aç`} onClick={() => { close(); act.edit(h.id); }} />)}
        </div>
        {ready && k === "gun" && now.getHours() >= 19 && act.closeDay && <div className="fis-after dsum"><DayClose tasks={data.tasks} act={act} onDone={close} /></div>}
        {ready && k === "hafta" && m.cur && m.r.left.length > 0 && <button className="btn fis-later" onClick={() => act.postpone(m.r.left)}>Bitmeyen {m.r.left.length} görevi yarına ertele</button>}
      </div>
      <div className="fis-act"><button className="btn" onClick={copy}><LuCopy size={16} />Kopyala</button><button className="btn pri" disabled={busy} onClick={save}>{isTouch() ? <LuShare size={16} /> : <LuDownload size={16} />}{isTouch() ? "Görsel olarak paylaş" : "Görsel olarak kaydet"}</button></div>
    </div>
  );
}
/* ═════════ SHEETS & SPOTLIGHT ═════════ */
// @lazy}
/* plan penceresindeki alt görev düzenleyici: Enter yeni madde açar, çok satırlı yapıştırma maddelere bölünür */
function SubEdit({ subs, set, pend, color, auto }) {
  const [v, setV] = useState(""), inp = useRef(null);
  pend.current = v;
  const add = (txt) => { const a = subLines(txt).slice(0, Math.max(0, 50 - subs.length)).map((t) => ({ id: uid(), t, d: false })); if (a.length) set([...subs, ...a]); setV(""); };
  const upd = (id, patch) => set(subs.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const del = (id) => { set(subs.filter((s) => s.id !== id)); inp.current?.focus({ preventScroll: true }); };
  return (
    <section className="ts-g ts-subs" aria-label="Alt görevler">
      {subs.map((s) => <div key={s.id} className={`sub-e ${s.d ? "on" : ""}`}>
        <Check on={s.d} color={color} onClick={() => upd(s.id, { d: !s.d })} label={`${s.t}: ${s.d ? "işareti kaldır" : "işaretle"}`} />
        <input value={s.t} maxLength={140} aria-label="Alt görev" onChange={(e) => upd(s.id, { t: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); inp.current?.focus(); } if (e.key === "Backspace" && !s.t) { e.preventDefault(); del(s.id); } }} />
        <button className="sub-x" onClick={() => del(s.id)} aria-label={`${s.t || "Alt görev"}: kaldır`}><LuX size={15} /></button>
      </div>)}
      {subs.length < 50 && <div className="sub-e new"><LuPlus size={17} />
        <input ref={inp} value={v} maxLength={140} autoFocus={auto} enterKeyHint="next" placeholder="Alt görev ekle" aria-label="Alt görev ekle" onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); add(v); } }}
          onPaste={(e) => { const t = e.clipboardData?.getData("text") || ""; if (/\n/.test(t.trim())) { e.preventDefault(); add(v + t); } }} />
        {v.trim() && <button className="sub-ok" onClick={() => { add(v); inp.current?.focus(); }}>Ekle</button>}
      </div>}
    </section>
  );
}
function TaskSheet({ init, lists, close, onSave, onDelete, ai, onTemplates }) {
  const [swRef, swH] = useSwipeClose(close);
  const titleRef = useRef(null), t0 = useRef(performance.now());
  // dokunmatik ekranda klavye kendiliğinden açılmaz (iOS'ta açılırken zıplamasın); masaüstünde açılış bitince imleç başlığa gelir
  useEffect(() => { if (matchMedia("(pointer:coarse)").matches) return; const id = setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 260); return () => clearTimeout(id); }, []);
  const editing = !!init.id;
  const [f, setF] = useState({ title: "", date: today(), time: null, dur: 60, list: "kisisel", prio: 0, repeat: "none", note: "", ...init });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  // yapay zekâ düzenlemesi: başlığa yazılan "yarın 9'da diş hekimi 45 dk #iş" gibi metinden alanları doldurur
  const [aiSt, setAiSt] = useState(null); // null | { busy } | { done, prev, what, src } | { err, prev? }
  const aiFix = async (over) => {
    const text = (typeof over === "string" ? over : f.title).trim(); if (!text || aiSt?.busy) return;
    const prev = f, RP = { gunluk: "daily", haftaici: "weekdays", haftasonu: "weekend", haftalik: "weekly", aylik: "monthly", yillik: "yearly" };
    const cap = (t) => (t ? t[0].toLocaleUpperCase("tr") + t.slice(1) : t);
    const p = parseQuick(text, lists, f.list), patch = { title: cap(p.title) || text };
    if (p.date) patch.date = p.date; if (p.time) { patch.time = p.time; patch.dur = p.dur || f.dur || 30; } else if (p.dur) patch.dur = p.dur;
    if (p.list !== f.list) patch.list = p.list; if (p.prio) patch.prio = p.prio; if (p.repeat !== "none") patch.repeat = p.repeat;
    let src = "yerel";
    if (ai?.on) {
      setAiSt({ busy: true });
      try {
        const { raw } = await ai.organize(spokenTime(text));
        const g = (raw || []).find((r) => r.tur === "gorev") || (raw || [])[0];
        if (g) {
          src = "Gemini";
          if (g.baslik) patch.title = cap(String(g.baslik).trim().slice(0, 140));
          if (/^\d{4}-\d{2}-\d{2}$/.test(g.tarih || "")) patch.date = g.tarih;
          if (/^\d{2}:\d{2}$/.test(g.saat || "")) { patch.time = g.saat; patch.dur = +g.sure > 0 ? Math.min(600, +g.sure) : patch.dur || f.dur || 30; }
          if (lists.some((l) => l.id === g.liste)) patch.list = g.liste;
          if (g.oncelik !== undefined && g.oncelik !== "") patch.prio = Math.max(-1, Math.min(2, Math.round(+g.oncelik) || 0));
          if (RP[g.tekrar]) patch.repeat = RP[g.tekrar];
          if (g.ikon && ICONS[g.ikon]) { autoIc.current = false; patch.icon = g.ikon; }
        }
      } catch (e) { src = "yerel"; setAiSt({ err: e.user ? e.message : "Gemini yanıt vermedi; yerel düzenleme uygulandı." }); }
    }
    const L = { date: "tarih", time: "saat", dur: "süre", list: "liste", prio: "öncelik", repeat: "tekrar", icon: "ikon" };
    const what = Object.keys(patch).filter((k) => k !== "title" && JSON.stringify(patch[k]) !== JSON.stringify(f[k])).map((k) => L[k]).filter(Boolean);
    setF((x) => ({ ...x, ...patch }));
    setAiSt((s) => (s?.err ? { ...s, prev } : { done: true, prev, what, src }));
  };
  // sesle yaz: başlığa yazar, bitince alanları kendiliğinden doldurur
  const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const recRef = useRef(null), [rec, setRec] = useState(false);
  useEffect(() => () => recRef.current?.abort?.(), []);
  const listen = () => {
    if (recRef.current) { recRef.current.stop(); return; }
    let r; try { r = new SR(); } catch { return; }
    r.lang = "tr-TR"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    const base = f.title.trim() ? f.title.trim() + " " : ""; let fin = "", failed = false;
    r.onresult = (e) => { let mid = ""; fin = ""; for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else mid += t; } set("title", base + fin + mid); };
    r.onerror = (e) => { if (e.error === "aborted") return; failed = true; setAiSt({ err: { "not-allowed": "Mikrofon izni verilmedi. Tarayıcı ayarlarından izin ver.", "no-speech": "Ses duyulmadı, tekrar dene.", network: "Sesle yazma için internet bağlantısı gerekiyor." }[e.error] || "Sesle yazma durdu." }); };
    r.onend = () => { recRef.current = null; setRec(false); const t = (base + fin).trim(); set("title", t); if (!failed && fin.trim()) aiFix(t); };
    recRef.current = r; setRec(true); setAiSt(null);
    try { r.start(); } catch { recRef.current = null; setRec(false); }
  };
  const ok = f.title.trim().length > 0;
  // Ekle'ye basılmadan yazılı kalan alt görev de kaydedilir; boş bırakılan maddeler atılır
  const subPend = useRef("");
  const save = () => { if (!ok) return; const s = [...subsOf(f).filter((x) => x.t.trim()).map((x) => ({ ...x, t: x.t.trim() })), ...subLines(subPend.current).map((t) => ({ id: uid(), t, d: false }))]; onSave({ ...f, title: f.title.trim(), subs: s.length ? s : undefined }); };
  const lc = lists.find((l) => l.id === f.list)?.color;
  const [ipOpen, setIpOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  // gelişmiş seçenekler: varsayılandan farklı bir şey seçiliyse açık gelir
  const [adv, setAdv] = useState(() => !!(init.end || (init.prio || 0) !== 0 || (init.repeat && init.repeat !== "none") || init.note || init.subs?.length));
  const advSum = [lists.find((l) => l.id === f.list)?.name, (PRIOS.find(([n]) => n === (f.prio || 0)) || [])[1], f.repeat && f.repeat !== "none" ? REPEAT_L[f.repeat] : null, f.end ? "Çok günlü" : null, subsOf(f).length ? `${subDone(f)}/${subsOf(f).length} alt görev` : null, f.note ? "Not var" : null].filter(Boolean).join(" · ");
  // ikon seçilmemişse başlığa göre konuyla ilgili ikonu kendisi seçer; elle seçilince durur
  const autoIc = useRef(!hasIcon(init.icon));
  useEffect(() => { if (!autoIc.current) return; const g = iconGuess(f.title); setF((x) => (x.icon === (g || null) ? x : { ...x, icon: g || null })); }, [f.title]);
  return (
    <>
      <div className="sheet-scrim" style={{ zIndex: 61 }} onMouseDown={() => { if (performance.now() - t0.current > 350) close(); }} />
      <div ref={swRef} className="sheet wide ts-bs" style={{ zIndex: 62 }} role="dialog" aria-label={editing ? "Planı düzenle" : "Yeni plan"} onKeyDown={(e) => { if (e.key === "Escape") close(); if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save(); }}>
        <div className="hb2-grab ts-grab" {...swH}><span /></div>
        <div className="sheet-b ts">
          <div className="ts-head" {...swH}><b>{editing ? "Planı düzenle" : "Yeni plan"}</b>{!editing && onTemplates && <button className="ts-tpl" onPointerDown={stopE} onClick={onTemplates}><LuLayoutTemplate size={15} />Şablonlar</button>}</div>
          {/* başlık + ikon */}
          <section className="ts-g">
            <div className="ts-title">
              <button className={`ts-ic ${ipOpen ? "open" : ""}`} onClick={() => setIpOpen((o) => !o)} aria-expanded={ipOpen} aria-label={hasIcon(f.icon) ? `İkon: ${iconLabel(f.icon)}, değiştir` : "İkon seç"} title="İkon seç">
                {hasIcon(f.icon) ? <IconTile k={f.icon} size={40} /> : <span className="inone"><LuPlus size={16} /></span>}
              </button>
              <input ref={titleRef} value={f.title} onChange={(e) => { set("title", e.target.value); if (aiSt && !aiSt.busy) setAiSt(null); }} onKeyDown={(e) => e.key === "Enter" && save()} placeholder="Ne yapılacak?" aria-label="Başlık" />
              {SR && <button className={`vx-mic sm ${rec ? "on" : ""}`} onClick={listen} aria-pressed={rec} aria-label={rec ? "Dinlemeyi durdur" : "Sesle yaz"} title={rec ? "Dinliyorum… durdurmak için dokun" : "Sesle yaz"}><LuMic size={19} strokeWidth={2.3} /></button>}
              <button className={`vx-ai sm ${aiSt?.busy ? "busy" : ""}`} onClick={() => aiFix()} disabled={!f.title.trim() || aiSt?.busy || rec} aria-label="Yapay zekâyla düzenle" title="Yazdığından tarih, saat, süre, liste ve tekrarı doldur (örn. “yarın 9'da diş hekimi 45 dk”)"><LuSparkles size={18} /><span>{aiSt?.busy ? "…" : "Düzenle"}</span></button>

            </div>
            {aiSt && !aiSt.busy && <div className={`ts-aimsg ${aiSt.err ? "err" : ""}`} role="status">
              {aiSt.err ? aiSt.err : aiSt.what.length ? `${aiSt.src === "Gemini" ? "Yapay zekâ" : "Akış"} doldurdu: ${aiSt.what.join(", ")}` : "Değiştirilecek bir şey bulunamadı"}
              {aiSt.prev && <button onClick={() => { setF(aiSt.prev); setAiSt(null); }}>Geri al</button>}
            </div>}
            {ipOpen && <IconPicker value={f.icon} hint={f.title} onPick={(k) => { autoIc.current = false; set("icon", k); setIpOpen(false); }} />}
          </section>
          {/* zaman */}
          <section className="ts-g">
            <div className="ts-row"><span className="ts-k">Tarih</span>
              <div className="ts-v"><div className="seg sm">{[[today(), "Bugün"], [addDays(today(), 1), "Yarın"], [null, "Yok"]].map(([v, l]) => <button key={l} className={f.date === v ? "on" : ""} onClick={() => set("date", v)}>{l}</button>)}</div>
                <input type="date" className="ts-date" aria-label="Başka gün" value={f.date || ""} onChange={(e) => set("date", e.target.value || null)} /></div>
            </div>
            <div className="ts-row"><span className="ts-k">Saat</span>
              <div className="ts-v"><small>{f.time ? `${f.time} – ${mhm(hm(f.time) + (f.dur || 30))}` : "Tüm gün"}</small>
                <button className={`sw ${f.time ? "on" : ""}`} aria-label="Saatli" aria-pressed={!!f.time} onClick={() => set("time", f.time ? null : (f.date === today() ? mhm(Math.min(23 * 60, Math.ceil((nowMin() + 1) / 30) * 30)) : "09:00"))} /></div>
            </div>
            {f.time && <div className="ts-time">
              <TimeWheel value={f.time} onChange={(v) => set("time", v)} />
              <div className="ts-dur"><span className="ts-k">Süre</span><div className="ts-chips">{[15, 30, 45, 60, 90, 120, 180].map((m) => <button key={m} className={f.dur === m ? "on" : ""} onClick={() => set("dur", m)}>{relMin(m)}</button>)}</div></div>
            </div>}
          </section>
          {/* liste, öncelik, tekrar */}
          <button className={`ts-adv ${adv ? "open" : ""}`} onClick={() => setAdv((o) => !o)} aria-expanded={adv}>
            <span className="l">Gelişmiş seçenekler<small>{advSum}</small></span><LuChevronDown size={16} className="ch" />
          </button>
          {adv && <div className="ts-advb">
          {(subOpen || subsOf(f).length > 0) && <SubEdit subs={subsOf(f)} set={(a) => set("subs", a.length ? a : undefined)} pend={subPend} color={lc} auto={subOpen && !init.subs?.length} />}
          {!f.time && <section className="ts-g">
            <div className="ts-row"><span className="ts-k">Bitiş</span>
              <div className="ts-v end-pick">
                {f.end ? <><span className="end-n">{Math.round((pd(f.end) - pd(f.date)) / 864e5) + 1} gün</span><button className="end-x" onClick={() => set("end", undefined)} aria-label="Bitişi kaldır"><LuX size={13} /></button></> : <small>Çok günlüyse</small>}
                <input type="date" className="ts-date" aria-label="Bitiş günü" min={f.date || undefined} value={f.end || ""} onChange={(e) => set("end", e.target.value && e.target.value > f.date ? e.target.value : undefined)} />
              </div>
            </div>
          </section>}
          <section className="ts-g ts-opts">
            <div className="ts-orow"><span className="ts-k">Liste</span><div className="ts-chips lists">{lists.map((l) => <button key={l.id} className={f.list === l.id ? "on" : ""} style={{ "--lc": l.color }} onClick={() => set("list", l.id)}><span className="dot" style={{ background: l.color }} />{l.name}</button>)}</div></div>
            <div className="ts-orow"><span className="ts-k">Öncelik</span><div className="ts-chips prio">{PRIOS.map(([n, l, , c]) => <button key={n} className={(f.prio || 0) === n ? "on" : ""} style={{ "--pc": c }} onClick={() => set("prio", n)}><PrioIcon n={n} size={13} />{l}</button>)}</div></div>
            <div className="ts-orow"><span className="ts-k">Tekrar</span><div className="ts-chips rep" role="radiogroup" aria-label="Tekrar">{Object.entries(REPEAT_L).map(([k, l]) => <button key={k} role="radio" aria-checked={f.repeat === k} className={f.repeat === k ? "on" : ""} onClick={() => set("repeat", k)}>{l}</button>)}</div></div>
          </section>
          {noteOpen || f.note ? <section className="ts-g"><textarea className="ts-note" autoFocus={noteOpen && !f.note} value={f.note} onChange={(e) => set("note", e.target.value)} rows={2} placeholder="Not" aria-label="Not" /></section>
            : null}
          {(!(subOpen || subsOf(f).length > 0) || !(noteOpen || f.note)) && <div className="ts-adds">
            {!(subOpen || subsOf(f).length > 0) && <button className="ts-addnote" onClick={() => setSubOpen(true)}><LuPlus size={15} />Alt görev ekle</button>}
            {!(noteOpen || f.note) && <button className="ts-addnote" onClick={() => setNoteOpen(true)}><LuPlus size={15} />Not ekle</button>}
          </div>}
          </div>}
        </div>
        <div className="sheet-f">
          {editing && <button className="btn danger-t ts-del" onClick={() => onDelete(init.id)} aria-label="Sil" title="Sil"><LuTrash2 size={19} strokeWidth={2.2} /></button>}
          <button className="btn" onClick={close}>Vazgeç</button><button className="btn pri" disabled={!ok} onClick={save}>{editing ? "Kaydet" : "Ekle"}</button>
        </div>
      </div>
    </>
  );
}

/* ═════════ ODAK SAYACI ═════════ */
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
const runLeft = (r) => (r.end ? Math.max(0, r.end - Date.now()) : r.left || 0);
// bitiş sesi: üç kısa nota; ses izni başlat düğmesine dokununca alınır
let focusAC = null;
const focusSound = {
  arm: () => { try { focusAC = focusAC || new (window.AudioContext || window.webkitAudioContext)(); focusAC.resume?.(); } catch {} },
  play: () => { try { const c = focusAC; if (!c) return; [659.25, 783.99, 1046.5].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.18; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.75); }); } catch {} },
};
const FocusRing = ({ p, size = 34, w = 4 }) => { const r = (size - w) / 2, c = 2 * Math.PI * r; return <svg className="f-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true"><circle cx={size / 2} cy={size / 2} r={r} strokeWidth={w} className="tr" /><circle cx={size / 2} cy={size / 2} r={r} strokeWidth={w} className="pr" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, p)))} transform={`rotate(-90 ${size / 2} ${size / 2})`} /></svg>; };
function FocusBar({ run, ctl, open }) {
  useNow(1000, !!run.end);
  const left = runLeft(run), mola = run.k === "mola";
  return (
    <div className={`fbar ${mola ? "mola" : ""} ${run.end ? "" : "paused"}`}>
      <button className="fb-m" onClick={open} aria-label={`${mola ? "Mola" : "Odak"}: ${mmss(left)} kaldı, ayrıntıyı aç`}><FocusRing p={left / run.ms} /><span><b>{mmss(left)}</b><small>{run.end ? (mola ? "Mola" : run.title || "Odak") : "Duraklatıldı"}</small></span></button>
      <button className="fb-p" onClick={run.end ? ctl.pause : ctl.resume} aria-label={run.end ? "Duraklat" : "Devam et"}>{run.end ? <LuPause size={18} /> : <LuPlay size={18} />}</button>
    </div>
  );
}
function FocusPanel({ run, setup, def, task, ctl, act, close }) {
  useNow(500, !!run?.end);
  const [min, setMin] = useState(def);
  // sayaç ekrandayken telefon ekranı kapanmasın (destekleyen cihazlarda)
  useEffect(() => {
    if (!run?.end || !navigator.wakeLock) return; let lk = null, off = false;
    const get = () => document.visibilityState === "visible" && navigator.wakeLock.request("screen").then((l) => { if (off) l.release(); else lk = l; }).catch(() => {});
    get(); document.addEventListener("visibilitychange", get);
    return () => { off = true; document.removeEventListener("visibilitychange", get); lk?.release?.().catch(() => {}); };
  }, [!!run?.end]);
  const fin = setup?.fin, left = run ? runLeft(run) : 0, open = task && !task.done;
  return (
    <GlassPop label="Odak sayacı" close={close}>
      <div className={`foc ${run?.k === "mola" || fin?.k === "mola" ? "mola" : ""}`}>
        {fin ? <>
          <b className="fo-t">{fin.k === "mola" ? "Mola bitti" : "Süre doldu"}</b>
          <p className="fo-s">{fin.k === "mola" ? "Hazırsan yeni bir tura başla." : <>{fin.title && <>{fin.title} · </>}{relMin(setup.m)} odak süresi kaydedildi</>}</p>
          <div className="fo-b">
            {fin.k === "odak" && <button className="btn" onClick={() => ctl.start({ id: fin.id, title: fin.title, min: 5, k: "mola" })}><LuCoffee size={16} />5 dk mola</button>}
            <button className={`btn ${fin.k === "mola" || !open ? "pri" : ""}`} onClick={() => ctl.start({ id: fin.id, title: fin.title, min: fin.k === "odak" ? Math.round(fin.ms / 6e4) : def })}><LuTimer size={16} />{fin.k === "mola" ? "Yeni tur" : "Bir tur daha"}</button>
          </div>
          {open && fin.k === "odak" && <button className="btn pri fo-w" onClick={() => { close(); act.toggle(task.id); }}><LuCheck size={16} strokeWidth={3} />Görevi tamamla</button>}
          <button className="btn ghost fo-w" onClick={close}>Kapat</button>
        </> : run ? <>
          <b className="fo-t">{run.k === "mola" ? "Mola" : run.title || "Odak"}</b>
          <div className="fo-ring" role="timer" aria-label={`${mmss(left)} kaldı`}><FocusRing p={left / run.ms} size={208} w={10} /><div><b>{mmss(left)}</b><small>{run.end ? `${relMin(Math.round(run.ms / 6e4))} ${run.k === "mola" ? "mola" : "odak"}` : "Duraklatıldı"}</small></div></div>
          <div className="fo-b"><button className="btn" onClick={() => ctl.stop()}><LuSquare size={14} />Bitir</button><button className="btn pri" onClick={run.end ? ctl.pause : ctl.resume}>{run.end ? <><LuPause size={16} />Duraklat</> : <><LuPlay size={16} />Devam et</>}</button></div>
          {open && run.k === "odak" && <button className="btn ghost fo-w" onClick={() => ctl.stop(true)}>Bitir ve görevi tamamla</button>}
        </> : <>
          <b className="fo-t">{setup.title || "Odak sayacı"}</b>
          <p className="fo-s">{setup.title ? "Bu göreve ne kadar odaklanacaksın?" : "Ne kadar odaklanacaksın?"}</p>
          <div className="fo-d" role="radiogroup" aria-label="Süre">{[15, 25, 45, 60].map((m) => <button key={m} role="radio" aria-checked={min === m} className={min === m ? "on" : ""} onClick={() => setMin(m)}><b>{m}</b><small>dk</small></button>)}</div>
          <button className="btn pri fo-w" onClick={() => ctl.start({ id: setup.id, title: setup.title, min })}><LuPlay size={16} />Başlat</button>
        </>}
      </div>
    </GlassPop>
  );
}
/* "Paylaş › Akış" ile gelen metin → yeni plan taslağı: ilk satır başlık (tarih ve saat ayrılır), kalanı ve bağlantı not */
function sharedToPlan(d, lists) {
  const T = String(d.t || "").trim(), X = String(d.x || "").trim(), U = String(d.l || "").trim();
  const isUrl = (s) => /^https?:\/\/\S+$/i.test(s), first = X.split("\n").map((s) => s.trim()).find((s) => s && !isUrl(s)) || "";
  const src = first || T || X || U; if (!src) return null;
  const p = isUrl(src) ? { title: src } : parseQuick(src.slice(0, 300), lists, "kisisel"), cap = (s) => (s ? s[0].toLocaleUpperCase("tr") + s.slice(1) : s);
  let title = isUrl(src) ? src : cap((p.title || src).trim()); const long = title.length > 90; if (long) title = title.slice(0, 88).replace(/\s+\S*$/, "") + "…";
  const parts = []; if (T && T !== src && !X.includes(T)) parts.push(T); if (X && (X !== src || long)) parts.push(X); if (U && !X.includes(U) && U !== src) parts.push(U);
  return { title, ...(p.date ? { date: p.date } : {}), ...(p.time ? { time: p.time, date: p.date || today(), dur: p.dur || 30 } : {}), ...(p.prio ? { prio: p.prio } : {}), ...(p.repeat && p.repeat !== "none" ? { repeat: p.repeat } : {}), note: parts.join("\n").slice(0, 4000) };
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

function Spotlight({ close, tasks, lists, go, act, inline, q: qIn, notes = {}, habits = [], openNote }) {
  useBackClose(close);
  const [q1, setQ] = useState("");
  const q = inline ? qIn || "" : q1;
  const [sel, setSel] = useState(0);
  const L = Object.fromEntries(lists.map((l) => [l.id, l]));
  const res = useMemo(() => {
    const fq = fold(q.trim()), m = (s) => fold(s).includes(fq); // Türkçe katlama: "tedarikci" → "tedarikçi"
    const out = [];
    const p = q.trim() ? parseQuick(q, lists, "kisisel") : null;
    if (p && p.title) out.push({ g: "Ekle", label: `“${p.title}”`, sub: [p.date && dayLabel(p.date, true), p.time, L[p.list]?.name].filter(Boolean).join(" · "), icon: <LuPlus size={16} style={{ color: "var(--acc)" }} />, run: () => act.add(p) });
    tasks.filter((x) => q.trim() && !x.gcal && (m(x.title) || (x.note && m(x.note)) || subsOf(x).some((s) => m(s.t)))).sort(sortTasks).slice(0, 7).forEach((x) => out.push({ g: "Görevler", label: x.title, sub: x.date ? `${dayLabel(x.date, true)}${x.time ? " " + x.time : ""}` : "", icon: <Check on={x.done} color={L[x.list]?.color} />, run: () => act.edit(x.id) }));
    // notlar: gün gün, eşleşen satır önizlemesiyle (en yeni gün önce)
    if (fq.length >= 2) {
      let n = 0;
      for (const d of Object.keys(notes).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().reverse()) {
        for (const line of String(notes[d]).split("\n")) {
          const i = fold(line).indexOf(fq); if (i < 0) continue;
          const a = Math.max(0, i - 24), txt = (a ? "…" : "") + line.slice(a, a + 70).trim() + (line.length > a + 70 ? "…" : "");
          out.push({ g: "Notlar", label: txt.replace(/^[•\-–]\s*/, ""), sub: dayLabel(d, true), icon: <LuNotebookPen size={16} style={{ color: "var(--green)" }} />, run: () => openNote?.(d, line) });
          if (++n >= 8) break;
        }
        if (n >= 8) break;
      }
      habits.filter((h) => m(h.name)).slice(0, 4).forEach((h) => out.push({ g: "Alışkanlıklar", label: h.name, icon: <LuFlame size={16} style={{ color: "var(--pink, #FF6482)" }} />, run: () => go("aliskanliklar") }));
    }
    [["Şablondan ekle", LuLayoutTemplate, () => act.templates()], ["Odak sayacı", LuTimer, () => act.focus()]].filter(([l]) => m(l)).forEach(([label, I, run]) => out.push({ g: "Araçlar", label, icon: <I size={16} style={{ color: "var(--acc)" }} />, run }));
        Object.entries(VIEWS).filter(([, v]) => m(v.label)).forEach(([k, v]) => out.push({ g: "Sayfalar", label: v.label, icon: <v.icon size={16} style={{ color: "var(--acc)" }} />, run: () => go(k) }));
    lists.filter((l) => m(l.name)).forEach((l) => out.push({ g: "Listeler", label: l.name, icon: <span className="dot" style={{ background: l.color, width: 10, height: 10 }} />, run: () => go("gorevler:" + l.id) }));
    return out;
  }, [q, tasks, lists, notes, habits]);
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

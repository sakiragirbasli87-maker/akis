const APP_VER = "2026-12-17-3";
/* ═════════ PWA: kurulum, service worker, güncelleme ═════════ */
const isStandalone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch { return false; } };
const IS_IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isIOS = () => IS_IOS;
const canSW = () => "serviceWorker" in navigator && ((location.protocol === "https:" && /github\.io$/.test(location.hostname)) || location.hostname === "localhost");

function usePWA(notify) {
  const [prompt, setPrompt] = useState(null);
  const [standalone, setStandalone] = useState(isStandalone);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const bip = (e) => { e.preventDefault(); setPrompt(e); };
    const done = () => { setInstalled(true); setPrompt(null); notify("Akış ana ekrana eklendi", null, "ok"); };
    addEventListener("beforeinstallprompt", bip);
    addEventListener("appinstalled", done);
    let mq; try { mq = matchMedia("(display-mode: standalone)"); mq.addEventListener("change", () => setStandalone(isStandalone())); } catch {}
    if (canSW()) {
      const t0 = Date.now();
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => {
        // açılıştan hemen sonra ya da uygulama arka plandayken güncellemeyi sormadan uygula
        const offer = (w) => {
          const busy = () => document.querySelector(".aisheet,.tsheet-bg,.sheet,.qa-mic.on") || (document.activeElement?.tagName === "INPUT" && document.activeElement.value) || (document.activeElement?.tagName === "TEXTAREA");
          if (Date.now() - t0 < 15000 && !busy()) return w.postMessage("skip");
          const onHide = () => { if (document.visibilityState === "hidden") { document.removeEventListener("visibilitychange", onHide); w.postMessage("skip"); } };
          document.addEventListener("visibilitychange", onHide);
          notify("Akış'ın yeni sürümü hazır", { label: "Yenile", run: () => w.postMessage("skip") }, "app", "Güncelleme");
        };
        document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const w = reg.installing;
          w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) offer(w); });
        });
        setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
      }).catch(() => {});
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
    }
    return () => { removeEventListener("beforeinstallprompt", bip); removeEventListener("appinstalled", done); };
  }, []);
  const install = async () => {
    if (!prompt) return false;
    prompt.prompt();
    try { await prompt.userChoice; } catch {}
    setPrompt(null);
    return true;
  };
  return { canInstall: !!prompt && !standalone, install, standalone, ios: isIOS(), installed };
}

function InstallCard({ pwa, compact }) {
  if (pwa.standalone || pwa.installed) return compact ? null : (
    <div className="fr"><div className="appi" style={{ background: "linear-gradient(160deg,#4cd964,#22a447)" }}><LuCheck size={16} strokeWidth={3} /></div><div className="l">Akış uygulama olarak kurulu<small>Ana ekrandan açıyorsun; internet yokken de çalışır.</small></div></div>
  );
  if (pwa.canInstall) return (
    <div className="fr"><div className="appimg"><AppLogo size={36} /></div><div className="l">Akış'ı uygulama olarak yükle<small>Ana ekrandan tam ekran açılır, internet yokken de çalışır.</small></div><button className="btn pri" onClick={pwa.install}><LuDownload size={12} />Yükle</button></div>
  );
  if (pwa.ios) return (
    <div className="fr ios-steps"><div className="appimg"><AppLogo size={36} /></div>
      <div className="l">iPhone'da ana ekrana ekle
        <small>Safari'de alttaki <b>Paylaş</b> <LuShare size={11} style={{ verticalAlign: -1 }} /> düğmesine bas, <b>Ana Ekrana Ekle</b>'yi seç, sonra <b>Ekle</b>.</small>
      </div>
    </div>
  );
  return compact ? null : (
    <div className="fr"><div className="appimg"><AppLogo size={36} /></div><div className="l">Uygulama olarak yükle<small>Tarayıcının menüsünden “Ana ekrana ekle” ya da “Uygulamayı yükle”yi seç. Bu seçenek GitHub'daki Akış'ta görünür.</small></div></div>
  );
}

/* mobile bottom tab bar */
// her sekmenin kendi tonu: [koyu tema, açık tema]; koyu/açık zeminde kalın etikette en az 3:1 kontrast (HIG › Accessibility)
const TABS_M = [["bugun", "Bugün", LuSun, "#FF9F0A", "#C93400"], ["takvim", "Takvim", LuCalendar, "#8E8CFF", "#5856D6"], ["gorevler", "Görevler", LuListTodo, "#409CFF", "#007AFF"], ["aliskanliklar", "Alışkanlık", LuFlame, "#FF6482", "#D30F45"], ["notlar", "Notlar", LuNotebookPen, "#30D158", "#248A3D"]];

/* alt sekme çubuğu — iOS 26 tarzı yüzen Liquid Glass kapsül:
   seçili sekmenin arkasında kayan bir "mercek", pasif sekmeler tek renk, içerik çubuğa yaklaşırken yumuşakça solar */
// Kırılma (SVG displacement) her karede arka planı yeniden işler; telefonlarda pahalı.
// "low": durağan halde yalnız bulanıklık + kenar parlaması, kırılma sadece mercek tutulurken.
try { setGlassQuality("low"); } catch (e) {}
const LG_ITEMS = {};
function lgItems(badge) {
  return LG_ITEMS[badge] || (LG_ITEMS[badge] = TABS_M.map(([k, l, I]) => {
    const b = k === "bugun" && badge > 0 ? <em aria-label={`${badge} gecikmiş`}>{badge}</em> : null;
    return { label: l, icon: <span className="lgn-ic"><I size={22} strokeWidth={1.9} />{b}</span>, activeIcon: <span className="lgn-ic"><I size={22} strokeWidth={2.3} />{b}</span> };
  }));
}
const TabBar = React.memo(TabBarImpl);
function TabBarImpl({ view, go, badge, lg }) {
  const idx = TABS_M.findIndex(([k]) => k === view);
  const cur = TABS_M[idx];
  // Liquid Glass: @zakisheriff/liquid-glass kütüphanesinin gerçek kırılmalı yüzen sekme çubuğu
  if (lg) return (
    <>
      <div className="tedge lgedge" aria-hidden="true" />
      <div className="lgnav">
        <GlassNav aria-label="Sekmeler" activeIndex={Math.max(0, idx)} intensity={5}
          onChange={(i) => { const k = TABS_M[i][0]; if (k !== view) go(k); }}
          items={lgItems(badge)} />
      </div>
    </>
  );
  return (
    <>
      <div className="tedge" aria-hidden="true" />
      <nav className="tabbar" aria-label="Sekmeler">
        {idx >= 0 && <span className="tlens" aria-hidden="true" style={{ "--i": idx, "--tcd": cur[3], "--tcl": cur[4] }} />}
        {TABS_M.map(([k, l, I, cd, cl]) => (
          <button key={k} className={view === k ? "on" : ""} style={{ "--tcd": cd, "--tcl": cl }} onClick={() => { if (view !== k) { navigator.vibrate?.(5); go(k); } }} aria-current={view === k ? "page" : undefined}>
            <span className="ti"><I size={22} strokeWidth={view === k ? 2.2 : 1.9} shapeRendering="geometricPrecision" />{k === "bugun" && badge > 0 && <em aria-label={`${badge} gecikmiş`}>{badge}</em>}</span>
            <span className="tl">{l}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

/* ── kayıttan sonra bir kez: bildirimleri açmaya davet ── */
function PushAskSheet({ close, enable }) {
  return (
    <>
      <div className="sheet-scrim" onMouseDown={close} />
      <div className="sheet acct pushask" role="dialog" aria-label="Bildirimleri aç" onKeyDown={(e) => e.key === "Escape" && close()}>
        <div className="sheet-b">
          <div className="pa-ic"><LuBell size={28} strokeWidth={2.2} /></div>
          <h3 style={{ justifyContent: "center" }}>Bildirimleri aç</h3>
          <p>Görevinin saati geldiğinde Akış seni haberdar etsin; uygulama kapalı olsa bile. Bunun için tarayıcının soracağı bildirim iznine <b>“İzin ver”</b> demen yeterli.</p>
          <ul className="pa-list">
            <li><LuClock size={14} />Saatli görevler başlarken hatırlatma</li>
            <li><LuCheck size={14} />Bildirimden tek dokunuşla “Tamamla”</li>
            <li><LuSettings size={14} />İstediğin zaman Ayarlar → Hatırlatmalar'dan kapatabilirsin</li>
          </ul>
        </div>
        <div className="sheet-f">
          <button className="btn" onClick={close}>Daha Sonra</button>
          <button className="btn pri" onClick={enable}><LuBell size={12} />Bildirimleri Aç</button>
        </div>
      </div>
    </>
  );
}

/* ═════════ PWA: kurulum, service worker, güncelleme ═════════ */
const isStandalone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch { return false; } };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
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
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        const offer = (w) => notify("Akış'ın yeni sürümü hazır", { label: "Yenile", run: () => w.postMessage("skip") }, "app", "Güncelleme");
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const w = reg.installing;
          w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) offer(w); });
        });
        setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
      }).catch(() => {});
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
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
// her sekmenin kendi tonu (Apple sistem renkleri): sabah güneşi, takvim, görevler, alev, defter
const TABS_M = [["bugun", "Bugün", LuSun, "#FF9F0A"], ["takvim", "Takvim", LuCalendar, "#5E5CE6"], ["gorevler", "Görevler", LuListTodo, "#0A84FF"], ["aliskanliklar", "Alışkanlık", LuFlame, "#FF375F"], ["notlar", "Notlar", LuNotebookPen, "#30D158"]];
function TabBar({ view, go, badge }) {
  return (
    <nav className="tabbar" aria-label="Sekmeler">
      {TABS_M.map(([k, l, I, c]) => (
        <button key={k} className={view === k ? "on" : ""} style={{ "--tc": c }} onClick={() => { if (view !== k) { navigator.vibrate?.(5); go(k); } }} aria-current={view === k ? "page" : undefined}>
          <span className="ti"><I size={21} strokeWidth={view === k ? 2.2 : 1.9} shapeRendering="geometricPrecision" />{k === "bugun" && badge > 0 && <em>{badge}</em>}</span>
          <span className="tl">{l}</span>
        </button>
      ))}
    </nav>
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

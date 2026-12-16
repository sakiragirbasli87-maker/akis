"""Akış ayrıntılı performans testi: eski tek dosya (old) vs güncel bölünmüş derleme (cur).
Mobil: 4x CPU yavaşlatma + 4G ağ; Masaüstü: 1x CPU + kablolu ağ. Normal veri ve ağır veri (2000 görev, 30 alışkanlık, 365 not)."""
import asyncio, json, statistics as st, sys
from playwright.async_api import async_playwright

BASE = 'http://localhost:8766/'
PAGES = ['takvim', 'gorevler', 'aliskanliklar', 'notlar', 'verimlilik', 'ayarlar', 'bugun']
INIT = """
window.__lt=[];window.__lcp=0;window.__cls=0;
try{new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push([e.startTime,e.duration]))).observe({type:'longtask',buffered:true});
new PerformanceObserver(l=>l.getEntries().forEach(e=>__lcp=e.startTime)).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)__cls+=e.value})).observe({type:'layout-shift',buffered:true});}catch(e){}
"""
STRESS = """(()=>{const p=n=>String(n).padStart(2,'0');const d0=new Date();const ts=[];const L=['kisisel','is','alisveris'];
for(let i=0;i<2000;i++){const d=new Date(d0.getTime()+(i%240-120)*864e5);const day=`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
ts.push({id:'s'+i,title:'Stres görevi '+i,date:day,time:i%5?`${p(8+i%12)}:${p((i*7)%60)}`:null,dur:30,list:L[i%3],prio:i%4-1,repeat:'none',note:'',done:i%3===0,doneAt:i%3===0?Date.now()-i*1e6:null});}
localStorage.setItem('plan:tasks',JSON.stringify(ts));
const hs=[];for(let h=0;h<30;h++){const log={};for(let k=0;k<365;k++){if((k*h)%3){const d=new Date(d0.getTime()-k*864e5);log[`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`]=true}}hs.push({id:'h'+h,name:'Alışkanlık '+h,color:'#30D158',log})}
localStorage.setItem('plan:habits',JSON.stringify(hs));
const n={};for(let k=0;k<365;k++){const d=new Date(d0.getTime()-k*864e5);n[`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`]='Not '+k+' '+'lorem ipsum dolor sit amet '.repeat(10)}
localStorage.setItem('plan:notes',JSON.stringify(n));return JSON.stringify(localStorage).length})()"""
FRAME = "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"

async def timed(pg, js):
    """js: bir eylem başlatır; iki kare çizilene kadar geçen süre (ms)"""
    return await pg.evaluate(f"""(async()=>{{const t0=performance.now();{js};await {FRAME};return performance.now()-t0}})()""")

async def measure(b, build, profile, stress):
    mob = profile == 'mobil'
    ctx = await b.new_context(viewport={'width': 390, 'height': 844} if mob else {'width': 1440, 'height': 900}, is_mobile=mob, has_touch=mob, device_scale_factor=3 if mob else 1)
    await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
    url = BASE + build + '/'
    R = {}
    if stress:
        await pg.goto(url); await pg.wait_for_selector('.qa input', timeout=30000)
        R['veriKB'] = round(await pg.evaluate(STRESS) / 1024)
    await cdp.send('Network.enable'); await cdp.send('Performance.enable')
    if mob: await cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 60, 'downloadThroughput': 4e6 / 8, 'uploadThroughput': 3e6 / 8})
    await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4 if mob else 1})
    sizes = {}
    def on_resp(ev):
        u = ev['response']['url']
        if '/'+build+'/' in u: sizes[u] = ev['response'].get('encodedDataLength', 0)
    cdp.on('Network.responseReceived', on_resp)
    fin = {}
    cdp.on('Network.loadingFinished', lambda ev: fin.__setitem__(ev['requestId'], ev['encodedDataLength']))
    async def load(cold):
        await cdp.send('Network.setCacheDisabled', {'cacheDisabled': cold})
        fin.clear()
        t0 = await pg.evaluate("Date.now()")
        await pg.goto(url, wait_until='commit')
        await pg.wait_for_selector('.qa input', timeout=60000)
        ready = await pg.evaluate("performance.now()")
        await pg.wait_for_timeout(2500)
        m = await pg.evaluate("""(()=>{const n=performance.getEntriesByType('navigation')[0];const fcp=performance.getEntriesByName('first-contentful-paint')[0];
          const tbt=__lt.reduce((a,[s,d])=>a+Math.max(0,d-50),0);
          const res=performance.getEntriesByType('resource').filter(e=>location.origin===new URL(e.name).origin);
          return {fcp:fcp?fcp.startTime:null,lcp:__lcp,tbt,uzun:__lt.length,cls:__cls,bayt:(n.transferSize||0)+res.reduce((a,e)=>a+(e.transferSize||0),0)}})()""")
        m['hazir'] = ready
        return m
    cold = [await load(True) for _ in range(3)]
    warm = [await load(False) for _ in range(3)]
    med = lambda arr, k: round(st.median([x[k] for x in arr if x[k] is not None]), 0)
    R['soguk'] = {k: med(cold, k) for k in ['fcp', 'lcp', 'hazir', 'tbt', 'uzun', 'bayt']}
    R['sicak'] = {k: med(warm, k) for k in ['fcp', 'lcp', 'hazir', 'tbt', 'bayt']}
    R['cls'] = round(cold[-1]['cls'], 3)
    # sayfa geçişleri: ilk ziyaret ve tekrar
    await pg.wait_for_timeout(1500)
    first, again = {}, {}
    for v in PAGES:
        first[v] = round(await timed(pg, f"location.hash='{v}'; for(let i=0;i<60 && !document.querySelector('.main h1, .main .list-h');i++) await new Promise(r=>setTimeout(r,16))"))
        await pg.wait_for_timeout(300)
    for v in PAGES:
        again[v] = round(await timed(pg, f"location.hash='{v}'"))
        await pg.wait_for_timeout(250)
    R['gecis_ilk'] = first; R['gecis'] = again
    # etkileşimler (Bugün)
    await pg.evaluate("location.hash='bugun'"); await pg.wait_for_timeout(800)
    await pg.locator('.qa input').click()
    keys = []
    for ch in 'yarın onda postaneye':
        keys.append(await timed(pg, f"const i=document.querySelector('.qa input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,i.value+{json.dumps(ch)});i.dispatchEvent(new Event('input',{{bubbles:true}}))"))
    R['tus_ms'] = {'ort': round(st.mean(keys)), 'max': round(max(keys))}
    R['ekle_ms'] = round(await timed(pg, "document.querySelector('.qa input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))"))
    await pg.wait_for_timeout(400)
    R['tamamla_ms'] = round(await timed(pg, "(document.querySelector('.ttable .ck:not(.on), .trow .ck:not(.on), button.ck:not(.on)')||{click(){}}).click()"))
    await pg.wait_for_timeout(400)
    R['ozet_ms'] = round(await timed(pg, "document.querySelector('.sum-btn')?.click()"))
    await pg.wait_for_timeout(300)
    R['sayfa_ac_ms'] = round(await timed(pg, "document.querySelector('.qa-plus, .qa .plus, .qa button[aria-label*=\"Ayrıntı\"]')?.click()"))
    # kaydırma akıcılığı
    fps = {}
    for v in ['bugun', 'gorevler', 'aliskanliklar', 'takvim', 'verimlilik']:
        await pg.evaluate(f"location.hash='{v}'"); await pg.wait_for_timeout(1000)
        fps[v] = await pg.evaluate("""new Promise(r=>{const c=[...document.querySelectorAll('.main, .main *, .cal-body')].filter(e=>e.scrollHeight-e.clientHeight>40&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)).sort((a,b)=>(b.scrollHeight-b.clientHeight)-(a.scrollHeight-a.clientHeight))[0];
          if(!c) return r({fps:null});const H=c.scrollHeight-c.clientHeight;let fr=[],last=performance.now(),t0=last;
          function step(now){fr.push(now-last);last=now;const p=(now-t0)/2000;c.scrollTop=H*(p<.5?p*2:2-p*2);if(now-t0<2000)requestAnimationFrame(step);else{fr.shift();const avg=fr.reduce((a,b)=>a+b,0)/fr.length;r({fps:Math.round(1000/avg),takilma:fr.filter(x=>x>34).length,enUzun:Math.round(Math.max(...fr))})}}
          requestAnimationFrame(step)})""")
    R['kaydirma'] = fps
    met = {m['name']: m['value'] for m in (await cdp.send('Performance.getMetrics'))['metrics']}
    R['bellekMB'] = round(met.get('JSHeapUsedSize', 0) / 1048576, 1)
    R['dom'] = int(met.get('Nodes', 0))
    R['hata'] = errs[:3]
    await ctx.close()
    return R

async def main():
    which = sys.argv[1:] or ['old', 'cur']
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for prof in ['mobil', 'masaustu']:
            for stress in [False, True]:
                for build in which:
                    k = f"{prof}|{'agir' if stress else 'normal'}|{build}"
                    try: out[k] = await measure(b, build, prof, stress)
                    except Exception as e: out[k] = {'hata': str(e)[:200]}
                    print(k, json.dumps(out[k], ensure_ascii=False), flush=True)
        await b.close()
    json.dump(out, open('/tmp/perf/out_perf2.json', 'w'), ensure_ascii=False, indent=1)
if __name__ == '__main__': asyncio.run(main())

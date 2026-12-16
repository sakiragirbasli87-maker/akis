"""A/B: eski (old) ve güncel (cur) dönüşümlü, ağır veri, mobil (4x CPU). Her ölçüm 3 tur × tekrar, ortanca."""
import asyncio, json, statistics as st, sys
sys.path.insert(0, '/tmp/perf')
from perf2 import STRESS, INIT, FRAME
from playwright.async_api import async_playwright

SCROLL = """new Promise(r=>{const c=[...document.querySelectorAll('.main, .main *')].filter(e=>e.scrollHeight-e.clientHeight>40&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)).sort((a,b)=>(b.scrollHeight-b.clientHeight)-(a.scrollHeight-a.clientHeight))[0];
 if(!c) return r(null); const H=c.scrollHeight-c.clientHeight;let fr=[],last=performance.now(),t0=last;
 function step(now){fr.push(now-last);last=now;const p=(now-t0)/2000;c.scrollTop=H*(p<.5?p*2:2-p*2);if(now-t0<2000)requestAnimationFrame(step);else{fr.shift();r(Math.round(1000*fr.length/fr.reduce((a,b)=>a+b,0)))}}
 requestAnimationFrame(step)})"""
async def timed(pg, js):
    return await pg.evaluate(f"(async()=>{{const t0=performance.now();{js};await {FRAME};return performance.now()-t0}})()")

async def session(b, build):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=3)
    await ctx.add_init_script(INIT); pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg)
    await pg.goto(f'http://localhost:8766/{build}/'); await pg.wait_for_selector('.qa input'); await pg.evaluate(STRESS)
    await pg.reload(); await pg.wait_for_selector('.qa input'); await pg.wait_for_timeout(3000)
    for v in ['takvim', 'gorevler', 'aliskanliklar', 'notlar', 'verimlilik', 'ayarlar', 'bugun']:
        await pg.evaluate(f"location.hash='{v}'"); await pg.wait_for_timeout(400)
    await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    R = {}
    for v in ['gorevler', 'aliskanliklar', 'verimlilik', 'bugun']:
        xs = []
        for _ in range(3):
            await pg.evaluate("location.hash='notlar'"); await pg.wait_for_timeout(350)
            xs.append(await timed(pg, f"location.hash='{v}'")); await pg.wait_for_timeout(350)
        R['geçiş ' + v] = st.median(xs)
    await pg.evaluate("location.hash='bugun'"); await pg.wait_for_timeout(700)
    ek, tm = [], []
    for i in range(3):
        await pg.evaluate(f"(()=>{{const i=document.querySelector('.qa input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'test {i}');i.dispatchEvent(new Event('input',{{bubbles:true}}))}})()")
        await pg.wait_for_timeout(150)
        ek.append(await timed(pg, "document.querySelector('.qa input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))")); await pg.wait_for_timeout(500)
        tm.append(await timed(pg, "(document.querySelector('button.ck:not(.on)')||{click(){}}).click()")); await pg.wait_for_timeout(500)
    R['ekle'] = st.median(ek); R['tamamla'] = st.median(tm)
    for v in ['bugun', 'verimlilik', 'aliskanliklar']:
        await pg.evaluate(f"location.hash='{v}'"); await pg.wait_for_timeout(900)
        R['fps ' + v] = await pg.evaluate(SCROLL)
    await ctx.close()
    return R

async def main():
    res = {'old': [], 'cur': []}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for rnd in range(3):
            for build in (['old', 'cur'] if rnd % 2 == 0 else ['cur', 'old']):
                res[build].append(await session(b, build))
        await b.close()
    keys = list(res['old'][0].keys())
    print(f"{'ölçüm':22} {'eski':>8} {'yeni':>8}  fark")
    for k in keys:
        o = st.median([r[k] for r in res['old'] if r[k] is not None]); c = st.median([r[k] for r in res['cur'] if r[k] is not None])
        unit = 'fps' if k.startswith('fps') else 'ms'
        better = (c > o) if unit == 'fps' else (c < o)
        print(f"{k:22} {o:8.0f} {c:8.0f}  {('↑' if c>o else '↓')}{abs(c-o)/o*100:4.0f}% {'iyi' if better else 'kötü' if abs(c-o)/o > .08 else '≈'}")
    json.dump(res, open('/tmp/perf/ab.json', 'w'))
asyncio.run(main())

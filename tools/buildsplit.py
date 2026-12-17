"""Akış derlemesi (bölünmüş): fontlar ayrı dosya, Bugün dışı sayfalar ayrı JS parçası.

Kullanım: python3 buildsplit.py [--out DIR]
Çıktı: DIR/index.html, DIR/assets/*.js|css, DIR/fonts/*.woff, DIR/assets.json
"""
import os, sys, json, shutil, hashlib, subprocess, pathlib, re

ROOT = pathlib.Path('/home/claude/dash')
NM = '/opt/npm-tools/node_modules'
ENV = {**os.environ, 'NODE_PATH': NM}
ESB = NM + '/.bin/esbuild'

def build(out=ROOT / 'dist', main_hook=None, lazy_hook=None, minify=True):
    P = ROOT / 'plan'
    views = (P / 'views.jsx').read_text()
    kept, lazy, mode = [], [], None
    for line in views.split('\n'):
        if line.startswith('// @lazy{'): mode = 'L'; continue
        if line.startswith('// @lazy}'): mode = None; continue
        (lazy if mode == 'L' else kept).append(line)
    core = (P / 'core.jsx').read_text()
    main = '\n'.join([core, (P / 'cloud.jsx').read_text(), (P / 'pwa.jsx').read_text(), '\n'.join(kept), (P / 'app.jsx').read_text()])
    # core'un import bloğu (react, react-dom, ikonlar) lazy parçaya da kopyalanır; esbuild ortak parçada birleştirir
    imp = re.match(r'((?:import[\s\S]*?from\s+"[^"]+";\s*)+)', core).group(1)
    lazy_body = '\n'.join(lazy)
    if main_hook: main = main_hook(main)
    if lazy_hook: lazy_body = lazy_hook(lazy_body)

    src = ROOT / 'build' / 'split'; shutil.rmtree(src, ignore_errors=True); src.mkdir(parents=True)
    (src / 'main.jsx').write_text(main)
    (src / 'lazy_body.jsx').write_text(imp + '\n' + lazy_body)
    # kapsam analizi (node + acorn): hangi adlar paylaşılıyor, eksik ad var mı
    r = subprocess.run(['node', str(ROOT / 'scope.mjs'), str(src / 'main.jsx'), str(src / 'lazy_body.jsx')], capture_output=True, text=True, env=ENV)
    if r.returncode: sys.exit('kapsam analizi hatası:\n' + r.stderr + r.stdout)
    info = json.loads(r.stdout)
    if info['mainUsesLazy']: sys.exit('Ana parça, bölünen sayfalardan ad kullanıyor: ' + ', '.join(info['mainUsesLazy']))
    if info['lazyUnknown']: sys.exit('Bölünen parçada tanımsız ad: ' + ', '.join(info['lazyUnknown']))
    need = info['lazyNeeds']
    (src / 'main.jsx').write_text(main + '\nexport { ' + ', '.join(need) + ' };\n')
    (src / 'lazy.jsx').write_text(imp + '\nimport { ' + ', '.join(need) + ' } from "./main.jsx";\n' + lazy_body + '\nexport { ' + ', '.join(info['lazyDecls']) + ' };\n')

    shutil.rmtree(out, ignore_errors=True); (out / 'assets').mkdir(parents=True); (out / 'fonts').mkdir()
    meta = ROOT / 'build' / 'split-meta.json'
    subprocess.run([ESB, str(src / 'main.jsx'), '--bundle', '--splitting', '--format=esm', *(['--minify'] if minify else []), '--jsx=automatic',
                    '--define:process.env.NODE_ENV="production"', f'--outdir={out}/assets', '--entry-names=[name]-[hash]',
                    '--chunk-names=c-[hash]', f'--metafile={meta}', '--log-level=warning', '--target=es2020'], check=True, env=ENV)
    m = json.loads(meta.read_text())
    entry = next(k for k, v in m['outputs'].items() if v.get('entryPoint', '').endswith('main.jsx'))
    preload = [i['path'] for i in m['outputs'][entry].get('imports', []) if i['kind'] == 'import-statement']
    rel = lambda p: os.path.relpath(p, out).replace(os.sep, '/')

    fonts = [('Inter', 400, 'inter-Regular.woff', 'inter-400.woff'), ('Inter', 500, 'inter-Medium.woff', 'inter-500.woff'),
             ('Inter', 600, 'inter-SemiBold.woff', 'inter-600.woff'), ('IBM Plex Mono', 400, 'plex-Regular.woff', 'plexmono-400.woff')]
    ff = ''
    for fam, wt, srcf, dst in fonts:
        shutil.copy(ROOT / 'build' / srcf, out / 'fonts' / dst)
        ff += f"@font-face{{font-family:'{fam}';font-weight:{wt};font-style:normal;font-display:swap;src:url(../fonts/{dst}) format('woff');}}"
    lgcss = pathlib.Path(NM + '/@zakisheriff/liquid-glass/dist/index.css')
    lib = ('/* @zakisheriff/liquid-glass · MIT · (c) Zaki Sheriff */\n' + re.sub(r'/\*# sourceMappingURL=.*?\*/', '', lgcss.read_text()) + '\n') if lgcss.exists() else ''
    css = ff + '\n' + lib + (P / 'plan.css').read_text()
    h = hashlib.sha1(css.encode()).hexdigest()[:8]
    (out / 'assets' / f'app-{h}.css').write_text(css)

    # fontlar önceden yüklenmez: Apple cihazlarda sistem fontu kullanılır, Inter yalnızca gerektiğinde iner (SW önbelleğe alır)
    head = f'<link rel="stylesheet" href="assets/app-{h}.css">'
    head += ''.join(f'<link rel="modulepreload" href="{rel(p)}">' for p in preload)
    html = f'''<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000000"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Akış"><meta name="description" content="Türkçe, macOS tarzı kişisel ajanda ve planlayıcı"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" href="icons/favicon.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<title>Akış</title>
<style>html,body{{background:#000;margin:0}}</style>{head}
<script type="module" src="{rel(entry)}"></script></head><body><div id="root"></div></body></html>'''
    (out / 'index.html').write_text(html)
    assets = sorted(rel(p) for p in out.rglob('*') if p.is_file() and p.name not in ('index.html', 'assets.json'))
    (out / 'assets.json').write_text(json.dumps(assets))
    sizes = {a: (out / a).stat().st_size for a in assets}
    return {'out': str(out), 'entry': rel(entry), 'preload': [rel(p) for p in preload], 'sizes': sizes}

if __name__ == '__main__':
    out = pathlib.Path(sys.argv[sys.argv.index('--out') + 1]) if '--out' in sys.argv else ROOT / 'dist'
    r = build(out)
    for a, s in r['sizes'].items(): print(f'{s // 1024:5} KB  {a}')
    print('giriş:', r['entry'], '| önyükleme:', ', '.join(r['preload']))

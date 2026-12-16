"""dist çıktısını akis deposuna kopyalar, sw.js'deki ASSETS ve VERSION'ı günceller."""
import json, shutil, pathlib, re, sys
D = pathlib.Path('/home/claude/dash/dist'); R = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/akis')
ver = sys.argv[2]
for d in ('assets', 'fonts'):
    shutil.rmtree(R / d, ignore_errors=True); shutil.copytree(D / d, R / d)
shutil.copy(D / 'index.html', R / 'index.html')
assets = ['./' + a for a in json.loads((D / 'assets.json').read_text())]
sw = (R / 'sw.js').read_text()
sw = re.sub(r'const ASSETS = \[.*?\];', 'const ASSETS = ' + json.dumps(assets) + ';', sw, count=1)
sw = re.sub(r'const VERSION = "[^"]+";', f'const VERSION = "akis-{ver}";', sw, count=1)
(R / 'sw.js').write_text(sw)
print(len(assets), 'dosya,', ver)

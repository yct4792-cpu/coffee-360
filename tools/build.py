#!/usr/bin/env python3
"""Copy src/ to app/, draw the icons, write the manifest and service worker, zip it."""
import hashlib, json, shutil, zipfile
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent.parent
SRC, APP = R / 'src', R / 'app'
shutil.rmtree(APP, ignore_errors=True)
shutil.copytree(SRC, APP)

def icon(size, mask=False):
    S = 1024
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, S - 1, S - 1], 0 if mask else 220, fill=(122, 74, 42, 255))
    k = .78 if mask else .98
    def p(x, y): return (512 + (x - 512) * k, 512 + (y - 512) * k)
    w = (255, 248, 236, 255)
    d.rounded_rectangle([*p(230, 400), *p(720, 800)], 90 * k, fill=w)       # cup
    d.ellipse([*p(650, 470), *p(860, 690)], outline=w, width=int(50 * k))      # handle
    d.ellipse([*p(250, 360), *p(700, 470)], fill=(200, 137, 74, 255))         # crema
    d.ellipse([*p(400, 380), *p(550, 450)], fill=w)                           # a little heart of milk
    d.rounded_rectangle([*p(180, 820), *p(780, 870)], 25 * k, fill=w)        # saucer
    for x in (360, 470, 580):
        d.arc([*p(x - 40, 170), *p(x + 40, 330)], 250, 110, fill=w, width=int(26 * k))  # steam
    return im.resize((size, size), Image.LANCZOS)

icon(192).save(APP / 'icon-192.png')
icon(512).save(APP / 'icon-512.png')
icon(512, True).save(APP / 'icon-mask-512.png')
icon(180, True).convert('RGB').save(APP / 'apple-touch-icon.png')
(APP / 'manifest.webmanifest').write_text(json.dumps({
    "id": "./", "name": "咖啡 360 · Coffee 360", "short_name": "咖啡360", "start_url": "./", "scope": "./",
    "display": "standalone", "background_color": "#f8f4ef", "theme_color": "#7a4a2a",
    "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "icon-mask-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, ensure_ascii=False))
(APP / '.nojekyll').write_text('')
files = sorted(str(p.relative_to(APP)) for p in APP.rglob('*') if p.is_file() and p.name != '.nojekyll')
v = hashlib.sha1(b''.join((APP / f).read_bytes() for f in files)).hexdigest()[:8]
(APP / 'sw.js').write_text("""const C='cf360-%s',F=%s;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('cf360-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
""" % (v, json.dumps(['./'] + files)))
with zipfile.ZipFile(R / 'app.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted(APP.rglob('*')):
        if p.is_file():
            z.write(p, str(p.relative_to(APP)))
print('built', v, len(files) + 1, 'files', sum((APP / f).stat().st_size for f in files) // 1024, 'KB')

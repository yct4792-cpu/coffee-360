// node tools/art-sheet.cjs <out.png> [ids] [frac]: final frames of many lessons on one contact sheet, with their ids
global.window = global; const path = require('path'), fs = require('fs'), cp = require('child_process');
for (const f of ['art-sim.js', 'art-render.js', 'art-patterns.js', 'art-patterns2.js']) require(path.join(__dirname, '../src/js', f));
const out = process.argv[2], ids = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : H360.ArtPatterns.list.map(p => p.id), fr = +(process.argv[4] || 1);
const S = 200, bufs = [], names = [];
for (const id of ids) { const sp = H360.ArtPatterns.byId(id), r = new H360.ArtSim.Run(sp, {}), t = r.TL.T * fr, F = r.at(t), s = r.state(t); const px = new Uint8ClampedArray(S * S * 4); H360.ArtRender.render(F, s.sf, S, px); bufs.push(Buffer.from(px.buffer)); names.push(id.replace('art-', '') + (s.sf.spill ? ' SPILL' : '') + ' ' + Math.round(s.fill * 100) + '%'); }
fs.writeFileSync('/tmp/sheet.raw', Buffer.concat(bufs)); fs.writeFileSync('/tmp/sheet.json', JSON.stringify(names));
cp.execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
import json
S=${S};names=json.load(open('/tmp/sheet.json'));n=len(names);c=min(6,n);r=(n+c-1)//c;d=open('/tmp/sheet.raw','rb').read()
o=Image.new('RGB',(S*c,(S+18)*r),(40,30,25));g=ImageDraw.Draw(o)
for i in range(n):
  im=Image.frombytes('RGBA',(S,S),d[i*S*S*4:(i+1)*S*S*4]);x=(i%c)*S;y=(i//c)*(S+18);o.paste(im,(x,y+18),im);g.text((x+4,y+3),names[i],fill=(255,255,255))
o.save('${out}')`]);

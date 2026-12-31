// node tools/art-frames.cjs <id> <out.png> [fractions] [opts-json]: render the pour model at given times (no browser)
const path=require('path'),fs=require('fs'),cp=require('child_process');
global.window=global;
for(const f of ['art-sim.js','art-render.js','art-patterns.js','art-patterns2.js'])require(path.join(__dirname,'../src/js',f));
const id=process.argv[2],out=process.argv[3],fr=(process.argv[4]||'0.4,0.6,0.8,1').split(',').map(Number),opt=JSON.parse(process.argv[5]||'{}');
const spec=H360.ArtPatterns.byId(id),run=new H360.ArtSim.Run(spec,opt),S=256,T=run.TL.T;
const t0=Date.now();const bufs=[];
for(const f of fr){const t=f<=1?f*T:f;const F=run.at(t),st=run.state(t);const px=new Uint8ClampedArray(S*S*4);H360.ArtRender.render(F,st.sf,S,px);bufs.push(Buffer.from(px.buffer));
 console.log(id,'t='+t.toFixed(2),'move',st.k+1,'vol',F.v.toFixed(0),'fill',(st.fill*100).toFixed(0)+'%','spill',st.sf.spill,'bands',H360.ArtSim.bands(F,0,0),JSON.stringify(H360.ArtSim.stats(F)).slice(0,120));}
console.log('ms',Date.now()-t0,'T',T.toFixed(2));
const raw='/tmp/artframes.raw';fs.writeFileSync(raw,Buffer.concat(bufs));
cp.execFileSync('python3',['-c',`
from PIL import Image
import sys
S=${S};n=${fr.length};d=open('${raw}','rb').read()
o=Image.new('RGB',(S*n,S),(40,30,25))
for i in range(n):
  im=Image.frombytes('RGBA',(S,S),d[i*S*S*4:(i+1)*S*S*4]);o.paste(im,(i*S,0),im)
o.save('${out}')`]);

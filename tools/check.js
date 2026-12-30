/* Headless check without WebGL: build every item's scene and run its updates. node run.js <srcdir> [ids] */
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=process.argv[2];
const ctx2d=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:100}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='canvas'?{width:512,height:512}:typeof k==='string'?(t[k]!==undefined?t[k]:function(){}):undefined,set:(t,k,v)=>{t[k]=v;return true}});
const mkCanvas=()=>({width:300,height:150,getContext:()=>ctx2d,style:{}});
const g={console,Math,Date,JSON,performance:{now:()=>Date.now()},setTimeout,requestAnimationFrame:()=>0};
g.window=g;g.self=g;g.globalThis=g;
g.document={createElement:t=>t==='canvas'?mkCanvas():{style:{},setAttribute(){},appendChild(){}},createElementNS:(n,t)=>mkCanvas(),addEventListener(){},getElementById:()=>null};
vm.createContext(g);
const load=f=>vm.runInContext(fs.readFileSync(path.join(src,f),'utf8'),g,{filename:f});
load('lib/three.min.js');load('js/kit.js');
const html=fs.readFileSync(path.join(src,'index.html'),'utf8');
const files=[...html.matchAll(/<script src="(js\/[^"]+)"/g)].map(m=>m[1]).filter(f=>!/kit|engine|app|land/.test(f));
files.forEach(load);
const H=g.H360;let ids=process.argv[3]?process.argv[3].split(','):H.items.map(i=>i.id);let errs=[];
const need=['id','room','e','n','what','how','nums','year','hist','place','facts','safety','quiz','wiki','media','ctrl','chain','steps','build'];
for(const id of ids){const it=H.byId[id];if(!it){errs.push(id+': missing');continue;}
 need.forEach(k=>{if(it[k]==null)errs.push(id+': missing '+k)});
 const bi=(s,w)=>{if(typeof s!=='string'||s.indexOf('|')<0)errs.push(id+': '+w+' not bilingual')};
 ['n','what','how','hist','safety'].forEach(k=>bi(it[k],k));it.steps.forEach((s,i)=>bi(s.c,'step'+i));it.facts.forEach((s,i)=>bi(s,'fact'+i));
 it.quiz.forEach((q,i)=>{bi(q[0],'q'+i);bi(q[3],'why'+i);if(q[2]>=q[1].length)errs.push(id+' quiz '+i+' bad answer')});
 if(it.quiz.length!==3)errs.push(id+': quiz count');
 const c=it.ctrl;if(c.names&&c.names.length!==Math.round((c.max-c.min)/c.step)+1)errs.push(id+': names count');
 const S={t:0,dt:0,step:0,f:0,n:it.steps.length,v:c.val,on:false,k:0,xray:false,force:true,x:{}};
 (it.more||[]).forEach(m=>S.x[m.id]=m.val);
 try{const K=new H.Kit();it.build(K,S);
  let n=0;K.root.traverse(o=>{if(o.isMesh)n++});
  const vals=[c.min,c.val,c.max];
  for(const v of vals)for(let s=0;s<it.steps.length;s++){S.v=v;S.step=s;S.on=s>=(it.powerAt==null?1:it.powerAt);S.k=S.on?1:0;S.xray=!!it.steps[s].xray;
   (it.more||[]).forEach(m=>S.x[m.id]=[m.min,m.val,m.max][vals.indexOf(v)]);
   for(let f=0;f<6;f++){S.f=f/6;S.dt=0.2;S.t+=0.2;K.updates.forEach(u=>u(S));}
   if(it.out){const r=it.out(v,S);r.forEach(x=>{if(String(x[1]).includes('NaN')||String(x[1]).includes('undefined'))errs.push(id+': out NaN at v='+v)})}}
  process.stdout.write(id+'('+n+' meshes) ');
 }catch(e){errs.push(id+': '+e.stack.split('\n').slice(0,3).join(' / '));}
}
console.log('\n'+(errs.length?errs.join('\n'):'no errors'));

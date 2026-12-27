// Renders 1000x1500 Pinterest pins: node tools/make_pins.js   (needs playwright)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.resolve(__dirname,'..');
const jobs=JSON.parse(fs.readFileSync(path.join(__dirname,'content','pins.json'),'utf8'));
const cache=JSON.parse(fs.readFileSync(path.join(__dirname,'content','svg_cache.json'),'utf8'));
const host=(fs.existsSync(path.join(ROOT,'site.config.json'))?JSON.parse(fs.readFileSync(path.join(ROOT,'site.config.json'))).site_url:'yourdomain.com').replace(/^https?:\/\//,'');
const MARK=fs.readFileSync(path.join(ROOT,'assets','logo-mark.svg'),'utf8');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function html(j,svg,v){const c=j.color||'#4338ca';const big=j.title.length>22?80:(j.title.length>14?92:108);
return `<html><body style="margin:0;width:1000px;height:1500px;background:#eef0fb;font-family:Inter,'Segoe UI',Arial,sans-serif;position:relative;overflow:hidden">
<div style="position:absolute;inset:0;background-image:linear-gradient(${c}14 1px,transparent 1px),linear-gradient(90deg,${c}14 1px,transparent 1px);background-size:40px 40px"></div>
<div style="position:absolute;left:0;top:0;right:0;height:440px;background:${c};color:#fff;padding:70px 70px 0;box-sizing:border-box">
<div style="font-size:30px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.85">${esc(j.sub)}</div>
<div style="font-size:${big}px;line-height:1.02;font-weight:900;margin-top:22px">${esc(j.title)}</div>
</div>
<div style="position:absolute;left:70px;right:70px;top:380px;height:760px;background:#fff;border-radius:28px;box-shadow:0 26px 70px #1b2a4a40;padding:30px;box-sizing:border-box;display:grid;place-items:center" id="d">${svg}</div>
<div style="position:absolute;left:70px;right:70px;top:1180px;display:flex;gap:14px;flex-wrap:wrap">
${['SVG','PDF','DXF','3D PREVIEW'].map(x=>`<span style="background:#0f1729;color:#fff;border-radius:40px;padding:12px 26px;font-size:30px;font-weight:800">${x}</span>`).join('')}</div>
<div style="position:absolute;left:70px;right:70px;bottom:70px;display:flex;justify-content:space-between;align-items:flex-end">
<div><div style="font-size:58px;font-weight:900;color:#0f1729;line-height:1">Free download</div><div style="font-size:32px;color:#3b4a68;margin-top:10px">${esc(j.dims)} · no signup</div></div>
<div style="text-align:right"><div style="display:flex;align-items:center;gap:12px;justify-content:flex-end"><div style="width:54px">${MARK}</div><div style="font-size:44px;font-weight:800;color:#0f1729;letter-spacing:-.02em">Foldmock</div></div><div style="font-size:26px;font-weight:700;color:${c};margin-top:8px">${esc(host)}</div></div></div>
<script>var e=document.querySelector('#d svg');e.removeAttribute('width');e.removeAttribute('height');e.style.width='100%';e.style.height='100%';e.querySelectorAll('*').forEach(function(n){if(n.getAttribute('stroke')){n.style.vectorEffect='non-scaling-stroke';n.style.strokeWidth='2.5px'}});</script></body></html>`}
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1000,height:1500}});
const out=path.join(ROOT,'assets','pins');fs.mkdirSync(out,{recursive:true});let n=0;
for(const j of jobs){const c=cache[j.key];if(!c)continue;await pg.setContent(html(j,c.svg));await pg.screenshot({path:path.join(out,j.key+'.jpg'),type:'jpeg',quality:86});n++}
console.log('pins',n);await b.close()})();

/* Grok Bot live charts: tiny canvas charting kit, no dependencies, no CDN. Real data only (from /api/live). */
(function(){
"use strict";
const TZ="America/Los_Angeles";
const LC=window.LC={charts:new Set(),TZ};
const nfmt=(v,d)=>Number(v).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});
LC.usd=(v,d=2)=>v==null||isNaN(v)?"—":(v<0?"-":"")+"$"+nfmt(Math.abs(v),d);
LC.susd=(v,d=2)=>v==null||isNaN(v)?"—":(v<0?"-":"+")+"$"+nfmt(Math.abs(v),d);
LC.pct=(v,d=2)=>v==null||isNaN(v)?"—":(v>0?"+":"")+v.toFixed(d)+"%";
LC.px=v=>v==null?"—":(Math.abs(v)>=1000?nfmt(v,2):Math.abs(v)>=1?nfmt(v,2):Number(v).toPrecision(4));
const dtf=new Intl.DateTimeFormat("en-US",{timeZone:TZ,hour12:false,hour:"2-digit",minute:"2-digit",second:"2-digit",month:"short",day:"numeric"});
function parts(t){const o={};for(const p of dtf.formatToParts(new Date(t*1000)))o[p.type]=p.value;if(o.hour==="24")o.hour="00";return o}
LC.hms=t=>{const p=parts(t);return p.hour+":"+p.minute+":"+p.second};
LC.hm=t=>{const p=parts(t);return p.hour+":"+p.minute};
LC.dhm=t=>{const p=parts(t);return p.month+" "+p.day+" "+p.hour+":"+p.minute};
LC.full=t=>{const p=parts(t);return p.month+" "+p.day+" "+p.hour+":"+p.minute+":"+p.second+" PT"};
// ---- data fetch with 1.5s share-cache
const cache={};
LC.live=function(range,bots){const k=range+(bots?"b":"");const c=cache[k];if(c&&Date.now()-c.at<1500)return c.p;
 const p=fetch("/api/live?range="+range+(bots?"&bots=1":""),{credentials:"same-origin",cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json()});
 cache[k]={at:Date.now(),p};p.catch(()=>{delete cache[k]});return p};
// ---- animated counters
LC.count=function(el,to,fmt,ms){if(!el)return;ms=ms||650;if(to==null||isNaN(to)){el.textContent="—";el._v=null;return}
 const from=el._v==null?to:el._v;el._v=to;el._fmt=fmt;if(el._raf)cancelAnimationFrame(el._raf);
 if(from===to||document.hidden){el.textContent=fmt(to);return}
 const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);el.textContent=fmt(from+(to-from)*e);if(k<1)el._raf=requestAnimationFrame(step);else el._raf=0};el._raf=requestAnimationFrame(step)};
// ---- styles injected into document and shadow roots
const CSS=".lcw{position:relative;border-top:1px solid #1A2035;background:linear-gradient(180deg,rgba(0,255,255,.03),transparent)}.lch{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:8px 12px 2px;font-family:'JetBrains Mono',ui-monospace,monospace}.lch .lcT{font-size:9.5px;letter-spacing:.18em;color:#6B7591;font-weight:700}.lch .lcV{font-size:18px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums}.lch .lcD{font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}.lch .lcsp{flex:1}.lcc{position:relative;width:100%}.lcc canvas{display:block;width:100%;height:100%;touch-action:pan-y}"+
".lctabs{display:inline-flex;gap:3px}.lct{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:10px;letter-spacing:.08em;font-weight:700;color:#6B7591;background:#000;border:1px solid #1A2035;padding:5px 9px;cursor:pointer;min-height:28px;transition:color .15s,border-color .15s,box-shadow .15s}.lct:hover{color:#fff;border-color:#00FFFF}.lct.on{color:#00FFFF;border-color:#00FFFF;background:rgba(0,255,255,.1);box-shadow:0 0 10px rgba(0,255,255,.3)}"+
".lctip{position:absolute;z-index:5;pointer-events:none;min-width:120px;max-width:260px;background:rgba(6,9,18,.94);border:1px solid #00FFFF;box-shadow:0 0 18px rgba(0,255,255,.25);padding:7px 9px;font:600 10.5px/1.5 'JetBrains Mono',ui-monospace,monospace;color:#E6ECFF;opacity:0;transition:opacity .12s;white-space:nowrap}.lctip .tt{color:#6B7591;font-size:9.5px;letter-spacing:.06em;margin-bottom:2px}.lctip .r{display:flex;gap:8px;justify-content:space-between}.lctip i{display:inline-block;width:8px;height:8px;margin-right:5px;border-radius:50%}";
LC.css=function(root){const s=document.createElement("style");s.textContent=CSS;(root===document?document.head:root).appendChild(s)};
LC.css(document);
LC.tabs=function(host,items,cur,cb){host.classList.add("lctabs");host.innerHTML="";const bs=items.map(it=>{const b=document.createElement("button");b.className="lct"+(it[0]===cur?" on":"");b.textContent=it[1];b.dataset.v=it[0];b.onclick=()=>{bs.forEach(x=>x.classList.toggle("on",x===b));cb(it[0])};host.appendChild(b);return b});return bs};
function niceTicks(lo,hi,n){const span=hi-lo||1,raw=span/n,mag=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/mag,st=(f<1.5?1:f<3?2:f<7?5:10)*mag;const out=[];for(let v=Math.ceil(lo/st)*st;v<=hi+1e-9;v+=st)out.push(+v.toFixed(10));return out}
function bsearch(a,t){let lo=0,hi=a.length-1;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<t)lo=m+1;else hi=m}if(lo>0&&Math.abs(a[lo-1]-t)<Math.abs(a[lo]-t))lo--;return lo}
class Chart{
 constructor(cv,o){this.cv=cv;const oo={};for(const k in (o||{}))if(o[k]!==undefined)oo[k]=o[k];this.o=Object.assign({yfmt:v=>nfmt(v,2),pad:{l:58,r:62,t:12,b:20},glow:true},oo);this.d=null;this.hv=null;this.vis=true;this.y0=null;this.y1=null;this.ty0=null;this.ty1=null;this.dirty=true;
  const par=cv.parentNode;if(getComputedStyle(par).position==="static")par.style.position="relative";
  this.tip=document.createElement("div");this.tip.className="lctip";par.appendChild(this.tip);
  const mv=e=>{const r=cv.getBoundingClientRect();this.hv={x:e.clientX-r.left,y:e.clientY-r.top};this.dirty=true};
  cv.addEventListener("pointermove",mv);cv.addEventListener("pointerdown",mv);
  const lv=()=>{this.hv=null;this.dirty=true;this.tip.style.opacity=0};cv.addEventListener("pointerleave",lv);cv.addEventListener("pointercancel",lv);
  if(window.ResizeObserver){new ResizeObserver(()=>{this.dirty=true}).observe(cv)}
  if(window.IntersectionObserver){new IntersectionObserver(es=>{this.vis=es[0].isIntersecting;if(this.vis)this.dirty=true}).observe(cv)}
  LC.charts.add(this)}
 set(d){this.d=d;this.dirty=true}
 resize(){const r=this.cv.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,3),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h}this.W=r.width;this.H=r.height;this.dpr=dpr}
 yrange(){const d=this.d;let lo=Infinity,hi=-Infinity;for(const s of d.series){if(s.noscale)continue;for(const v of s.v){if(v==null)continue;if(v<lo)lo=v;if(v>hi)hi=v}}
  if(d.baseline!=null){lo=Math.min(lo,d.baseline);hi=Math.max(hi,d.baseline)}
  if(!isFinite(lo)){lo=0;hi=1}if(hi-lo<1e-9){const m=Math.max(1,Math.abs(hi)*0.0005);lo-=m;hi+=m}
  const p=(hi-lo)*0.09;return[lo-p,hi+p]}
 draw(anim){const d=this.d,cv=this.cv;this.resize();const c=cv.getContext("2d");c.setTransform(this.dpr,0,0,this.dpr,0,0);const W=this.W,H=this.H,P=W<520?Object.assign({},this.o.pad,{l:Math.min(this.o.pad.l,46),r:Math.min(this.o.pad.r,58)}):this.o.pad;c.clearRect(0,0,W,H);
  const mono="10px 'JetBrains Mono',ui-monospace,monospace";c.font=mono;
  if(!d||!d.t||d.t.length<2){c.fillStyle="#6B7591";c.textAlign="center";c.fillText((d&&d.msg)||"collecting live data…",W/2,H/2);return}
  const t=d.t,t0=t[0],t1=t[t.length-1]||t0+1,iw=W-P.l-P.r,ih=H-P.t-P.b;
  const [a,b]=this.yrange();if(this.ty0!==a||this.ty1!==b){this.ty0=a;this.ty1=b}
  if(this.y0==null){this.y0=a;this.y1=b}else{const k=anim===false?1:0.18;this.y0+=(a-this.y0)*k;this.y1+=(b-this.y1)*k;if(Math.abs(this.y0-a)+Math.abs(this.y1-b)>(b-a)*0.002)this.dirty=true}
  const y0=this.y0,y1=this.y1,X=v=>P.l+(v-t0)/(t1-t0||1)*iw,Y=v=>P.t+(1-(v-y0)/(y1-y0||1))*ih;
  // grid
  c.lineWidth=1;c.textBaseline="middle";c.textAlign="right";
  for(const v of niceTicks(y0,y1,4)){const y=Math.round(Y(v))+.5;c.strokeStyle="rgba(26,32,53,.9)";c.beginPath();c.moveTo(P.l,y);c.lineTo(W-P.r,y);c.stroke();c.fillStyle="#6B7591";c.fillText(this.o.yfmt(v),P.l-6,y)}
  c.textBaseline="top";const span=t1-t0,nx=Math.max(2,Math.min(6,Math.floor(iw/110)));c.textAlign="center";
  for(let i=0;i<=nx;i++){const tt=t0+span*i/nx,x=X(tt);c.strokeStyle="rgba(26,32,53,.55)";c.beginPath();c.moveTo(Math.round(x)+.5,P.t);c.lineTo(Math.round(x)+.5,P.t+ih);c.stroke();
   c.fillStyle="#6B7591";c.textAlign=i===0?"left":i===nx?"right":"center";c.fillText(span>129600?LC.dhm(tt):span>1800?LC.hm(tt):LC.hms(tt),i===0?x:i===nx?x:x,H-P.b+5)}
  if(d.baseline!=null){const y=Y(d.baseline);if(y>P.t&&y<P.t+ih){c.setLineDash([4,4]);c.strokeStyle="rgba(107,117,145,.8)";c.beginPath();c.moveTo(P.l,y);c.lineTo(W-P.r,y);c.stroke();c.setLineDash([])}}
  // series
  c.save();c.beginPath();c.rect(P.l,P.t-2,iw+2,ih+4);c.clip();
  for(const s of d.series){const v=s.v;const path=new Path2D();let st=false,lastx=0,lasty=0,firstx=null;
   for(let i=0;i<v.length;i++){if(v[i]==null){st=false;continue}const x=X(t[i]),y=Y(v[i]);if(!st){path.moveTo(x,y);st=true;if(firstx==null)firstx=x}else path.lineTo(x,y);lastx=x;lasty=y}
   if(firstx==null)continue;
   if(s.split&&d.baseline!=null){const by=Y(d.baseline);for(const sg of[{c:"#39FF14",top:true},{c:"#FF007F",top:false}]){c.save();c.beginPath();if(sg.top)c.rect(P.l,P.t-4,iw,Math.max(0,by-P.t+4));else c.rect(P.l,by,iw,H-by);c.clip();
     const fp=new Path2D(path);fp.lineTo(lastx,by);fp.lineTo(firstx,by);fp.closePath();const g=c.createLinearGradient(0,sg.top?P.t:H-P.b,0,by);g.addColorStop(0,sg.c+"55");g.addColorStop(1,sg.c+"00");c.fillStyle=g;c.fill(fp);
     c.strokeStyle=sg.c;c.lineWidth=s.w||2;c.lineJoin="round";if(this.o.glow){c.shadowColor=sg.c;c.shadowBlur=8}c.stroke(path);c.restore()}}
   else{if(s.fill){const fp=new Path2D(path);const by=d.baseline!=null?Math.min(Math.max(Y(d.baseline),P.t),P.t+ih):P.t+ih;fp.lineTo(lastx,by);fp.lineTo(firstx,by);fp.closePath();const g=c.createLinearGradient(0,P.t,0,P.t+ih);g.addColorStop(0,s.color+"50");g.addColorStop(1,s.color+"00");c.fillStyle=g;c.fill(fp)}
    c.save();c.globalAlpha=s.alpha==null?1:s.alpha;c.strokeStyle=s.color;c.lineWidth=s.w||1.8;c.lineJoin="round";if(s.glow!==false&&this.o.glow&&(s.alpha==null||s.alpha>=.8)){c.shadowColor=s.color;c.shadowBlur=7}c.stroke(path);c.restore()}
   s._last=[lastx,lasty]}
  c.restore();
  // markers
  const mk=d.markers||[];this._mk=[];
  for(const m of mk){if(m.t<t0||m.t>t1)continue;const x=X(m.t);let y;if(m.y!=null)y=Y(m.y);else y=P.t+ih-5;if(m.y!=null&&(y<P.t||y>P.t+ih))y=Math.max(P.t,Math.min(P.t+ih,y));
   c.fillStyle=m.color;c.strokeStyle=m.color;this._mk.push({x,y,m});
   if(m.shape==="x"){c.lineWidth=2;c.shadowColor=m.color;c.shadowBlur=8;c.beginPath();c.moveTo(x-5,y-5);c.lineTo(x+5,y+5);c.moveTo(x+5,y-5);c.lineTo(x-5,y+5);c.stroke();c.shadowBlur=0}
   else if(m.shape==="tick"){c.globalAlpha=.8;c.fillRect(x-.75,y-4,1.5,8);c.globalAlpha=1}
   else{c.beginPath();c.arc(x,y,m.r||2.6,0,6.283);c.globalAlpha=.9;c.fill();c.globalAlpha=1;c.strokeStyle="#000";c.lineWidth=.8;c.stroke()}}
  // live head
  for(const s of d.series){if(s.head!==false&&s._last&&(s.alpha==null||s.alpha>=.8)&&s.v.length){const[x,y]=s._last;const ph=(performance.now()%1600)/1600;const col=s.split?(s.v[s.v.length-1]>=(d.baseline||0)?"#39FF14":"#FF007F"):s.color;
    c.beginPath();c.arc(x,y,3+ph*9,0,6.283);c.strokeStyle=col;c.globalAlpha=1-ph;c.lineWidth=1.5;c.stroke();c.globalAlpha=1;c.beginPath();c.arc(x,y,3.2,0,6.283);c.fillStyle=col;c.fill();
    const lv=s.v[s.v.length-1];if(lv!=null&&s.label!==false&&d.series.indexOf(s)===0){const txt=this.o.yfmt(lv);const w=c.measureText(txt).width+10;const yy=Math.max(P.t+7,Math.min(P.t+ih-7,y));c.fillStyle=col;c.fillRect(W-P.r+2,yy-8,w,16);c.fillStyle="#000";c.textAlign="left";c.textBaseline="middle";c.font="700 10px 'JetBrains Mono',monospace";c.fillText(txt,W-P.r+7,yy+.5);c.font=mono}}}
  // hover
  if(this.hv&&this.hv.x>=P.l&&this.hv.x<=W-P.r){const tt=t0+(this.hv.x-P.l)/iw*(t1-t0);const i=bsearch(t,tt);const x=X(t[i]);c.strokeStyle="rgba(255,255,255,.35)";c.setLineDash([3,3]);c.beginPath();c.moveTo(Math.round(x)+.5,P.t);c.lineTo(Math.round(x)+.5,P.t+ih);c.stroke();c.setLineDash([]);
   let near=null,nd=1e9;for(const q of this._mk||[]){const dd=Math.hypot(q.x-this.hv.x,q.y-this.hv.y);if(dd<nd){nd=dd;near=q}}
   const rows=[];for(const s of d.series){const v=s.v[i];if(v==null||s.notip)continue;rows.push([s.name,v,s.split?(v>=(d.baseline||0)?"#39FF14":"#FF007F"):s.color]);c.beginPath();c.arc(x,Y(v),3.5,0,6.283);c.fillStyle=s.color;c.fill();c.strokeStyle="#000";c.lineWidth=1;c.stroke()}
   let html;if(near&&nd<10){html='<div class="tt">'+LC.full(near.m.t)+'</div>'+near.m.label}
   else{rows.sort((p,q)=>q[1]-p[1]);let shown=rows;if(rows.length>9)shown=rows.slice(0,5).concat(rows.slice(-3));
    html='<div class="tt">'+LC.full(t[i])+'</div>'+shown.map(r=>'<div class="r"><span><i style="background:'+r[2]+'"></i>'+r[0]+'</span><b>'+(d.tipfmt?d.tipfmt(r[1]):this.o.yfmt(r[1]))+'</b></div>').join("")+(rows.length>9?'<div class="tt">…'+(rows.length-8)+' more</div>':"")}
   this.tip.innerHTML=html;this.tip.style.opacity=1;const tw=this.tip.offsetWidth,th=this.tip.offsetHeight;let lx=x+14;if(lx+tw>W-2)lx=x-tw-14;this.tip.style.left=Math.max(2,lx)+"px";this.tip.style.top=Math.max(2,Math.min(H-th-2,this.hv.y-th/2))+"px"}
  else this.tip.style.opacity=0}
}
LC.Chart=Chart;
let last=0;
function frame(ts){requestAnimationFrame(frame);if(document.hidden||ts-last<33)return;last=ts;for(const ch of LC.charts){if(ch.vis&&ch.d){ch.draw();}}}
requestAnimationFrame(frame);
// ---- section equity chart (header + range tabs + chart) injected into an existing panel
LC.section=function(host,o){ // o:{key,title,color,start,yfmt,height,range,markers:()=>[], after:el|null, poll}
 const w=document.createElement("div");w.className="lcw";w.innerHTML='<div class="lch"><span class="lcT"></span><span class="lcV">—</span><span class="lcD">—</span><span class="lcsp"></span><span class="lctabsH"></span></div><div class="lcc" style="height:'+(o.height||170)+'px"><canvas></canvas></div>';
 w.querySelector(".lcT").textContent=o.title;const ref=o.after;if(ref&&ref.parentNode===host)host.insertBefore(w,ref.nextSibling);else host.insertBefore(w,host.children[1]||null);
 let range=o.range||"1h";const ch=new Chart(w.querySelector("canvas"),{yfmt:o.yfmt||(v=>LC.usd(v,0)),pad:o.pad});
 const V=w.querySelector(".lcV"),D=w.querySelector(".lcD");
 async function load(){if(!ch.vis||document.hidden)return;try{const d=await LC.live(range,false);const v=d[o.key];const first=v.find(x=>x!=null),lastv=[...v].reverse().find(x=>x!=null);
   ch.set({t:d.t,baseline:o.start,series:[{name:o.title,color:o.color,v:v,fill:true,w:2,split:!!o.split}],markers:o.markers?o.markers(d):[]});
   LC.count(V,lastv,x=>LC.usd(x,2));if(first!=null&&lastv!=null){const ch1=lastv-first,pc=first?ch1/first*100:0;D.textContent=LC.susd(ch1,2)+" ("+LC.pct(pc,2)+") · "+range.toUpperCase();D.style.color=ch1>0?"#39FF14":ch1<0?"#FF007F":"#6B7591"}else D.textContent="collecting…"}catch(e){D.textContent="reconnecting…"}}
 LC.tabs(w.querySelector(".lctabsH"),[["5m","5M"],["1h","1H"],["1d","1D"],["all","ALL"]],range,r=>{range=r;ch.y0=null;load()});
 load();setInterval(load,o.poll||4000);return {chart:ch,reload:load,el:w}};
})();

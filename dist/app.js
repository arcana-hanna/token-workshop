/* ===== 01-core.js ===== */
"use strict";
/* =====================================================================
   Token Workshop v3
   engine: procedural rings, generated textures, flood-fill selection
   shell:  toolbar + options bar + tabbed inspector, one undo history,
           editable-project metadata embedded in exported PNGs
   ===================================================================== */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;
const DESKTOP=matchMedia('(min-width:860px),(min-width:640px) and (orientation:landscape)');
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const mk=()=>document.createElement('canvas');
const WORK_MAX=1600,FULL_MAX=3072;
/* Long jobs: `const tick=sliceTimer(); ... await tick();` inside a loop. It only pauses (so the browser can paint and react) once ~16 ms of work have passed. */
const nap=()=>new Promise(r=>setTimeout(r,0));
function sliceTimer(ms=16){let t=performance.now();return async()=>{if(performance.now()-t>ms){await nap();t=performance.now();}};}

/* ---------- icons ---------- */
const IC={
 fitv:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
 download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
 move:'<path d="M12 3v18M3 12h18M12 3 9 6M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
 wand:'<path d="M5 19 15 9"/><path d="m17 3 .9 2.1L20 6l-2.1.9L17 9l-.9-2.1L14 6l2.1-.9z"/><path d="m19 13 .5 1.2L20.7 15l-1.2.5L19 17l-.5-1.5-1.2-.5 1.2-.8z"/>',
 magnet:'<path d="M6 3v9a6 6 0 0 0 12 0V3"/><path d="M6 8h4M14 8h4"/><path d="M6 3h4v5M14 8V3h4"/>',
 lasso:'<path d="M7 20c-2-1-3.5-2.7-3.5-4.7C3.5 10.6 8 6 13 6c4.4 0 7.5 2.2 7.5 5s-3.3 5-7.8 5c-2 0-3.700-.4-5-1.300"/><path d="M7 20c1.500.5 2.500-.3 2.500-1.500S8.500 16.500 7 17"/>',
 brush:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 spark:'<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="m19 16 .7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 more:'<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>',
 undo:'<path d="M1 4v6h6M3.5 15a9 9 0 1 0 2.1-9.4L1 10"/>',
 redo:'<path d="M23 4v6h-6M20.5 15a9 9 0 1 1-2.1-9.4L23 10"/>',
 zin:'<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.6-4.6M11 8v6M8 11h6"/>',
 zout:'<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.6-4.6M8 11h6"/>',
 invert:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
 grow:'<rect x="8" y="8" width="8" height="8" rx="1.5"/><path d="M4 4h16v16H4z" stroke-dasharray="2 3"/>',
 shrink:'<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M9 9h6v6H9z" stroke-dasharray="2 2"/>',
 eye:'<path d="M1 12s4-7.5 11-7.5S23 12 23 12s-4 7.5-11 7.5S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 shuffle:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 iso:'<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/><path d="M8 16l4-9 4 9z"/>'
};
$$('[data-ic]').forEach(e=>e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[e.dataset.ic]+'</svg>');

/* ---------- colour helpers ---------- */
function rgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');return[0,2,4].map(i=>parseInt(h.substr(i,2),16));}
function mix(a,b,t){const A=rgb(a),B=rgb(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
const LIGHT={p:2.356,i:1};   // p = direction the light comes from (radians), i = strength
function stops(b,k=LIGHT.i){const m=(t,x)=>mix(b,t,clamp(x*k,0,1));return[m('#ffffff',.72),b,m('#000000',.5),m('#ffffff',.28),m('#000000',.62)];}
function grad(ctx,c,R,b,ang=LIGHT.p-Math.PI){const dx=Math.cos(ang)*R,dy=Math.sin(ang)*R,g=ctx.createLinearGradient(c-dx,c-dy,c+dx,c+dy);
  stops(b).forEach((s,i,a)=>g.addColorStop(i/(a.length-1),s));return g;}

/* ===== 02-ring-shapes.js ===== */
/* ---------- ring drawing (procedural) ---------- */
function polar(ctx,c,fn,steps=720){ctx.beginPath();for(let i=0;i<=steps;i++){const t=i/steps*TAU,r=fn(t);const x=c+Math.cos(t)*r,y=c+Math.sin(t)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();}
function polarSeg(ctx,c,fn,t0,t1,steps=80){ctx.beginPath();for(let i=0;i<=steps;i++){const t=t0+(t1-t0)*i/steps,r=fn(t);const x=c+Math.cos(t)*r,y=c+Math.sin(t)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}}
function annulus(ctx,c,outerFn,ri,fill){polar(ctx,c,outerFn);ctx.moveTo(c+ri,c);ctx.arc(c,c,ri,0,TAU,true);ctx.fillStyle=fill;ctx.fill('evenodd');}
function clipBand(ctx,c,R,ri){ctx.beginPath();ctx.arc(c,c,R,0,TAU);ctx.moveTo(c+ri,c);ctx.arc(c,c,ri,0,TAU,true);ctx.clip('evenodd');}
function ringStroke(ctx,c,r,lw,style){ctx.beginPath();ctx.arc(c,c,r,0,TAU);ctx.lineWidth=lw;ctx.strokeStyle=style;ctx.stroke();}
function lightGrad(ctx,c,R,a0,a1){const[x,y]=pol(c,LIGHT.p,R),[x2,y2]=pol(c,LIGHT.p+Math.PI,R),g=ctx.createLinearGradient(x,y,x2,y2),q=a=>'rgba(255,255,255,'+Math.min(1,a*LIGHT.i)+')';
  g.addColorStop(0,q(a0));g.addColorStop(.5,q(a1));g.addColorStop(1,'rgba(255,255,255,0)');return g;}
function innerShadow(k){const{ctx,c,ri,R}=k;ctx.save();ctx.beginPath();ctx.arc(c,c,ri,0,TAU);ctx.clip();
  const g=ctx.createRadialGradient(c,c,ri*.9,c,c,ri);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.38)');
  ctx.fillStyle=g;ctx.fillRect(c-R,c-R,R*2,R*2);ctx.restore();}
function edges(k,outerFn){const{ctx,c,R,ri}=k;const lw=Math.max(1,R*.007);
  if(outerFn){polar(ctx,c,outerFn);ctx.lineWidth=lw;ctx.strokeStyle='rgba(0,0,0,.5)';ctx.stroke();}else ringStroke(ctx,c,R-lw/2,lw,'rgba(0,0,0,.5)');
  ringStroke(ctx,c,ri,lw,'rgba(0,0,0,.55)');innerShadow(k);}
function bevel(k,grooves=1){const{ctx,c,R,ri,w}=k;const lw=Math.max(1,R*.007);
  ringStroke(ctx,c,R-lw/2,lw,'rgba(0,0,0,.5)');
  ringStroke(ctx,c,R-w*.1,w*.1,lightGrad(ctx,c,R,.75,.05));
  for(let j=1;j<=grooves;j++){const rr=ri+w*j/(grooves+1);
    ringStroke(ctx,c,rr,w*.035,'rgba(0,0,0,.35)');
    ringStroke(ctx,c,rr+w*.04,w*.025,'rgba(255,255,255,.28)');}
  ringStroke(ctx,c,ri,lw,'rgba(0,0,0,.6)');innerShadow(k);}
const pol=(c,a,r)=>[c+Math.cos(a)*r,c+Math.sin(a)*r];
function sphere(ctx,x,y,r,col){const g=ctx.createRadialGradient(x+Math.cos(LIGHT.p)*r*.35,y+Math.sin(LIGHT.p)*r*.35,r*.1,x,y,r);
  g.addColorStop(0,mix(col,'#fff',.75));g.addColorStop(.55,col);g.addColorStop(1,mix(col,'#000',.6));
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=g;ctx.fill();ctx.lineWidth=Math.max(.6,r*.07);ctx.strokeStyle='rgba(0,0,0,.45)';ctx.stroke();}

/* cl/dl = labels of the Count/Depth sliders (absent = slider hidden), acc = uses the accent colour */
const PAT={
 plain:{name:'Plain',n:1,min:0,max:5,d:.5,cl:'Grooves',fn(k){annulus(k.ctx,k.c,()=>k.R,k.ri,k.g);bevel(k,Math.round(k.n));}},
 ridge:{name:'Ridge',n:1,min:1,max:2,d:.75,dl:'Ridge height',fn(k){const{ctx,c,R,ri,w,rm,d}=k,I=LIGHT.i,P=LIGHT.p,[lx,ly]=pol(c,P,R),[ox,oy]=pol(c,P+Math.PI,R);
   annulus(ctx,c,()=>R,ri,k.g);
   const slope=(r0,r1,sign)=>{const g=ctx.createLinearGradient(lx,ly,ox,oy),a=Math.min(.95,1.0*d*I),b=Math.min(.95,1.0*d*I);
     g.addColorStop(0,sign>0?'rgba(255,255,255,'+a+')':'rgba(0,0,0,'+b+')');g.addColorStop(1,sign>0?'rgba(0,0,0,'+b+')':'rgba(255,255,255,'+a+')');
     ringStroke(ctx,c,(r0+r1)/2,r1-r0,g);};
   slope(rm,R,1);slope(ri,rm,-1);
   const rg=ctx.createRadialGradient(c,c,ri,c,c,R);rg.addColorStop(0,'rgba(0,0,0,'+.6*d+')');rg.addColorStop(.5,'rgba(255,255,255,'+.25*d*I+')');rg.addColorStop(1,'rgba(0,0,0,'+.6*d+')');
   ringStroke(ctx,c,rm,w,rg);ringStroke(ctx,c,rm,Math.max(1,w*.05),'rgba(255,255,255,'+Math.min(.7,.45*I)+')');edges(k);}},
 gear:{name:'Gear',n:24,min:6,max:60,d:.55,cl:'Teeth',dl:'Tooth depth',fn(k){const{ctx,c,R,w,ri,n,d,g}=k;
   const f=t=>R-w*d*.9*(1-clamp(.5+Math.sin(n*t)*1.5,0,1));annulus(ctx,c,f,ri,g);edges(k,f);}},
 scallop:{name:'Scallop',n:18,min:6,max:48,d:.6,cl:'Scallops',dl:'Scallop depth',fn(k){const{ctx,c,R,w,ri,n,d,g}=k;
   const f=t=>R-w*d*.75*(1-Math.abs(Math.sin(n*t/2)));annulus(ctx,c,f,ri,g);edges(k,f);}},
 facet:{name:'Faceted',n:8,min:3,max:16,d:.5,cl:'Sides',dl:'Bevel',fn(k){const{ctx,c,R,ri,n,d,g}=k,s=TAU/n;
   const f=t=>{const x=((t%s)+s)%s-s/2;return R*Math.cos(Math.PI/n)/Math.cos(x);};
   annulus(ctx,c,f,ri,g);ctx.save();clipBand(ctx,c,R,ri);
   for(let i=0;i<n;i++){const t0=i*s,t1=t0+s;polarSeg(ctx,c,f,t0,t1,6);ctx.arc(c,c,ri,t1,t0,true);ctx.closePath();
     ctx.fillStyle=i%2?'rgba(255,255,255,'+(.08+.2*d)+')':'rgba(0,0,0,'+(.06+.18*d)+')';ctx.fill();}
   ctx.restore();edges(k,f);}},
 segments:{name:'Segments',n:16,min:4,max:48,d:.5,cl:'Segments',acc:1,fn(k){const{ctx,c,R,ri,n,col,acc}=k;const g1=grad(ctx,c,R,col),g2=grad(ctx,c,R,acc);
   for(let i=0;i<n;i++){const a0=i*TAU/n,a1=(i+1)*TAU/n;ctx.beginPath();ctx.arc(c,c,R,a0,a1);ctx.arc(c,c,ri,a1,a0,true);ctx.closePath();
     ctx.fillStyle=i%2?g2:g1;ctx.fill();ctx.lineWidth=Math.max(.6,R*.004);ctx.strokeStyle='rgba(0,0,0,.4)';ctx.stroke();}edges(k);}},
 rope:{name:'Rope',n:44,min:12,max:90,d:.5,cl:'Strands',dl:'Twist',fn(k){const{ctx,c,R,w,ri,n,d,col}=k;ctx.save();clipBand(ctx,c,R,ri);
   ctx.fillStyle=mix(col,'#000',.6);ctx.fillRect(c-R,c-R,R*2,R*2);const skew=.1+d*.5,sw=TAU*(ri+w/2)/n*.7;ctx.lineCap='round';
   for(let i=0;i<n;i++){const a=i*TAU/n,a2=a+skew;ctx.beginPath();ctx.moveTo(c+Math.cos(a)*(ri-w*.2),c+Math.sin(a)*(ri-w*.2));
     ctx.lineTo(c+Math.cos(a2)*(R+w*.2),c+Math.sin(a2)*(R+w*.2));ctx.lineWidth=sw;ctx.strokeStyle=i%2?mix(col,'#000',.25):col;ctx.stroke();
     ctx.lineWidth=sw*.25;ctx.strokeStyle=mix(col,'#fff',.5);ctx.stroke();}ctx.restore();edges(k);}},
 chain:{name:'Chain',n:28,min:12,max:44,d:.5,cl:'Links',dl:'Link thickness',acc:1,fn(k){const{ctx,c,w,ri,rm,R,n:n0,d,col,acc}=k;
   const n=Math.max(4,Math.round(n0/2)*2),s=TAU*rm/n,hw=w*.36,th=w*(.12+.14*d),Lh=s*.98;
   annulus(ctx,c,()=>R,ri,mix(acc,'#000',.5));
   const lg=(i,rad)=>{const a=LIGHT.p-(i*TAU/n+Math.PI/2),dx=Math.cos(a)*rad,dy=Math.sin(a)*rad,g=ctx.createLinearGradient(dx,dy,-dx,-dy);
     stops(col).forEach((q,j,aa)=>g.addColorStop(j/(aa.length-1),q));return g;};
   const at=(i,fn)=>{const[x,y]=pol(c,i*TAU/n,rm);ctx.save();ctx.translate(x,y);ctx.rotate(i*TAU/n+Math.PI/2);fn();ctx.restore();};
   const face=i=>{ctx.beginPath();ctx.roundRect(-Lh,-hw,Lh*2,hw*2,hw);ctx.lineJoin='round';ctx.lineWidth=th*1.45;ctx.strokeStyle='rgba(0,0,0,.72)';ctx.stroke();ctx.lineWidth=th;ctx.strokeStyle=lg(i,hw+th);ctx.stroke();};
   const edge=i=>{const eh=th*1.05,el=s*.8;ctx.beginPath();ctx.roundRect(-el,-eh,el*2,eh*2,eh);ctx.fillStyle=lg(i,eh*2);ctx.fill();ctx.lineWidth=Math.max(1,th*.28);ctx.strokeStyle='rgba(0,0,0,.72)';ctx.stroke();};
   for(let i=1;i<n;i+=2)at(i,()=>edge(i));
   for(let i=0;i<n;i+=2)at(i,()=>face(i));
   for(let i=1;i<n;i+=2)at(i,()=>{ctx.beginPath();ctx.rect(0,-hw*2,s*2,hw*4);ctx.clip();edge(i);});
   edges(k);}},
 braid:{name:'Braid',n:10,min:3,max:24,d:.6,cl:'Weaves',dl:'Wave height',acc:1,fn(k){const{ctx,c,R,w,ri,rm,n,d,col,acc}=k;
   annulus(ctx,c,()=>R,ri,acc);const A=w*(.14+.2*d),sw=w*.3,g=grad(ctx,c,R,col);
   const f1=t=>rm+A*Math.sin(n*t),f2=t=>rm-A*Math.sin(n*t);
   const drawSeg=(fn,t0,t1)=>{polarSeg(ctx,c,fn,t0,t1,t1-t0>6?900:60);ctx.lineCap='butt';ctx.lineWidth=sw*1.35;ctx.strokeStyle='rgba(0,0,0,.65)';ctx.stroke();ctx.lineWidth=sw;ctx.strokeStyle=g;ctx.stroke();};
   drawSeg(f1,0,TAU);drawSeg(f2,0,TAU);
   for(let j=0;j<n;j++){const t0=(-Math.PI/2+j*TAU)/n,t1=(Math.PI/2+j*TAU)/n;drawSeg(f1,t0,t1);}
   edges(k);}},
 moire:{name:'Moiré',n:9,min:2,max:30,d:.5,cl:'Waves',dl:'Wave height',xl:'Line width',xd:.06,xmin:2,xmax:16,acc:1,fn(k){const{ctx,c,R,w,ri,rm,n,d,col,acc,lw}=k;annulus(ctx,c,()=>R,ri,acc);
   const A=w*(.06+.2*d),lane=w*.2,tw=Math.max(1.2,w*lw);ctx.save();clipBand(ctx,c,R,ri);
   [-1,0,1].forEach((o,j)=>{const f=t=>rm+o*lane+A*Math.sin((n+j*2)*t+j*2.1);polar(ctx,c,f,900);
     ctx.lineWidth=tw+Math.max(1,w*.03);ctx.strokeStyle='rgba(0,0,0,.4)';ctx.stroke();ctx.lineWidth=tw;ctx.strokeStyle=[mix(col,'#fff',.45),col,mix(col,'#000',.2)][j];ctx.stroke();});
   ctx.restore();edges(k);}},
 studs:{name:'Studs',n:16,min:6,max:40,d:.5,cl:'Studs',dl:'Stud size',acc:1,fn(k){const{ctx,c,R,w,ri,rm,n,d,g,col,acc}=k;
   annulus(ctx,c,()=>R,ri,acc);ringStroke(ctx,c,rm,w*.8,g);const r=Math.min(w*(.16+.18*d),Math.PI*rm/n*.8);
   for(let i=0;i<n;i++){const[x,y]=pol(c,(i+.5)*TAU/n,rm);ctx.beginPath();ctx.arc(x+r*.12,y+r*.2,r*1.08,0,TAU);ctx.fillStyle='rgba(0,0,0,.4)';ctx.fill();sphere(ctx,x,y,r,col);}
   edges(k);}},
 gems:{name:'Gems',n:12,min:4,max:30,d:.5,cl:'Gems',dl:'Gem size',acc:1,fn(k){const{ctx,c,R,w,rm,n,d,acc}=k;annulus(ctx,c,()=>R,k.ri,k.g);bevel(k);
   const r=Math.min(w*(.3+.22*d),Math.PI*rm/n*.85);
   for(let i=0;i<n;i++){const[x,y]=pol(c,(i+.5)*TAU/n,rm);ctx.save();ctx.translate(x,y);ctx.rotate((i+.5)*TAU/n);
     const gr=ctx.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,mix(acc,'#fff',.8));gr.addColorStop(.5,acc);gr.addColorStop(1,mix(acc,'#000',.55));
     ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(0,r*.85);ctx.lineTo(-r,0);ctx.lineTo(0,-r*.85);ctx.closePath();
     ctx.lineWidth=r*.4;ctx.lineJoin='round';ctx.strokeStyle='rgba(0,0,0,.6)';ctx.stroke();ctx.fillStyle=gr;ctx.fill();
     ctx.lineWidth=Math.max(.6,r*.06);ctx.strokeStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.moveTo(0,-r*.85);ctx.lineTo(0,r*.85);ctx.stroke();ctx.restore();}}},
 thorns:{name:'Thorns',n:20,min:6,max:48,d:.6,cl:'Spikes',dl:'Spike length',fn(k){const{ctx,c,R,w,ri,n,d,g}=k;const rb=ri+Math.max(.3*w,w*(1-.75*d));
   annulus(ctx,c,()=>rb,ri,g);const h=Math.PI/n;
   for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;ctx.beginPath();ctx.moveTo(...pol(c,a-h,rb-1));ctx.lineTo(...pol(c,a,R));ctx.lineTo(...pol(c,a+h,rb-1));ctx.closePath();
     ctx.fillStyle=g;ctx.fill();ctx.lineWidth=Math.max(.6,R*.004);ctx.strokeStyle='rgba(0,0,0,.5)';ctx.stroke();}
   ringStroke(ctx,c,ri,Math.max(1,R*.007),'rgba(0,0,0,.6)');innerShadow(k);}},
 flames:{name:'Flames',n:16,min:5,max:30,d:.6,cl:'Flames',dl:'Flame height',fn(k){const{ctx,c,R,w,ri,n,d,col,g}=k;
   const rb=ri+w*.3;annulus(ctx,c,()=>rb,ri,g);
   const tongue=(H,L,b)=>{ctx.moveTo(0,-b);ctx.bezierCurveTo(H*.3,-b*1.35,H*.6,-b*.6+L*.2,H,L);ctx.bezierCurveTo(H*.72,b*.05+L*.55,H*.4,b*1.45,0,b);ctx.closePath();};
   const lay=(sx,sy)=>{ctx.beginPath();for(let i=0;i<n;i++)for(const small of[1,0]){const r=hash(i*2+small,3,11),ang=(i+(small?0:.5))*TAU/n,[px,py]=pol(c,ang,ri+w*.12),
     H=w*.88*(.5+.5*d)*(.75+.25*r)*(small?.55:1),L=H*(.2+.3*r),bw=Math.min(Math.PI*ri/n*.9,H*.3);
     ctx.save();ctx.translate(px,py);ctx.rotate(ang);ctx.scale(sx,sy);tongue(H,L,bw);ctx.restore();}};
   lay(1,1);ctx.fillStyle=g;ctx.fill();ctx.lineWidth=Math.max(.8,R*.005);ctx.lineJoin='round';ctx.strokeStyle='rgba(0,0,0,.55)';ctx.stroke();
   lay(.7,.62);ctx.fillStyle=grad(ctx,c,R,mix(col,'#ffe9a8',.45));ctx.fill();
   lay(.42,.36);ctx.fillStyle=grad(ctx,c,R,mix(col,'#ffffff',.78));ctx.fill();
   ringStroke(ctx,c,ri,Math.max(1,R*.007),'rgba(0,0,0,.6)');innerShadow(k);}},
 tally:{name:'Runic ticks',n:40,min:12,max:90,d:.7,cl:'Ticks',dl:'Tick length',xl:'Tick width',xd:.1,xmin:3,xmax:30,acc:1,fn(k){const{ctx,c,R,w,ri,n,d,g,col,acc,lw}=k,gc=grad(ctx,c,R,col),ga=grad(ctx,c,R,acc);annulus(ctx,c,()=>ri+w*.34,ri,g);
   ctx.lineCap='round';const tw=Math.max(1.2,w*lw);
   for(let i=0;i<n;i++){const a=i*TAU/n,fr=Math.abs((Math.sin(i*12.9898)*43758.5453)%1);const L=w*(.45+.55*d*fr);
     ctx.beginPath();ctx.moveTo(...pol(c,a,ri+w*.2));ctx.lineTo(...pol(c,a,ri+L));
     ctx.lineWidth=tw+Math.max(1,R*.006);ctx.strokeStyle='rgba(0,0,0,.45)';ctx.stroke();ctx.lineWidth=tw;ctx.strokeStyle=i%5===0?ga:gc;ctx.stroke();}
   ringStroke(ctx,c,ri,Math.max(1,R*.007),'rgba(0,0,0,.6)');innerShadow(k);}},
 twin:{name:'Twin lines',n:12,min:2,max:12,d:.5,dl:'Line balance',acc:1,fn(k){const{ctx,c,R,w,ri,d,g,acc}=k;annulus(ctx,c,()=>R,ri,acc);
   const tO=w*.34,tI=w*(.1+.2*(1-d));ringStroke(ctx,c,R-tO/2,tO,g);ringStroke(ctx,c,ri+tI/2,tI,g);
   ringStroke(ctx,c,R-tO/2,tO*.22,'rgba(255,255,255,.35)');edges(k);}},
 scales:{name:'Scales',n:20,min:8,max:40,d:.5,cl:'Scales',dl:'Scale size',fn(k){const{ctx,c,R,w,ri,rm,n,d,col,g}=k;ctx.save();clipBand(ctx,c,R,ri);
   ctx.fillStyle=mix(col,'#000',.7);ctx.fillRect(c-R,c-R,R*2,R*2);
   /* fish scales: rounded edges facing outward, each one overlapping its neighbour sideways and the row before it */
   const s=TAU*rm/n,rs=Math.min(s*(.62+.3*d),w*.8),step=rs*.58,lw=Math.max(1,R*.006);let j=0;
   for(let r=R+rs*.7;r>=ri-rs*.5;r-=step,j++){const nj=Math.max(6,Math.round(TAU*r/Math.min(s,rs*1.45)));
     for(let i=0;i<nj;i++){const a=(i+(j%2?.5:0))*TAU/nj,[x,y]=pol(c,a,r);
       ctx.beginPath();ctx.arc(x,y,rs,0,TAU);ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=rs*.18;ctx.fillStyle=g;ctx.fill();ctx.restore();ctx.lineWidth=lw;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.stroke();
       ctx.beginPath();ctx.arc(x,y,rs*.7,a-.95,a+.95);ctx.lineWidth=Math.max(1,w*.035);ctx.lineCap='round';ctx.strokeStyle='rgba(255,255,255,.28)';ctx.stroke();
       ctx.beginPath();ctx.arc(x,y,rs*.86,a-.8,a+.8);ctx.lineWidth=Math.max(1,w*.03);ctx.strokeStyle='rgba(0,0,0,.22)';ctx.stroke();}}
   ctx.restore();edges(k);}}
};
const PAT_ORDER=Object.keys(PAT);
function drawRingBase(ctx,c,R,p){const w=R*p.width,ri=R-w,rm=R-w/2;
  LIGHT.p=p.lAng;LIGHT.i=p.lInt;
  const k={ctx,c,R,w,ri,rm,col:p.color,acc:p.accent,n:p.count,d:p.depth,lw:p.lineW,g:grad(ctx,c,R,p.color)};
  ctx.save();PAT[p.formula].fn(k);ctx.restore();}

/* ===== 03-ring-textures.js ===== */
/* ---------- ring textures: generated in small slices so the UI never freezes ---------- */
const TEX=[['none','None'],['stone','Stone'],['scratched','Scratched metal'],['hammered','Hammered'],['wood','Wood'],['liquid','Liquid'],['energy','Energy']];
const TEX_AMT={stone:.85,scratched:.85,hammered:.8,wood:.65,liquid:.6,energy:.8};
const TEXMODE={stone:'overlay',scratched:'overlay',hammered:'overlay',wood:'overlay',liquid:'overlay',energy:'screen'};
const fixTex=t=>TEXMODE[t]?t:(t==='marble'?'stone':'none');
const texCache=new Map(),texJobs=new Map(),offMap=new Map();
function hash(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function vn(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y,s){let t=0,a=.5;for(let i=0;i<4;i++){t+=a*vn(x,y,s+i);x=x*2+17;y=y*2+31;a/=2;}return t/.9375;}
function texPx(type,u,v,px,py,seed){
  if(type==='stone'){const t=fbm(u*6,v*6,seed),m=fbm(u*22+5,v*22,seed+2),grain=hash(px,py,seed)-.5,sp=vn(u*140,v*140,seed+4),
      crack=Math.pow(1-Math.abs(2*fbm(u*4+t*1.5,v*4+t*1.5,seed+9)-1),24),pit=Math.pow(vn(u*64,v*64,seed+6),10);
    const L=128+(t-.5)*80+(m-.5)*70+grain*60+(sp-.5)*50-crack*130-pit*90;return[L,L,L*1.02];}
  if(type==='scratched'){const a=vn(u*4,v*420,seed),b=vn(u*9+3,v*700,seed+1),c=fbm(u*3,v*3,seed+2),L=128+(a-.5)*80+(b-.5)*55+(c-.5)*50;return[L,L,L*1.03];}
  if(type==='hammered'){const G=9,gx=u*G,gy=v*G,ix=Math.floor(gx),iy=Math.floor(gy);let best=9,bx=0,by=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=ix+i,cy=iy+j,dx=gx-(cx+hash(cx,cy,seed)*.8+.1),dy=gy-(cy+hash(cx,cy,seed+1)*.8+.1),d2=dx*dx+dy*dy;if(d2<best){best=d2;bx=dx;by=dy;}}
    const r=Math.sqrt(best),R0=.62;let L=128+(hash(px,py,seed)-.5)*26+(fbm(u*10,v*10,seed+3)-.5)*40;
    if(r<R0)L+=(bx+by)*.7/R0*120*(r/R0>.2?1:r/R0*5);L-=60*Math.exp(-Math.pow((r-R0)/.07,2));return[L,L,L];}
  if(type==='wood'){const w=fbm(u*2.2,v*50,seed),q=fbm(u*5,v*5,seed+3),ring=Math.sin((v*26+q*2.4+w*1.2)*TAU)*.5+.5,fine=vn(u*8,v*300,seed+5),L=128+(ring-.5)*80+(fine-.5)*50+(w-.5)*50;return[L*1.05,L,L*.9];}
  if(type==='liquid'){const q=fbm(u*4,v*4,seed),w=fbm(u*4+q*3+1.7,v*4+q*3+9.2,seed+3),L=128+Math.sin(w*Math.PI*5)*105;return[L*.92,L,Math.min(255,L*1.08)];}
  return[128,128,128];}
function texRow(type,seed,py,d,N){const v=py/N;for(let px=0;px<N;px++){const[r,g,b]=texPx(type,px/N,v,px,py,seed),i=(py*N+px)*4;d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=255;}}
/* hand-drawn extras on top of the noise: scratches and gouges */
function scratchPost(x,N,seed){let s=(seed*9301+49297)>>>0;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};x.lineCap='round';
  for(let i=0;i<340;i++){const a=r()<.62?(r()-.5)*.3:(r()-.5)*Math.PI,len=14+r()*r()*340,cx=r()*N,cy=r()*N,dx=Math.cos(a)*len/2,dy=Math.sin(a)*len/2,al=.06+r()*.3;
    x.strokeStyle=r()<.5?'rgba(255,255,255,'+al+')':'rgba(0,0,0,'+al+')';x.lineWidth=.5+r()*1.1;x.beginPath();x.moveTo(cx-dx,cy-dy);x.lineTo(cx+dx,cy+dy);x.stroke();}
  for(let i=0;i<16;i++){const a=(r()-.5)*1.2,len=40+r()*130,cx=r()*N,cy=r()*N,dx=Math.cos(a)*len/2,dy=Math.sin(a)*len/2;
    x.lineWidth=1.8+r()*1.6;x.strokeStyle='rgba(0,0,0,.5)';x.beginPath();x.moveTo(cx-dx,cy-dy);x.lineTo(cx+dx,cy+dy);x.stroke();
    x.lineWidth=.8;x.strokeStyle='rgba(255,255,255,.55)';x.beginPath();x.moveTo(cx-dx,cy-dy+1.6);x.lineTo(cx+dx,cy+dy+1.6);x.stroke();}}
const TEXPOST={scratched:scratchPost};
function texRequest(type,seed){const key=type+':'+seed;if(texCache.has(key))return texCache.get(key);
  if(texJobs.has(key))return null;
  const N=512,noiseCv=mk();noiseCv.width=noiseCv.height=N;const x=noiseCv.getContext('2d'),id=x.createImageData(N,N);let py=0;
  texJobs.set(key,1);busy(1,'Generating texture…');
  const step=()=>{const t0=performance.now();while(py<N&&performance.now()-t0<9)texRow(type,seed,py++,id.data,N);
    if(py<N){setTimeout(step,0);return;}
    x.putImageData(id,0,0);if(TEXPOST[type])TEXPOST[type](x,N,seed);
    texCache.set(key,noiseCv);texJobs.delete(key);if(texCache.size>10)texCache.delete(texCache.keys().next().value);
    ringVer++;busy(-1);draw();thumbsSoon(true);};
  setTimeout(step,0);return null;}
/* The ring is expensive to draw but only changes when a ring setting, the size or the margin changes,
   so it is rendered into a cached layer and reused while you pan, zoom or select. */
const ringCache=new Map();let ringVer=0;
function ringLayer(S,R,c){let e=ringCache.get(S);
  if(!e){e={key:'',cv:mk()};e.cv.width=e.cv.height=S;ringCache.set(S,e);if(ringCache.size>4)ringCache.delete(ringCache.keys().next().value);}
  const key=R.toFixed(2)+'|'+RING_KEYS.map(k=>st[k]).join(',')+'|'+ringVer;
  if(e.key!==key){const x=e.cv.getContext('2d');x.clearRect(0,0,S,S);drawRing(x,c,R,st);featherEdge(x,c,R,st);e.key=key;}
  return e.cv;}
/* soft 1px alpha falloff at the outer radius so stray antialiased bits past the ring fade out (patterns that protrude by design are left alone) */
function featherEdge(x,c,R,p){if(p.formula==='chain'||p.formula==='gems')return;
  const g=x.createRadialGradient(c,c,0,c,c,R+1);g.addColorStop(0,'#000');g.addColorStop(R/(R+1),'#000');g.addColorStop(1,'rgba(0,0,0,0)');
  x.save();x.globalCompositeOperation='destination-in';x.fillStyle=g;x.fillRect(0,0,x.canvas.width,x.canvas.height);x.restore();}
function off(i,S){const key=i+'_'+S;let o=offMap.get(key);if(!o){o=mk();o.width=o.height=S;offMap.set(key,o);if(offMap.size>24)offMap.delete(offMap.keys().next().value);}return o;}
/* Energy is drawn, not tiled: real branching lightning (midpoint displacement) that arcs around the ring */
function drawBolts(l,c,R,ri,p){const w=R-ri,lo=ri+w*.07,hi=R-w*.07,nb=Math.max(1,Math.round(p.eAmt)),len=p.eLen;let rnd=()=>0;
  const seedRng=k=>{let z=(p.seed*2654435761+k*40503)>>>0;rnd=()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296;};};
  l.save();l.translate(c,c);l.rotate(p.texRot||0);l.translate(-c,-c);l.strokeStyle='#fff';l.lineCap='round';l.lineJoin='round';
  const clampP=([x,y])=>{const dx=x-c,dy=y-c,r=Math.hypot(dx,dy),k=clamp(r,lo,hi)/(r||1);return[c+dx*k,c+dy*k];};
  const disp=(a,b,amp,lv)=>{if(lv===0)return[a,b];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,o=(rnd()-.5)*2*amp,
      pp=clampP([m[0]-dy/L*o,m[1]+dx/L*o]);return[...disp(a,pp,amp*.56,lv-1).slice(0,-1),...disp(pp,b,amp*.56,lv-1)];};
  const bolt=(P0,P1,wid,depth)=>{const L=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]),pts=disp(P0,P1,L*.2,6);
    for(const[k,al]of[[3.2,.18],[1.8,.35],[1,1]]){l.globalAlpha=al;l.lineWidth=wid*k;l.beginPath();pts.forEach(([x,y],i)=>i?l.lineTo(x,y):l.moveTo(x,y));l.stroke();}l.globalAlpha=1;
    if(depth<2)for(let i=4;i<pts.length-6;i++)if(rnd()<.045){const d=Math.atan2(P1[1]-P0[1],P1[0]-P0[0])+(rnd()<.5?-1:1)*(.5+rnd()*.5),fl=L*(.25+.2*rnd()),
        a=pts[i],e=clampP([a[0]+Math.cos(d)*fl,a[1]+Math.sin(d)*fl]);bolt(a,e,wid*.55,depth+1);}};
  for(let b=0;b<nb;b++){seedRng(b+1);const a0=rnd()*TAU,span=(.7+rnd()*.7)*len,t0=.15+.7*rnd(),t1=.15+.7*rnd();
    bolt(pol(c,a0,ri+w*t0),pol(c,a0+span,ri+w*t1),Math.max(1.6,w*.075),0);}
  l.restore();}
function drawRing(ctx,c,R,p){
  const want=p.tex&&p.tex!=='none'&&p.texAmt>0,en=p.tex==='energy',TX=want&&!en?texRequest(p.tex,p.seed):null,T=en?want:!!TX;
  if(!T&&!p.gradOn)return drawRingBase(ctx,c,R,p);
  const ri=R*(1-p.width),S=ctx.canvas.width,O=off(0,S),L=off(1,S),o=O.getContext('2d'),l=L.getContext('2d');
  o.clearRect(0,0,S,S);drawRingBase(o,c,R,p.gradOn?{...p,color:'#808080'}:p);
  if(p.gradOn){const a=p.gAng,dx=Math.cos(a)*R,dy=Math.sin(a)*R,g=l.createLinearGradient(c-dx,c-dy,c+dx,c+dy);const gm=clamp(p.gMid==null?.5:p.gMid,.05,.95);g.addColorStop(0,p.g1);g.addColorStop(gm,mix(p.g1,p.g2,.5));g.addColorStop(1,p.g2);
    l.clearRect(0,0,S,S);l.fillStyle=g;l.fillRect(0,0,S,S);l.globalCompositeOperation='destination-in';l.drawImage(O,0,0);l.globalCompositeOperation='destination-out';l.beginPath();l.arc(c,c,ri,0,TAU);l.fill();l.globalCompositeOperation='source-over';
    o.globalCompositeOperation='overlay';o.drawImage(L,0,0);o.globalCompositeOperation='source-over';}
  if(T){
    l.clearRect(0,0,S,S);
    if(en)drawBolts(l,c,R,ri,p);
    else{const cell=2*R/p.texDens,E=R*1.45,i0=Math.floor((c-E-(c-R))/cell),i1=Math.ceil((c+E-(c-R))/cell);
      l.save();l.translate(c,c);l.rotate(p.texRot||0);l.translate(-c,-c);
      for(let i=i0;i<i1;i++)for(let j=i0;j<i1;j++){const fracX=((i%2)+2)%2,fy=((j%2)+2)%2;l.save();l.translate(c-R+(i+fracX)*cell,c-R+(j+fy)*cell);l.scale(fracX?-1:1,fy?-1:1);l.drawImage(TX,0,0,cell,cell);l.restore();}
      l.restore();}
    l.globalCompositeOperation='destination-in';l.drawImage(O,0,0);l.globalCompositeOperation='destination-out';l.beginPath();l.arc(c,c,ri,0,TAU);l.fill();l.globalCompositeOperation='source-over';
    if(en){/* energy keeps your colour, even black: a contrasting halo (white for dark bolts, black for light ones) is drawn around it, and the ring colour is untouched */
      const[er,eg,eb]=rgb(p.eCol),dark=.3*er+.59*eg+.11*eb<140,H=off(6,S),h=H.getContext('2d'),a=p.texAmt,
        pass=(col,alpha,blur)=>{h.globalCompositeOperation='source-over';h.clearRect(0,0,S,S);
          if(blur&&'filter' in h){h.filter='blur('+blur+'px)';h.drawImage(L,0,0);h.drawImage(L,0,0);h.filter='none';}else h.drawImage(L,0,0);
          h.globalCompositeOperation='source-in';h.fillStyle=col;h.fillRect(0,0,S,S);h.globalCompositeOperation='destination-in';h.drawImage(O,0,0);
          o.globalAlpha=Math.min(1,a*alpha);o.drawImage(H,0,0);};
      pass(dark?'#ffffff':'#000000',dark?.9:.6,Math.max(1.2,R*.012));
      pass(dark?'#ffffff':'#000000',dark?1:.7,Math.max(.6,R*.0035));
      if(!dark)pass(p.eCol,.9,Math.max(1.5,R*.014));
      pass(p.eCol,1.5,0);o.globalAlpha=1;}
    else{o.globalCompositeOperation=TEXMODE[p.tex];o.globalAlpha=p.texAmt;o.drawImage(L,0,0);o.globalAlpha=1;o.globalCompositeOperation='source-over';}}
  ctx.drawImage(O,0,0);
}

/* ===== 04-state.js ===== */
/* ---------- state ---------- */
const SLI={},syncers=[];   /* slider handles and refresh callbacks; filled by 11-ui-controls and later files, declared here so any file can read them */
const METALS=[['Gold','#d9a521'],['Silver','#b5bcc6'],['Bronze','#b8733a'],['Copper','#b4693c'],['Brass','#b5923a'],['Steel','#8a9199'],
  ['Iron','#5a6068'],['Ruby','#b3202e'],['Sapphire','#2457b8'],['Emerald','#1e8a4c'],['Amethyst','#7b3fb0'],['Ice','#8fd3f0'],
  ['Bone','#d9cdb0'],['Wood','#7a5230'],['Onyx','#2b2d33'],['Granite','#7d7f84'],['Slate','#4a5560'],['Sandstone','#b89d78']];
const GRADS=[['Enemy','#ff8a1f','#7a0c10',45],['Ally','#3ddc84','#0b4f3a',45],['Arcane','#b36cff','#1a2a8c',45],['Lava','#ffd23f','#b3111a',90],['Toxic','#d4ff3d','#1b5e20',45],['Frost','#e6f8ff','#2a6fb0',90]];
const RING_KEYS=['formula','color','accent','width','count','depth','tex','texAmt','texDens','seed','eCol','gradOn','g1','g2','gAng','gMid','colorKey','lAng','lInt','texRot','lineW','eAmt','eLen'];
const SETTINGS=['hideOn','hideA','hideW','hideD','ix','iy','zoom','rot','flip','bgOn','bg','autoFit','pad','popOn','feather','shadow','bri','con','sat','defr','bgC','bgAuto',...RING_KEYS];
/* the one place the ring's starting values live: st starts from it, and Looks, Reset and project loading use it too */
const RING_DEFAULT={formula:'ridge',color:'#d9a521',accent:'#2b2d33',width:.11,count:1,depth:.75,tex:'none',texAmt:.6,texDens:3,seed:1,eCol:'#5ec8ff',gradOn:false,g1:'#ff8a1f',g2:'#7a0c10',gAng:Math.PI/4,gMid:.5,colorKey:'Gold',lAng:2.356194,lInt:1,texRot:0,lineW:.1,eAmt:5,eLen:1};
/* how the first picture is framed (loadCanvas resets the view, so loadSample applies it again) */
const START_VIEW={zoom:1.3,iy:.05};
const st={maskVer:0,partial:0,src:null,full:null,sw:0,sh:0,sdata:null,mask:null,bx:null,by:null,embed:null,
  popCv:mk(),softCv:mk(),selCv:mk(),softDirty:true,popDirty:true,selDirty:true,selCount:0,painting:false,
  ix:0,...START_VIEW,rot:0,flip:1,bgOn:true,bg:'#2b2f3a',
  autoFit:true,pad:.08,padCur:.08,padT:.08,fitDirty:true,lockPad:false,snapPad:true,
  ...RING_DEFAULT,vz:1,vx:0,vy:0,
  hideOn:false,hideA:90,hideW:120,hideD:0,popOn:true,feather:.5,shadow:0,showSel:true,showFrame:true,iso:false,prev:false,kc:null,embedOn:true,
  bri:0,con:0,sat:0,defr:0,bgC:'#808080',bgAuto:true,eReach:4,eTol:14,eSoft:70,eShift:0,speck:30,gap:0,autoSens:50,autoShrink:0,bsoft:0,strand:false,maskView:false,
  tool:'select',mode:'add',alt:false,space:false,tol:30,contig:true,brush:10,exportSize:512,exportWhat:'token',exportFmt:'webp',pal:[],hover:null};

/* ---------- busy pill, toast, zoom hud ---------- */
let busyN=0;
function busy(d,msg){busyN=Math.max(0,busyN+d);if(msg)$('#busyT').textContent=msg;$('#busy').classList.toggle('on',busyN>0);}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),2800);}
let hudT=0;function hud(t,ms=900){const h=$('#hud');h.textContent=t;h.classList.add('on');clearTimeout(hudT);hudT=setTimeout(()=>h.classList.remove('on'),ms);}

/* ---------- geometry ---------- */
const effPad=()=>st.autoFit?st.padCur:st.pad;
function geom(S,pad){const R=S*(.5-pad),c=S/2;const sc=2*R/Math.min(st.sw,st.sh)*st.zoom;return{S,R,c,sc,tx:c+st.ix*R,ty:c+st.iy*R};}
function toImg(g,x,y){const dx=x-g.tx,dy=y-g.ty,co=Math.cos(st.rot),si=Math.sin(st.rot);
  return{u:(dx*co+dy*si)/(g.sc*st.flip)+st.sw/2,v:(-dx*si+dy*co)/g.sc+st.sh/2};}
function applyT(ctx,g){ctx.translate(g.tx,g.ty);ctx.rotate(st.rot);ctx.scale(g.sc*st.flip,g.sc);ctx.translate(-st.sw/2,-st.sh/2);}

/* Pop-out extent in ring radii (centre = ring centre): {x0,x1,y0,y1} incl. half a source pixel, or null */
function popBounds(){if(!(st.popOn&&st.selCount&&st.bx&&st.bx.length))return null;
  const k=2/Math.min(st.sw,st.sh)*st.zoom,co=Math.cos(st.rot),si=Math.sin(st.rot),f=st.flip,bx=st.bx,by=st.by,hx=.5*k*(Math.abs(co)+Math.abs(si));
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let j=0;j<bx.length;j++){const x=bx[j]*k*f,y=by[j]*k,X=x*co-y*si+st.ix,Y=x*si+y*co+st.iy;if(st.hideOn&&hideAlpha(X,Y)<.5)continue;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y;}
  return{x0:x0-hx,x1:x1+hx,y0:y0-hx,y1:y1+hx};}
/* Auto-fit: the ring stays centred and the frame is exactly as large as ring or pop-out needs, so one of them always touches it */
function recomputeFit(){let d=1;const b=popBounds();
  if(b)d=Math.max(d,-b.x0,b.x1,-b.y0,b.y1);
  st.padT=clamp(.5-.5/d,0,.45);st.fitDirty=false;}
/* how far the pop-out sticks out of a frame with this margin, per side, in ring radii (>0 = outside) */
function overflow(pad){const b=popBounds();if(!b)return null;const L=1/(1-2*pad);return{l:-b.x0-L,r:b.x1-L,t:-b.y0-L,b:b.y1-L,L};}
function exportPad(){if(!st.autoFit)return st.pad;if(st.fitDirty)recomputeFit();return st.padT;}

/* ===== 05-mask.js ===== */
/* ---------- mask machinery (masks are immutable between edits so history can hold references) ---------- */
function blurMask(m,w,h,r0){if(r0<=0)return m;const r=Math.max(1,Math.round(r0));let a=Float32Array.from(m),b=new Float32Array(m.length);const win=2*r+1;
  for(let pass=0;pass<2;pass++){
    for(let y=0;y<h;y++){const o=y*w;let s=0;for(let x=-r;x<=r;x++)s+=a[o+clamp(x,0,w-1)];
      for(let x=0;x<w;x++){b[o+x]=s/win;s+=a[o+Math.min(w-1,x+r+1)]-a[o+Math.max(0,x-r)];}}
    for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=b[clamp(y,0,h-1)*w+x];
      for(let y=0;y<h;y++){a[y*w+x]=s/win;s+=b[Math.min(h-1,y+r+1)*w+x]-b[Math.max(0,y-r)*w+x];}}
  }
  if(r0<1)for(let i=0;i<a.length;i++)a[i]=m[i]+(a[i]-m[i])*r0;
  return a;}
function maskChanged(){const m=st.mask,d=st.sdata,w=st.sw,h=st.sh,xs=[],ys=[];let n=0,part=0;
  const eff=i=>m[i]>=16&&d[i*4+3]>8;   /* the mask holds opacity 0-255; edge and fit maths use pixels that are visibly in */
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!m[i])continue;n++;if(m[i]<255)part++;if(m[i]<16||d[i*4+3]<=8)continue;
    if(x===0||y===0||x===w-1||y===h-1||!eff(i-1)||!eff(i+1)||!eff(i-w)||!eff(i+w)){xs.push(x+.5-w/2);ys.push(y+.5-h/2);}}
  st.selCount=n;st.partial=part;st.maskVer++;
  st.bx=Float32Array.from(xs);st.by=Float32Array.from(ys);
  st.softDirty=st.popDirty=st.selDirty=st.fitDirty=true;selStat();}
function selStat(){const p=st.selCount/(st.sw*st.sh)*100;
  $('#selStat').textContent=st.selCount?'Selected: '+(p<1?'under 1':Math.round(p))+'% of the picture':'Nothing selected yet';}
function sizeTo(target,w,h){if(target.width!==w||target.height!==h){target.width=w;target.height=h;}return target.getContext('2d');}
/* feather inward only. Hard-edged areas fade at their outline over at most r px, but never more than about 60% of the local
   half-thickness, so thin parts (an ear, a strand) stay solid in the middle and only their outermost pixel or two fade.
   Already soft (hair) pixels and their neighbours are left alone. Image borders are not edges. */
function maxFilt(src,w,h,r){const out=new Float32Array(src.length),tmp=new Float32Array(src.length),q=new Int32Array(Math.max(w,h)+1);
  const pass=(get,set,n)=>{let hd=0,tl=0;for(let i=0;i<n+r;i++){if(i<n){const v=get(i);while(tl>hd&&get(q[tl-1])<=v)tl--;q[tl++]=i;}
    const o=i-r;if(o>=0){while(q[hd]<o-r)hd++;set(o,get(q[hd]));}}};
  for(let y=0;y<h;y++){const o=y*w;pass(i=>src[o+i],(i,v)=>{tmp[o+i]=v;},w);}
  for(let x=0;x<w;x++)pass(i=>tmp[i*w+x],(i,v)=>{out[i*w+x]=v;},h);
  return out;}
function featherMask(m,w,h,r){const N=w*h,out=new Uint8Array(N),soft=new Uint8Array(N),D=new Float32Array(N);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,v=m[i];let s=v>2&&v<253;
    if(!s){for(let dy=-1;dy<=1&&!s;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=w)continue;const q=m[yy*w+xx];if(q>2&&q<253){s=true;break;}}}}
    soft[i]=s?1:0;D[i]=v<253?0:1e9;}
  const A=1,B=1.4142;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let d=D[i];if(!d)continue;
    if(x>0)d=Math.min(d,D[i-1]+A);if(y>0){d=Math.min(d,D[i-w]+A);if(x>0)d=Math.min(d,D[i-w-1]+B);if(x<w-1)d=Math.min(d,D[i-w+1]+B);}D[i]=d;}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let d=D[i];if(!d)continue;
    if(x<w-1)d=Math.min(d,D[i+1]+A);if(y<h-1){d=Math.min(d,D[i+w]+A);if(x<w-1)d=Math.min(d,D[i+w+1]+B);if(x>0)d=Math.min(d,D[i+w-1]+B);}D[i]=d;}
  const M=maxFilt(D,w,h,Math.ceil(r*1.5)+1);
  for(let i=0;i<N;i++){const v=m[i];if(soft[i]||D[i]>=r+1){out[i]=v;continue;}
    const wd=Math.min(r,Math.max(1,.6*(M[i]-.5))),a=Math.max(0,Math.min(1,.4+.6*(D[i]-1)/wd));out[i]=Math.round(v*a);}
  return out;}
function refreshSoft(){const hk=hideKey();if(hk!==st.hKey){st.hKey=hk;st.softDirty=true;}if(!st.softDirty)return;const{sw,sh}=st,ctx=sizeTo(st.softCv,sw,sh);
  const fk=st.maskVer+','+st.feather+','+sw;if(st.fmKey!==fk||!st.fm){st.fm=st.feather>0?featherMask(st.mask,sw,sh,st.feather):st.mask;st.fmKey=fk;}
  const m=applyHide(st.fm),id=ctx.createImageData(sw,sh),d=id.data;
  for(let i=0,n=sw*sh;i<n;i++){const j=i*4;d[j]=d[j+1]=d[j+2]=255;d[j+3]=m[i];}
  ctx.putImageData(id,0,0);st.softDirty=false;st.popDirty=true;}
function refreshPop(){refreshSoft();if(!st.popDirty)return;const x=sizeTo(st.popCv,st.sw,st.sh);
  x.clearRect(0,0,st.sw,st.sh);x.globalCompositeOperation='source-over';x.drawImage(popSrc(false),0,0);
  x.globalCompositeOperation='destination-in';x.drawImage(st.softCv,0,0);x.globalCompositeOperation='source-over';st.popDirty=false;}
function refreshSel(){if(!st.selDirty)return;const{sw,sh}=st,ctx=sizeTo(st.selCv,sw,sh),id=ctx.createImageData(sw,sh),d=id.data,m=st.mask;
  for(let i=0,n=sw*sh;i<n;i++)if(m[i]){const j=i*4;d[j]=d[j+1]=d[j+2]=255;d[j+3]=m[i];}
  ctx.putImageData(id,0,0);st.selDirty=false;}
function hiPop(){refreshSoft();if(st.full===st.src){refreshPop();return st.popCv;}
  const c=mk();c.width=st.full.width;c.height=st.full.height;const x=c.getContext('2d');x.drawImage(popSrc(true),0,0);
  x.globalCompositeOperation='destination-in';x.imageSmoothingQuality='high';x.drawImage(st.softCv,0,0,c.width,c.height);return c;}
/* Magic wand: the click is remembered (wand) so the Sensitivity slider can re-run it live from the same point */
/* slider 1-100 to colour difference: slow at the low end, where backgrounds and subjects actually differ (about 2 to 150 of 255) */
const wandTol=s=>2+150*(s/100)**2;
let wand=null,wandRaf=0;
function wandSel(u,v){
  const w=st.sw,h=st.sh,d=st.sdata,B=bounds(),x0=Math.floor(u),y0=Math.floor(v);if(x0<B.x0||y0<B.y0||x0>=B.x1||y0>=B.y1)return null;
  const i0=(y0*w+x0)*4,r0=d[i0],g0=d[i0+1],b0=d[i0+2],a0=d[i0+3],tol=wandTol(st.tol);
  const match=i=>{const j=i*4;return Math.abs(d[j]-r0)<=tol&&Math.abs(d[j+1]-g0)<=tol&&Math.abs(d[j+2]-b0)<=tol&&Math.abs(d[j+3]-a0)<=tol;};
  const sel=new Uint8Array(w*h);
  if(st.contig){const stack=new Int32Array(w*h);let sp=0;const s0=y0*w+x0;stack[sp++]=s0;sel[s0]=1;
    while(sp){const i=stack[--sp],x=i%w,y=(i/w)|0;
      if(x>B.x0&&!sel[i-1]&&match(i-1)){sel[i-1]=1;stack[sp++]=i-1;}
      if(x<B.x1-1&&!sel[i+1]&&match(i+1)){sel[i+1]=1;stack[sp++]=i+1;}
      if(y>B.y0&&!sel[i-w]&&match(i-w)){sel[i-w]=1;stack[sp++]=i-w;}
      if(y<B.y1-1&&!sel[i+w]&&match(i+w)){sel[i+w]=1;stack[sp++]=i+w;}}
  }else for(let y=B.y0;y<B.y1;y++)for(let x=B.x0;x<B.x1;x++){const i=y*w+x;if(match(i))sel[i]=1;}
  return sel;}
function wandRun(){if(!wand)return;const sel=wandSel(wand.u,wand.v);if(!sel)return;const m=wand.base.slice(),add=wand.mode==='add';let ch=0;
  for(let i=0;i<m.length;i++)if(sel[i]&&(add?m[i]<255:m[i]>0)){m[i]=add?255:0;ch++;}
  st.mask=m;maskChanged();const selPct=ch/(st.sw*st.sh)*100,f=selPct<.1?'under 0.1':selPct<10?selPct.toFixed(1):Math.round(selPct);
  hud(ch?(add?'Added ':'Removed ')+f+'% of the picture · sensitivity '+st.tol:'Nothing new here. Raise the sensitivity or click elsewhere.',4000);draw();}
function wandRetune(){if(!wand||wandRaf)return;wandRaf=requestAnimationFrame(()=>{wandRaf=0;wandRun();});}
function wandCommit(){if(wand&&HIST.i===wand.hi){HIST.a[HIST.i]=snap();updHist();}else commit();}
function wandDone(){if(!wand)return;cancelAnimationFrame(wandRaf);wandRaf=0;wandRun();wandCommit();}
function wandStart(u,v,mode){const B=bounds();if(u<B.x0||v<B.y0||u>=B.x1||v>=B.y1)return;wand={u,v,mode,base:st.mask,hi:-1};wandRun();commit(true);wand.hi=HIST.i;}
function morph(grow,n){const w=st.sw,h=st.sh;let m=st.mask;for(let it=0;it<(n||1);it++){const o=new Uint8Array(m.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;
    const l=x>0?m[i-1]:grow?0:255,r=x<w-1?m[i+1]:grow?0:255,u=y>0?m[i-w]:grow?0:255,dn=y<h-1?m[i+w]:grow?0:255;
    o[i]=grow?Math.max(m[i],l,r,u,dn):Math.min(m[i],l,r,u,dn);}
  m=o;}st.mask=m;maskChanged();}
function paintDisc(u,v,r,val){const w=st.sw,m=st.mask,r2=r*r,B=bounds();
  for(let y=Math.max(B.y0,Math.floor(v-r));y<=Math.min(B.y1-1,Math.ceil(v+r));y++)for(let x=Math.max(B.x0,Math.floor(u-r));x<=Math.min(B.x1-1,Math.ceil(u+r));x++){
    const dx=x-u,dy=y-v;if(dx*dx+dy*dy<=r2)m[y*w+x]=val;}}

/* ---------- one-click subject detection ---------- */
/* turns a background map (1 = background) at w x h into a subject mask at working resolution: keeps the big pieces, drops tiny ones */
function subjectFromBg(bg,w,h,keepFrac,minAbs){const W=st.sw,H=st.sh,N=w*h,stack=new Int32Array(N);
  const lab=new Int32Array(N),sizes=[0];let nl=0;
  for(let s=0;s<N;s++){if(bg[s]||lab[s])continue;nl++;let sp=0,cnt=0;stack[sp++]=s;lab[s]=nl;
    while(sp){const i=stack[--sp],x=i%w,y=(i/w)|0;cnt++;
      if(x>0&&!bg[i-1]&&!lab[i-1]){lab[i-1]=nl;stack[sp++]=i-1;}if(x<w-1&&!bg[i+1]&&!lab[i+1]){lab[i+1]=nl;stack[sp++]=i+1;}
      if(y>0&&!bg[i-w]&&!lab[i-w]){lab[i-w]=nl;stack[sp++]=i-w;}if(y<h-1&&!bg[i+w]&&!lab[i+w]){lab[i+w]=nl;stack[sp++]=i+w;}}
    sizes[nl]=cnt;}
  if(!nl)return null;const maxS=Math.max(...sizes),keep=sizes.map(s=>s>=Math.max(maxS*keepFrac,minAbs));let tot=0;
  const sc=mk();sc.width=w;sc.height=h;const sx=sc.getContext('2d'),id=sx.createImageData(w,h);
  for(let i=0;i<N;i++){if(lab[i]&&keep[lab[i]]){tot++;id.data[i*4+3]=255;}}
  if(tot<N*.01||tot>N*.93)return null;
  sx.putImageData(id,0,0);
  const bc=mk();bc.width=W;bc.height=H;const bx=bc.getContext('2d',{willReadFrequently:true});bx.imageSmoothingEnabled=true;bx.imageSmoothingQuality='high';bx.drawImage(sc,0,0,W,H);
  const big=bx.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);for(let i=0;i<m.length;i++)m[i]=big[i*4+3]>127?255:0;return m;}
/* Plain backgrounds (paper, studio backdrops): difference matte.
   Every pixel gets an opacity from how far its colour is from the (locally estimated) background, so strands, glows and gaps
   between curls resolve per pixel. Enclosed whites inside thick shapes (eyes) are kept, specks of paper dirt are dropped.
   Returns an opacity mask (0-255) and the background colour, or null when the background is not plain. */
/* Written as a generator so the work can be paused between its phases (each `yield;` is a safe pause point): autoUniform() runs it straight through,
   autoUniformAsync() lets the browser paint and handle clicks between phases. */
function* autoUniformSteps(){
  const W=st.sw,H=st.sh,k=Math.min(1,1200/Math.max(W,H)),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k)),N=w*h;
  const sc=mk();sc.width=w;sc.height=h;const sx=sc.getContext('2d',{willReadFrequently:true});sx.imageSmoothingQuality='high';sx.drawImage(st.src,0,0,w,h);
  const d=sx.getImageData(0,0,w,h).data;let tr=0;for(let i=0;i<N;i++)if(d[i*4+3]<16)tr++;if(tr>N*.03)return null;
  const bp=[];for(let t=0;t<3;t++){for(let x=0;x<w;x++){bp.push(t*w+x,(h-1-t)*w+x);}for(let y=3;y<h-3;y++){bp.push(y*w+t,y*w+w-1-t);}}
  const med=c=>{const a=bp.map(i=>d[i*4+c]).sort((p,q)=>p-q);return a[a.length>>1];},g=[med(0),med(1),med(2)];
  const mx=i=>Math.max(Math.abs(d[i*4]-g[0]),Math.abs(d[i*4+1]-g[1]),Math.abs(d[i*4+2]-g[2]));
  let near=0;for(const i of bp)if(mx(i)<=28)near++;if(near<bp.length*.6)return null;
  /* local background colour: normalised blur of the background-like pixels on a coarse grid (handles vignettes and gradients) */
  const CELL=8,cw=Math.ceil(w/CELL),ch=Math.ceil(h/CELL),fld=new Float32Array(cw*ch*3),R=7;
  for(let c=0;c<cw*ch;c++){fld[c*3]=g[0];fld[c*3+1]=g[1];fld[c*3+2]=g[2];}
  /* two passes: first pixels near the median, then pixels near the first estimate (so veils and glows do not pollute the background) */
  for(let pass=0;pass<2;pass++){const sum=new Float32Array(cw*ch*3),cnt=new Float32Array(cw*ch),lim=pass?7:14;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=(((y/CELL)|0)*cw+((x/CELL)|0))*3;
      if(Math.max(Math.abs(d[i*4]-fld[o]),Math.abs(d[i*4+1]-fld[o+1]),Math.abs(d[i*4+2]-fld[o+2]))>lim)continue;
      const c=o/3;sum[o]+=d[i*4];sum[o+1]+=d[i*4+1];sum[o+2]+=d[i*4+2];cnt[c]++;}
    const nf=new Float32Array(cw*ch*3);
    for(let cy=0;cy<ch;cy++)for(let cx=0;cx<cw;cx++){let a=0,b=0,c2=0,n=0;
      for(let yy=Math.max(0,cy-R);yy<=Math.min(ch-1,cy+R);yy++)for(let xx=Math.max(0,cx-R);xx<=Math.min(cw-1,cx+R);xx++){const q=yy*cw+xx;a+=sum[q*3];b+=sum[q*3+1];c2+=sum[q*3+2];n+=cnt[q];}
      const o=(cy*cw+cx)*3;if(n>20){nf[o]=a/n;nf[o+1]=b/n;nf[o+2]=c2/n;}else{nf[o]=fld[o];nf[o+1]=fld[o+1];nf[o+2]=fld[o+2];}}
    fld.set(nf);yield;}
  const dt=(on)=>{const D=new Float32Array(N);for(let i=0;i<N;i++)D[i]=on[i]?0:1e9;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=D[i];if(!v)continue;if(x>0)v=Math.min(v,D[i-1]+1);if(y>0){v=Math.min(v,D[i-w]+1);if(x>0)v=Math.min(v,D[i-w-1]+1.414);if(x<w-1)v=Math.min(v,D[i-w+1]+1.414);}D[i]=v;}
      for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=D[i];if(!v)continue;if(x<w-1)v=Math.min(v,D[i+1]+1);if(y<h-1){v=Math.min(v,D[i+w]+1);if(x<w-1)v=Math.min(v,D[i+w+1]+1.414);if(x>0)v=Math.min(v,D[i+w-1]+1.414);}D[i]=v;}
      return D;};
  /* the user's Auto sensitivity (0-100, 50 is the default): low demands a clear difference from the background, high keeps even faint ones */
  const darkBg=.299*g[0]+.587*g[1]+.114*g[2]<90,f=Math.pow(2,(50-Math.min(100,st.autoSens+(darkBg?25:0)))/25),TOL=9*f,D0=TOL+39*f,al=new Float32Array(N);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=(((y/CELL)|0)*cw+((x/CELL)|0))*3,B0=fld[o],B1=fld[o+1],B2=fld[o+2],C0=d[i*4],C1=d[i*4+1],C2=d[i*4+2];
    const dd=Math.sqrt(((C0-B0)**2+(C1-B1)**2+(C2-B2)**2)/3),key=Math.min(1,Math.max(0,(dd-TOL)/(D0-TOL)));
    /* smallest opacity for which the unmixed foreground is still a valid colour */
    const lo=(c,b)=>c>=b?(c-b)/(255.01-b):(b-c)/(b+.01),amin=Math.max(lo(C0,B0),lo(C1,B1),lo(C2,B2));
    al[i]=dd<TOL?0:Math.max(key,amin*.9);}
  yield;
  /* wide, faint areas (veils, glows) carry paper grain as flicker: smooth them, but never thin strands */
  {const low=new Uint8Array(N),t1=new Uint8Array(N),t2=new Uint8Array(N),SR=2;
   for(let i=0;i<N;i++)low[i]=al[i]>.04&&al[i]<.7?1:0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=1;for(let q=Math.max(0,x-SR);q<=Math.min(w-1,x+SR)&&v;q++)v=low[y*w+q];t1[y*w+x]=v;}
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=1;for(let q=Math.max(0,y-SR);q<=Math.min(h-1,y+SR)&&v;q++)v=t1[q*w+x];t2[y*w+x]=v;}
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let q=Math.max(0,x-SR);q<=Math.min(w-1,x+SR)&&!v;q++)v=t2[y*w+q];t1[y*w+x]=v;}
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let q=Math.max(0,y-SR);q<=Math.min(h-1,y+SR)&&!v;q++)v=t1[q*w+x];t2[y*w+x]=v;}
   const sm=new Float32Array(al);
   for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;if(!t2[i])continue;let s2=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)s2+=al[i+dy*w+dx];sm[i]=s2/25;}
   al.set(sm);}
  yield;
  /* drop isolated specks (paper dirt) */
  const lab=new Uint8Array(N),stack=new Int32Array(N),minS=Math.max(14,Math.round(N*.00003));
  for(let s0=0;s0<N;s0++){if(lab[s0]||al[s0]<.1)continue;let sp=0;const list=[];stack[sp++]=s0;lab[s0]=1;
    while(sp){const i=stack[--sp],x=i%w,y=(i/w)|0;list.push(i);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const q=yy*w+xx;if(!lab[q]&&al[q]>=.1){lab[q]=1;stack[sp++]=q;}}}
    if(list.length<minS)for(const i of list)al[i]=0;}
  yield;
  /* isolated weak patches (paper stains, wood highlights) never touch solid subject: drop them */
  {const ll=new Uint8Array(N),stk=new Int32Array(N);let comps=[];
   for(let s0=0;s0<N;s0++){if(ll[s0]||al[s0]<.1)continue;let sp=0,solid=0;const list=[];stk[sp++]=s0;ll[s0]=1;
     while(sp){const i=stk[--sp],x=i%w,y=(i/w)|0;list.push(i);if(al[i]>=.6)solid++;
       for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const q=yy*w+xx;if(!ll[q]&&al[q]>=.1){ll[q]=1;stk[sp++]=q;}}}
     comps.push({list,solid});}
   let big=0;for(const c of comps)if(c.solid>big)big=c.solid;
   for(const c of comps)if(c.solid<Math.max(12,big*.02))for(const i of c.list)al[i]=0;}
  yield;
  /* dark backdrops: parts of the subject (shadows, black hair) are as dark as the background, so colour alone cannot tell them apart.
     Use the shape instead: close the solid core into one silhouette and fill it. Strands outside it keep their per-pixel opacity. */
  if(darkBg){
    const RC=Math.max(6,Math.round(Math.max(w,h)*.045)),core=new Uint8Array(N),dil=new Uint8Array(N),inv=new Uint8Array(N);
    for(let i=0;i<N;i++)core[i]=al[i]>=.8?1:0;
    const d1=dt(core);for(let i=0;i<N;i++){dil[i]=d1[i]<=RC?1:0;inv[i]=dil[i]?0:1;}
    const d2=dt(inv),sil=new Uint8Array(N);for(let i=0;i<N;i++)sil[i]=dil[i]&&d2[i]>RC?1:0;
    /* fill holes: whatever the silhouette encloses */
    const out2=new Uint8Array(N),st3=new Int32Array(N);let sp3=0;
    const sd=i=>{if(!sil[i]&&!out2[i]){out2[i]=1;st3[sp3++]=i;}};
    for(let x=0;x<w;x++){sd(x);sd((h-1)*w+x);}for(let y=0;y<h;y++){sd(y*w);sd(y*w+w-1);}
    while(sp3){const i=st3[--sp3],x=i%w,y=(i/w)|0;if(x>0)sd(i-1);if(x<w-1)sd(i+1);if(y>0)sd(i-w);if(y<h-1)sd(i+w);}
    const ins=new Uint8Array(N);for(let i=0;i<N;i++){ins[i]=out2[i]?0:1;}
    const d3=dt(ins),RS=Math.round(RC*.6);
    for(let i=0;i<N;i++){if(ins[i])al[i]=1;else if(d3[i]>RS)al[i]=0;}}
  yield;
  /* solid interior: pale skin and silver highlights are close to the paper colour, but far from the open background they are subject.
     Opacity is only resolved near background that connects to the picture border. */
  {const open=new Uint8Array(N),st2=new Int32Array(N);let sp=0;
   const seed=i=>{if(!open[i]&&al[i]<.5){open[i]=1;st2[sp++]=i;}};
   for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x);}for(let y=0;y<h;y++){seed(y*w);seed(y*w+w-1);}
   while(sp){const i=st2[--sp],x=i%w,y=(i/w)|0;
     for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const q=yy*w+xx;if(!open[q]&&al[q]<.5){open[q]=1;st2[sp++]=q;}}}
   const dist=new Float32Array(N),INF=1e9;for(let i=0;i<N;i++)dist[i]=open[i]?0:INF;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=dist[i];
     if(x>0)v=Math.min(v,dist[i-1]+1);if(y>0){v=Math.min(v,dist[i-w]+1);if(x>0)v=Math.min(v,dist[i-w-1]+1.414);if(x<w-1)v=Math.min(v,dist[i-w+1]+1.414);}dist[i]=v;}
   for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=dist[i];
     if(x<w-1)v=Math.min(v,dist[i+1]+1);if(y<h-1){v=Math.min(v,dist[i+w]+1);if(x<w-1)v=Math.min(v,dist[i+w+1]+1.414);if(x>0)v=Math.min(v,dist[i+w-1]+1.414);}dist[i]=v;}
   /* a partial-opacity region that is bordered mostly by solid subject (not by open background) is subject: pale skin, silver highlights.
      Glows and veils border the open background and stay soft. */
   const big2=Math.round(N*.0008);lab.fill(0);
   for(let s0=0;s0<N;s0++){if(lab[s0]||open[s0]||al[s0]<.05||al[s0]>=.95)continue;let sp2=0,so=0,sd=0;const list=[];st2[sp2++]=s0;lab[s0]=1;
     while(sp2){const i=st2[--sp2],x=i%w,y=(i/w)|0;list.push(i);
       for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const q=yy*w+xx;
         if(open[q])so++;else if(al[q]>=.95)sd++;else if(!lab[q]&&al[q]>=.05){lab[q]=1;st2[sp2++]=q;}}}
     if((so===0||list.length>=big2)&&sd>=so*2.5)for(const i of list)al[i]=1;}}
  yield;
  /* enclosed light areas surrounded by thick shapes (eye whites, teeth) belong to the subject; gaps between thin strands do not */
  const fgb=new Uint8Array(N),er=new Uint8Array(N),thick=new Uint8Array(N),TR=3;
  for(let i=0;i<N;i++)fgb[i]=al[i]>=.6?1:0;
  const tmp=new Uint8Array(N);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=1;for(let q=Math.max(0,x-TR);q<=Math.min(w-1,x+TR)&&v;q++)v=fgb[y*w+q];tmp[y*w+x]=v;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=1;for(let q=Math.max(0,y-TR);q<=Math.min(h-1,y+TR)&&v;q++)v=tmp[q*w+x];er[y*w+x]=v;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let q=Math.max(0,x-TR);q<=Math.min(w-1,x+TR)&&!v;q++)v=er[y*w+q];tmp[y*w+x]=v;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let q=Math.max(0,y-TR);q<=Math.min(h-1,y+TR)&&!v;q++)v=tmp[q*w+x];thick[y*w+x]=v;}
  lab.fill(0);
  for(let s0=0;s0<N;s0++){if(lab[s0]||al[s0]>=.5)continue;let sp=0,edge=false,bnd=0,tk=0,x0=w,x1=0,y0=h,y1=0;const list=[];stack[sp++]=s0;lab[s0]=1;
    while(sp){const i=stack[--sp],x=i%w,y=(i/w)|0;list.push(i);if(x===0||y===0||x===w-1||y===h-1)edge=true;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      const nb=[x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1];
      for(const q of nb){if(q<0)continue;if(al[q]<.5){if(!lab[q]){lab[q]=1;stack[sp++]=q;}}else{bnd++;if(thick[q])tk++;}}}
    const bw=x1-x0+1,bh=y1-y0+1;
    /* eyes are compact blobs (even with an iris in the middle: the spans are filled across it); gaps between locks are thin crescents */
    if(!edge&&list.length>=24&&list.length<N*.0012&&bnd>0&&tk/bnd>=.85&&Math.min(bw,bh)>=5&&Math.max(bw,bh)<=4*Math.min(bw,bh)){
      const rmin=new Int32Array(bh).fill(1e9),rmax=new Int32Array(bh).fill(-1),cmin=new Int32Array(bw).fill(1e9),cmax=new Int32Array(bw).fill(-1);
      for(const i of list){const x=i%w-x0,y=((i/w)|0)-y0;if(x<rmin[y])rmin[y]=x;if(x>rmax[y])rmax[y]=x;if(y<cmin[x])cmin[x]=y;if(y>cmax[x])cmax[x]=y;}
      let fa=0;for(let y=0;y<bh;y++)for(let x=0;x<bw;x++)if(x>=rmin[y]&&x<=rmax[y]&&y>=cmin[x]&&y<=cmax[x])fa++;
      if(fa/(bw*bh)>=.5&&list.length/fa>=.4){for(let y=0;y<bh;y++)for(let x=0;x<bw;x++)if(x>=rmin[y]&&x<=rmax[y]&&y>=cmin[x]&&y<=cmax[x]&&al[(y+y0)*w+x+x0]<.5)al[(y+y0)*w+x+x0]=1;}}}
  yield;
  /* shrink or grow the edge by whole picture pixels, like shrinking a wand selection */
  if(st.autoShrink){const n=Math.abs(st.autoShrink)*k,sub=new Uint8Array(N);
    if(st.autoShrink>0){for(let i=0;i<N;i++)sub[i]=al[i]<.5?1:0;const dd=dt(sub);for(let i=0;i<N;i++)if(al[i]>0&&dd[i]<n)al[i]*=Math.max(0,(dd[i]-.5)/n);}
    else{for(let i=0;i<N;i++)sub[i]=al[i]>=.5?1:0;const dd=dt(sub);for(let i=0;i<N;i++)if(dd[i]>0&&dd[i]<=n)al[i]=Math.max(al[i],1-(dd[i]-.5)/n);}}
  yield;
  let tot=0;for(let i=0;i<N;i++)if(al[i]>=.5)tot++;if(tot<N*.01||tot>N*.93)return null;
  const big=mk();big.width=W;big.height=H;let mask=new Uint8Array(W*H);
  if(k<1){const sc2=mk();sc2.width=w;sc2.height=h;const x2=sc2.getContext('2d'),id=x2.createImageData(w,h);for(let i=0;i<N;i++)id.data[i*4+3]=Math.round(al[i]*255);x2.putImageData(id,0,0);
    const bx=big.getContext('2d',{willReadFrequently:true});bx.imageSmoothingEnabled=true;bx.imageSmoothingQuality='high';bx.drawImage(sc2,0,0,W,H);const bd=bx.getImageData(0,0,W,H).data;for(let i=0;i<mask.length;i++)mask[i]=bd[i*4+3]<10?0:bd[i*4+3];}
  else for(let i=0;i<N;i++){const v=Math.round(al[i]*255);mask[i]=v<10?0:v;}
  return{mask,bg:rgbToHex(g)};}
function autoUniform(){const g=autoUniformSteps();let r=g.next();while(!r.done)r=g.next();return r.value;}
async function autoUniformAsync(){const g=autoUniformSteps();let r=g.next();while(!r.done){await nap();r=g.next();}return r.value;}
function autoSubject(){
  const W=st.sw,H=st.sh,k=Math.min(1,360/Math.max(W,H)),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k)),N=w*h;
  const sc=mk();sc.width=w;sc.height=h;const sx=sc.getContext('2d',{willReadFrequently:true});sx.imageSmoothingQuality='high';sx.drawImage(st.src,0,0,w,h);
  const d=sx.getImageData(0,0,w,h).data,bg=new Uint8Array(N),stack=new Int32Array(N);let transparent=0;
  for(let i=0;i<N;i++)if(d[i*4+3]<16)transparent++;
  if(transparent>N*.03){for(let i=0;i<N;i++)bg[i]=d[i*4+3]<16?1:0;}
  else{
    const bp=[];for(let x=0;x<w;x++){bp.push(x,(h-1)*w+x);}for(let y=1;y<h-1;y++){bp.push(y*w,y*w+w-1);}
    const med=c=>{const a=bp.map(i=>d[i*4+c]).sort((p,q)=>p-q);return a[a.length>>1];},mr=med(0),mg=med(1),mb=med(2);
    const anchor=new Int32Array(N);let sp=0;
    const seed=strict=>{for(const i of bp){if(bg[i])continue;if(!strict||Math.hypot(d[i*4]-mr,d[i*4+1]-mg,d[i*4+2]-mb)<110){bg[i]=1;anchor[i]=i;stack[sp++]=i;}}};
    seed(true);if(!sp)seed(false);
    const T=14,A=130;
    while(sp){const i=stack[--sp],x=i%w,y=(i/w)|0,p=i*4,r=d[p],g=d[p+1],b=d[p+2],an=anchor[i]*4;
      const tryN=j=>{if(bg[j])return;const q=j*4;if(d[q+3]<16)return;
        if(Math.max(Math.abs(d[q]-r),Math.abs(d[q+1]-g),Math.abs(d[q+2]-b))<=T&&Math.max(Math.abs(d[q]-d[an]),Math.abs(d[q+1]-d[an+1]),Math.abs(d[q+2]-d[an+2]))<=A){bg[j]=1;anchor[j]=anchor[i];stack[sp++]=j;}};
      if(x>0)tryN(i-1);if(x<w-1)tryN(i+1);if(y>0)tryN(i-w);if(y<h-1)tryN(i+w);}
  }
  return subjectFromBg(bg,w,h,.12,0);}
/* Auto sensitivity and Shrink/grow sliders: run Auto again with the new values (this replaces the current selection) */
let autoHi=-1;
let autoTok=0,autoFlight=0;   /* autoTok: only the newest run may apply its result; autoFlight: runs still in progress */
function autoLive(){if(!st.src)return;autoTok++;let soft=null;try{soft=autoUniform();}catch(e){}autoApply(soft);}
/* same result, but paused between phases so the page stays responsive while you drag a slider */
async function autoLiveAsync(){if(!st.src)return;const t=++autoTok,src=st.src;autoFlight++;let soft=null;try{soft=await autoUniformAsync();}catch(e){}finally{autoFlight--;}
  if(t!==autoTok||st.src!==src)return;autoApply(soft);}
function autoApply(soft){
  if(!soft){toast('These sliders work when the picture has a fairly plain background.');return;}
  const m=soft.mask;if(!autoFixOn())for(let i=0;i<m.length;i++)m[i]=m[i]>=128?255:0;
  st.mask=m;if(autoFixOn()){st.bgC=soft.bg;st.bgAuto=true;st.defr=1;}eSess=null;maskChanged();st.popDirty=true;syncUI();draw();}
/* always the full-quality result, so what you see is what you get: it runs shortly after you stop moving the slider, with a progress indicator */
let autoTimer=0;
function autoRetune(){clearTimeout(autoTimer);autoTimer=setTimeout(()=>{autoTimer=0;busy(1,'Updating…');setTimeout(async()=>{try{await autoLiveAsync();}finally{busy(-1);}},20);},260);}
function autoCommit(){const pending=autoTimer||autoFlight;if(autoTimer){clearTimeout(autoTimer);autoTimer=0;}if(pending){busy(1,'Updating…');try{autoLive();}finally{busy(-1);}}
  if(HIST.i===autoHi){HIST.a[HIST.i]=snap();updHist();}else{commit();autoHi=HIST.i;}}


/* ===== 05a-bounds.js ===== */
/* the whole picture is always the working area */
const bounds=()=>({x0:0,y0:0,x1:st.sw,y1:st.sh});

/* ===== 05b-edges.js ===== */
/* ---------- edge tools: soft matte, clean-up, edge shift, hair-aware brush ----------
   The mask holds opacity (0-255). "Matte" turns pixels near the selection edge into partial opacity based on how far
   their colour is from the background, so hair and fur keep their fine, see-through strands. */
const hexToRgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const rgbToHex=c=>'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const cdist=(d,i,c)=>{const j=i*4,a=d[j]-c[0],b=d[j+1]-c[1],e=d[j+2]-c[2];return Math.sqrt((a*a+b*b+e*e)/3);};
const edgeReachDefault=()=>clamp(Math.round(Math.min(st.sw,st.sh)/200),3,14);
/* distance (in pixels, chamfer) from every pixel of window B to the nearest pixel where src is 1 */
function chamfer(src,W,Hh,idx){const INF=1e9,d=new Float32Array(W*Hh);
  for(let i=0;i<d.length;i++){d[i]=src[i]?0:INF;if(idx)idx[i]=src[i]?i:-1;}
  const upd=(i,j,c)=>{if(d[j]+c<d[i]){d[i]=d[j]+c;if(idx)idx[i]=idx[j];}};
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const i=y*W+x;
    if(x>0)upd(i,i-1,1);
    if(y>0){upd(i,i-W,1);if(x>0)upd(i,i-W-1,1.414);if(x<W-1)upd(i,i-W+1,1.414);}}
  for(let y=Hh-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;
    if(x<W-1)upd(i,i+1,1);
    if(y<Hh-1){upd(i,i+W,1);if(x<W-1)upd(i,i+W+1,1.414);if(x>0)upd(i,i+W-1,1.414);}}
  return d;}
function solidMap(base,B){const w=st.sw,W=B.x1-B.x0,Hh=B.y1-B.y0,d=st.sdata,sol=new Uint8Array(W*Hh),non=new Uint8Array(W*Hh),stack=new Int32Array(W*Hh);let sp=0;
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const g=(y+B.y0)*w+x+B.x0;sol[y*W+x]=base[g]>=128&&d[g*4+3]>8?1:0;}
  /* the flood may hop over hair-thin strands (up to 2 px each side), so pockets between curls count as background */
  const dil=new Uint8Array(W*Hh),tmp=new Uint8Array(W*Hh),R=2;
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){let v=0;for(let q=Math.max(0,x-R);q<=Math.min(W-1,x+R)&&!v;q++)v=sol[y*W+q]?0:1;tmp[y*W+x]=v;}
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){let v=0;for(let q=Math.max(0,y-R);q<=Math.min(Hh-1,y+R)&&!v;q++)v=tmp[q*W+x];dil[y*W+x]=v;}
  const hop=i=>{if(dil[i]&&!seen[i]){seen[i]=1;stack[sp++]=i;}},seen=new Uint8Array(W*Hh);
  for(let x=0;x<W;x++){hop(x);hop((Hh-1)*W+x);}for(let y=0;y<Hh;y++){hop(y*W);hop(y*W+W-1);}
  while(sp){const i=stack[--sp],x=i%W,y=(i/W)|0;
    if(x>0)hop(i-1);if(x<W-1)hop(i+1);if(y>0)hop(i-W);if(y<Hh-1)hop(i+W);}
  for(let i=0;i<W*Hh;i++)non[i]=seen[i]&&!sol[i]?1:0;
  return{sol,non,W,Hh};}
const median=a=>{a.sort((p,q)=>p-q);return a[a.length>>1];};
/* the colour behind the subject: sampled just outside the selection edge, falling back to the picture border */
function estimateBg(base,B,reach){const w=st.sw,d=st.sdata,sm=solidMap(base,B),{sol,W,Hh}=sm,dOut=chamfer(sol,W,Hh),R=[],G=[],Bl=[];
  const lo=reach+1,hi=reach+1+Math.max(6,reach),{non}=sm;let cnt=0;
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const i=y*W+x;if(non[i]&&dOut[i]>=lo&&dOut[i]<=hi)cnt++;}
  const step=Math.max(1,Math.floor(cnt/4000));let k=0;
  const take=g=>{R.push(d[g*4]);G.push(d[g*4+1]);Bl.push(d[g*4+2]);};
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const i=y*W+x;if(non[i]&&dOut[i]>=lo&&dOut[i]<=hi&&d[((y+B.y0)*w+x+B.x0)*4+3]>200&&(k++%step===0))take((y+B.y0)*w+x+B.x0);}
  if(R.length<40){R.length=G.length=Bl.length=0;const sh=st.sh;
    for(let x=0;x<w;x+=2){take(x);take((sh-1)*w+x);}for(let y=0;y<sh;y+=2){take(y*w);take(y*w+w-1);}}
  const c=[median(R.slice()),median(G.slice()),median(Bl.slice())];
  let dev=0;for(let i=0;i<R.length;i++)dev+=Math.sqrt(((R[i]-c[0])**2+(G[i]-c[1])**2+(Bl[i]-c[2])**2)/3);
  return{c,busy:dev/R.length>38};}
const effBg=(base,B,reach)=>{if(!st.bgAuto&&/^#[0-9a-f]{6}$/i.test(st.bgC))return{c:hexToRgb(st.bgC),busy:false};return estimateBg(base,B,reach);};
/* soft matte: pixels within `reach` of the edge get opacity from their colour distance to the background.
   The background is read locally (nearest open background beyond the band), so gradients and vignettes work. */
function matte(base,B,bg,reach,tol,soft,local){const w=st.sw,d=st.sdata,{sol,non,W,Hh}=solidMap(base,B),dOut=chamfer(sol,W,Hh),dIn=chamfer(non,W,Hh);
  let far=null,near=null;
  if(local){far=new Uint8Array(W*Hh);let n=0;for(let i=0;i<W*Hh;i++)if(non[i]&&dOut[i]>reach+1){far[i]=1;n++;}
    if(n>50){near=new Int32Array(W*Hh);chamfer(far,W,Hh,near);}}
  const col=[0,0,0],bgAt=(i,g)=>{if(!near||near[i]<0)return bg;const s=near[i],sx=s%W+B.x0,sy=((s/W)|0)+B.y0;let r=0,gg=0,b=0,c=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=sx+dx,y=sy+dy;if(x<0||y<0||x>=w||y>=st.sh)continue;const j=(y*w+x)*4;r+=d[j];gg+=d[j+1];b+=d[j+2];c++;}
    col[0]=r/c;col[1]=gg/c;col[2]=b/c;return col;};
  const samples=[];
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const i=y*W+x;if(sol[i]&&dIn[i]<=reach+1&&(i%3===0)){const g=(y+B.y0)*w+x+B.x0;samples.push(cdist(d,g,bgAt(i,g)));}}
  if(samples.length<10)return null;
  const D=median(samples);if(D<12)return null;
  const t=Math.min(tol,Math.max(3,D*.3)),hi=t+(Math.max(D*.9,t+10)-t)*(.15+.85*soft),out=base.slice();
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const i=y*W+x,g=(y+B.y0)*w+x+B.x0;
    if(d[g*4+3]<=8)continue;
    if(!((sol[i]&&dIn[i]<=reach)||(non[i]&&dOut[i]<=reach)))continue;
    let a=clamp((cdist(d,g,bgAt(i,g))-t)/(hi-t),0,1);if(a<.08)a=0;out[g]=Math.round(a*255);}
  return out;}
/* remove isolated specks and fill small holes (areas in pixels) */
function cleanMask(base,B,minArea,holes){const w=st.sw,out=base.slice(),W=B.x1-B.x0,Hh=B.y1-B.y0,lab=new Uint8Array(W*Hh),stack=new Int32Array(W*Hh);let specks=0,filled=0;
  const flood=(start,test,collect)=>{let sp=0,n=0,edge=false;const list=[];stack[sp++]=start;lab[start]=1;
    while(sp){const i=stack[--sp],x=i%W,y=(i/W)|0;n++;if(collect)list.push(i);
      if(x===0||y===0||x===W-1||y===Hh-1)edge=true;
      if(x>0&&!lab[i-1]&&test(i-1)){lab[i-1]=1;stack[sp++]=i-1;}if(x<W-1&&!lab[i+1]&&test(i+1)){lab[i+1]=1;stack[sp++]=i+1;}
      if(y>0&&!lab[i-W]&&test(i-W)){lab[i-W]=1;stack[sp++]=i-W;}if(y<Hh-1&&!lab[i+W]&&test(i+W)){lab[i+W]=1;stack[sp++]=i+W;}}
    return{n,edge,list};};
  const G=i=>((((i/W)|0)+B.y0)*w+(i%W)+B.x0);
  const on=i=>base[G(i)]>0;
  for(let i=0;i<W*Hh;i++){if(lab[i]||!on(i))continue;const r=flood(i,on,true);if(r.n<minArea){specks++;for(const j of r.list)out[G(j)]=0;}}
  if(holes){lab.fill(0);const isOff=i=>base[G(i)]<128;
    for(let i=0;i<W*Hh;i++){if(lab[i]||!isOff(i))continue;const r=flood(i,isOff,true);if(!r.edge&&r.n<minArea){filled++;for(const j of r.list)out[G(j)]=255;}}}
  return{mask:out,specks,filled};}
/* close small gaps: selected pixels that look like the background and form thin pockets (curls, hair loops) are removed.
   width is the widest gap to close, in picture pixels; wider pockets are left for the Remove brush */
function gapRemove(base,B,width,reach){const w=st.sw,d=st.sdata,W=B.x1-B.x0,Hh=B.y1-B.y0,e=effBg(base,B,reach),c=e.c,tol=Math.max(st.eTol,8)+4,N=W*Hh;
  const G=i=>((((i/W)|0)+B.y0)*w+(i%W)+B.x0),like=new Uint8Array(N);
  for(let i=0;i<N;i++){const g=G(i);like[i]=base[g]>=128&&d[g*4+3]>8&&cdist(d,g,c)<=tol?1:0;}
  const dist=new Float32Array(N);for(let i=0;i<N;i++)dist[i]=like[i]?1e9:0;
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const i=y*W+x;let v=dist[i];if(!v)continue;v=Math.min(v,x>0?dist[i-1]+1:1,y>0?dist[i-W]+1:1);if(y>0&&x>0)v=Math.min(v,dist[i-W-1]+1.414);if(y>0&&x<W-1)v=Math.min(v,dist[i-W+1]+1.414);dist[i]=v;}
  for(let y=Hh-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;let v=dist[i];if(!v)continue;v=Math.min(v,x<W-1?dist[i+1]+1:1,y<Hh-1?dist[i+W]+1:1);if(y<Hh-1&&x<W-1)v=Math.min(v,dist[i+W+1]+1.414);if(y<Hh-1&&x>0)v=Math.min(v,dist[i+W-1]+1.414);dist[i]=v;}
  const out=base.slice(),lab=new Uint8Array(N),stack=new Int32Array(N);let n=0;
  for(let s0=0;s0<N;s0++){if(lab[s0]||!like[s0])continue;let sp=0,rmax=0;const list=[];stack[sp++]=s0;lab[s0]=1;
    while(sp){const i=stack[--sp],x=i%W,y=(i/W)|0;list.push(i);if(dist[i]>rmax)rmax=dist[i];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=Hh)continue;const q=yy*W+xx;if(like[q]&&!lab[q]){lab[q]=1;stack[sp++]=q;}}}
    if(2*rmax-1<=width){n++;for(const i of list)out[G(i)]=0;}}
  /* a one pixel rim of mixed colour next to a closed gap goes too */
  const rim=out.slice();
  for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,g=G(i);if(!out[g]||cdist(d,g,c)>tol*2.2)continue;
    if(!out[G(i-1)]||!out[G(i+1)]||!out[G(i-W)]||!out[G(i+W)])rim[g]=0;}
  return{mask:rim,n};}
/* edge shift: smooth the selection and move its edge in or out by a fraction of a pixel (amount -100..100) */
function shiftEdge(base,B,amount){const w=st.sw,bl=blurMask(base,w,st.sh,2),out=new Uint8Array(base.length),s=amount/100*.5;
  for(let y=B.y0;y<B.y1;y++)for(let x=B.x0;x<B.x1;x++){const g=y*w+x;out[g]=Math.round(clamp((bl[g]/255-.5+s)*6+.5,0,1)*255);}
  for(let y=0;y<st.sh;y++)for(let x=0;x<w;x++){if(x<B.x0||x>=B.x1||y<B.y0||y>=B.y1)out[y*w+x]=base[y*w+x];}
  return out;}
const speckArea=()=>Math.max(4,Math.round((st.speck/100)**2*.0012*st.sw*st.sh));
/* the whole pipeline in one place: used by Fix edges, the live sliders and Auto */
function edgePipeline(base,B,steps,reach){let out=base,info={matte:false,busy:false,low:false,specks:0,filled:0,gaps:0},bg=null;
  if(steps.gap&&st.gap>0){const g=gapRemove(out,B,st.gap,reach);out=g.mask;info.gaps=g.n;}
  if(steps.matte){bg=effBg(base,B,reach);info.busy=bg.busy;
    if(!bg.busy){const r=matte(base,B,bg.c,reach,st.eTol,st.eSoft/100,st.bgAuto);if(r){out=r;info.matte=true;info.bg=bg.c;}else info.low=true;}}
  if(steps.clean){const c=cleanMask(out,B,speckArea(),true);out=c.mask;info.specks=c.specks;info.filled=c.filled;}
  if(steps.shift&&st.eShift)out=shiftEdge(out,B,st.eShift);
  info.mask=out;return info;}
/* live session: the sliders re-run the pipeline from the mask as it was before the first tweak */
let eSess=null,eRaf=0;
function edgeLive(steps){if(!st.src)return;
  if(!eSess||eSess.out!==st.mask)eSess={base:st.mask,B:bounds(),steps:{matte:false,clean:false,shift:false},hi:-1,out:null};
  Object.assign(eSess.steps,steps);
  const reach=Math.max(1,Math.round(st.eReach)),r=edgePipeline(eSess.base,eSess.B,eSess.steps,reach);
  applyEdge(r);eSess.out=st.mask;return r;}
function applyEdge(r){if(r.matte){if(st.bgAuto)st.bgC=rgbToHex(r.bg);if(eSess&&!eSess.defrOn){eSess.defrOn=true;st.defr=1;}}st.mask=r.mask;maskChanged();st.popDirty=true;syncUI();draw();}
function edgeRetune(kind){if(eRaf)return;eRaf=requestAnimationFrame(()=>{eRaf=0;edgeLive(kind==='shift'?{shift:true}:kind==='gap'?{gap:true}:{matte:true,clean:true,shift:true});});}
function edgeCommit(){if(!eSess)return commit();if(HIST.i===eSess.hi){HIST.a[HIST.i]=snap();updHist();}else{commit();eSess.hi=HIST.i;}}
/* one tap: matte + defringe + clean-up on the whole selection  */
function fixEdges(quiet){if(!st.src||!st.selCount){if(!quiet)toast('Choose the pop-out first, then fix its edges.');return null;}
  eSess=null;const B=bounds(),reach=Math.max(st.eReach,quiet?Math.ceil(Math.max(st.sw,st.sh)/360)+2:0);
  const r=edgePipeline(st.mask,B,{matte:true,clean:true,shift:true},Math.round(reach));
  if(quiet)st.eReach=Math.round(reach);
  eSess={base:st.mask,B,steps:{matte:true,clean:true,shift:true},hi:-1,out:null};applyEdge(r);eSess.out=st.mask;
  if(!quiet){edgeCommit();toast(r.matte?'Edges softened'+(r.specks+r.filled?' and cleaned up':'')+'. Fine-tune below, or Undo.':r.busy?'The background is busy, so only specks and holes were cleaned. Try the hair-aware brush for strands.':r.low?'The edge is too similar to the background to soften automatically. Specks were cleaned.':'Specks and holes cleaned up.');}
  return r;}
/* ---------- hair-aware and soft brush: per-pixel dabs, then a rectangle refresh of the preview canvases ---------- */
let sbg=null,dirtyR=null;
function strandSetup(){const B=bounds(),reach=Math.max(1,Math.round(st.eReach)),e=effBg(st.mask,B,reach),w=st.sw,d=st.sdata,s=[];
  for(let i=0,n=w*st.sh;i<n&&s.length<3000;i+=7)if(st.mask[i]>=200&&d[i*4+3]>200)s.push(cdist(d,i,e.c));
  const D=s.length?median(s):120,tol=st.eTol,hi=tol+(Math.max(D*.9,tol+10)-tol)*(.15+.85*st.eSoft/100);
  sbg={c:e.c,tol,hi};}
function dabSoft(u,v,r,sub){const w=st.sw,m=st.mask,d=st.sdata,B=bounds(),hard=1-st.bsoft,x0=Math.max(B.x0,Math.floor(u-r)),x1=Math.min(B.x1-1,Math.ceil(u+r)),y0=Math.max(B.y0,Math.floor(v-r)),y1=Math.min(B.y1-1,Math.ceil(v+r));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dist=Math.hypot(x-u,y-v);if(dist>r)continue;
    const f=hard>=1||dist<=r*hard?1:Math.pow(1-(dist-r*hard)/(r*(1-hard)),1.5),g=y*w+x;
    let a=1;if(st.strand&&sbg){if(d[g*4+3]<=8)continue;a=clamp((cdist(d,g,sbg.c)-sbg.tol)/(sbg.hi-sbg.tol),0,1);if(a<.08)a=0;}
    const cur=m[g];
    if(!sub){const t=Math.round(255*a*f);if(t>cur)m[g]=t;}
    else{const keep=st.strand?Math.round(255*a):0,t=Math.round(cur-(cur-Math.min(cur,keep))*f);m[g]=t;}}
  const R={x0,y0,x1,y1};dirtyR=dirtyR?{x0:Math.min(dirtyR.x0,x0),y0:Math.min(dirtyR.y0,y0),x1:Math.max(dirtyR.x1,x1),y1:Math.max(dirtyR.y1,y1)}:R;}
function flushDirty(){if(!dirtyR)return;const r=dirtyR,w=st.sw;dirtyR=null;const rw=r.x1-r.x0+1,rh=r.y1-r.y0+1;if(rw<1||rh<1)return;
  for(const layerCv of[st.selCv,st.softCv]){const ctx=layerCv.getContext('2d'),id=ctx.createImageData(rw,rh),q=id.data;
    for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){const j=(y*rw+x)*4;q[j]=q[j+1]=q[j+2]=255;q[j+3]=st.mask[(r.y0+y)*w+r.x0+x];}
    ctx.putImageData(id,r.x0,r.y0);}}

/* ===== 05c-adjust.js ===== */
/* ---------- picture adjustments (brightness, contrast, saturation) and halo removal ----------
   Both are non-destructive: they build derived canvases from the original pixels and are cached by their settings. */
const ADJ_DEFAULT={bri:0,con:0,sat:0,defr:0,bgC:'#808080',bgAuto:true};
const adjCache={};
const adjNeutral=()=>!st.bri&&!st.con&&!st.sat;
function adjustCanvas(src){const W=src.width,Hh=src.height,out=mk();out.width=W;out.height=Hh;const x=out.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0);
  const id=x.getImageData(0,0,W,Hh),d=id.data,bf=1+st.bri/100,cf=1+st.con/100,sf=1+st.sat/100;
  for(let i=0;i<d.length;i+=4){let r=d[i]*bf,g=d[i+1]*bf,b=d[i+2]*bf;
    r=(r-128)*cf+128;g=(g-128)*cf+128;b=(b-128)*cf+128;
    const l=.299*r+.587*g+.114*b;r=l+(r-l)*sf;g=l+(g-l)*sf;b=l+(b-l)*sf;
    d[i]=r<0?0:r>255?255:r;d[i+1]=g<0?0:g>255?255:g;d[i+2]=b<0?0:b>255?255:b;}
  x.putImageData(id,0,0);return out;}
function cached(slot,key,base,make){const c=adjCache[slot];if(c&&c.key===key&&c.base===base)return c.cv;const outCv=make();adjCache[slot]={key,base,cv:outCv};return outCv;}
/* the picture as drawn behind the ring */
function picSrc(hi){const base=hi?st.full:st.src;if(adjNeutral())return base;
  return cached(hi?'picF':'picW',st.bri+','+st.con+','+st.sat,base,()=>adjustCanvas(base));}
/* the pop-out source: like the picture, but with background colour removed from soft (partly transparent) edge pixels */
function unmixCanvas(base){const W=base.width,Hh=base.height,out=mk();out.width=W;out.height=Hh;const x=out.getContext('2d',{willReadFrequently:true});x.drawImage(base,0,0);
  const id=x.getImageData(0,0,W,Hh),d=id.data,m=st.mask,mw=st.sw,mh=st.sh,gbg=hexToRgb(st.bgC),k=st.defr,sx=mw/W,sy=mh/Hh,local=st.bgAuto,
    DIRS=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]],bgc=[0,0,0],rs=[],gs=[],bs=[];
  /* the background right next to this pixel: the first unselected pixel found in each of 8 directions (median of the hits) */
  const localBg=(px,py)=>{rs.length=gs.length=bs.length=0;
    for(const[dx,dy]of DIRS)for(let s=2;s<=14;s++){const qx=Math.round(px+dx*s),qy=Math.round(py+dy*s);if(qx<0||qy<0||qx>=mw||qy>=mh)break;
      if(m[qy*mw+qx]===0){const hx=Math.min(W-1,Math.round((qx+.5)/sx-.5)),hy=Math.min(Hh-1,Math.round((qy+.5)/sy-.5)),j=(hy*W+hx)*4;rs.push(d0[j]);gs.push(d0[j+1]);bs.push(d0[j+2]);break;}}
    if(rs.length<3)return gbg;bgc[0]=median(rs);bgc[1]=median(gs);bgc[2]=median(bs);return bgc;},
    d0=Uint8ClampedArray.from(d);
  for(let y=0;y<Hh;y++){const fy=Math.max(0,Math.min(mh-1.001,(y+.5)*sy-.5)),y0=fy|0,ty=fy-y0;
    for(let xx=0;xx<W;xx++){const fracX=Math.max(0,Math.min(mw-1.001,(xx+.5)*sx-.5)),x0=fracX|0,tx=fracX-x0,i=y0*mw+x0,
      a=m[i],b=m[i+1],c=m[i+mw],e=m[i+mw+1];
      if((a===0&&b===0&&c===0&&e===0)||(a===255&&b===255&&c===255&&e===255))continue;
      const al=((a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+e*tx)*ty)/255;if(al<.04||al>.985)continue;
      const j=(y*W+xx)*4,t=clamp((al-.12)/.4,0,1),w8=k*t*t*(3-2*t),bg=local?localBg(fracX,fy):gbg;
      for(let ch=0;ch<3;ch++){const C=d[j+ch],F=clamp((C-(1-al)*bg[ch])/al,0,255);d[j+ch]=C+(F-C)*w8;}}}
  x.putImageData(id,0,0);return out;}
function popSrc(hi){let base=hi?st.full:st.src;
  if(st.defr>0&&st.partial>0){const key=st.maskVer+','+st.defr+','+st.bgC;base=cached(hi?'unF':'unW',key,base,()=>unmixCanvas(base));
    if(adjNeutral())return base;return cached(hi?'unaF':'unaW',key+'|'+st.bri+','+st.con+','+st.sat,base,()=>adjustCanvas(base));}
  return picSrc(hi);}
/* Match to ring: nudge brightness and saturation so the picture sits better against the ring */
function lumSat(srcCv){const t=mk();t.width=t.height=48;const x=t.getContext('2d',{willReadFrequently:true});x.drawImage(srcCv,0,0,48,48);const d=x.getImageData(0,0,48,48).data;let l=0,s=0,n=0;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);l+=.299*r+.587*g+.114*b;s+=mx?(mx-mn)/mx:0;n++;}
  return n?{l:l/n,s:s/n}:{l:128,s:.3};}
function matchToRing(){if(!st.src)return;const S=128,g=geom(S,effPad()),ring=lumSat(ringLayer(S,g.R,g.c)),pic=lumSat(st.src);
  /* colour only: brightness is never touched, so a dark ring does not darken the picture */
  st.sat=Math.round(clamp((ring.s/Math.max(.05,pic.s)-1)*40,-30,30));
  st.popDirty=true;syncUI();draw();commit();
  setTab('image');toast('Picture colour matched to the ring. Fine-tune it under Picture colour. Brightness is unchanged.');}

/* ===== 05d-suggest.js ===== */
/* ---------- Auto suggestions: several different ideas, nothing is applied until the user picks one ----------
   Every method returns a full-size opacity mask (0-255) or null. They share the analysis grid and the ring position:
   the ring is aimed at the character, so its centre is the best hint for "this is the subject". */
const SG_LONG=360;
function sgInput(){
  const W=st.sw,H=st.sh,k=Math.min(1,SG_LONG/Math.max(W,H)),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k)),N=w*h;
  const c=mk();c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(st.src,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data;
  /* ring position in picture pixels, as it is now with a ring that fills the frame */
  const S=1024,g=geom(S,0),m=toImg(g,S/2,S/2),R=g.R/g.sc,ri=R*(1-st.width);
  return{W,H,w,h,N,k,d,cx:m.u*w/W,cy:m.v*h/H,R:R*k,ri:ri*k};}
/* full-size mask from an analysis-grid opacity (0..1) */
function sgUp(a,I){const{W,H,w,h,N}=I,s=mk();s.width=w;s.height=h;const sx=s.getContext('2d'),id=sx.createImageData(w,h);
  for(let i=0;i<N;i++)id.data[i*4+3]=Math.round(clamp(a[i],0,1)*255);sx.putImageData(id,0,0);
  const b=mk();b.width=W;b.height=H;const bx=b.getContext('2d',{willReadFrequently:true});bx.imageSmoothingEnabled=true;bx.imageSmoothingQuality='high';bx.drawImage(s,0,0,W,H);
  const bd=bx.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);for(let i=0;i<m.length;i++){const v=bd[i*4+3];m[i]=v<10?0:v;}return m;}
/* 4-connected labelling of a binary grid; returns {lab,sizes} */
function sgLabel(b,w,h){const N=w*h,lab=new Int32Array(N),sizes=[0],st2=new Int32Array(N);let n=0;
  for(let s=0;s<N;s++){if(!b[s]||lab[s])continue;n++;let sp=0,cnt=0;st2[sp++]=s;lab[s]=n;
    while(sp){const i=st2[--sp],x=i%w;cnt++;
      if(x>0&&b[i-1]&&!lab[i-1]){lab[i-1]=n;st2[sp++]=i-1;}if(x<w-1&&b[i+1]&&!lab[i+1]){lab[i+1]=n;st2[sp++]=i+1;}
      if(i>=w&&b[i-w]&&!lab[i-w]){lab[i-w]=n;st2[sp++]=i-w;}if(i<N-w&&b[i+w]&&!lab[i+w]){lab[i+w]=n;st2[sp++]=i+w;}}
    sizes[n]=cnt;}
  return{lab,sizes,n};}
/* keep the components that touch the subject seed (the ring centre), drop the rest, fill holes that do not reach the border */
function sgTidy(b,I){const{w,h,N,cx,cy,ri}=I,{lab,sizes}=sgLabel(b,w,h),keep=new Set();
  const r0=Math.max(2,ri*.3);for(let y=Math.max(0,Math.floor(cy-r0));y<=Math.min(h-1,Math.ceil(cy+r0));y++)for(let x=Math.max(0,Math.floor(cx-r0));x<=Math.min(w-1,Math.ceil(cx+r0));x++){
    if((x-cx)**2+(y-cy)**2<=r0*r0&&lab[y*w+x])keep.add(lab[y*w+x]);}
  if(!keep.size){let bi=0;for(let i=1;i<sizes.length;i++)if(sizes[i]>sizes[bi])bi=i;if(bi)keep.add(bi);}
  const out=new Uint8Array(N);let tot=0;for(let i=0;i<N;i++)if(lab[i]&&keep.has(lab[i])){out[i]=1;tot++;}
  /* holes */
  const bgc=new Uint8Array(N),stk=new Int32Array(N);let sp=0;
  const sd=i=>{if(!out[i]&&!bgc[i]){bgc[i]=1;stk[sp++]=i;}};
  for(let x=0;x<w;x++){sd(x);sd((h-1)*w+x);}for(let y=0;y<h;y++){sd(y*w);sd(y*w+w-1);}
  while(sp){const i=stk[--sp],x=i%w;if(x>0)sd(i-1);if(x<w-1)sd(i+1);if(i>=w)sd(i-w);if(i<N-w)sd(i+w);}
  for(let i=0;i<N;i++)if(!out[i]&&!bgc[i]){out[i]=1;tot++;}
  return tot<N*.004||tot>N*.95?null:out;}
/* a hard grid mask becomes a soft 1-pixel edge */
function sgSoft(b,w,h){const N=w*h,t=new Float32Array(N),o=new Float32Array(N);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let q=Math.max(0,x-1);q<=Math.min(w-1,x+1);q++){s+=b[y*w+q];n++;}t[y*w+x]=s/n;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let q=Math.max(0,y-1);q<=Math.min(h-1,y+1);q++){s+=t[q*w+x];n++;}o[y*w+x]=s/n;}
  return o;}

/* Idea 1: plain background (paper, studio): per-pixel difference from the estimated background, soft strands */
async function sgMatte(){let r=null;try{r=await autoUniformAsync();}catch(e){}if(!r)return null;r.mask.bg=r.bg;return r.mask;}

/* Idea 2: connected background: grow the background in from the picture border while neighbouring colours stay alike */
function sgFlood(){let r=null;try{r=autoSubject();}catch(e){}return r;}

/* Idea 3: colour statistics. The colours around the ring centre are the subject, the colours along the picture border are the
   background; every pixel is judged by which of the two its colour looks more like (with the distance to the ring as a gentle prior). */
function sgScore(I){if(I.sc!==undefined)return I.sc;const{w,h,N,d,cx,cy,R,ri}=I,K=20;
  /* k-means on a subsample of the pixels */
  const cen=new Float32Array(K*3),px=[];for(let i=0;i<N;i+=3)px.push(i);
  for(let c=0;c<K;c++){const i=px[Math.floor((c+.5)*px.length/K)];cen[c*3]=d[i*4];cen[c*3+1]=d[i*4+1];cen[c*3+2]=d[i*4+2];}
  const asg=new Uint8Array(N),near=(i)=>{let b=0,bd=1e9;for(let c=0;c<K;c++){const e=(d[i*4]-cen[c*3])**2+(d[i*4+1]-cen[c*3+1])**2+(d[i*4+2]-cen[c*3+2])**2;if(e<bd){bd=e;b=c;}}return b;};
  for(let it=0;it<6;it++){const s=new Float32Array(K*3),n=new Float32Array(K);
    for(const i of px){const c=near(i);s[c*3]+=d[i*4];s[c*3+1]+=d[i*4+1];s[c*3+2]+=d[i*4+2];n[c]++;}
    for(let c=0;c<K;c++)if(n[c]){cen[c*3]=s[c*3]/n[c];cen[c*3+1]=s[c*3+1]/n[c];cen[c*3+2]=s[c*3+2]/n[c];}}
  for(let i=0;i<N;i++)asg[i]=near(i);
  const fg=new Float32Array(K),bg=new Float32Array(K);let nf=0,nb=0;
  const rs=Math.max(2,ri*.85);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;
    if((x-cx)**2+(y-cy)**2<=rs*rs){fg[asg[i]]++;nf++;}
    if(x<3||y<3||x>=w-3||y>=h-3){bg[asg[i]]++;nb++;}}
  if(!nf||!nb)return I.sc=null;
  const sc=new Float32Array(N);
  for(let i=0;i<N;i++){const c=asg[i],f=(fg[c]+.5)/nf,b=(bg[c]+.5)/nb,p=f/(f+b),dist=Math.hypot(i%w-cx,((i/w)|0)-cy)/R,pr=dist<1.2?1:Math.max(.25,1.2/dist**1.5);sc[i]=.5+(p-.5)*pr*1.0+(dist<.6?.15:0);}
  /* smooth the score so single odd pixels do not matter */
  const t=new Float32Array(N),s2=new Float32Array(N),SR=2;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let q=Math.max(0,x-SR);q<=Math.min(w-1,x+SR);q++){s+=sc[y*w+q];n++;}t[y*w+x]=s/n;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let q=Math.max(0,y-SR);q<=Math.min(h-1,y+SR);q++){s+=t[q*w+x];n++;}s2[y*w+x]=s/n;}
  return I.sc=s2;}
function sgColours(I){const sc=sgScore(I);if(!sc)return null;const{w,h,N}=I,b=new Uint8Array(N);for(let i=0;i<N;i++)b[i]=sc[i]>.5?1:0;
  const o=sgTidy(b,I);if(!o)return null;return sgUp(sgSoft(o,w,h),I);}

/* colour gradient size of every grid pixel (0-255) */
function sgGrad(I){if(I.gr)return I.gr;const{w,h,N,d}=I,gr=new Uint8Array(N),ch=(i,c)=>d[i*4+c];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;let m=0;
    for(let c=0;c<3;c++){const gx=ch(i+1,c)*2+ch(i+1-w,c)+ch(i+1+w,c)-ch(i-1,c)*2-ch(i-1-w,c)-ch(i-1+w,c),gy=ch(i+w,c)*2+ch(i+w-1,c)+ch(i+w+1,c)-ch(i-w,c)*2-ch(i-w-1,c)-ch(i-w+1,c);
      const v=(Math.abs(gx)+Math.abs(gy))/8;if(v>m)m=v;}
    gr[i]=Math.min(255,Math.round(m));}
  return I.gr=gr;}
/* Idea 4: edges. Seeds in the ring centre and along the picture border grow like water filling basins; the meeting line follows the strongest outline. */
function sgEdges(I,opt={}){const{w,h,N,cx,cy,ri,R}=I,rad=opt.rad,sc=opt.colour?sgScore(I):null;
  const gr=sgGrad(I);
  const lab=new Uint8Array(N),Q=Array.from({length:256},()=>[]),rs=Math.max(2,ri*.3);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;
    if((x-cx)**2+(y-cy)**2<=rs*rs){lab[i]=1;Q[0].push(i);}
    else if(x<2||y<2||x>=w-2||y>=h-2||(rad&&(x-cx)**2+(y-cy)**2>=(rad*R)**2)||(sc&&sc[i]<.15&&(x-cx)**2+(y-cy)**2>R*R)){lab[i]=2;Q[0].push(i);}}
  for(let lv=0;lv<256;){const q=Q[lv];if(!q.length){lv++;continue;}const i=q.pop(),x=i%w,l=lab[i];
    const nb=j=>{if(lab[j])return;lab[j]=l;Q[Math.max(lv,gr[j])].push(j);};
    if(x>0)nb(i-1);if(x<w-1)nb(i+1);if(i>=w)nb(i-w);if(i<N-w)nb(i+w);}
  const b=new Uint8Array(N);for(let i=0;i<N;i++)b[i]=lab[i]===1?1:0;
  const o=sgTidy(b,I);if(!o)return null;return sgUp(sgSoft(o,w,h),I);}

/* "Pop-out only": keep the part of a whole-subject mask that can show around the ring, and let the lower body vanish behind the border.
   Everything below a line a little under the ring centre is dropped, except hair-like thin parts are kept by the caller's choice (not here). */
function sgTop(m,I,cut=.3){const{W,H,k,cy,R}=I,lim=Math.max(1,Math.round((cy+R*cut)/k)),o=new Uint8Array(m.length);
  for(let y=0;y<Math.min(H,lim);y++)o.set(m.subarray(y*W,y*W+W),y*W);
  /* a short soft fade instead of a hard cut */
  const f=Math.max(2,Math.round(R*.06/k));for(let y=Math.max(0,lim-f);y<lim;y++){const a=(lim-y)/f;for(let x=0;x<W;x++)o[y*W+x]=Math.round(o[y*W+x]*a);}
  if(m.bg)o.bg=m.bg;return o;}

/* How plausible is a candidate? No picture of the answer exists, so look at what a good pop-out looks like:
   it follows real outlines, covers the ring centre, never runs off the picture border, and takes only a small share of the ring band. */
function sgFeatures(m,I,bits){const{w,h,N,cx,cy,R,ri}=I,gr=sgGrad(I),b=bits||sgBits(m,I);
  let area=0,cen=0,cenN=0,bor=0,borN=0,band=0,bandN=0,bs=0,bn=0,out=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,v=b[i],r=Math.hypot(x-cx,y-cy);area+=v;
    if(r<ri*.5){cenN++;cen+=v;}if(x<2||y<2||x>=w-2||y>=h-2){borN++;bor+=v;}
    if(r>ri&&r<=R){bandN++;band+=v;}if(r>R)out+=v;
    if(v&&x>0&&y>0&&x<w-1&&y<h-1&&(!b[i-1]||!b[i+1]||!b[i-w]||!b[i+w])){bs+=gr[i];bn++;}}
  return{edge:bn?bs/bn/255:0,centre:cenN?cen/cenN:0,border:borN?bor/borN:0,band:bandN?band/bandN:0,area:area/N,out:out/Math.max(1,bandN)};}
function sgPlausible(f,whole){let s=f.edge*3;
  if(f.centre<.85)s-=(.85-f.centre)*4;
  s-=f.border*6;
  if(f.area>.6)s-=(f.area-.6)*4;
  if(whole)s-=.4*Math.max(0,f.out-5);   /* a whole figure that spreads far beyond the ring is a mistake */
  if(!whole){s-=1.2*Math.max(0,f.out-.05);if(f.band>.4)s-=(f.band-.4)*3;if(f.band<.02)s-=(.02-f.band)*25;}
  return s;}
/* all methods, as {id,name,kind,mask}; "pop-out" candidates keep only what can show around the ring, "whole" ones select the whole figure */
const SG_METHODS=[
  {id:'edges',name:'Outlines',whole:I=>sgEdges(I)},
  {id:'local',name:'Outlines near the ring',pop:I=>sgEdges(I,{rad:1.7})},
  {id:'localC',name:'Outlines and colours near the ring',pop:I=>sgEdges(I,{rad:1.7,colour:1})},
  {id:'edgesC',name:'Outlines and colours',whole:I=>sgEdges(I,{colour:1})},
  {id:'colour',name:'Colour match',whole:I=>sgColours(I)},
  {id:'flood',name:'Connected background',whole:()=>sgFlood()},
  {id:'matte',name:'Plain background',whole:()=>sgMatte()},
  {id:'grow',name:'Grow from the centre',whole:I=>sgGrow(I,0)},
  {id:'growW',name:'Grow wider',whole:I=>sgGrow(I,1)},
  {id:'split',name:'Light and dark',whole:I=>sgSplit(I)},
  {id:'unlike',name:'Unlike the border',whole:I=>sgUnlike(I)}];
/* Async on purpose: each method is one block of work, so the browser gets a turn between them (and inside sgSnap) and the busy pill can animate. */
async function sgCandidates(){const I=sgInput(),out=[],tick=sliceTimer();
  for(const M of SG_METHODS){await nap();let m=null;try{m=await (M.whole||M.pop)(I);}catch(e){}if(!m)continue;
    if(!m.bg){try{m=await sgSnap(m);}catch(e){}}
    if(M.whole){out.push({id:M.id,name:M.name,kind:'whole',mask:m});const t=sgTop(m,I);out.push({id:M.id+'-top',name:M.name,kind:'pop',mask:t});}
    else out.push({id:M.id,name:M.name,kind:'pop',mask:m});}
  for(const c of out){await tick();c.bits=sgBits(c.mask,I);c.feat=sgFeatures(c.mask,I,c.bits);c.score=sgPlausible(c.feat,c.kind==='whole');}
  return{I,cands:out};}

/* ===== 05d2-suggest-more.js ===== */
/* ---------- Auto, part 2: more ideas, and a chooser that always returns four different options ----------
   The ideas in 05d-suggest.js and here run in the background and give a pool of masks. sgPick takes the best ones that really differ
   from each other. If fewer than four differ, sgFill makes new variants of the best ones (tighter, looser, higher or lower cut, smoother),
   and as a last resort adds plain round shapes around the ring, so there are always four. */

/* mean colour and spread of the pixels under the ring centre (the subject seed) */
function sgSeed(I){const{w,h,d,cx,cy,ri}=I,r0=Math.max(2,ri*.3),s=[0,0,0],q=[0,0,0];let n=0;
  for(let y=Math.max(0,Math.floor(cy-r0));y<=Math.min(h-1,Math.ceil(cy+r0));y++)for(let x=Math.max(0,Math.floor(cx-r0));x<=Math.min(w-1,Math.ceil(cx+r0));x++){
    if((x-cx)**2+(y-cy)**2>r0*r0)continue;const i=(y*w+x)*4;for(let c=0;c<3;c++){s[c]+=d[i+c];q[c]+=d[i+c]*d[i+c];}n++;}
  if(!n)return null;const m=s.map(v=>v/n),sd=Math.sqrt(q.reduce((a,v,c)=>a+Math.max(0,v/n-m[c]*m[c]),0));return{m,sd,r0};}
/* Idea 5: grow outwards from the ring centre while colours stay close to the subject's own colours and change gently from pixel to pixel.
   wide=0 stops early (tight), wide=1 accepts more colour change. Never grows farther than a couple of ring radii. */
function sgGrow(I,wide){const{w,h,N,d,cx,cy,R}=I,sd=sgSeed(I);if(!sd)return null;
  const tol=30+30*wide+2*sd.sd,step=tol*.45,lim=(R*(2.2+wide))**2,b=new Uint8Array(N),stk=new Int32Array(N);let sp=0;
  const near=(i,j)=>{const a=i*4,c=j*4;return Math.hypot(d[a]-d[c],d[a+1]-d[c+1],d[a+2]-d[c+2])<=step;};
  const fromMean=j=>Math.hypot(d[j*4]-sd.m[0],d[j*4+1]-sd.m[1],d[j*4+2]-sd.m[2]);
  for(let y=Math.max(0,Math.floor(cy-sd.r0));y<=Math.min(h-1,Math.ceil(cy+sd.r0));y++)for(let x=Math.max(0,Math.floor(cx-sd.r0));x<=Math.min(w-1,Math.ceil(cx+sd.r0));x++){
    if((x-cx)**2+(y-cy)**2<=sd.r0*sd.r0){const i=y*w+x;b[i]=1;stk[sp++]=i;}}
  const add=(i,j)=>{if(b[j])return;const x=j%w,y=(j/w)|0;if((x-cx)**2+(y-cy)**2>lim)return;if(fromMean(j)>tol||!near(i,j))return;b[j]=1;stk[sp++]=j;};
  while(sp){const i=stk[--sp],x=i%w;if(x>0)add(i,i-1);if(x<w-1)add(i,i+1);if(i>=w)add(i,i-w);if(i<N-w)add(i,i+w);}
  const o=sgTidy(b,I);return o?sgUp(sgSoft(o,w,h),I):null;}
/* best split point of a histogram (Otsu): returns {t, eta} where eta (0..1) says how cleanly the two sides separate */
function sgOtsu(hist,total){let sum=0;for(let v=0;v<256;v++)sum+=v*hist[v];let wb=0,sb=0,best=-1,bt=128;
  for(let v=0;v<256;v++){wb+=hist[v];if(!wb)continue;const wf=total-wb;if(!wf)break;sb+=v*hist[v];const mb=sb/wb,mf=(sum-sb)/wf,between=wb*wf*(mb-mf)*(mb-mf);if(between>best){best=between;bt=v;}}
  let vr=0;const mean=sum/total;for(let v=0;v<256;v++)vr+=hist[v]*(v-mean)*(v-mean);return{t:bt,eta:vr?best/(total*vr):0};}
/* Idea 6: one number per pixel (brightness, or colourfulness) split into two groups at the best threshold; the group the ring centre is in is the subject.
   Works on pictures with a dark figure on a light ground, or the other way round, even when the ground is not one flat colour. */
function sgSplit(I){const{w,h,N,d,cx,cy,R}=I,sd=sgSeed(I);if(!sd)return null;const roi=(R*2.4)**2;let best=null;
  for(const kind of['light','sat']){const v=new Uint8Array(N),hist=new Float64Array(256);let tot=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4,r=d[p],g=d[p+1],bl=d[p+2];v[i]=kind==='light'?Math.round(.299*r+.587*g+.114*bl):Math.max(r,g,bl)-Math.min(r,g,bl);
      if((x-cx)**2+(y-cy)**2<=roi){hist[v[i]]++;tot++;}}
    if(tot<50)continue;const o=sgOtsu(hist,tot),sm=kind==='light'?.299*sd.m[0]+.587*sd.m[1]+.114*sd.m[2]:Math.max(...sd.m)-Math.min(...sd.m);
    if(!best||o.eta>best.eta)best={v,t:o.t,eta:o.eta,high:sm>o.t,roi};}
  if(!best||best.eta<.25)return null;
  const b=new Uint8Array(N);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if((x-cx)**2+(y-cy)**2<=best.roi&&((best.v[i]>best.t)===best.high))b[i]=1;}
  const o=sgTidy(b,I);return o?sgUp(sgSoft(o,w,h),I):null;}
/* Idea 7: how different is each pixel from the colours along the picture border (a few clusters, so a busy ground counts too)? Far from all of them = subject. */
function sgUnlike(I){const{w,h,N,d,cx,cy,R}=I,K=4,pts=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<3||y<3||x>=w-3||y>=h-3)pts.push((y*w+x)*4);
  if(pts.length<K)return null;const cen=new Float32Array(K*3);
  for(let c=0;c<K;c++){const p=pts[Math.floor((c+.5)*pts.length/K)];cen[c*3]=d[p];cen[c*3+1]=d[p+1];cen[c*3+2]=d[p+2];}
  for(let it=0;it<6;it++){const s=new Float32Array(K*3),n=new Float32Array(K);
    for(const p of pts){let bc=0,bd=1e9;for(let c=0;c<K;c++){const e=(d[p]-cen[c*3])**2+(d[p+1]-cen[c*3+1])**2+(d[p+2]-cen[c*3+2])**2;if(e<bd){bd=e;bc=c;}}s[bc*3]+=d[p];s[bc*3+1]+=d[p+1];s[bc*3+2]+=d[p+2];n[bc]++;}
    for(let c=0;c<K;c++)if(n[c]){cen[c*3]=s[c*3]/n[c];cen[c*3+1]=s[c*3+1]/n[c];cen[c*3+2]=s[c*3+2]/n[c];}}
  const dist=new Uint8Array(N),hist=new Float64Array(256),roi=(R*2.4)**2;let tot=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4;let m=1e9;for(let c=0;c<K;c++){const e=Math.hypot(d[p]-cen[c*3],d[p+1]-cen[c*3+1],d[p+2]-cen[c*3+2]);if(e<m)m=e;}
    dist[i]=Math.min(255,Math.round(m*.58));if((x-cx)**2+(y-cy)**2<=roi){hist[dist[i]]++;tot++;}}
  if(tot<50)return null;const o=sgOtsu(hist,tot);if(o.eta<.2)return null;
  const b=new Uint8Array(N);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if((x-cx)**2+(y-cy)**2<=roi&&dist[i]>o.t)b[i]=1;}
  const t=sgTidy(b,I);return t?sgUp(sgSoft(t,w,h),I):null;}

/* ---------- choosing ---------- */
/* a candidate's mask on the analysis grid, as 0/1 */
function sgBits(m,I){const{W,H,w,h,N,k}=I,b=new Uint8Array(N);
  for(let y=0;y<h;y++){const row=Math.min(H-1,Math.floor(y/k))*W;for(let x=0;x<w;x++)b[y*w+x]=m[row+Math.min(W-1,Math.floor(x/k))]>=128?1:0;}return b;}
/* how alike two candidates are: overlap divided by combined area (1 = same) */
function sgSim(a,b){const A=a.bits,B=b.bits;let i=0,u=0;for(let x=0;x<A.length;x++){const p=A[x],q=B[x];if(p|q){u++;if(p&q)i++;}}return u?i/u:1;}
const SG_SAME=.9;   /* two options count as different when their overlap is below this */
/* up to n options, best first, that really differ from each other: the best pop-out, the best whole figure, then whatever adds the most variety.
   Options that score far below the best (the score is only a rough guide, so the cut is generous) are left out here; sgFill makes better ones if fewer than n remain. */
function sgPick(cands,n=4){const pool=cands.filter(c=>c.bits).sort((a,b)=>b.score-a.score);if(!pool.length)return[];
  const top=pool[0].score,ok=pool.filter(c=>c.score>=Math.max(-1.2,top-2.5)),pick=[],fits=c=>pick.every(p=>sgSim(p,c)<SG_SAME);
  const add=c=>{if(c&&pick.length<n&&!pick.includes(c)&&fits(c))pick.push(c);};
  add(ok.find(c=>c.kind==='pop'&&fits(c))||ok[0]);
  add(ok.find(c=>c.kind==='whole'&&fits(c)));
  while(pick.length<n){let bc=null,bv=-1e9;
    for(const c of ok){if(pick.includes(c)||!fits(c))continue;const v=c.score+1.2*(1-Math.max(...pick.map(p=>sgSim(p,c))));if(v>bv){bv=v;bc=c;}}
    if(!bc)break;pick.push(bc);}
  return pick;}
/* grow (grow=1) or shrink (grow=0) a grid mask by `it` steps; every other step also uses the diagonals so the shape stays round */
function sgMorph(b,w,h,it,grow){let a=b;
  for(let t=0;t<it;t++){const o=new Uint8Array(w*h),diag=t&1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let hit=grow?a[i]:1;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;if(!diag&&dx&&dy)continue;const nx=x+dx,ny=y+dy;
        const v=nx<0||ny<0||nx>=w||ny>=h?(grow?0:1):a[ny*w+nx];if(grow){if(v)hit=1;}else if(!v)hit=0;}
      o[i]=grow?hit:(a[i]&&hit?1:0);}a=o;}return a;}
function sgFromGrid(b,I){return sgUp(sgSoft(b,I.w,I.h),I);}
/* a new candidate, scored like the others */
function sgMake(id,name,kind,mask,I){const c={id,name,kind,mask};c.bits=sgBits(mask,I);c.feat=sgFeatures(mask,I,c.bits);c.score=sgPlausible(c.feat,kind==='whole');return c;}
/* plain round shapes around the ring: the last resort, so there are always four options */
function sgShape(I,id,name,rx,ry,dy){const{W,H,k,cx,cy,R}=I,c=mk();c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});
  x.fillStyle='#000';x.beginPath();x.ellipse(cx/k,(cy+dy*R)/k,rx*R/k,ry*R/k,0,0,TAU);x.fill();
  const a=x.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);for(let i=0;i<m.length;i++)m[i]=a[i*4+3];return sgMake(id,name,'pop',m,I);}
/* make new options until there are n of them. For each of the two best options, build variants (tighter, looser, smoother, and for a whole figure
   a higher or lower cut), then keep the best-scoring ones that really differ from what is already chosen. Last resort: plain shapes. */
async function sgFill(pick,r,n=4){const I=r.I,out=pick.slice(),fits=c=>c&&out.every(p=>sgSim(p,c)<SG_SAME)&&c.feat.area>.003&&c.feat.area<.95,tick=sliceTimer();
  const take=pool=>{while(out.length<n){const ok=pool.filter(fits).sort((a,b)=>b.score-a.score);if(!ok.length)break;out.push(ok[0]);}};
  const variant=(base,grow,f,label)=>sgMake(base.id+'~'+label+f,base.name+', '+label,base.kind,sgFromGrid(sgMorph(base.bits,I.w,I.h,Math.max(2,Math.round(I.R*.07))*f,grow),I),I);
  for(const base of pick.slice(0,2)){
    for(const f of[1,2]){if(out.length>=n)break;const pool=[];
      await tick();await nap();pool.push(variant(base,0,f,'tighter'));await nap();pool.push(variant(base,1,f,'looser'));
      if(f===1){const s2=Math.max(2,Math.round(I.R*.06)),m=(b,g)=>sgMorph(b,I.w,I.h,s2,g);await nap();
        pool.push(sgMake(base.id+'~smooth',base.name+', smoother',base.kind,sgFromGrid(m(m(m(m(base.bits,1),0),0),1),I),I));
        if(base.kind==='whole')for(const[cutAt,label]of[[-.3,'hair and hat only'],[.9,'down to the shoulders']]){await nap();pool.push(sgMake(base.id+'~cut'+cutAt,base.name+', '+label,'pop',sgTop(base.mask,I,cutAt),I));}}
      take(pool);}}
  const shapes=[['round','Round shape',1.05,1.05,0],['wide','Wide round shape',1.5,1.5,0],['tall','Tall oval',.85,1.25,-.15],['large','Large round shape',2,2,0]];
  take(shapes.map(([id,name,rx,ry,dy])=>sgShape(I,'shape-'+id,name,rx,ry,dy)));
  return out;}
/* the one call the Auto button needs: exactly n different options (fewer only if the picture is too small to tell apart) */
async function sgFour(r,n=4){let p=sgPick(r.cands,n);if(p.length<n)p=await sgFill(p,r,n);return p;}

/* ===== 05e-snap.js ===== */
/* ---------- edge snapping: the magnetic-lasso idea applied to an automatic selection ----------
   The outline of a candidate is cut into short pieces. Each piece is re-routed through the picture's real edges with the same
   live-wire search the Magnet tool uses, but only inside a narrow corridor around the old outline, so it can fix small errors
   (the analysis runs on a reduced picture) without ever wandering off. */
function sgContour(b,W,H,sx,sy){const dx=[1,1,0,-1,-1,-1,0,1],dy=[0,1,1,1,0,-1,-1,-1],at=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&b[y*W+x]===1,pts=[{x:sx,y:sy}];
  let x=sx,y=sy,bk=4,first=-1,guard=0;const lim=4*(W+H)+W*H/4;
  while(guard++<lim){let found=-1;for(let k=1;k<=8;k++){const d=(bk+k)%8;if(at(x+dx[d],y+dy[d])){found=k;break;}}
    if(found<0)break;const d=(bk+found)%8,pd=(bk+found-1)%8,nx=x+dx[d],ny=y+dy[d],bx=x+dx[pd],by=y+dy[pd];
    if(first<0)first=ny*W+nx;else if(x===sx&&y===sy&&ny*W+nx===first)break;
    let nb=0;for(let q=0;q<8;q++)if(nx+dx[q]===bx&&ny+dy[q]===by){nb=q;break;}
    x=nx;y=ny;bk=nb;   /* back at the start: the check above stops when the next step repeats the first one */
    pts.push({x,y});}
  return pts;}
/* cheapest route between two points inside the corridor (null when the corridor does not connect them) */
function sgRoute(a,b,corr,W,H,pad){const G=magGrad(),x0=Math.max(0,Math.min(a.x,b.x)-pad),y0=Math.max(0,Math.min(a.y,b.y)-pad),x1=Math.min(W,Math.max(a.x,b.x)+pad+1),y1=Math.min(H,Math.max(a.y,b.y)+pad+1),w=x1-x0,h=y1-y0,N=w*h;
  const dist=new Float32Array(N).fill(1e30),prev=new Int32Array(N).fill(-1),done=new Uint8Array(N),hp=new Int32Array(N*8+8),hk=new Float32Array(N*8+8);let hn=0;
  const heapPush=(i,k)=>{let p=hn++;while(p>0){const q=(p-1)>>1;if(hk[q]<=k)break;hp[p]=hp[q];hk[p]=hk[q];p=q;}hp[p]=i;hk[p]=k;};
  const pop=()=>{const r=hp[0];hn--;const ki=hp[hn],kk=hk[hn];let p=0;while(true){let c=p*2+1;if(c>=hn)break;if(c+1<hn&&hk[c+1]<hk[c])c++;if(hk[c]>=kk)break;hp[p]=hp[c];hk[p]=hk[c];p=c;}hp[p]=ki;hk[p]=kk;return r;};
  const s=(a.y-y0)*w+(a.x-x0),t=(b.y-y0)*w+(b.x-x0);dist[s]=0;heapPush(s,0);
  while(hn){const i=pop();if(done[i])continue;done[i]=1;if(i===t)break;const ix=i%w,iy=(i/w)|0,di=dist[i];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=ix+dx,ny=iy+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const j=ny*w+nx;if(done[j])continue;
      const gi=(y0+ny)*W+x0+nx;if(!corr[gi])continue;const nd=di+G.lut[G.g[gi]]*(dx&&dy?1.414:1);if(nd<dist[j]){dist[j]=nd;prev[j]=i;heapPush(j,nd);}}}
  if(!done[t])return null;const out=[];let i=t;while(i>=0){out.push({u:x0+i%w+.5,v:y0+((i/w)|0)+.5});i=prev[i];}return out.reverse();}
async function sgSnap(m){const tick=sliceTimer();const W=st.sw,H=st.sh,N=W*H,b=new Uint8Array(N);let any=0;for(let i=0;i<N;i++)if(m[i]>=128){b[i]=1;any++;}
  if(any<200||any>N*.97)return m;
  const{lab,sizes}=sgLabel(b,W,H),first=new Int32Array(sizes.length).fill(-1);for(let i=0;i<N;i++){const l=lab[i];if(l&&first[l]<0)first[l]=i;}
  const comps=[];for(let l=1;l<sizes.length;l++)if(sizes[l]>=Math.max(300,any*.02))comps.push(l);comps.sort((p,q)=>sizes[q]-sizes[p]);
  const d=clamp(Math.round(Math.max(W,H)/220),3,8),step=Math.max(8,Math.round(Math.max(W,H)/80)),polys=[],ring=new Uint8Array(N);
  for(const l of comps.slice(0,3)){const f=first[l],P=sgContour(b,W,H,f%W,(f/W)|0);if(P.length<24)continue;
    for(const p of P)ring[p.y*W+p.x]=1;
    const A=[],O=[];for(let i=0;i<P.length;i+=step){const g0=magGrad().g,o=P[i],q=magSnap({u:o.x,v:o.y},d),keep=g0[q.v*W+q.u]>=1.5*g0[o.y*W+o.x]+8;
      A.push(keep?{x:q.u,y:q.v}:{x:o.x,y:o.y});O.push(P.slice(i,i+step+1));}
    if(P.length%step!==1)O[O.length-1]=P.slice((O.length-1)*step).concat([P[0]]);polys.push({A,O});}
  if(!polys.length)return m;
  /* corridor = every pixel within d of the old outline */
  const t=new Uint8Array(N),corr=new Uint8Array(N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!ring[y*W+x])continue;for(let q=Math.max(0,x-d);q<=Math.min(W-1,x+d);q++)t[y*W+q]=1;}
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){if(!t[y*W+x])continue;for(let q=Math.max(0,y-d);q<=Math.min(H-1,y+d);q++)corr[q*W+x]=1;}
  const c=mk();c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';
  const G=magGrad(),cost=(pts)=>{let c=0;for(const p of pts)c+=G.lut[G.g[Math.min(H-1,Math.floor(p.v))*W+Math.min(W-1,Math.floor(p.u))]];return c/Math.max(1,pts.length);};
  for(const{A,O}of polys){x.beginPath();let started=false;
    for(let i=0;i<A.length;i++){await tick();const a=A[i],bb=A[(i+1)%A.length],r=sgRoute(a,bb,corr,W,H,d+2),old=(O[i]||[]).map(p=>({u:p.x+.5,v:p.y+.5})),
        /* keep the old piece unless the new route really runs along stronger edges */
        seg=r&&(!old.length||cost(r)<cost(old)*.8)?r:old.length>1?old:[{u:a.x+.5,v:a.y+.5},{u:bb.x+.5,v:bb.y+.5}];
      seg.forEach((p,j)=>{if(!started){x.moveTo(p.u,p.v);started=true;}else if(j||!i)x.lineTo(p.u,p.v);});}
    x.closePath();x.fill();}
  const pd=x.getImageData(0,0,W,H).data,out=new Uint8Array(m);
  for(let i=0;i<N;i++)if(corr[i])out[i]=pd[i*4+3]>=128?255:0;
  /* a 1 px soft edge inside the corridor only */
  const o2=new Uint8Array(out);for(let y=1;y<H-1;y++)for(let xx=1;xx<W-1;xx++){const i=y*W+xx;if(!corr[i])continue;let s=0;for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++)s+=out[i+q*W+p];o2[i]=Math.round(s/9);}
  return o2;}

/* ===== 05f-hide.js ===== */
/* ---------- Hide a side: part of the pop-out tucks behind the ring (non-destructive, works in ring space) ---------- */
const HIDE_DEF={hideOn:false,hideA:90,hideW:120,hideD:0};
const HIDE_SIDES={bottom:90,left:180,right:0,top:-90};
/* alpha multiplier at a point in ring radii (ring centre 0,0; ring outer edge radius 1): 0 = hidden, 1 = shown */
function hideAlpha(X,Y){if(!st.hideOn)return 1;const r=Math.hypot(X,Y),r0=(1-st.width)+st.hideD*st.width;if(r<r0-.016)return 1;
  let d=Math.atan2(Y,X)*180/Math.PI-st.hideA;d=((d%360)+540)%360-180;
  /* the hidden part fades in smoothly in both directions (no stair-steps along the ring's inner edge or the arc's ends) */
  const ang=Math.max(0,Math.min(1,(st.hideW/2-Math.abs(d))*(Math.PI/180)*Math.max(r,.3)/.06)),rad=Math.max(0,Math.min(1,(r-(r0-.016))/.016)),t=ang*rad;
  return 1-t*t*(3-2*t);}
function hideKey(){return st.hideOn?[st.hideA,st.hideW,st.hideD,st.width,st.ix,st.iy,st.zoom,st.rot,st.flip,st.sw,st.sh].join():'';}
function applyHide(m){if(!st.hideOn)return m;const w=st.sw,h=st.sh,k=2/Math.min(w,h)*st.zoom,co=Math.cos(st.rot),si=Math.sin(st.rot),f=st.flip,o=m.slice();
  for(let y=0;y<h;y++){const py=(y+.5-h/2)*k;for(let x=0;x<w;x++){const i=y*w+x;if(!m[i])continue;const px=(x+.5-w/2)*k*f,X=px*co-py*si+st.ix,Y=px*si+py*co+st.iy,a=hideAlpha(X,Y);if(a<1)o[i]=Math.round(m[i]*a);}}
  return o;}
function hideChanged(){st.softDirty=st.popDirty=st.fitDirty=true;syncHide();draw();}
function setHideSide(name){if(name==='none')st.hideOn=false;else{st.hideOn=true;st.hideA=HIDE_SIDES[name];}stepLabel(name==='none'?'Hide a side: off':'Hide a side: '+name);hideChanged();commit();}
function syncHide(){const b=$$('#hideSeg button');b.forEach(x=>{const v=x.dataset.v,on=v==='none'?!st.hideOn:st.hideOn&&Math.abs(((st.hideA-HIDE_SIDES[v])%360+540)%360-180)<1;x.setAttribute('aria-pressed',String(on));});
  $('#hideFine').hidden=!st.hideOn;$('#hideNote').textContent=st.hideOn&&!b.some(x=>x.getAttribute('aria-pressed')==='true')?'Custom angle. Drag the round handles on the ring.':'';}
/* two round handles on the ring end of the hidden arc */
function hideHandles(g){const a0=(st.hideA-st.hideW/2)*Math.PI/180,a1=(st.hideA+st.hideW/2)*Math.PI/180;
  return[{k:'s',a:a0,x:g.c+g.R*Math.cos(a0),y:g.c+g.R*Math.sin(a0)},{k:'e',a:a1,x:g.c+g.R*Math.cos(a1),y:g.c+g.R*Math.sin(a1)}];}
function hideOverlay(ctx,g,S){const R=g.R,r0=R*((1-st.width)+st.hideD*st.width),a0=(st.hideA-st.hideW/2)*Math.PI/180,a1=(st.hideA+st.hideW/2)*Math.PI/180,z=1/st.vz;
  ctx.save();ctx.beginPath();ctx.arc(g.c,g.c,R*1.9,a0,a1);ctx.arc(g.c,g.c,r0,a1,a0,true);ctx.closePath();ctx.fillStyle='rgba(13,127,120,.16)';ctx.fill();
  for(const[w,col]of[[5*z,'rgba(0,0,0,.55)'],[2.4*z,'#3cc2b8']]){ctx.lineWidth=w;ctx.strokeStyle=col;ctx.beginPath();ctx.arc(g.c,g.c,R,a0,a1);ctx.stroke();}
  for(const h of hideHandles(g)){ctx.beginPath();ctx.arc(h.x,h.y,9*z,0,TAU);ctx.fillStyle='#3cc2b8';ctx.fill();ctx.lineWidth=2*z;ctx.strokeStyle='#fff';ctx.stroke();}
  ctx.restore();}
let hdrag=null;
function hideGrab(e){if(!st.hideOn)return false;const g=geom(cv.width,effPad()),q=toTok(pt(e)),tol=Math.max(18,cv.width/24)/st.vz;
  for(const h of hideHandles(g))if(Math.hypot(q.x-h.x,q.y-h.y)<=tol){hdrag=h.k;return true;}return false;}
function hideDrag(e){const g=geom(cv.width,effPad()),q=toTok(pt(e)),a=Math.atan2(q.y-g.c,q.x-g.c)*180/Math.PI;
  const s0=st.hideA-st.hideW/2,e0=st.hideA+st.hideW/2;let s=hdrag==='s'?a:s0,en=hdrag==='e'?a:e0;
  let w=((en-s)%360+360)%360;w=clamp(w,20,300);if(hdrag==='s')s=en-w;else en=s+w;
  st.hideW=Math.round(w);st.hideA=(((s+w/2)+540)%360)-180;if(SLI.hideW)SLI.hideW.sync();hideChanged();}

/* ===== 06-history.js ===== */
/* ---------- history: one stack for selection, view and ring changes ---------- */
const HIST={a:[],i:-1};
function snap(){return{m:st.mask,s:JSON.stringify(SETTINGS.map(k=>st[k]))};}
/* read-only edit history: short text lines, saved with the token. Repeats of the same kind of step are counted, not listed. */
const LOGMAX=150;st.log=[];
function stepLabel(t){st.lab=t;}
const KEYNAME={ix:'moved picture',iy:'moved picture',zoom:'resized picture',rot:'rotated picture',flip:'flipped picture',pad:'canvas padding',autoFit:'auto-fit canvas',popOn:'pop-out on/off',bgOn:'fill',bg:'fill colour'};
function logStep(prev,s){let t=st.lab;st.lab=null;
  if(!t){const a=JSON.parse(prev.s),b=JSON.parse(s.s),ch=[];SETTINGS.forEach((k,i)=>{if(JSON.stringify(a[i])!==JSON.stringify(b[i])){const n=KEYNAME[k]||(SLI[k]&&SLI[k].label?SLI[k].label.textContent.toLowerCase():'ring '+k);if(!ch.includes(n))ch.push(n);}});
    if(prev.m!==s.m&&!ch.length){const T={select:'Wand',lasso:'Lasso',magnet:'Magnet lasso',brush:'Brush'}[st.tool];t=T?T+(curMode()==='sub'?' removed':' added')+' to the selection':'Selection edited';}t=t||(ch.length?'Changed '+ch.slice(0,4).join(', ')+(ch.length>4?' …':''):'');}
  if(!t)return;const L=st.log,last=L[L.length-1];
  if(last&&last.t===t)last.n++;else{L.push({t,n:1});if(L.length>LOGMAX)L.shift();}}
function logLines(){return st.log.map(e=>e.n>1?e.t+' ×'+e.n:e.t);}
function commit(keep){if(!st.src)return;if(!keep)wand=null;const s=snap(),cur=HIST.a[HIST.i];if(cur&&cur.m===s.m&&cur.s===s.s)return;if(cur&&HIST.i>=0)logStep(cur,s);if(cur)tipDone();
  HIST.a.length=HIST.i+1;HIST.a.push(s);if(HIST.a.length>40)HIST.a.shift();HIST.i=HIST.a.length-1;updHist();autosaveSoon();}
function restore(sn){wand=null;st.mask=sn.m;const v=JSON.parse(sn.s);SETTINGS.forEach((k,i)=>st[k]=v[i]);
  maskChanged();syncUI();thumbsSoon();draw();}
function undo(){if(HIST.i<=0)return toast('Nothing to undo.');HIST.i--;restore(HIST.a[HIST.i]);updHist();}
function redo(){if(HIST.i>=HIST.a.length-1)return toast('Nothing to redo.');HIST.i++;restore(HIST.a[HIST.i]);updHist();}
function updHist(){$('#bUndo2').disabled=HIST.i<=0;$('#bRedo2').disabled=HIST.i>=HIST.a.length-1;$('#bUndo').disabled=HIST.i<=0;$('#bRedo').disabled=HIST.i>=HIST.a.length-1;}
let commitT=0;const commitSoon=()=>{clearTimeout(commitT);commitT=setTimeout(commit,350);};

/* ===== 07-render.js ===== */
/* ---------- compositing ---------- */
function render(ctx,S,o={}){
  ctx.clearRect(0,0,S,S);if(!st.src)return;
  const pad=o.pad??effPad(),g=geom(S,pad),R=g.R,c=g.c,w=R*st.width,ri=R-w,clipR=ri+w*.3,img=picSrc(!!o.hi);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  /* on-screen only: Isolate shows just the pop-out; in Move the pop-out turns see-through so the ring beneath is visible */
  const prev=!o.clean&&st.prev,iso=!o.clean&&st.iso&&!prev,ghost=!o.clean&&!iso&&!prev&&st.tool==='move'&&tab==='image',L=o.layer,RC=iso||L==='art'||L==='pop'?null:ringLayer(S,R,c);
  if(!iso&&L!=='pop'){
    if(st.bgOn&&L!=='ring'){ctx.beginPath();ctx.arc(c,c,clipR,0,TAU);ctx.fillStyle=st.bg;ctx.fill();}
    if(L!=='ring'&&!o.clean&&!prev&&st.vz<1&&!L){ctx.save();ctx.globalAlpha=.3;applyT(ctx,g);ctx.drawImage(img,0,0,st.sw,st.sh);ctx.restore();}
    if(L!=='ring'){ctx.save();ctx.beginPath();ctx.arc(c,c,clipR,0,TAU);ctx.clip();ctx.save();applyT(ctx,g);ctx.drawImage(img,0,0,st.sw,st.sh);ctx.restore();ctx.restore();}
    if(RC)ctx.drawImage(RC,0,0);}
  if(L!=='ring'&&L!=='art'&&(st.popOn||iso||L==='pop')&&st.selCount>0){
    const P=o.hi?hiPop():(refreshPop(),st.popCv);
    if(st.shadow>0&&!iso&&!ghost&&!L){/* the shadow is clipped to the ring: it never darkens the picture or the empty canvas */
      const SH=off(4,S),sx=SH.getContext('2d');sx.globalCompositeOperation='source-over';sx.clearRect(0,0,S,S);
      sx.save();sx.shadowColor='rgba(0,0,0,'+(.6*st.shadow)+')';sx.shadowBlur=R*.05*(.4+st.shadow);sx.shadowOffsetY=R*.02;applyT(sx,g);sx.drawImage(P,0,0,st.sw,st.sh);sx.restore();
      sx.globalCompositeOperation='destination-out';sx.save();applyT(sx,g);sx.drawImage(P,0,0,st.sw,st.sh);sx.restore();
      sx.globalCompositeOperation='destination-in';sx.drawImage(RC,0,0);sx.globalCompositeOperation='source-over';ctx.drawImage(SH,0,0);}
    ctx.save();if(ghost)ctx.globalAlpha=.4;applyT(ctx,g);ctx.drawImage(P,0,0,st.sw,st.sh);ctx.restore();}
  if(!o.clean&&!prev&&st.showFrame&&st.vz<1){/* the edge of the saved image; red where the pop-out leaves it */
    const ov=st.autoFit?null:overflow(effPad()),bad=ov&&Math.max(ov.l,ov.r,ov.t,ov.b)>.002;
    ctx.save();ctx.lineWidth=3.2/st.vz;ctx.strokeStyle='rgba(0,0,0,.55)';ctx.strokeRect(0,0,S,S);ctx.lineWidth=1.5/st.vz;ctx.setLineDash([6/st.vz,4/st.vz]);ctx.strokeStyle=bad?'#ff453a':'#fff';ctx.strokeRect(0,0,S,S);ctx.restore();}
  if(!o.clean){
    if(!prev&&tab==='popout'&&st.sgShow&&!iso)sgOverlay(ctx,g,S);
    if(!prev&&tab==='popout'&&st.showSel&&st.selCount>0&&!iso)selOverlay(ctx,g,S);
    if(!prev&&tab==='popout'&&st.hideOn&&!iso)hideOverlay(ctx,g,S);
    if(st.tool==='brush'&&st.hover&&!st.space){const r=brushR()*g.sc,sub=curMode()==='sub';ctx.save();ctx.beginPath();ctx.arc(st.hover.x,st.hover.y,r,0,TAU);
      ctx.fillStyle=sub?'rgba(255,69,58,.22)':'rgba(48,209,88,.22)';ctx.fill();ctx.lineWidth=2.5/st.vz;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.stroke();ctx.lineWidth=1.2/st.vz;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();}
    {const L=st.lasso||st.magDraw;if(L&&L.pts.length>1){const sub=L.mode==='sub';ctx.save();applyT(ctx,g);ctx.beginPath();L.pts.forEach((p,i)=>i?ctx.lineTo(p.u,p.v):ctx.moveTo(p.u,p.v));ctx.closePath();
      ctx.fillStyle=sub?'rgba(255,69,58,.18)':'rgba(48,209,88,.18)';ctx.fill();ctx.lineJoin='round';
      for(const[w,col]of[[3,'rgba(0,0,0,.65)'],[1.4,'#fff']]){ctx.lineWidth=w/(g.sc*st.vz);ctx.strokeStyle=col;ctx.stroke();}
      if(L.anc)L.anc.forEach((p,i)=>{ctx.beginPath();ctx.arc(p.u,p.v,(i?3.2:5.5)/(g.sc*st.vz),0,TAU);ctx.fillStyle=i?'#fff':'#30d158';ctx.fill();ctx.lineWidth=1.2/(g.sc*st.vz);ctx.strokeStyle='rgba(0,0,0,.7)';ctx.stroke();});
      ctx.restore();}}
    if(!prev&&st.maskView&&st.selCount>=0){refreshSoft();ctx.save();ctx.fillStyle='#000';ctx.fillRect(-1e5,-1e5,2e5,2e5);applyT(ctx,g);ctx.drawImage(st.softCv,0,0,st.sw,st.sh);ctx.restore();}
    if(!prev&&st.kc&&st.tool!=='brush'&&st.tool!=='move'&&document.activeElement===cv){const r=S/45/st.vz;ctx.save();ctx.lineCap='round';
      for(const[w,c]of[[3.2,'rgba(0,0,0,.7)'],[1.5,'#fff']]){ctx.lineWidth=w/st.vz;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(st.kc.x-r,st.kc.y);ctx.lineTo(st.kc.x+r,st.kc.y);ctx.moveTo(st.kc.x,st.kc.y-r);ctx.lineTo(st.kc.x,st.kc.y+r);ctx.stroke();}ctx.restore();}
    if(!prev&&wand&&st.tool==='select'){ctx.save();applyT(ctx,g);const r=S/70/(g.sc*st.vz);ctx.beginPath();ctx.arc(wand.u,wand.v,r,0,TAU);ctx.lineWidth=r*.5;ctx.strokeStyle='rgba(0,0,0,.65)';ctx.stroke();ctx.lineWidth=r*.25;ctx.strokeStyle='#fff';ctx.stroke();
      ctx.beginPath();ctx.arc(wand.u,wand.v,r*.3,0,TAU);ctx.fillStyle='#fff';ctx.fill();ctx.restore();}}
}
let stripe=null;
function stripePat(ctx){if(!stripe){const p=mk();p.width=p.height=16;const x=p.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,16,16);x.fillStyle='#111';
  x.beginPath();x.moveTo(0,8);x.lineTo(8,0);x.lineTo(16,0);x.lineTo(0,16);x.closePath();x.fill();x.beginPath();x.moveTo(16,8);x.lineTo(8,16);x.lineTo(16,16);x.closePath();x.fill();stripe=p;}
  return ctx.createPattern(stripe,'repeat');}
function selOverlay(ctx,g,S){refreshSel();const T=off(2,S),t=T.getContext('2d'),tool=st.tool!=='move';
  if(tool){t.globalCompositeOperation='source-over';t.clearRect(0,0,S,S);t.save();applyT(t,g);t.drawImage(st.selCv,0,0,st.sw,st.sh);t.restore();
    t.globalCompositeOperation='source-in';t.fillStyle='#ff2d55';t.fillRect(0,0,S,S);t.globalCompositeOperation='source-over';
    ctx.save();ctx.globalAlpha=wand?.38:.2;ctx.drawImage(T,0,0);ctx.restore();}
  t.globalCompositeOperation='source-over';t.clearRect(0,0,S,S);
  const lw=Math.max(1.6,S/420)/(g.sc*st.vz);t.save();applyT(t,g);
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])t.drawImage(st.selCv,dx*lw,dy*lw,st.sw,st.sh);t.restore();
  t.globalCompositeOperation='destination-out';t.save();applyT(t,g);t.drawImage(st.selCv,0,0,st.sw,st.sh);t.restore();
  t.globalCompositeOperation='source-in';t.fillStyle=stripePat(t);t.fillRect(0,0,S,S);t.globalCompositeOperation='source-over';
  ctx.save();ctx.globalAlpha=tool?1:.7;ctx.drawImage(T,0,0);ctx.restore();}

/* ---------- canvas sizing + draw loop (pad eases toward its auto-fit target) ---------- */
const cv=$('#cv'),viewCtx=cv.getContext('2d');let queued=false;
function draw(){if(queued)return;queued=true;requestAnimationFrame(frame);}
function frame(){queued=false;let again=false;
  if(st.src&&st.autoFit){
    if(st.fitDirty&&!st.lockPad)recomputeFit();
    const dl=st.padT-st.padCur;
    if(st.snapPad||REDUCED){st.padCur=st.padT;st.snapPad=false;}
    else if(!st.lockPad){if(Math.abs(dl)<.0006)st.padCur=st.padT;else{st.padCur+=dl*.3;again=true;}}}
  const S=cv.width;viewCtx.setTransform(1,0,0,1,0,0);viewCtx.clearRect(0,0,S,S);viewCtx.setTransform(st.vz,0,0,st.vz,st.vx*S,st.vy*S);render(viewCtx,S);viewCtx.setTransform(1,0,0,1,0,0);
  if(tab==='image')fitStatus();
  if(again)draw();miniSoon();stripSoon();}
new ResizeObserver(()=>{const r=cv.getBoundingClientRect(),S=clamp(Math.round(r.width*(devicePixelRatio||1)),200,1400);if(cv.width!==S)cv.width=cv.height=S;draw();}).observe(cv);

/* ---------- view helpers ---------- */
function viewChanged(){st.fitDirty=true;draw();}
/* zoom the picture so the point under the cursor or fingers stays where it is */
function ringPt(q){const g=geom(cv.width,effPad());return{x:(q.x-g.c)/g.R,y:(q.y-g.c)/g.R};}
function setZoomAt(z,q){z=clamp(z,.1,8);const P=ringPt(q),f=z/st.zoom;st.ix=P.x-f*(P.x-st.ix);st.iy=P.y-f*(P.y-st.iy);st.zoom=z;SLI.zoom.sync();hud('Picture '+Math.round(st.zoom*100)+'%');viewChanged();}
function setZoom(z){st.zoom=clamp(z,.1,8);SLI.zoom.sync();hud('Picture '+Math.round(st.zoom*100)+'%');viewChanged();}
/* workspace zoom (Select / Brush): magnifies the screen only, never the exported token */
const viewTool=()=>st.tool!=='move';
function toTok(p){const S=cv.width;return{x:(p.x-st.vx*S)/st.vz,y:(p.y-st.vy*S)/st.vz};}
/* workspace zoom 40% to 800%; zoomed out, the view stays centred and shows the rest of the picture around the token */
function clampView(){st.vz=clamp(st.vz,.4,8);if(st.vz<1){st.vx=st.vy=(1-st.vz)/2;}else{st.vx=clamp(st.vx,1-st.vz,0);st.vy=clamp(st.vy,1-st.vz,0);}$('#viewReset').hidden=Math.abs(st.vz-1)<.001;}
function zoomAt(z,px,py){const S=cv.width,t=toTok({x:px,y:py});st.vz=clamp(z,.4,8);st.vx=(px-t.x*st.vz)/S;st.vy=(py-t.y*st.vz)/S;clampView();hud('View '+Math.round(st.vz*100)+'%');draw();}
function zoomStep(dir){zoomAt(st.vz*(dir>0?1.25:.8),cv.width/2,cv.height/2);}
function zoomKey(dir,big){zoomAt(st.vz*(1+dir*(big?.4:.15)),cv.width/2,cv.height/2);}
function resetWorkspace(){st.vz=1;st.vx=st.vy=0;clampView();draw();}
function stepZoom(dir){setZoom(Math.round(st.zoom/.05+dir)*.05);}
function resetView(){st.vz=1;st.vx=st.vy=0;clampView();st.ix=0;st.iy=0;st.zoom=1;st.rot=0;st.flip=1;SLI.zoom.sync();SLI.rot.sync();viewChanged();}
function brushR(){return st.brush/100*Math.min(st.sw,st.sh)/(2*st.zoom);}

/* ===== 08-pointer.js ===== */
/* ---------- pointer interaction ---------- */
const ptrs=new Map();let drag=null,gest=null,lastPt=null,wheelT=0,selCtx=null,softCtx=null;
function cpt(x,y){const r=cv.getBoundingClientRect(),k=cv.width/r.width;return{x:(x-r.left)*k,y:(y-r.top)*k,k};}
function pt(e){return cpt(e.clientX,e.clientY);}
function imgPt(e){const q=toTok(pt(e));return toImg(geom(cv.width,effPad()),q.x,q.y);}
const curMode=e=>((e&&(e.altKey||((st.tool==='lasso'||st.tool==='magnet')&&e.shiftKey)))||st.alt)?'sub':st.mode;
function startPaint(){refreshSoft();refreshSel();st.mask=st.mask.slice();st.painting=true;lastPt=null;selCtx=st.selCv.getContext('2d');softCtx=st.softCv.getContext('2d');
  if(st.strand)strandSetup();
}
function dab(u,v,r,val){if(st.strand||st.bsoft>0){dabSoft(u,v,r,!val);return;}paintDisc(u,v,r,val);for(const c of[selCtx,softCtx]){c.globalCompositeOperation=val?'source-over':'destination-out';c.fillStyle='#fff';c.beginPath();c.arc(u,v,r,0,TAU);c.fill();c.globalCompositeOperation='source-over';}}
function paintTo(e){const q=imgPt(e),val=curMode(e)==='sub'?0:255,r=brushR();
  if(lastPt){const dx=q.u-lastPt.u,dy=q.v-lastPt.v,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(r/3)));for(let i=1;i<=n;i++)dab(lastPt.u+dx*i/n,lastPt.v+dy*i/n,r,val);}
  else dab(q.u,q.v,r,val);
  flushDirty();lastPt=q;if(val&&!st.selCount)st.selCount=1;st.popDirty=true;draw();}
/* lasso: the drawn outline is closed and filled into the selection when the pointer is released */
function lassoApply(L0){const L=L0||st.lasso;st.lasso=null;if(!L||L.pts.length<3){draw();return;}
  const P=L.pts;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of P){x0=Math.min(x0,p.u);y0=Math.min(y0,p.v);x1=Math.max(x1,p.u);y1=Math.max(y1,p.v);}
  const B=bounds();x0=Math.max(B.x0,Math.floor(x0));y0=Math.max(B.y0,Math.floor(y0));x1=Math.min(B.x1,Math.ceil(x1)+1);y1=Math.min(B.y1,Math.ceil(y1)+1);
  const w=x1-x0,h=y1-y0;if(w<2||h<2){draw();return;}
  const c=mk();c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();P.forEach((p,i)=>i?x.lineTo(p.u-x0,p.v-y0):x.moveTo(p.u-x0,p.v-y0));x.closePath();x.fill();
  const d=x.getImageData(0,0,w,h).data,m=st.mask.slice(),val=L.mode==='sub'?0:255,W=st.sw;let any=false;
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){if(d[(yy*w+xx)*4+3]>=128){m[(y0+yy)*W+x0+xx]=val;any=true;}}
  if(!any){draw();return;}
  st.mask=m;maskChanged();st.popDirty=true;draw();commit();}
function endPaint(){flushDirty();st.painting=false;maskChanged();commit();draw();}
cv.addEventListener('pointerdown',e=>{if(!st.src)return;if(e.pointerType==='mouse'&&e.button!==0)return;
  cv.focus({preventScroll:true});st.kc=null;
  dismissCoach(true);cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];gest={d:Math.hypot(a.x-b.x,a.y-b.y),z:st.zoom,vz:st.vz,tok:toTok(cpt((a.x+b.x)/2,(a.y+b.y)/2)),ix:st.ix,iy:st.iy};gest.P=ringPt(gest.tok);drag=null;if(st.lasso||st.mag){st.lasso=null;magCancel();draw();}if(!viewTool())st.lockPad=true;
    if(st.painting)endPaint();return;}
  if(tab==='popout'&&!st.space&&hideGrab(e)){cv.classList.add('grabbing');return;}
  if(st.tool==='move'||st.space){const vw=st.space&&viewTool()&&st.vz>1;drag={x:e.clientX,y:e.clientY,view:vw};if(!vw)st.lockPad=true;cv.classList.add('grabbing');}
  else if(st.tool==='select'){const q=imgPt(e);wandStart(q.u,q.v,curMode(e));}
  else if(st.tool==='lasso'){const q=imgPt(e);st.lasso={pts:[q],mode:curMode(e)};draw();}
  else if(st.tool==='magnet'){magDown(e);}
  else{startPaint();paintTo(e);}});
cv.addEventListener('pointermove',e=>{
  if(st.tool==='brush'){st.hover=toTok(pt(e));if(!ptrs.has(e.pointerId))draw();}
  if(st.mag&&!ptrs.has(e.pointerId)){magMove(e);return;}
  if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(hdrag){hideDrag(e);return;}
  if(st.mag){magMove(e);return;}
  if(ptrs.size===2&&gest){const[a,b]=[...ptrs.values()],ratio=Math.hypot(a.x-b.x,a.y-b.y)/gest.d;
    if(viewTool()){const m=cpt((a.x+b.x)/2,(a.y+b.y)/2),S=cv.width;st.vz=clamp(gest.vz*ratio,.4,8);st.vx=(m.x-gest.tok.x*st.vz)/S;st.vy=(m.y-gest.tok.y*st.vz)/S;clampView();hud('View '+Math.round(st.vz*100)+'%');draw();}
    else{const z=clamp(gest.z*ratio,.1,8),P=ringPt(toTok(cpt((a.x+b.x)/2,(a.y+b.y)/2))),f=z/gest.z;   /* the picture point between your fingers stays under them, and two-finger drags pan */
      st.ix=P.x-f*(gest.P.x-gest.ix);st.iy=P.y-f*(gest.P.y-gest.iy);st.zoom=z;SLI.zoom.sync();hud('Picture '+Math.round(st.zoom*100)+'%');viewChanged();}
    return;}
  if(st.lasso){const q=imgPt(e),l=st.lasso.pts[st.lasso.pts.length-1];if(Math.hypot(q.u-l.u,q.v-l.v)>=Math.max(1,st.sw/600)){st.lasso.pts.push(q);draw();}return;}
  if(st.painting)paintTo(e);
  else if(drag){const p=pt(e),S=cv.width;
    if(drag.view){st.vx+=(e.clientX-drag.x)*p.k/S;st.vy+=(e.clientY-drag.y)*p.k/S;clampView();draw();}
    else{const R=S*(.5-effPad())*st.vz;st.ix+=(e.clientX-drag.x)*p.k/R;st.iy+=(e.clientY-drag.y)*p.k/R;viewChanged();}
    drag={x:e.clientX,y:e.clientY,view:drag.view};}});
const endP=e=>{if(!ptrs.has(e.pointerId))return;const moved=drag||gest||hdrag;if(hdrag){hdrag=null;stepLabel('Hide a side: turned');}ptrs.delete(e.pointerId);if(ptrs.size<2)gest=null;drag=null;cv.classList.remove('grabbing');
  if(st.painting)endPaint();
  if(st.lasso)lassoApply();
  if(st.mag)magUp(e);
  if(!ptrs.size){st.lockPad=false;st.fitDirty=true;draw();if(moved)commit();}};
cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',endP);
cv.addEventListener('pointerleave',()=>{st.hover=null;draw();});
cv.addEventListener('wheel',e=>{if(!st.src)return;
  e.preventDefault();const dz=Math.exp(-e.deltaY*(Math.abs(e.deltaY)<30?.01:.0025));
  if(viewTool()){const p=pt(e);zoomAt(st.vz*dz,p.x,p.y);return;}   /* selection steps: the wheel zooms the view; Move: it zooms the picture */
  st.lockPad=true;setZoomAt(st.zoom*dz,toTok(pt(e)));
  clearTimeout(wheelT);wheelT=setTimeout(()=>{st.lockPad=false;st.fitDirty=true;draw();commit();},350);},{passive:false});

/* drag & drop + paste */
let dragDepth=0;const board=$('#board');
addEventListener('dragenter',e=>{if([...(e.dataTransfer?.types||[])].includes('Files')){dragDepth++;board.classList.add('drop');}});
addEventListener('dragleave',()=>{dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)board.classList.remove('drop');});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dragDepth=0;board.classList.remove('drop');openFile(e.dataTransfer.files[0]);});
addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));if(f){e.preventDefault();openFile(f);}});

/* ===== 08a-magnetic.js ===== */
/* ---------- magnetic lasso: the outline is a least-effort path through the picture's edges (live-wire) ----------
   Hold and drag along an edge (release closes the outline), or click to place points and finish with Enter / Finish.
   Costs come from the colour gradient, so the line prefers to run along strong edges.
   The line may only wander a short way (the "reach") from where the cursor actually went, and the cursor only snaps to a clear edge that is
   very close to it. Edges farther away are ignored, so you can always draw an area next to a strong edge. */
let mgrad=null;
function magGrad(){if(mgrad&&mgrad.d===st.sdata)return mgrad;const W=st.sw,H=st.sh,d=st.sdata,g=new Uint8Array(W*H);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;let m=0;
    for(let c=0;c<3;c++){const a=(j)=>d[j*4+c],gx=a(i+1)*2+a(i+1-W)+a(i+1+W)-a(i-1)*2-a(i-1-W)-a(i-1+W),gy=a(i+W)*2+a(i+W-1)+a(i+W+1)-a(i-W)*2-a(i-W-1)-a(i-W+1),v=(Math.abs(gx)+Math.abs(gy))/8;if(v>m)m=v;}
    g[i]=m>255?255:m;}
  const h=new Uint32Array(256);for(let i=0;i<g.length;i+=3)h[g[i]]++;let n=0,tot=Math.ceil(g.length/3),cap=24;for(let v=0;v<256;v++){n+=h[v];if(n>=tot*.97){cap=Math.max(24,v);break;}}
  const min=Math.max(20,Math.round(cap*.4)),lut=new Float32Array(256);   /* below min an edge is texture: it costs the same as flat ground, so the line is never lured onto it */
  for(let v=0;v<256;v++){const t=v<min?0:Math.min(1,(v-min)/Math.max(1,cap-min));lut[v]=.03+(1-t)*(1-t);}
  return mgrad={d:st.sdata,g,lut,min};}
/* Shortest path from pixel a to pixel b, allowed only through pixels within `reach` of the guide line (where the cursor went).
   Straying from the guide costs extra (quadratically), so on flat ground the line follows your hand and only a clear edge pulls it away.
   Scratch arrays are reused between calls and only the touched cells are reset, so it stays cheap while the mouse moves. */
let MR=null,mhp=new Int32Array(4096),mhk=new Float32Array(4096);
function magRoute(a,b,guide,reach){const W=st.sw,H=st.sh,N=W*H,G=magGrad();
  if(!MR||MR.N!==N)MR={N,dist:new Float32Array(N).fill(1e30),prev:new Int32Array(N).fill(-1),mark:new Uint8Array(N),gd:new Float32Array(N)};
  const{dist,prev,mark,gd}=MR,cells=[],R=reach,r2=R*R,stepLen=Math.max(1,R/3);
  const disc=(cx,cy)=>{const x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(W-1,Math.ceil(cx+R)),y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(H-1,Math.ceil(cy+R));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const d2=(x-cx)*(x-cx)+(y-cy)*(y-cy);if(d2<=r2){const i=y*W+x;if(!mark[i]){mark[i]=1;cells.push(i);gd[i]=d2;}else if(d2<gd[i])gd[i]=d2;}}};   /* gd: squared distance to the guide */
  for(let k=0;k<guide.length;k++){const p=guide[k];disc(p.u,p.v);
    if(k){const q=guide[k-1],dx=p.u-q.u,dy=p.v-q.v,n=Math.ceil(Math.hypot(dx,dy)/stepLen);for(let t=1;t<n;t++)disc(q.u+dx*t/n,q.v+dy*t/n);}}
  disc(a.u,a.v);disc(b.u,b.v);
  const s=clamp(a.v,0,H-1)*W+clamp(a.u,0,W-1),t=clamp(b.v,0,H-1)*W+clamp(b.u,0,W-1);
  let hn=0;
  const heapPush=(i,k)=>{if(hn>=mhp.length){const p2=new Int32Array(hn*2),k2=new Float32Array(hn*2);p2.set(mhp);k2.set(mhk);mhp=p2;mhk=k2;}
    let p=hn++;while(p>0){const q=(p-1)>>1;if(mhk[q]<=k)break;mhp[p]=mhp[q];mhk[p]=mhk[q];p=q;}mhp[p]=i;mhk[p]=k;};
  const pop=()=>{const r=mhp[0];hn--;const ki=mhp[hn],kk=mhk[hn];let p=0;while(true){let c=p*2+1;if(c>=hn)break;if(c+1<hn&&mhk[c+1]<mhk[c])c++;if(mhk[c]>=kk)break;mhp[p]=mhp[c];mhk[p]=mhk[c];p=c;}mhp[p]=ki;mhk[p]=kk;return r;};
  dist[s]=0;heapPush(s,0);
  while(hn){const k0=mhk[0],i=pop();if(k0>dist[i])continue;if(i===t)break;const ix=i%W,iy=(i/W)|0,di=dist[i];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=ix+dx,ny=iy+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(!mark[j])continue;
      const nd=di+G.lut[G.g[j]]*(dx&&dy?1.414:1)*(1+6*gd[j]/r2);if(nd<dist[j]){dist[j]=nd;prev[j]=i;heapPush(j,nd);}}}
  const out=[];if(dist[t]<1e29){let i=t;while(i>=0){out.push({u:i%W+.5,v:((i/W)|0)+.5});i=prev[i];}out.reverse();}
  else out.push({u:a.u+.5,v:a.v+.5},{u:b.u+.5,v:b.v+.5});   /* cannot happen with a connected corridor; draw a straight line rather than nothing */
  for(const i of cells){dist[i]=1e30;prev[i]=-1;mark[i]=0;gd[i]=0;}
  return out;}
/* move the cursor onto a clear edge that is very close to it; nearer edges win, and weak texture is ignored */
function magSnap(q,r){const W=st.sw,H=st.sh,G=magGrad(),cx=Math.round(q.u),cy=Math.round(q.v);let bx=cx,by=cy,bs=0;
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=cx+dx,y=cy+dy;if(x<1||y<1||x>=W-1||y>=H-1)continue;const dd=Math.hypot(dx,dy);if(dd>r)continue;
    const g=G.g[y*W+x];if(g<G.min)continue;const f=1-dd/(r+1),sc=g*f*f;if(sc>bs){bs=sc;bx=x;by=y;}}
  return{u:clamp(bx,0,W-1),v:clamp(by,0,H-1)};}
/* sizes are set by what you see on screen: snap = how close the cursor must be to an edge, reach = how far the line may stray from your path (both in picture pixels) */
function magScale(){const g=geom(cv.width,effPad()),S=cv.width/g.sc/st.vz,k=S/cv.width;return{snap:clamp(Math.round(7*k),1,30),reach:clamp(Math.round(16*k),3,70),auto:Math.max(24,Math.round(S*.14)),close:S*.025};}
const magPx=p=>({u:Math.floor(p.u),v:Math.floor(p.v)});   /* an anchor (pixel centre) as a pixel */
function magDown(e){const sc=magScale(),raw=imgPt(e),q=magSnap(raw,sc.snap);
  if(st.mag){/* click mode: closing click near the start, otherwise a new point at the end of the live path */
    const m=st.mag;m.down={x:e.clientX,y:e.clientY};m.moved=false;m.press=true;m.mode=curMode(e);return;}
  st.mag={mode:curMode(e),fixed:[{u:q.u+.5,v:q.v+.5}],anc:[{u:q.u+.5,v:q.v+.5}],path:[],cur:q,raw,trail:[],down:{x:e.clientX,y:e.clientY},moved:false,press:true,click:false};magSync();}
/* live path: from the last anchor to the cursor, only near where the cursor has been (the trail while dragging, a straight line in click mode) */
function magPath(){const m=st.mag,a=m.anc[m.anc.length-1],guide=[{u:a.u,v:a.v}];if(!m.click)guide.push(...m.trail);guide.push(m.raw);
  return magRoute(magPx(a),m.cur,guide,magScale().reach);}
function magMove(e){const m=st.mag;if(!m)return;const sc=magScale();
  if(m.press&&Math.hypot(e.clientX-m.down.x,e.clientY-m.down.y)>5)m.moved=true;
  if(!m.press&&!m.click)return;
  const raw=imgPt(e);m.raw=raw;m.cur=magSnap(raw,sc.snap);
  if(m.press&&m.moved&&!m.click){const l=m.trail.length?m.trail[m.trail.length-1]:m.anc[m.anc.length-1];if(Math.hypot(raw.u-l.u,raw.v-l.v)>=Math.max(1,sc.reach/3))m.trail.push(raw);}
  m.path=magPath();
  if(m.path.length>sc.auto*1.5&&(m.press&&m.moved||m.click)){/* keep the older part of the line, start a new live segment from a point behind the cursor */
    const keep=Math.round(sc.auto*.5),idx=m.path.length-1-keep,p=m.path[idx];
    m.fixed.push(...m.path.slice(1,idx+1));m.anc.push({u:p.u,v:p.v});
    let j=-1,bd=1e30;m.trail.forEach((t,n)=>{const dd=Math.hypot(t.u-p.u,t.v-p.v);if(dd<bd){bd=dd;j=n;}});m.trail=j>=0?m.trail.slice(j+1):[];   /* the trail after the new anchor */
    m.path=magPath();}
  magSync();}
function magUp(e){const m=st.mag;if(!m||!m.press)return;m.press=false;
  if(m.moved){magMove(e);magFinish();return;}
  /* a click: place a point (or close when clicking the first one) */
  const sc=magScale(),raw=imgPt(e),q=magSnap(raw,sc.snap),a0=m.anc[0];
  if(m.click&&m.anc.length>=2&&Math.hypot(q.u-a0.u,q.v-a0.v)<=sc.close){magFinish();return;}
  if(!m.click){m.click=true;magSync();return;}
  m.raw=raw;m.cur=q;m.path=magPath();m.fixed.push(...m.path.slice(1));m.anc.push({u:q.u+.5,v:q.v+.5});m.trail=[];m.path=[];magSync();}
function magPts(){const m=st.mag;return m.fixed.concat(m.path.slice(1));}
function magSync(){const m=st.mag;if(!m){st.magDraw=null;}else{st.magDraw={pts:magPts(),mode:m.mode,anc:m.anc};}
  for(const id of['magDone','magBack','magCancel']){const b=$('#'+id);if(b)b.hidden=!(m&&m.click);}const h=$('#magHint');if(h)h.hidden=!!(m&&m.click);draw();}
function magBack(){const m=st.mag;if(!m||!m.click)return;
  if(m.anc.length<=1){magCancel();draw();return;}
  m.anc.pop();const a=m.anc[m.anc.length-1];const at=m.fixed.findIndex((p,i)=>i&&Math.abs(p.u-a.u)<.6&&Math.abs(p.v-a.v)<.6);if(at>=0)m.fixed.length=at+1;
  m.trail=[];m.path=magPath();magSync();}
function magCancel(){if(st.mag||st.magDraw){st.mag=null;st.magDraw=null;const h=$('#magHint');if(h)h.hidden=false;for(const id of['magDone','magBack','magCancel']){const b=$('#'+id);if(b)b.hidden=true;}}}
function magFinish(){const m=st.mag;if(!m)return;let pts=magPts();
  /* close with a snapped line back to the start where it is close enough, otherwise straight */
  const last=m.anc[m.anc.length-1],a0=m.anc[0];
  if(Math.hypot(last.u-a0.u,last.v-a0.v)>1){const c=magRoute(magPx(last),magPx(a0),[last,a0],magScale().reach);pts=pts.concat(c.slice(1));}
  const L={pts,mode:m.mode};magCancel();if(pts.length>=3)lassoApply(L);else draw();}
$('#magDone').onclick=magFinish;$('#magBack').onclick=magBack;$('#magCancel').onclick=()=>{magCancel();draw();};

/* ===== 09-image-load.js ===== */
/* ---------- image loading ---------- */
function loadCanvas(full,info){
  const k=Math.min(1,WORK_MAX/Math.max(full.width,full.height)),s=k<1?mk():full;
  if(k<1){s.width=Math.max(1,Math.round(full.width*k));s.height=Math.max(1,Math.round(full.height*k));const x=s.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(full,0,0,s.width,s.height);}
  st.full=full;st.src=s;st.sw=s.width;st.sh=s.height;st.embed=null;
  st.sdata=s.getContext('2d',{willReadFrequently:true}).getImageData(0,0,s.width,s.height).data;
  st.mask=new Uint8Array(s.width*s.height);maskChanged();
  st.pal=extractPalette(s);renderPalette();
  Object.assign(st,ADJ_DEFAULT,HIDE_DEF,{ix:0,iy:0,zoom:1,rot:0,flip:1,snapPad:true,vz:1,vx:0,vy:0,eReach:edgeReachDefault(),gap:0,autoSens:50,autoShrink:0});eSess=null;wand=null;clampView();
  $('#srcInfo').textContent=info;
  HIST.a=[];HIST.i=-1;st.log=[];st.lab=null;updHist();sgClose();}
function loadFile(f){
  if(f.size>LIMITS.file)return toast('That file is too large (limit about 120 MB).');
  busy(1,'Loading image…');const url=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{URL.revokeObjectURL(url);if(im.naturalWidth*im.naturalHeight>LIMITS.imagePixels){busy(-1);return toast('That picture is too large (limit about 50 megapixels).');}
    const k=Math.min(1,FULL_MAX/Math.max(im.naturalWidth,im.naturalHeight)),c=mk();
    c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);
    loadCanvas(c,f.name+' · '+im.naturalWidth+'×'+im.naturalHeight+' px'+(k<1?' (kept at '+c.width+'×'+c.height+' for export)':'')+'.');
    {const base=(f.name||'').replace(/\.[^.]*$/,'').replace(/[\\/:*?"<>|]+/g,'').trim().slice(0,70);
     if(base&&!/^(image|blob|unnamed)$/i.test(base))$('#fname').value=base+'-token';}
    st.zoom=clamp((1-st.width)*Math.min(st.sw,st.sh)/Math.hypot(st.sw,st.sh),.1,8);   /* start with the whole picture inside the ring; zoom in on the part you want */
    st.popOn=true;syncUI();commit();draw();busy(-1);dismissCoach(true);setTab('image');
    st.sgPending=true;};
  im.onerror=()=>{busy(-1);toast('Could not read that image.');};im.src=url;}
/* A point inside the sample picture's hat, so the first view already shows a pop-out. It belongs to the art drawn below. */
const SAMPLE_HAT={x:420,y:250};
function loadSample(){
  loadCanvas(sampleArt(),'Sample art. Use Open, drop an image on the preview, or paste one with Ctrl/⌘+V.');
  Object.assign(st,START_VIEW);
  const sel=wandSel(SAMPLE_HAT.x,SAMPLE_HAT.y),m=new Uint8Array(st.mask.length);for(let i=0;i<m.length;i++)if(sel[i])m[i]=255;
  st.mask=m;maskChanged();}
function sampleArt(){
  const c=mk();c.width=c.height=800;const x=c.getContext('2d');
  const bg=x.createLinearGradient(0,0,0,800);bg.addColorStop(0,'#1e1b4b');bg.addColorStop(.6,'#7a3f7a');bg.addColorStop(1,'#f59e6b');x.fillStyle=bg;x.fillRect(0,0,800,800);
  x.fillStyle='#fff7d6';for(let i=0;i<60;i++){const px=(Math.sin(i*91.7)*.5+.5)*800,py=(Math.sin(i*37.3+2)*.5+.5)*420;x.globalAlpha=.4+.5*((i*7)%5)/5;x.beginPath();x.arc(px,py,1+(i%3),0,TAU);x.fill();}x.globalAlpha=1;
  x.fillStyle='#6b3fa0';x.beginPath();x.ellipse(400,830,340,210,0,0,TAU);x.fill();
  x.fillStyle='#f0c9a0';x.beginPath();x.arc(405,440,105,0,TAU);x.fill();
  x.fillStyle='#e3ac82';x.beginPath();x.arc(405,468,17,0,TAU);x.fill();
  x.fillStyle='#2a2438';x.beginPath();x.arc(365,435,8,0,TAU);x.arc(447,435,8,0,TAU);x.fill();
  x.fillStyle='#f2efe9';x.beginPath();x.moveTo(300,478);x.quadraticCurveTo(300,700,410,775);x.quadraticCurveTo(515,700,520,478);x.quadraticCurveTo(410,540,300,478);x.fill();
  x.fillStyle='#2f4aa8';x.beginPath();x.moveTo(228,338);x.quadraticCurveTo(370,160,432,10);x.quadraticCurveTo(472,170,585,338);x.closePath();x.fill();
  x.beginPath();x.ellipse(406,338,252,42,0,0,TAU);x.fill();
  return c;}

/* ===== 10-project-file.js ===== */
/* ---------- editable project inside the exported PNG (private chunk "tkWs") ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC[(c^u8[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
function b64enc(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s);}
function b64dec(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
function rleDec(u8,len){const m=new Uint8Array(len);let p=0,i=0,cur=0;
  while(i<u8.length&&p<len){let n=0,sh=0,b;do{b=u8[i++];n+=(b&127)*Math.pow(2,sh);sh+=7;}while((b&128)&&i<u8.length&&sh<35);if(cur)m.fill(255,p,Math.min(len,p+n));p+=n;cur^=1;}return m;}
/* 8-bit mask: 5 bits per pixel (32 levels) in runs, so soft edges stay compact */
function rle8Enc(m){const out=[],n=m.length;let i=0;
  while(i<n){const v=m[i]>>3;let j=i+1;while(j<n&&(m[j]>>3)===v)j++;out.push(v);let r=j-i;while(r>127){out.push(r&127|128);r>>>=7;}out.push(r);i=j;}
  return Uint8Array.from(out);}
function rle8Dec(u8,len){const m=new Uint8Array(len);let p=0,i=0;
  while(i<u8.length&&p<len){const v=u8[i++]&31;let n=0,sh=0,b;do{b=u8[i++];n+=(b&127)*Math.pow(2,sh);sh+=7;}while((b&128)&&i<u8.length&&sh<35);
    if(v)m.fill((v<<3)|(v>>2),p,Math.min(len,p+n));p+=n;}return m;}
function resampleMask(m,w,h){const o=new Uint8Array(st.sw*st.sh);
  for(let y=0;y<st.sh;y++){const sy=Math.min(h-1,Math.floor(y/st.sh*h));for(let x=0;x<st.sw;x++)o[y*st.sw+x]=m[sy*w+Math.min(w-1,Math.floor(x/st.sw*w))];}return o;}
/* Editable saves keep only what can be seen: the frame of the saved token, mapped back into the source picture, plus 10% around it. */
function embedCrop(){const S=1024,g=geom(S,exportPad()),W=st.sw,H=st.sh;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const[a,b]of[[0,0],[S,0],[S,S],[0,S]]){const m=toImg(g,a,b);x0=Math.min(x0,m.u);x1=Math.max(x1,m.u);y0=Math.min(y0,m.v);y1=Math.max(y1,m.v);}
  const mx=(x1-x0)*.1,my=(y1-y0)*.1;
  x0=Math.max(0,Math.floor(x0-mx));y0=Math.max(0,Math.floor(y0-my));x1=Math.min(W,Math.ceil(x1+mx));y1=Math.min(H,Math.ceil(y1+my));
  if(x1-x0<16||y1-y0<16||!isFinite(x0+x1+y0+y1))return{x:0,y:0,w:W,h:H};
  return{x:x0,y:y0,w:x1-x0,h:y1-y0};}
/* settings that keep the picture exactly where it was after the source is cut down to the crop (all offsets are in ring radii) */
function cropSettings(r){const W=st.sw,H=st.sh,f=2/Math.min(W,H)*st.zoom,a=f*(r.x+r.w/2-W/2)*st.flip,b=f*(r.y+r.h/2-H/2),co=Math.cos(st.rot),si=Math.sin(st.rot);
  return{ix:st.ix+a*co-b*si,iy:st.iy+a*si+b*co,zoom:st.zoom*Math.min(r.w,r.h)/Math.min(W,H)};}
function cropMask(r){if(r.w===st.sw&&r.h===st.sh)return st.mask;const m=new Uint8Array(r.w*r.h);for(let y=0;y<r.h;y++)m.set(st.mask.subarray((r.y+y)*st.sw+r.x,(r.y+y)*st.sw+r.x+r.w),y*r.w);return m;}
async function embedImage(){const r=embedCrop(),key=r.x+','+r.y+','+r.w+','+r.h;
  if(st.embed&&st.embed.key===key)return{...st.embed,crop:r};
  let alpha=false;const d=st.sdata,W=st.sw;
  for(let y=r.y;y<r.y+r.h&&!alpha;y++)for(let x=r.x;x<r.x+r.w;x++)if(d[(y*W+x)*4+3]<250){alpha=true;break;}
  const k=st.full.width/st.sw,cropX=Math.round(r.x*k),fy=Math.round(r.y*k),fw=Math.max(1,Math.min(st.full.width-cropX,Math.round(r.w*k))),fh=Math.max(1,Math.min(st.full.height-fy,Math.round(r.h*k)));
  const c=mk();c.width=fw;c.height=fh;const x=c.getContext('2d');if(!alpha){x.fillStyle='#fff';x.fillRect(0,0,fw,fh);}x.drawImage(st.full,cropX,fy,fw,fh,0,0,fw,fh);
  let blob=await new Promise(res=>c.toBlob(res,'image/webp',.92));
  if(!blob||blob.type!=='image/webp')blob=await new Promise(res=>c.toBlob(res,alpha?'image/png':'image/jpeg',.92));
  st.embed={key,type:blob.type,bytes:new Uint8Array(await blob.arrayBuffer())};return{...st.embed,crop:r};}
function buildChunk(meta,img){const j=new TextEncoder().encode(JSON.stringify(meta)),data=new Uint8Array(4+j.length+img.length);
  new DataView(data.buffer).setUint32(0,j.length);data.set(j,4);data.set(img,4+j.length);
  const out=new Uint8Array(12+data.length),dv=new DataView(out.buffer);dv.setUint32(0,data.length);out.set([0x74,0x6b,0x57,0x73],4);out.set(data,8);
  dv.setUint32(8+data.length,crc32(out.subarray(4,8+data.length)));return out;}
function injectChunk(png,chunk){const at=png.length-12,out=new Uint8Array(png.length+chunk.length);out.set(png.subarray(0,at));out.set(chunk,at);out.set(png.subarray(at),at+chunk.length);return out;}
/* Everything read from a file is untrusted: sizes are checked, the CRC must match, and every setting is validated. */
const LIMITS={file:120e6,json:8e6,maskPixels:16.8e6,imagePixels:50e6};
const NUM=(a,b)=>v=>typeof v==='number'&&isFinite(v)?clamp(v,a,b):undefined;
const BOOL=v=>typeof v==='boolean'?v:undefined;
const COLOR=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():undefined;
const STR=n=>v=>typeof v==='string'?v.slice(0,n):undefined;
const SCHEMA={ix:NUM(-6,6),iy:NUM(-6,6),zoom:NUM(.005,8),rot:NUM(-12.6,12.6),flip:v=>v===-1||v===1?v:undefined,bgOn:BOOL,bg:COLOR,autoFit:BOOL,pad:NUM(0,.45),popOn:BOOL,
  feather:NUM(0,12),shadow:NUM(0,1),formula:v=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(PAT,v)?v:undefined,color:COLOR,accent:COLOR,width:NUM(.04,.3),count:NUM(0,90),depth:NUM(0,1),
  tex:v=>typeof v==='string'?fixTex(v):undefined,texAmt:NUM(0,1),texDens:NUM(.4,5),seed:v=>Number.isInteger(v)?clamp(v,0,1e9):undefined,eCol:COLOR,gradOn:BOOL,g1:COLOR,g2:COLOR,
  gAng:NUM(-12.6,12.6),gMid:NUM(.05,.95),colorKey:STR(40),lAng:NUM(-12.6,12.6),lInt:NUM(0,1.5),texRot:NUM(-12.6,12.6),lineW:NUM(.01,.4),eAmt:NUM(1,24),eLen:NUM(.2,2),
  hideOn:BOOL,hideA:NUM(-180,180),hideW:NUM(20,300),hideD:NUM(0,1),bri:NUM(-100,100),con:NUM(-100,100),sat:NUM(-100,100),defr:NUM(0,1),bgC:COLOR,bgAuto:BOOL};
function sanitizeSettings(o){const out={};if(!o||typeof o!=='object')return out;
  for(const k of SETTINGS){if(!Object.prototype.hasOwnProperty.call(o,k))continue;const v=SCHEMA[k]?SCHEMA[k](o[k]):undefined;if(v!==undefined)out[k]=v;}return out;}
function validMeta(meta){const M=meta&&meta.mask;
  if(!meta||meta.app!=='token-workshop'||!meta.img||!M||!meta.settings||typeof meta.settings!=='object')return false;
  if(!['image/png','image/jpeg','image/webp'].includes(meta.img.type))return false;
  return Number.isInteger(M.w)&&Number.isInteger(M.h)&&M.w>=1&&M.h>=1&&M.w*M.h<=LIMITS.maskPixels&&((typeof M.rle==='string'&&M.rle.length<=M.w*M.h*2+16)||(typeof M.rle8==='string'&&M.rle8.length<=M.w*M.h*3+16));}
/* payload = 4-byte JSON length, JSON, then the source picture; shared by the PNG chunk and the WebP chunk */
function parsePayload(pl){if(pl.length<4)return null;const jl=new DataView(pl.buffer,pl.byteOffset,pl.byteLength).getUint32(0);if(jl>LIMITS.json||4+jl>pl.length)return null;
  let meta;try{meta=JSON.parse(new TextDecoder().decode(pl.subarray(4,4+jl)));}catch(e){return null;}
  if(!validMeta(meta))return null;return{meta,img:pl.subarray(4+jl)};}
/* WebP: RIFF container, our data lives in an extra "TKWS" chunk (decoders ignore unknown chunks) */
function readWebpProject(u8){const t=(i)=>String.fromCharCode(u8[i],u8[i+1],u8[i+2],u8[i+3]);
  if(!u8||u8.length<20||u8.length>LIMITS.file||t(0)!=='RIFF'||t(8)!=='WEBP')return null;
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);let p=12;
  while(p+8<=u8.length){const len=dv.getUint32(p+4,true);if(len>u8.length-p-8)return null;
    if(t(p)==='TKWS')return parsePayload(u8.subarray(p+8,p+8+len));
    p+=8+len+(len&1);}
  return null;}
function readProject(u8){if(!u8||u8.length<20||u8.length>LIMITS.file||u8[0]!==0x89||u8[1]!==0x50||u8[2]!==0x4e||u8[3]!==0x47)return null;
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);let p=8;
  while(p+12<=u8.length){const len=dv.getUint32(p),type=String.fromCharCode(u8[p+4],u8[p+5],u8[p+6],u8[p+7]);
    if(len>u8.length-p-12)return null;
    if(type==='tkWs'){
      if(crc32(u8.subarray(p+4,p+8+len))!==dv.getUint32(p+8+len)||len<4)return null;
      return parsePayload(u8.subarray(p+8,p+8+len));}
    if(type==='IEND')break;p+=12+len;}
  return null;}
async function restoreProject({meta,img},msg){busy(1,'Opening project…');
  try{const url=URL.createObjectURL(new Blob([img],{type:meta.img.type})),im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url;});URL.revokeObjectURL(url);
    if(im.naturalWidth*im.naturalHeight>LIMITS.imagePixels)throw new Error('image too large');
    const c=mk();c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);
    loadCanvas(c,'Restored from a saved token · '+c.width+'×'+c.height+' px.');
    Object.assign(st,RING_DEFAULT,sanitizeSettings(meta.settings));
    if(!PAT[st.formula])st.formula='plain';
    const M=meta.mask,m=typeof M.rle8==='string'?rle8Dec(b64dec(M.rle8),M.w*M.h):rleDec(b64dec(M.rle),M.w*M.h);st.mask=(M.w===st.sw&&M.h===st.sh)?m:resampleMask(m,M.w,M.h);maskChanged();
    st.log=Array.isArray(meta.history)?meta.history.slice(-LOGMAX).filter(x=>typeof x==='string').map(x=>{const q=/^(.*) ×(\d+)$/.exec(x.slice(0,100));return q?{t:q[1],n:Math.min(9999,+q[2])}:{t:x.slice(0,100),n:1};}):[];
    st.log.push({t:'Reopened from a saved token',n:1});
    st.padCur=st.pad;st.snapPad=true;syncUI();commit();thumbsSoon();draw();setTab('image');dismissCoach(true);toast(msg||'Project restored. Everything is editable again.');
  }catch(e){toast('Could not read the project data in that file.');}finally{busy(-1);}}
let pendingOpen=null;
async function openFile(f){if(!f)return;if(!f.type.startsWith('image/'))return toast('That file is not an image.');
  if(f.type==='image/png'||f.type==='image/webp'){try{const b=new Uint8Array(await f.arrayBuffer()),pr=f.type==='image/png'?readProject(b):readWebpProject(b);
    if(pr){pendingOpen={f,pr,url:URL.createObjectURL(f)};$('#impPrev').src=pendingOpen.url;$('#importDlg').showModal();return;}}catch(e){}}
  loadFile(f);}
$('#importDlg').addEventListener('close',()=>{if(pendingOpen)URL.revokeObjectURL(pendingOpen.url);});
$('#impProject').onclick=()=>{const p=pendingOpen;$('#importDlg').close();restoreProject(p.pr);};
$('#impPlain').onclick=()=>{const p=pendingOpen;$('#importDlg').close();loadFile(p.f);};
$('#impCancel').onclick=()=>$('#importDlg').close();

/* ===== 11-ui-controls.js ===== */
/* ---------- image palette ---------- */
function extractPalette(c0){const N=48,c=mk();c.width=c.height=N;const x=c.getContext('2d');x.drawImage(c0,0,0,N,N);
  const d=x.getImageData(0,0,N,N).data,B={};
  for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;const k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|(d[i+2]>>4),e=B[k]||(B[k]={n:0,r:0,g:0,b:0});e.n++;e.r+=d[i];e.g+=d[i+1];e.b+=d[i+2];}
  const L=Object.values(B).map(e=>{const r=e.r/e.n,g=e.g/e.n,b=e.b/e.n;return{r,g,b,n:e.n*(1+(Math.max(r,g,b)-Math.min(r,g,b))/128)};}).sort((a,b)=>b.n-a.n),out=[];
  for(const q of L){if(out.every(o=>Math.hypot(o.r-q.r,o.g-q.g,o.b-q.b)>70))out.push(q);if(out.length>=6)break;}
  return out.map(o=>'#'+[o.r,o.g,o.b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''));}
function imageGrad(){if(st.pal.length<2)return null;const lum=h=>{const[r,g,b]=hexToRgb(h);return r*.3+g*.59+b*.11;},a=st.pal[0];
  let bb=st.pal[1],best=0;st.pal.slice(1).forEach(h=>{const dd=Math.abs(lum(h)-lum(a));if(dd>=best){best=dd;bb=h;}});
  return lum(a)>=lum(bb)?[a,bb]:[bb,a];}
function renderPalette(){
  $$('.pal').forEach(sp=>{sp.innerHTML='';st.pal.forEach(h=>{const b=document.createElement('button');b.title='Use '+h+' from your image';b.setAttribute('aria-label','Use image colour '+h);
    b.innerHTML='<i style="background:'+h+'"></i>';
    b.onclick=()=>{const el=$('#'+sp.dataset.for);el.value=h;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};sp.appendChild(b);});});
  buildGradGrid();}

/* ---------- slider factory: label · slider · typed value · double-click resets ---------- */
const SL={
 zoom:{label:'Zoom picture',min:10,max:800,step:1,unit:'%',k:.01,def:100,fx:'view',tip:'Scale the picture inside the ring'},
 rot:{label:'Rotate',min:-180,max:180,step:1,unit:'°',k:Math.PI/180,def:0,fx:'view',tip:'Rotate the picture'},
 pad:{label:'Margin',min:0,max:45,step:.1,unit:'%',k:.01,def:8,fx:'draw',tip:'Empty space around the ring so pop-out art can extend past it'},
 feather:{label:'Feather',min:0,max:12,step:.5,unit:'px',k:1,def:.5,fx:'soft',tip:'Fades the outer edge of the cut-out inward. Soft hair edges are left alone. Try Show mask to see it.'},
 autoSens:{label:'Auto detail',min:0,max:100,step:1,unit:'',k:1,def:50,fx:'auto',tip:'For plain backgrounds: low needs a clear difference from the background, high keeps even faint strands. Re-selects with the Plain background method, so it replaces the current selection.'},
 autoShrink:{label:'Shrink / grow',min:-10,max:10,step:1,unit:'px',k:1,def:0,fx:'auto',tip:'For plain backgrounds: moves the whole outline in (positive) or out (negative), like shrinking a wand selection. Re-selects with the Plain background method.'},
 gap:{label:'Close small gaps',min:0,max:40,step:1,unit:'px',k:1,def:0,fx:'gap',tip:'Removes background-coloured gaps between curls up to this width. Larger gaps: use the Brush set to Remove.'},
 shadow:{label:'Drop shadow',min:0,max:100,step:1,unit:'%',k:.01,def:0,fx:'fit',tip:'Shadow the pop-out casts onto the ring'},
 tol:{label:'Sensitivity',min:1,max:100,step:1,unit:'',k:1,def:30,fx:'wand',tip:'How different a colour can be and still be selected. Low picks only almost identical colours, high picks more. The whole slider is useful. Drag it after a click to adjust live.'},
 brush:{label:'Size',min:2,max:40,step:1,unit:'%',k:1,def:10,fx:'draw',tip:'Brush size'},
 width:{label:'Ring width',min:4,max:30,step:1,unit:'%',k:.01,def:11,fx:'ring',tip:'How thick the ring is'},
 count:{label:'Count',min:6,max:60,step:1,unit:'',k:1,def:()=>PAT[st.formula].n,fx:'ring',tip:'How many teeth, beads, segments or ticks'},
 depth:{label:'Depth',min:0,max:100,step:1,unit:'%',k:.01,def:()=>Math.round(PAT[st.formula].d*100),fx:'ring',tip:'How pronounced the shape detail is'},
 gMid:{label:'Colour balance',min:10,max:90,step:1,unit:'%',k:.01,def:50,fx:'ring',tip:'Where the two colours meet. Lower = more of the second colour, higher = more of the first'},
 gAng:{label:'Angle',min:0,max:360,step:1,unit:'°',k:Math.PI/180,def:45,fx:'ring',tip:'0° is left to right, 90° is top to bottom'},
 texAmt:{label:'Intensity',min:5,max:100,step:1,unit:'%',k:.01,def:60,fx:'draw',tip:'How strongly the texture shows on the ring'},
 texDens:{label:'Scale',min:15,max:150,step:1,unit:'%',k:.03,def:100,fx:'draw',tip:'Higher values repeat the texture more often, which makes the grain finer'},
 texRot:{label:'Rotation',min:0,max:360,step:1,unit:'°',k:Math.PI/180,def:0,fx:'draw',tip:'Turn the texture, for example to change the direction of wood grain or brushed metal'},
 lineW:{label:'Line width',min:2,max:30,step:.5,unit:'%',k:.01,def:()=>Math.round((PAT[st.formula].xd||.1)*100),fx:'ring',tip:'Thickness of the lines in this shape'},
 lAng:{label:'Light from',min:0,max:360,step:1,unit:'°',k:Math.PI/180,def:135,fx:'ring',tip:'Direction the light comes from: 0° right, 90° bottom, 180° left, 270° top'},
 eAmt:{label:'Amount',min:1,max:24,step:1,unit:'',k:1,def:5,fx:'draw',tip:'How many lightning bolts'},
 eLen:{label:'Length',min:20,max:200,step:1,unit:'%',k:.01,def:100,fx:'draw',tip:'How far each bolt travels around the ring'},
 bri:{label:'Brightness',min:-100,max:100,step:1,unit:'',k:1,def:0,fx:'adj',tip:'Make the picture lighter or darker'},
 con:{label:'Contrast',min:-100,max:100,step:1,unit:'',k:1,def:0,fx:'adj',tip:'Difference between light and dark areas'},
 sat:{label:'Saturation',min:-100,max:100,step:1,unit:'',k:1,def:0,fx:'adj',tip:'How vivid the colours are. -100 is black and white.'},
 defr:{label:'Halo removal',min:0,max:100,step:1,unit:'%',k:.01,def:0,fx:'defr',tip:'Removes leftover background colour from the soft, semi-transparent edge pixels (hair, fur)'},
 bsoft:{label:'Brush softness',min:0,max:100,step:1,unit:'%',k:.01,def:0,fx:'none',tip:'0% is a hard brush. Higher values fade the edge of the stroke.'},
 hideW:{label:'Hidden arc',min:20,max:300,step:5,unit:'°',k:1,def:120,fx:'hide',tip:'How much of the ring the pop-out is hidden behind. You can also drag the round handles on the ring.'},
 hideD:{label:'Overlap the ring',min:0,max:100,step:1,unit:'%',k:.01,def:0,fx:'hide',tip:'0% tucks the pop-out fully behind the ring. Higher lets it cover part of the ring.'},
 lInt:{label:'Strength',min:0,max:150,step:1,unit:'%',k:.01,def:100,fx:'ring',tip:'How strong the light and shade are. 0% is flat.'}
};
let bgVer=-1;
function fx(kind){if(kind==='wand'){wandRetune();return;}
  if(kind==='auto'){autoRetune();return;}
  if(kind==='edge'||kind==='shift'||kind==='gap'){edgeRetune(kind);return;}
  if(kind==='adj'){st.popDirty=true;draw();return;}
  if(kind==='defr'){if(st.bgAuto&&st.defr>0&&bgVer!==st.maskVer){bgVer=st.maskVer;st.bgC=rgbToHex(estimateBg(st.mask,bounds(),Math.round(st.eReach)).c);}st.popDirty=true;draw();return;}
  if(kind==='none'){draw();return;}
  if(kind==='hide'){hideChanged();return;}
  if(kind==='view'||kind==='fit')st.fitDirty=true;
  if(kind==='soft'){st.softDirty=st.popDirty=st.fitDirty=true;}
  if(kind==='ring')thumbsSoon();draw();}
/* sliders that are being held; one shared pair of window listeners lets go of all of them (instead of two listeners per slider) */
const heldSliders=new Set();
for(const ev of['pointerup','pointercancel'])addEventListener(ev,()=>{[...heldSliders].forEach(f=>f());},true);
function mkSlider(key,host){const s=SL[key],dec=s.step<1?1:0,fmt=v=>(+v).toFixed(dec);
  host.classList.add('row','srow');host.title=s.tip+'  (double-click the name to reset)';
  host.innerHTML='<label for="r_'+key+'">'+s.label+'</label><input id="r_'+key+'" type="range" min="'+s.min+'" max="'+s.max+'" step="'+s.step+'"><span class="nv"><input type="number" inputmode="decimal" aria-label="'+s.label+' value" min="'+s.min+'" max="'+s.max+'" step="'+s.step+'"><em>'+s.unit+'</em></span>';
  const label=host.querySelector('label'),range=host.querySelector('input[type=range]'),num=host.querySelector('input[type=number]');
  /* while the thumb is held, recalculations (which refresh every control) must never write to it: the pointer is the only authority */
  let held=false,lastInput=0;const release=()=>{held=false;heldSliders.delete(release);};
  const sync=()=>{if(held)return;const v=st[key]/s.k;range.value=v;num.value=fmt(Math.round(v/s.step)*s.step);};
  range.addEventListener('pointerdown',()=>{held=true;heldSliders.add(release);});
  range.addEventListener('blur',release);
  const set=(v,fromNum)=>{lastInput=performance.now();st[key]=+(v*s.k).toFixed(6);if(fromNum)range.value=v;else num.value=fmt(v);fx(s.fx);};
  /* on release the state is read back from the thumb, so what is applied is exactly where the thumb sits */
  const settle=()=>{release();const v=+range.value;if(!isNaN(v)){st[key]=+(v*s.k).toFixed(6);num.value=fmt(Math.round(v/s.step)*s.step);}};
  const done=()=>{settle();finish();};
  const finish=()=>s.fx==='wand'?wandDone():s.fx==='auto'?autoCommit():(s.fx==='edge'||s.fx==='shift'||s.fx==='gap')?edgeCommit():commit();
  range.addEventListener('input',()=>set(+range.value));range.addEventListener('change',done);
  num.addEventListener('input',()=>{const v=parseFloat(num.value);if(!isNaN(v))set(clamp(v,+range.min,+range.max),true);});
  num.addEventListener('change',()=>{sync();done();});
  const reset=()=>{const d=typeof s.def==='function'?s.def():s.def;set(d);range.value=d;done();};
  range.addEventListener('dblclick',()=>{if(performance.now()-lastInput>700)reset();});label.addEventListener('dblclick',reset);   /* a double-click that is really two quick grabs must not reset */
  SLI[key]={sync,range,num,label,host};syncers.push(sync);}
$$('[data-sl]').forEach(h=>mkSlider(h.dataset.sl,h));

/* ---------- switches, colours, segmented controls ---------- */
function bindSwitch(id,key,after){const el=$('#'+id);const sync=()=>el.checked=st[key];
  el.addEventListener('change',()=>{st[key]=el.checked;after&&after();draw();commit();});syncers.push(sync);}
function bindColor(id,key,after){const el=$('#'+id);const sync=()=>el.value=st[key];
  el.addEventListener('input',()=>{st[key]=el.value;after&&after();draw();});el.addEventListener('change',commit);syncers.push(sync);}
function bindSeg(root,get,set){const bs=[...root.querySelectorAll('button')];const sync=()=>bs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===String(get()))));
  bs.forEach(b=>b.addEventListener('click',()=>{set(b.dataset.v);sync();}));syncers.push(sync);return bs;}
bindSwitch('bgOn','bgOn');bindSwitch('popOn','popOn',()=>{st.fitDirty=true;});bindSwitch('embedOn','embedOn');
bindSwitch('autoFit','autoFit',()=>{if(!st.autoFit)st.pad=st.padCur;else st.fitDirty=true;updVis();SLI.pad.sync();});
bindColor('bg','bg');bindColor('accent','accent',()=>thumbsSoon());bindColor('eCol','eCol',()=>thumbsSoon());
bindColor('g1','g1',()=>{st.colorKey='Custom gradient';updColorSel();thumbsSoon();});bindColor('g2','g2',()=>{st.colorKey='Custom gradient';updColorSel();thumbsSoon();});
bindColor('color','color',()=>{st.gradOn=false;st.colorKey='Custom';updColorSel();updVis();thumbsSoon();});
$('#contig').onclick=()=>{st.contig=!st.contig;syncUI();wandDone();};
syncers.push(()=>$('#contig').setAttribute('aria-pressed',String(st.contig)));
$$('.modeSeg').forEach(r=>bindSeg(r,()=>st.mode,v=>{st.mode=v;updBadge();if(wand&&st.tool==='select'){wand.mode=v;wandDone();}}));
bindSeg($('#sizes'),()=>st.exportSize,v=>{st.exportSize=+v;updExport();});
bindSeg($('#whatSeg'),()=>st.exportWhat,v=>{st.exportWhat=v;updExport();});
bindSeg($('#fmtSeg'),()=>st.exportFmt,v=>{st.exportFmt=v;store.set('tw_fmt',v);updExport();});
if(['png','webp'].includes(store.get('tw_fmt')))st.exportFmt=store.get('tw_fmt');
let theme=store.get('tw_theme')||'auto';
function applyTheme(){if(theme==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',theme);}
bindSeg($('#themeSeg'),()=>theme,v=>{theme=v;applyTheme();store.set('tw_theme',v);});
TEX.forEach(([id,name])=>{const b=document.createElement('button');b.className='chip';b.dataset.v=id;b.textContent=name;$('#texGrid').appendChild(b);});
bindSeg($('#texGrid'),()=>st.tex,v=>{st.tex=v;if(v!=='none'){st.texAmt=TEX_AMT[v];SLI.texAmt.sync();}updVis();draw();thumbsSoon();commit();});

/* ---------- tools & badge ---------- */
let popTool='select';
/* each step has its own tool set: Image, Ring and Export drag the picture (Move); Pop-out uses the selection tools */
function stepTool(){setTool(tab==='popout'?(st.tool==='move'?popTool:st.tool):'move');}
function goTool(v){if(v==='move'){if(tab!=='image')setTab('image');}else if(tab!=='popout')setTab('popout');setTool(v);}
function setTool(v){if(v!=='move')popTool=v;wand=null;st.lasso=null;magCancel();st.tool=v;$$('.tbtn[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===v)));
  $$('#optbar .o').forEach(o=>o.hidden=o.dataset.for!==v);cv.dataset.tool=v;updBadge();draw();}
$$('.tbtn[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
function updBadge(){const b=$('#badge'),m=curMode(),T={move:'Move',select:'Select',lasso:'Lasso',magnet:'Magnet',brush:'Brush'}[st.tool];
  b.className='badge'+(st.tool==='move'||st.space?'':' '+m);b.lastChild.textContent=st.space?'Pan (Space held)':st.tool==='move'?T:T+' · '+(m==='sub'?'Remove':'Add');}

/* ---------- selection actions: toolbar buttons + "More" menu ---------- */
function clearSel(){if(!st.src||!st.selCount)return;stepLabel('Selection cleared');st.mask=new Uint8Array(st.mask.length);maskChanged();draw();commit();toast('Selection cleared. Undo brings it back.');}
function invertSel(){if(!st.src)return;stepLabel('Selection inverted');const m=new Uint8Array(st.mask.length),d=st.sdata;for(let i=0;i<m.length;i++)m[i]=d[i*4+3]>8?255-st.mask[i]:0;st.mask=m;maskChanged();draw();commit();}
function morphSel(grow){if(!st.src||!st.selCount)return;const n=st.nudge;stepLabel((grow?'Grew':'Shrank')+' the edge by '+n+' px');morph(grow,n);draw();commit();}
$('#bAuto').onclick=()=>{if(tab!=='popout')setTab('popout');runSuggest();};$('#bClear').onclick=clearSel;
const menu=$('#moreMenu'),bMore=$('#bMore');
function closeMenu(){menu.hidden=true;bMore.setAttribute('aria-expanded','false');}
function openMenu(){menu.hidden=false;const r=bMore.getBoundingClientRect(),mw=menu.offsetWidth,mh=menu.offsetHeight;
  const l=DESKTOP.matches?r.right+8:clamp(r.left,8,innerWidth-mw-8),t=DESKTOP.matches?Math.min(r.top,innerHeight-mh-8):r.bottom+6;
  menu.style.left=l+'px';menu.style.top=Math.max(8,t)+'px';bMore.setAttribute('aria-expanded','true');menu.querySelector('button').focus();}
bMore.onclick=()=>menu.hidden?openMenu():closeMenu();
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!bMore.contains(e.target))closeMenu();});
menu.addEventListener('keydown',e=>{const bs=[...menu.querySelectorAll('button')],i=bs.indexOf(document.activeElement);
  if(e.key==='Escape'){closeMenu();bMore.focus();}else if(e.key==='ArrowDown'){e.preventDefault();bs[(i+1)%bs.length].focus();}else if(e.key==='ArrowUp'){e.preventDefault();bs[(i+bs.length-1)%bs.length].focus();}});
$('#bNudgeIn').onclick=()=>morphSel(false);$('#bNudgeOut').onclick=()=>morphSel(true);
const nudgeN=$('#nudgeN');nudgeN.oninput=()=>{st.nudge=clamp(Math.round(+nudgeN.value)||1,1,10);};nudgeN.onchange=()=>{nudgeN.value=st.nudge;try{localStorage.setItem('tw_nudge',st.nudge);}catch(e){}};
try{st.nudge=clamp(+localStorage.getItem('tw_nudge')||1,1,10);}catch(e){st.nudge=1;}nudgeN.value=st.nudge;
$('#mInvert').onclick=()=>{closeMenu();invertSel();};$('#mGrow').onclick=()=>{closeMenu();morphSel(true);};$('#mShrink').onclick=()=>{closeMenu();morphSel(false);};
/* preview background + isolate view (display only) */
function setPreviewBg(v){$('#board').dataset.bg=v;$('#tableStrip').dataset.bg=v;$$('#moreMenu [data-bg]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.bg===v)));store.set('tw_bg',v);}
$$('#moreMenu [data-bg]').forEach(b=>b.onclick=()=>{setPreviewBg(b.dataset.bg);closeMenu();});
{const v=store.get('tw_bg');setPreviewBg(['checker','map','dark'].includes(v)?v:'checker');}
function toggleIso(){st.iso=!st.iso;syncUI();if(st.iso&&!st.selCount)toast('Nothing is selected yet, so there is nothing to show.');draw();}
$('#bIso').onclick=toggleIso;
function togglePrev(){st.prev=!st.prev;syncUI();draw();}
$('#bPrev').onclick=togglePrev;
syncers.push(()=>$('#bPrev').setAttribute('aria-pressed',String(st.prev)));
syncers.push(updBadge);
syncers.push(()=>$('#bIso').setAttribute('aria-pressed',String(st.iso)));
/* ---------- edge tools ---------- */
const fixNow=()=>{if(!st.selCount)return toast('Choose the pop-out first, then fix its edges.');stepLabel('Fix edges automatically');busy(1,'Fixing edges…');setTimeout(()=>{try{fixEdges(false);}finally{busy(-1);}},20);};
$('#bFixEdges').onclick=fixNow;
$('#bClean').onclick=()=>{if(!st.selCount)return toast('Nothing is selected yet.');const c=cleanMask(st.mask,bounds(),speckArea(),true);
  if(!c.specks&&!c.filled)return toast('No specks or holes this small.');
  st.mask=c.mask;maskChanged();draw();commit();toast('Removed '+c.specks+' speck'+(c.specks===1?'':'s')+' and filled '+c.filled+' hole'+(c.filled===1?'':'s')+'.');};
$('#strandChip').onclick=()=>{st.strand=!st.strand;syncUI();if(st.strand)toast('Hair-aware brush: paint over hair strands to add them, or in Remove mode to erase leftover background.');};
$('#bMatch').onclick=matchToRing;
$('#bAdjReset').onclick=()=>{st.bri=st.con=st.sat=0;st.popDirty=true;syncUI();draw();commit();};
function toggleMask(){st.maskView=!st.maskView;syncUI();draw();}
$('#mMask').onclick=()=>{closeMenu();toggleMask();};$('#bMaskView').onclick=toggleMask;
$('#mAutoFix').onclick=()=>{store.set('tw_autofix',autoFixOn()?'0':'1');syncUI();};
const autoFixOn=()=>store.get('tw_autofix')!=='0';
syncers.push(()=>{$('#strandChip').setAttribute('aria-pressed',String(st.strand));
  $('#mMask').setAttribute('aria-checked',String(st.maskView));$('#bMaskView').setAttribute('aria-pressed',String(st.maskView));$('#bMaskView').textContent=st.maskView?'Hide mask':'Show mask';
  $('#mAutoFix').setAttribute('aria-checked',String(autoFixOn()));});

/* ---------- history, zoom and view buttons ---------- */
$('#bUndo').onclick=undo;$('#bRedo').onclick=redo;$('#bUndo2').onclick=undo;$('#bRedo2').onclick=redo;
function holdBtn(btn,fn){let t=0,iv=0,held=false;
  const stop=()=>{clearTimeout(t);clearInterval(iv);if(held){held=false;commit();}};
  btn.addEventListener('pointerdown',e=>{if(e.button)return;held=true;fn();t=setTimeout(()=>{iv=setInterval(fn,80);},420);});
  ['pointerup','pointerleave','pointercancel'].forEach(n=>btn.addEventListener(n,stop));
  btn.addEventListener('click',e=>{if(e.detail===0){fn();commit();}});}
holdBtn($('#bPicSmaller'),()=>stepZoom(-1));holdBtn($('#bPicLarger'),()=>stepZoom(1));
$('#bViewFit').onclick=resetWorkspace;
holdBtn($('#bZoomIn'),()=>zoomStep(1));holdBtn($('#bZoomOut'),()=>zoomStep(-1));
$('#bReset').onclick=()=>{resetView();commit();};
$('#viewReset').onclick=resetWorkspace;
$('#bFlip').onclick=()=>{st.flip*=-1;viewChanged();commit();};
$('#bOpen').onclick=()=>$('#file').click();
$('#file').addEventListener('change',e=>{openFile(e.target.files[0]);e.target.value='';});
$('#bHelp').onclick=()=>$('#helpDlg').showModal();$('#helpClose').onclick=()=>$('#helpDlg').close();
function dismissCoach(persist){$('#coach').hidden=true;if(persist)store.set('tw_coach','1');}
$('#coachOk').onclick=()=>dismissCoach(true);

/* ---------- image frame + fit-to-frame helpers ---------- */
{const v=store.get('tw_frame');st.showFrame=v!=='0';}
$('#mFrame').onclick=()=>{closeMenu();st.showFrame=!st.showFrame;store.set('tw_frame',st.showFrame?'1':'0');syncUI();draw();};
syncers.push(()=>$('#mFrame').setAttribute('aria-checked',String(st.showFrame)));
const pct=v=>Math.round(v*100)+'%';
function fitStatus(){const ov=overflow(st.autoFit?0:effPad()),btns=['bFitScale','bPushL','bPushR','bPushU','bPushD'].map(i=>$('#'+i));
  btns.forEach(b=>b.disabled=!ov);
  if(!ov){$('#fitInfo').textContent='Pick a pop-out in step 2 first, then these buttons keep it inside the frame.';return;}
  const m=Math.max(ov.l,ov.r,ov.t,ov.b),side=[['left',ov.l],['right',ov.r],['top',ov.t],['bottom',ov.b]].filter(a=>a[1]>.002).map(a=>a[0]+' '+pct(a[1]/2)).join(', ');
  $('#fitInfo').textContent=st.autoFit?'Auto-fit keeps the frame just big enough for the pop-out. Use these to keep the ring at full size instead.':m>.002?'Pop-out leaves the frame: '+side+' (of the ring width).':'Everything fits inside the frame.';}
syncers.push(fitStatus);
function fitMode(){if(st.autoFit){st.autoFit=false;st.pad=0;st.padCur=0;st.snapPad=true;}}
function fitDone(msg){syncUI();viewChanged();commit();toast(msg);}
$('#bFitScale').onclick=()=>{if(!popBounds())return;fitMode();const b=popBounds(),L=1/(1-2*st.pad);
  const s=Math.min(1,L/Math.max(-b.x0,b.x1,-b.y0,b.y1));if(s>=.9995){fitDone('Already fits.');return;}
  const z=clamp(st.zoom*s,.1,8),r=z/st.zoom;st.zoom=z;st.ix*=r;st.iy*=r;SLI.zoom.sync();fitDone('Scaled to '+Math.round(st.zoom*100)+'% so it fits.');};
function push(dir){if(!popBounds())return;fitMode();const o=overflow(st.pad);
  const need={L:o.r,R:o.l,U:o.b,D:o.t}[dir],ax=dir==='L'||dir==='R'?'ix':'iy',sign=dir==='L'||dir==='U'?-1:1;
  if(need<=.002){fitDone('Nothing to push that way: that side already fits.');return;}
  st[ax]+=sign*need;fitDone(Math.max(overflow(st.pad).l,overflow(st.pad).r,overflow(st.pad).t,overflow(st.pad).b)>.002?'Pushed as far as it goes; the other sides still stick out. Try Scale down to fit.':'Pushed to fit.');}
[['bPushL','L'],['bPushR','R'],['bPushU','U'],['bPushD','D']].forEach(([i,d])=>$('#'+i).onclick=()=>push(d));

/* ===== 11a-suggest-ui.js ===== */
/* ---------- Auto suggestions: a full-screen layer with large options; clicking one applies it (Undo reverts) ---------- */
let sg=null;
const SG_KIND={whole:'Whole figure',pop:'Head & hair only'};
function sgClose(){const had=!!(sg||st.sgShow);sg=null;st.sgShow=null;st.sgCv=null;const b=$('#sgBar');if(b)b.hidden=true;if(had)draw();}
function sgPreview(c){st.sgShow=c||null;st.sgCv=null;draw();}
/* tinted copy of a candidate's mask for the canvas overlay */
function sgOverlay(ctx,g,S){const c=st.sgShow;if(!c)return;
  if(!st.sgCv){const W=st.sw,H=st.sh,cv2=mk();cv2.width=W;cv2.height=H;const x=cv2.getContext('2d'),id=x.createImageData(W,H),m=c.mask;
    for(let i=0;i<W*H;i++){id.data[i*4]=48;id.data[i*4+1]=209;id.data[i*4+2]=88;id.data[i*4+3]=m[i];}x.putImageData(id,0,0);st.sgCv=cv2;}
  ctx.save();ctx.globalAlpha=.5;applyT(ctx,g);ctx.drawImage(st.sgCv,0,0,st.sw,st.sh);ctx.restore();}
/* small picture of what a candidate selects: the area around the ring, with the rest dimmed */
function sgThumb(c,I){const T=220,cv2=mk();cv2.width=cv2.height=T*2;const x=cv2.getContext('2d'),W=st.sw,H=st.sh,k=I.k,cx=I.cx/k,cy=I.cy/k,half=I.R/k*1.8,sx=cx-half,sy=cy-half,sz=half*2,P=T*2;
  x.fillStyle='#d8d8de';x.fillRect(0,0,P,P);x.fillStyle='#ececf0';for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)x.fillRect(i*P/8,j*P/8,P/8,P/8);
  x.imageSmoothingQuality='high';x.save();x.globalAlpha=.28;x.drawImage(st.src,sx,sy,sz,sz,0,0,P,P);x.restore();
  const p=mk();p.width=p.height=P;const px=p.getContext('2d');px.imageSmoothingQuality='high';px.drawImage(st.src,sx,sy,sz,sz,0,0,P,P);
  const mc=mk();mc.width=mc.height=P;const mx=mc.getContext('2d'),id=mx.createImageData(P,P),m=c.mask;
  for(let yy=0;yy<P;yy++){const v=Math.min(H-1,Math.max(0,Math.floor(sy+(yy+.5)/P*sz)));for(let xx=0;xx<P;xx++){const u=Math.min(W-1,Math.max(0,Math.floor(sx+(xx+.5)/P*sz)));id.data[(yy*P+xx)*4+3]=(sx+(xx+.5)/P*sz<0||sy+(yy+.5)/P*sz<0)?0:m[v*W+u];}}
  mx.putImageData(id,0,0);px.globalCompositeOperation='destination-in';px.drawImage(mc,0,0);x.drawImage(p,0,0);
  x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=3;x.beginPath();x.arc(P/2,P/2,P/3.6,0,TAU);x.stroke();x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=1.5;x.stroke();
  return cv2;}
function sgRender(){const list=$('#sgList');list.textContent='';
  sg.pick.forEach((c,i)=>{const b=document.createElement('button');b.className='sg-card';b.type='button';
    b.title=c.name+': '+SG_KIND[c.kind]+'. Click to use it.';
    if(i===0){const t=document.createElement('span');t.className='best';t.textContent='Best guess';b.appendChild(t);}
    b.appendChild(sgThumb(c,sg.I));
    const n=document.createElement('b');n.textContent=c.name;const k=document.createElement('span');k.className='k';k.textContent=SG_KIND[c.kind];b.append(n,k);
    b.onclick=()=>sgApply(c);
    list.appendChild(b);});
  $('#sgBar').dataset.n=sg.pick.length;$('#sgBar').hidden=false;sg.sel=-1;sgPreview(null);const f=list.querySelector('.sg-card');if(f)f.focus({preventScroll:true});}
function sgApply(c){if(!c)return;stepLabel('Auto suggestion applied'+(c.label?': '+c.label:''));let m=c.mask.slice();const isMatte=!!c.mask.bg;
  if(isMatte&&!autoFixOn())for(let i=0;i<m.length;i++)m[i]=m[i]>=128?255:0;
  st.mask=m;maskChanged();let note='Pop-out applied. Refine it with Click, Paint or Trace, or Undo.';
  if(isMatte&&autoFixOn()){st.bgC=c.mask.bg;st.bgAuto=true;st.defr=1;eSess=null;}
  else if(!isMatte&&autoFixOn()){try{fixEdges(true);}catch(e){}}
  st.popOn=true;sgClose();syncUI();draw();commit();toast(note);}
let sgRunning=false;
function runSuggest(){if(!st.src||sgRunning)return;sgRunning=true;busy(1,'Finding suggestions…');const src=st.src;
  setTimeout(async()=>{let r=null;try{r=await sgCandidates();}catch(e){}finally{busy(-1);sgRunning=false;}
    if(st.src!==src)return;   /* another picture was opened while we worked: drop the result */
    let pick=[];try{pick=r?await sgFour(r):[];}catch(e){}
    if(!pick.length){sgClose();toast('No clear suggestion. Open the Pop-out step and click the part that should pop out.');setTab('popout');setTool('select');return;}
    sg={I:r.I,pick,sel:-1};sgRender();},30);}
addEventListener('keydown',e=>{if(e.key==='Escape'&&sg&&!$('#sgBar').hidden){e.preventDefault();e.stopPropagation();sgClose();}},true);
$('#sgClose').onclick=sgClose;

/* ===== 11b-guided.js ===== */
/* ---------- Guided and Studio modes, Fine-tune drawers, edge styles, Hide a side, tips, progress, Find ---------- */
st.studio=new URLSearchParams(location.search).has('studio');   /* Guided by default. Open the page with ?studio at the end of the address for the all-visible Studio layout (there is no button for it) */
const TOOL_NAMES={select:['Click','Select'],brush:['Paint','Brush'],magnet:['Trace','Magnet']};
function applyMode(){document.body.classList.toggle('simple',!st.studio);
  for(const[k,v]of Object.entries(TOOL_NAMES)){const s=$('.tbtn[data-tool='+k+'] span');if(s)s.textContent=st.studio?v[1]:v[0];}
  $('#selHelp').innerHTML=st.studio?'Pick what pops out with <b>Select</b>, <b>Lasso</b>, <b>Brush</b> or <b>Auto</b> in the toolbar next to the preview.':'Start with <b>Auto</b>, then refine with <b>Click</b>, <b>Paint</b> or <b>Trace</b> in the toolbar next to the preview.';
  if(!st.studio)$('#secLooks').open=true;
  showTip();}

/* Fine-tune drawers: remembered per step */
let fineOpen={};try{fineOpen=JSON.parse(store.get('tw_fine')||'{}')||{};}catch(e){fineOpen={};}
function applyFine(){$$('.panel').forEach(p=>p.classList.toggle('open-fine',!!fineOpen[p.id.slice(2)]));
  $$('.fineBtn').forEach(b=>{const o=!!fineOpen[b.dataset.fine];b.setAttribute('aria-expanded',String(o));b.textContent=o?'Hide extra options':'Show all options';});}
function openFineFor(el){const p=el.closest('.panel');if(p&&el.closest('.fine')&&!fineOpen[p.id.slice(2)]){fineOpen[p.id.slice(2)]=1;store.set('tw_fine',JSON.stringify(fineOpen));applyFine();}}
$$('.fineBtn').forEach(b=>b.onclick=()=>{fineOpen[b.dataset.fine]=fineOpen[b.dataset.fine]?0:1;store.set('tw_fine',JSON.stringify(fineOpen));applyFine();});

/* Edge style: three presets that set feather and halo removal together */
const EDGE_STYLES={crisp:{feather:.5,defr:1},natural:{feather:2,defr:.5},soft:{feather:4,defr:.8}};
const edgeNow=()=>Object.keys(EDGE_STYLES).find(k=>Math.abs(EDGE_STYLES[k].feather-st.feather)<.01&&Math.abs(EDGE_STYLES[k].defr-st.defr)<.02)||'';
bindSeg($('#edgeSeg'),edgeNow,v=>{if(!st.src)return;Object.assign(st,EDGE_STYLES[v]);fx('defr');st.softDirty=st.popDirty=st.fitDirty=true;SLI.feather.sync();SLI.defr.sync();stepLabel('Edge style: '+v);draw();commit();});
/* Hide a side */
$$('#hideSeg button').forEach(b=>b.addEventListener('click',()=>{if(st.src)setHideSide(b.dataset.v);}));
syncers.push(syncHide);

/* tips: one short line, shown once per step until the first action there */
const TIPS={popout:'Get the person out. Keep the ear over the ring. Hide the bottom behind the border.',ring:'Pick a look, then change its colour.',export:'Choose a size and save. Keep editable lets you reopen it later.'};
let tipSeen={};try{tipSeen=JSON.parse(store.get('tw_tipseen')||'{}')||{};}catch(e){tipSeen={};}
let tipsOff=store.get('tw_tips')==='off';
function showTip(){const t=$('#tip'),k=typeof tab==='string'?tab:'image',on=!st.studio&&!tipsOff&&TIPS[k]&&!tipSeen[k]&&!!st.src;t.hidden=!on;if(on)$('#tipT').textContent=TIPS[k];}
function tipDone(){if(!$('#tip').hidden){tipSeen[tab]=1;store.set('tw_tipseen',JSON.stringify(tipSeen));$('#tip').hidden=true;}}
$('#tipX').onclick=()=>{tipDone();};
{const sw=$('#tipsOn');sw.checked=!tipsOff;sw.addEventListener('change',()=>{tipsOff=!sw.checked;store.set('tw_tips',tipsOff?'off':'on');if(!tipsOff){tipSeen={};store.set('tw_tipseen','{}');}showTip();});}

/* progress: a step shows a check once you have moved past it with something to show */
let maxStep=0;
function updProgress(){maxStep=Math.max(maxStep,TABS.indexOf(tab));
  const ok=[!!st.src,st.selCount>0,true,false];TABS.forEach((t,i)=>$('#t-'+t).classList.toggle('done',i<maxStep&&ok[i]&&i!==TABS.indexOf(tab)));}

/* ---------- Find: search every tool, control and button ---------- */
let findList=[];
function findBuild(){const E=[];const add=(name,keys,run,where)=>E.push({name,keys:(keys||'').toLowerCase(),run,where});
  const T=(tool,name,keys)=>add(name,keys,()=>{setTab('popout');setTool(tool);cv.focus({preventScroll:true});},'Tool');
  T('select','Click (wand)','select wand magic click colour area');T('brush','Paint (brush)','brush paint draw hair');T('magnet','Trace (magnetic lasso)','magnet magnetic lasso trace edge outline');T('lasso','Lasso','lasso freehand draw outline');
  add('Move picture','move drag position place',()=>{setTab('image');cv.focus({preventScroll:true});},'Tool');
  add('Auto suggestions','auto suggest candidates cut out',()=>{$('#bAuto').click();},'Action');
  add('Preview','preview finished clean',()=>$('#bPrev').click(),'View');add('Isolate pop-out','isolate only pop-out',()=>{setTab('popout');$('#bIso').click();},'View');
  add('Undo','undo',()=>$('#bUndo').click(),'Action');add('Redo','redo',()=>$('#bRedo').click(),'Action');
  add('Help and shortcuts','help shortcuts keys how',()=>$('#bHelp').click(),'Help');
  const seen=new Set();
  $$('.panel').forEach(p=>{const step=p.id.slice(2);
    p.querySelectorAll('[data-sl]').forEach(h=>{const s=SL[h.dataset.sl];if(!s||seen.has(h.dataset.sl))return;seen.add(h.dataset.sl);add(s.label,(s.tip||'')+' '+h.dataset.sl,()=>findGo(h,SLI[h.dataset.sl].range),'Slider · '+TABLABEL[step]);});
    p.querySelectorAll('summary,.btn,.link,.chip,.row>label,.seg button,.fineBtn').forEach(el=>{let t=(el.firstChild&&el.firstChild.nodeType===3?el.firstChild.textContent:el.textContent).trim().replace(/\s+/g,' ');
      if(!t||t.length>40||el.closest('#looks,#gridMetal,#gridGrad,#patGrid,#texGrid,.pal')||el.id==='fname')return;
      const k=step+'|'+t.toLowerCase();if(seen.has(k))return;seen.add(k);add(t,el.title||'',()=>findGo(el,el.matches('label')?document.getElementById(el.htmlFor)||el:el),TABLABEL[step]);});});
  return E;}
const TABLABEL={image:'Image',popout:'Pop-out',ring:'Ring',export:'Export'};
function findGo(host,focusEl){const p=host.closest('.panel');setTab(p.id.slice(2));openFineFor(host);let d=host.closest('details');while(d){d.open=true;d=d.parentElement&&d.parentElement.closest('details');}
  requestAnimationFrame(()=>{host.scrollIntoView({block:'center',behavior:REDUCED?'auto':'smooth'});if(focusEl&&focusEl.focus)focusEl.focus({preventScroll:true});host.classList.add('flash');setTimeout(()=>host.classList.remove('flash'),1600);});}
const findDlg=$('#findDlg'),findIn=$('#findIn'),findUl=$('#findList');let findSel=0,findRes=[];
function findRender(){const q=findIn.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  findRes=findList.map(e=>{const hay=e.name.toLowerCase()+' '+e.keys;let sc=0;for(const w of q){if(e.name.toLowerCase().startsWith(w))sc+=3;else if(e.name.toLowerCase().includes(w))sc+=2;else if(hay.includes(w))sc+=1;else return null;}return{e,sc};}).filter(Boolean).sort((a,b)=>b.sc-a.sc).slice(0,30);
  findSel=Math.min(findSel,Math.max(0,findRes.length-1));findUl.textContent='';
  findRes.forEach((r,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.setAttribute('aria-selected',String(i===findSel));li.id='fo'+i;
    const a=document.createElement('span');a.textContent=r.e.name;const b=document.createElement('small');b.textContent=r.e.where;li.append(a,b);li.onclick=()=>findRun(i);findUl.appendChild(li);});
  findIn.setAttribute('aria-activedescendant',findRes.length?'fo'+findSel:'');
  $('#findEmpty').hidden=!!findRes.length;}
function findRun(i){const r=findRes[i];if(!r)return;findDlg.close();setTimeout(()=>r.e.run(),30);}
function findOpen(){if(findDlg.open)return;findList=findBuild();findIn.value='';findSel=0;findRender();findDlg.showModal();findIn.focus();}
findIn.addEventListener('input',()=>{findSel=0;findRender();});
findIn.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();findSel=Math.min(findRes.length-1,findSel+1);findRender();$('#fo'+findSel)?.scrollIntoView({block:'nearest'});}
  else if(e.key==='ArrowUp'){e.preventDefault();findSel=Math.max(0,findSel-1);findRender();$('#fo'+findSel)?.scrollIntoView({block:'nearest'});}
  else if(e.key==='Enter'){e.preventDefault();findRun(findSel);}});
findDlg.addEventListener('click',e=>{if(e.target===findDlg)findDlg.close();});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();findOpen();}},true);
/* More menu extras for tools that left the toolbar in Guided mode */
$('#mLasso').onclick=()=>{closeMenu();setTool('lasso');};$('#mIso').onclick=()=>{closeMenu();$('#bIso').click();};

/* ===== 11c-dropper.js ===== */
/* ---------- colour dropper: pick a colour from the token you see ---------- */
/* Press the dropper next to any colour, then click the token. On touch: press, slide to the spot, lift your finger.
   It reads the preview canvas itself, so the colour you pick is the colour you see (ring, shading and all). */
let drop=null,dropDown=false;
const dropLoupe=document.createElement('div');dropLoupe.id='dropLoupe';dropLoupe.hidden=true;dropLoupe.innerHTML='<i></i><b></b>';document.body.appendChild(dropLoupe);
const DROP_ICON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3z"/></svg>';
/* the colour under the pointer as '#rrggbb', or null over empty (see-through) space */
function dropRead(e){const p=pt(e),x=Math.floor(p.x),y=Math.floor(p.y);
  if(x<0||y<0||x>=cv.width||y>=cv.height)return null;
  const d=viewCtx.getImageData(x,y,1,1).data;if(d[3]<200)return null;
  return '#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('');}
function dropShow(e){const hex=dropRead(e);
  if(!hex){dropLoupe.hidden=true;return null;}
  dropLoupe.hidden=false;dropLoupe.firstChild.style.background=hex;dropLoupe.lastChild.textContent=hex.toUpperCase();
  dropLoupe.style.left=e.clientX+'px';dropLoupe.style.top=e.clientY+'px';dropLoupe.classList.toggle('below',e.clientY<90);return hex;}
function dropStart(input,btn){dropStop();drop={input,btn};btn.setAttribute('aria-pressed','true');cv.dataset.dropper='1';
  toast(matchMedia('(pointer:coarse)').matches?'Press the token, slide to a colour, then lift your finger.':'Click the token to pick a colour. Esc cancels.');}
function dropStop(){if(!drop)return;drop.btn.setAttribute('aria-pressed','false');delete cv.dataset.dropper;dropLoupe.hidden=true;dropDown=false;drop=null;}
function dropMake(input){const b=document.createElement('button');b.type='button';b.className='dropper';b.title='Pick a colour from the token';
  b.setAttribute('aria-label','Pick a colour from the token');b.setAttribute('aria-pressed','false');b.innerHTML=DROP_ICON;
  b.onclick=()=>{if(drop&&drop.btn===b)dropStop();else dropStart(input,b);};return b;}
$$('.pal').forEach(sp=>{sp.after(dropMake($('#'+sp.dataset.for)));sp.closest('.row').classList.add('rowPal');});   /* rowPal: label on top, colours below (they no longer fit beside it on a phone) */
$('#bg').before(dropMake($('#bg')));
$$('input[type=color]').forEach(i=>{i.title='Choose any colour';});   /* the round colour box opens the normal colour window */

/* While picking, the preview must not paint, select or pan: these run first (capture phase on the board) and stop the event. */
const dropBoard=$('#board');
dropBoard.addEventListener('pointerdown',e=>{if(!drop||e.target!==cv)return;e.preventDefault();e.stopPropagation();cv.setPointerCapture(e.pointerId);dropDown=true;dropShow(e);},true);
dropBoard.addEventListener('pointermove',e=>{if(!drop||e.target!==cv)return;e.stopPropagation();if(dropDown||e.pointerType==='mouse')dropShow(e);},true);
dropBoard.addEventListener('pointerup',e=>{if(!drop||!dropDown)return;e.stopPropagation();dropDown=false;
  const hex=dropRead(e),el=drop.input;dropLoupe.hidden=true;
  if(!hex){toast('Nothing to pick there. Try a spot on the token.');return;}
  el.value=hex;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
  dropStop();hud('Picked '+hex.toUpperCase());},true);
dropBoard.addEventListener('pointercancel',e=>{if(!drop)return;dropDown=false;dropLoupe.hidden=true;},true);
cv.addEventListener('pointerleave',()=>{dropLoupe.hidden=true;});
addEventListener('keydown',e=>{if(drop&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dropStop();}},true);
/* touching anything other than the token or the dropper itself ends the pick */
addEventListener('pointerdown',e=>{if(drop&&!dropBoard.contains(e.target)&&!e.target.closest('.dropper'))dropStop();},true);

/* ===== 12-looks.js ===== */
/* ---------- pattern grid, colour swatches, looks ---------- */
const patBtns={};
PAT_ORDER.forEach(id=>{const b=document.createElement('button');b.className='pat';b.dataset.id=id;b.title=PAT[id].name+' ring';
  b.innerHTML='<canvas width="120" height="120"></canvas><span>'+PAT[id].name+'</span>';b.onclick=()=>{setPattern(id,true);draw();commit();};$('#patGrid').appendChild(b);patBtns[id]=b;});
function setPattern(id,reset){const P=PAT[id];st.formula=id;if(reset){st.count=P.n;st.depth=P.d;if(P.xd)st.lineW=P.xd;}patMeta();thumbsSoon();}
function patMeta(){const P=PAT[st.formula],r=SLI.count.range,n=SLI.count.num;
  r.min=n.min=P.min;r.max=n.max=P.max;st.count=clamp(st.count,P.min,P.max);
  SLI.count.label.textContent=P.cl||'Count';SLI.depth.label.textContent=P.dl||'Depth';
  if(P.xl){const L=SLI.lineW;L.label.textContent=P.xl;L.range.min=L.num.min=P.xmin;L.range.max=L.num.max=P.xmax;st.lineW=clamp(st.lineW,P.xmin/100,P.xmax/100);L.sync();}
  SLI.count.sync();SLI.depth.sync();updVis();}
syncers.push(()=>{patMeta();for(const id in patBtns)patBtns[id].setAttribute('aria-pressed',String(id===st.formula));});

METALS.forEach(([name,hex])=>{const b=document.createElement('button');b.className='sw';b.title=name;b.dataset.key=name;
  b.innerHTML='<i style="background:linear-gradient(135deg,'+stops(hex).join(',')+')"></i><span>'+name+'</span>';
  b.onclick=()=>{st.gradOn=false;st.color=hex;st.colorKey=name;syncUI();thumbsSoon();draw();commit();};$('#gridMetal').appendChild(b);});
function gradSwatch(name,a,b,deg){const bt=document.createElement('button');bt.className='sw';bt.dataset.key=name;bt.title=name+' gradient';
  bt.innerHTML='<i class="two"><b style="background:'+a+'"></b><b style="background:'+b+'"></b></i><span>'+name+'</span>';
  bt.onclick=()=>{st.g1=a;st.g2=b;st.gAng=deg*Math.PI/180;st.gMid=.5;st.gradOn=true;st.colorKey=name;syncUI();thumbsSoon();draw();commit();};return bt;}
function buildGradGrid(){const g=$('#gridGrad');g.innerHTML='';GRADS.forEach(([n,a,b,d])=>g.appendChild(gradSwatch(n,a,b,d)));
  const ig=imageGrad();if(ig)g.appendChild(gradSwatch('Image',ig[0],ig[1],45));updColorSel();}
function updColorSel(){$$('#gridMetal .sw').forEach(b=>b.setAttribute('aria-pressed',String(!st.gradOn&&st.colorKey===b.dataset.key)));
  $$('#gridGrad .sw').forEach(b=>b.setAttribute('aria-pressed',String(st.gradOn&&st.colorKey===b.dataset.key)));
  $('#colorName').textContent=st.gradOn?(GRADS.some(g=>g[0]===st.colorKey)||st.colorKey==='Image'?st.colorKey+' gradient':'Custom gradient'):st.colorKey;}
syncers.push(updColorSel);
function updVis(){const P=PAT[st.formula];
  $('#rowCount').hidden=!P.cl;$('#rowLine').hidden=!P.xl;$('#rowDepth').hidden=!P.dl;$('#rowAccent').hidden=!P.acc;
  $('#rowCustom').hidden=st.gradOn;['rowGradFrom','rowGradTo','rowGradMid','rowGradAng'].forEach(i=>$('#'+i).hidden=!st.gradOn);
  const t=st.tex!=='none';$('#rowTexAmt').hidden=$('#rowTexRot').hidden=$('#rowShuffleTex').hidden=!t;$('#rowTexDens').hidden=!t||st.tex==='energy';$('#rowEAmt').hidden=$('#rowELen').hidden=st.tex!=='energy';$('#rowEnergy').hidden=st.tex!=='energy';
  $('#rowPad').hidden=st.autoFit;}
syncers.push(updVis);

const LOOKS=[
 {name:'Hero',formula:'ridge',depth:.75,color:'#8a9199',colorKey:'Steel',tex:'stone',texAmt:.85,width:.11},
 {name:'Enemy',formula:'ridge',depth:.75,gradOn:true,g1:'#ff8a1f',g2:'#7a0c10',gAng:Math.PI/4,colorKey:'Enemy',tex:'stone',texAmt:.85,width:.11},
 {name:'Royal Braid',formula:'braid',color:'#d9a521',colorKey:'Gold',accent:'#2a1b4d',width:.13,count:10,depth:.6},
 {name:'Frost Scales',formula:'scales',color:'#8fd3f0',colorKey:'Ice',width:.14,count:20,depth:.5},
 {name:'Arcane Energy',formula:'ridge',depth:.75,gradOn:true,g1:'#b36cff',g2:'#1a2a8c',gAng:Math.PI/4,colorKey:'Arcane',tex:'energy',texAmt:.85,eCol:'#c7b3ff',width:.13},
 {name:'Bone Runes',formula:'tally',color:'#d9cdb0',colorKey:'Bone',accent:'#b3202e',width:.14,count:40,depth:.7},
 {name:'Oak & Iron',formula:'studs',color:'#7a5230',colorKey:'Wood',accent:'#3c4148',tex:'wood',texAmt:.7,width:.16,count:16,depth:.55},
 {name:'Dragon Flames',formula:'flames',gradOn:true,g1:'#ffd23f',g2:'#b3111a',gAng:Math.PI/2,colorKey:'Lava',width:.18,count:14,depth:.75}];
let saved=[];try{const raw=JSON.parse(store.get('tw_styles')||'[]');saved=(Array.isArray(raw)?raw:[]).map(l=>({name:String(l&&l.name||'My look').slice(0,24),...sanitizeSettings(l)})).filter(l=>l.formula).slice(0,24);}catch(e){saved=[];}
const lookFull=l=>{const f=Object.prototype.hasOwnProperty.call(PAT,l.formula)?l.formula:'plain';return{...RING_DEFAULT,count:PAT[f].n,depth:PAT[f].d,lineW:PAT[f].xd||.1,...l,formula:f,tex:fixTex(l.tex)};};
function buildLooks(){const box=$('#looks');box.innerHTML='';
  const add=(l,idx)=>{const d=document.createElement('div');d.className='look';d.setAttribute('role','listitem');
    d.innerHTML='<button class="a"><canvas width="112" height="112"></canvas><span></span></button>';
    d.querySelector('span').textContent=l.name;d.querySelector('.a').title='Apply '+l.name;d.querySelector('.a').onclick=()=>applyLook(l);d._look=l;
    if(idx!=null){const x=document.createElement('button');x.className='x';x.textContent='×';x.title='Delete saved look';x.setAttribute('aria-label','Delete '+l.name);
      x.onclick=()=>{saved.splice(idx,1);store.set('tw_styles',JSON.stringify(saved));buildLooks();thumbsNow();};d.appendChild(x);}
    box.appendChild(d);};
  saved.forEach((l,i)=>add(l,i));LOOKS.forEach(l=>add(l));}
function applyLook(l){const f=lookFull(l);RING_KEYS.forEach(k=>st[k]=f[k]);syncUI();thumbsSoon();draw();commit();}
const randomBetween=(a,b)=>a+Math.random()*(b-a),randomItem=a=>a[Math.floor(Math.random()*a.length)];
$('#bShuffleLook').onclick=()=>{const f=randomItem(PAT_ORDER),P=PAT[f],m=randomItem(METALS),g=Math.random()<.3?randomItem(GRADS):null,t=Math.random()<.45?randomItem(TEX.slice(1))[0]:'none';
  applyLook({formula:f,color:m[1],colorKey:g?g[0]:m[0],gradOn:!!g,g1:g?g[1]:'#ff8a1f',g2:g?g[2]:'#7a0c10',gAng:g?g[3]*Math.PI/180:Math.PI/4,accent:randomItem(METALS)[1],width:+randomBetween(.09,.16).toFixed(2),
    count:Math.round(clamp(P.n*randomBetween(.75,1.3),P.min,P.max)),depth:+randomBetween(.35,.8).toFixed(2),tex:t,texAmt:TEX_AMT[t]||.6,eAmt:Math.round(randomBetween(3,9)),eLen:+randomBetween(.7,1.4).toFixed(2),texRot:Math.random()<.5?0:Math.PI/2,lAng:Math.random()*TAU,seed:1+Math.floor(Math.random()*9999),eCol:randomItem(['#5ec8ff','#c7b3ff','#ffd36b','#7dff9b'])});};
$('#bTexShuffle').onclick=()=>{st.seed=1+Math.floor(Math.random()*9999);draw();thumbsSoon();commit();};
['#bShuffleLook','#bSaveLook'].forEach(q=>$(q).addEventListener('click',e=>e.preventDefault()));
$('#bSaveLook').onclick=()=>{$('#saveName').value='';$('#saveDlg').showModal();setTimeout(()=>$('#saveName').focus(),30);};
$('#saveForm').addEventListener('submit',e=>{if(e.submitter&&e.submitter.value==='ok'){const name=$('#saveName').value.trim()||'My look',l={name};RING_KEYS.forEach(k=>l[k]=st[k]);
  saved.unshift(l);saved=saved.slice(0,24);store.set('tw_styles',JSON.stringify(saved));buildLooks();thumbsNow();toast('Saved “'+name+'”.');}});

/* thumbnails are redrawn lazily (debounced, only while the Ring tab is open) */
let thumbT=0,thumbsStale=true;
function thumbsSoon(force){thumbsStale=true;if(tab!=='ring')return;clearTimeout(thumbT);thumbT=setTimeout(thumbsNow,force?0:140);}
function thumbsNow(){if(tab!=='ring')return;thumbsStale=false;
  PAT_ORDER.forEach(id=>{const P=PAT[id],c=patBtns[id].querySelector('canvas').getContext('2d');c.clearRect(0,0,120,120);
    drawRing(c,60,56,{...st,formula:id,tex:'none',width:.3,count:id===st.formula?st.count:P.n,depth:id===st.formula?st.depth:P.d,lineW:id===st.formula?st.lineW:(P.xd||.1)});});
  /* each look is drawn on your own picture and pop-out, so you choose between real results */
  $$('#looks .look').forEach(d=>{const l=lookFull(d._look),c=d.querySelector('canvas').getContext('2d');c.clearRect(0,0,112,112);
    if(!st.src){drawRing(c,56,52,{...l,width:Math.min(.34,l.width*2.2)});return;}
    const keep={};RING_KEYS.forEach(k=>keep[k]=st[k]);const sv={shadow:st.shadow,iso:st.iso,prev:st.prev,tool:st.tool,vz:st.vz,vx:st.vx,vy:st.vy};
    Object.assign(st,l,{iso:false,prev:false,vz:1,vx:0,vy:0});
    try{render(c,112,{clean:true,pad:st.autoFit?st.padCur:st.pad});}finally{Object.assign(st,keep,sv);}});}

/* ===== 13-tabs-export.js ===== */
/* ---------- tabs ---------- */
const TABS=['image','popout','ring','export'];let tab='image';
function setTab(name,focus){tab=name;$('#toast').classList.remove('on');document.body.dataset.step=name;TABS.forEach(t=>{const sel=t===name;$('#t-'+t).setAttribute('aria-selected',String(sel));$('#t-'+t).tabIndex=sel?0:-1;$('#p-'+t).hidden=!sel;});
  if(name!=='popout')sgClose();
  stepTool();rove();
  if(name==='popout'&&st.sgPending&&!st.selCount&&st.src){st.sgPending=false;setTimeout(()=>{if(tab==='popout'&&!st.selCount)runSuggest();},80);}
  showTip();updProgress();
  if(focus)$('#t-'+name).focus();
  if(name==='ring'&&thumbsStale)thumbsNow();if(name==='export'){updExport();miniSoon(true);}
  if(!DESKTOP.matches)scrollTo({top:0});else $('.inspector').scrollTop=0;}
$$('.tab').forEach(b=>{b.onclick=()=>setTab(b.dataset.tab);
  b.addEventListener('keydown',e=>{const i=TABS.indexOf(b.dataset.tab);let n=-1;
    if(e.key==='ArrowRight')n=(i+1)%TABS.length;else if(e.key==='ArrowLeft')n=(i+TABS.length-1)%TABS.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=TABS.length-1;
    if(n>=0){e.preventDefault();setTab(TABS[n],true);}});});
$$('[data-next]').forEach(b=>b.onclick=()=>setTab(b.dataset.next));

/* ---------- export ---------- */
/* st.exportWhat: token | ring | pop | layers.  st.exportFmt: png | webp */
const FMT={png:{type:'image/png',ext:'png'},webp:{type:'image/webp',ext:'webp'}};
function zipStore(files){const enc=new TextEncoder(),d=new Date(),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),parts=[],cd=[];let zipPos=0;
  for(const f of files){const nm=enc.encode(f.name),crc=crc32(f.bytes),lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,tm,true);lh.setUint16(12,dt,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,f.bytes.length,true);lh.setUint32(22,f.bytes.length,true);lh.setUint16(26,nm.length,true);lh.setUint16(28,0,true);
    parts.push(new Uint8Array(lh.buffer),nm,f.bytes);
    const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,tm,true);ch.setUint16(14,dt,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,f.bytes.length,true);ch.setUint32(24,f.bytes.length,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,zipPos,true);
    cd.push(new Uint8Array(ch.buffer),nm);zipPos+=30+nm.length+f.bytes.length;}
  let cds=0;for(const p of cd)cds+=p.length;
  const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cds,true);end.setUint32(16,zipPos,true);
  return new Blob([...parts,...cd,new Uint8Array(end.buffer)],{type:'application/zip'});}
/* one rendered image: the whole token or a single layer, as PNG or WebP (falls back to PNG where WebP is unavailable) */
async function renderImage(layer,fmt,embed){const S=st.exportSize,c=mk();c.width=c.height=S;
  render(c.getContext('2d'),S,{clean:true,hi:true,pad:exportPad(),layer});
  let ext=fmt,blob=await new Promise(r=>c.toBlob(r,FMT[fmt].type,.95));
  if(!blob||blob.type!==FMT[fmt].type){ext='png';blob=await new Promise(r=>c.toBlob(r,'image/png'));if(fmt==='webp')toast('This browser cannot save WebP, so PNG was used.');}
  if(!blob||!embed||layer)return{blob,ext};
  const e=await embedImage(),chunk=buildChunk(projectMeta(e),e.bytes),bytes=new Uint8Array(await blob.arrayBuffer());
  if(ext==='png')return{blob:new Blob([injectChunk(bytes,chunk)],{type:'image/png'}),ext};
  /* WebP: append a RIFF chunk "TKWS" and fix the RIFF size */
  const pl=chunk.subarray(8,chunk.length-4),pad=pl.length&1,out=new Uint8Array(bytes.length+8+pl.length+pad),dv=new DataView(out.buffer);
  out.set(bytes);out.set([0x54,0x4b,0x57,0x53],bytes.length);dv.setUint32(bytes.length+4,pl.length,true);out.set(pl,bytes.length+8);dv.setUint32(4,out.length-8,true);
  return{blob:new Blob([out],{type:'image/webp'}),ext};}
const exportBase=()=>($('#fname').value||'').trim().replace(/[\\/:*?"<>|]+/g,'').replace(/\.(png|webp|zip)$/i,'')||'token';
function saveBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast('Downloading '+name);}
async function exportFile(){const what=st.exportWhat,base=exportBase(),fmt=st.exportFmt,embed=st.embedOn;
  if(what==='token'){const r=await renderImage(undefined,fmt,embed);return{blob:r.blob,name:base+'.'+r.ext};}
  if(what==='ring'||what==='pop'){const r=await renderImage(what,fmt,false);return{blob:r.blob,name:base+(what==='ring'?'-ring.':'-popout.')+r.ext};}
  const parts=[['token',undefined],['ring','ring'],['picture','art'],['popout','pop']],files=[];
  for(const[n,layer]of parts){const r=await renderImage(layer,fmt,embed&&!layer);files.push({name:base+'-'+n+'.'+r.ext,bytes:new Uint8Array(await r.blob.arrayBuffer())});}
  return{blob:zipStore(files),name:base+'-layers.zip'};}
async function exportPng(){busy(1,'Rendering…');await new Promise(r=>setTimeout(r,20));
  try{const r=await exportFile();if(!r.blob)return toast('Export failed.');await saveBlob(r.blob,r.name);}finally{busy(-1);}}
function projectMeta(e){const r=e.crop,cs=cropSettings(r),m=cropMask(r);
  return{app:'token-workshop',v:3,created:new Date().toISOString(),img:{type:e.type,crop:{x:r.x,y:r.y,w:r.w,h:r.h,W:st.sw,H:st.sh}},
  settings:{...Object.fromEntries(SETTINGS.map(k=>[k,st[k]])),...cs},mask:{w:r.w,h:r.h,rle8:b64enc(rle8Enc(m))},history:logLines().slice(-LOGMAX).map(x=>x.slice(0,100))};}
async function makeBlob(embed){return(await renderImage(undefined,'png',embed)).blob;}
async function copyPng(){busy(1,'Rendering…');await new Promise(r=>setTimeout(r,20));
  try{const blob=await makeBlob(false);await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);toast('Copied to clipboard.');}
  catch(e){toast('Copy is blocked here. Use Download instead.');}finally{busy(-1);}}
$('#bDownload').onclick=exportPng;$('#bCopy').onclick=copyPng;
const WHAT_NOTE={token:'The finished token: picture, ring and pop-out together.',ring:'Only the ring, transparent in the middle. Handy as a reusable frame.',pop:'Only the pop-out part of the picture, transparent elsewhere.',layers:'A .zip with the finished token plus ring, picture and pop-out as separate transparent files. All have the same framing, so they stack exactly.'};
function updHistList(){const L=logLines(),ol=$('#histList');if(!ol)return;ol.textContent='';L.forEach(x=>{const li=document.createElement('li');li.textContent=x;ol.appendChild(li);});
  $('#histNote').textContent=L.length?'Saved inside the file as text (a few KB at most). Read-only: it shows what was done, it cannot be replayed.':'Nothing recorded yet.';}
function updExport(){updHistList();$('#dlSize').textContent=st.exportSize+' px';
  const ext=st.exportWhat==='layers'?'zip':st.exportFmt;$('#fext').textContent='.'+ext;$('#dlWhat').textContent=st.exportWhat==='layers'?'Download layers (.zip)':st.exportWhat==='ring'?'Download ring ('+ext.toUpperCase()+')':st.exportWhat==='pop'?'Download pop-out ('+ext.toUpperCase()+')':'Download '+ext.toUpperCase();
  $('#whatNote').textContent=WHAT_NOTE[st.exportWhat];$('#bDownload').title='Download as '+ext+' (Ctrl/⌘+S)';if(!st.full)return;
  const native=Math.round(Math.min(st.full.width,st.full.height)/st.zoom/(1-2*exportPad()));
  $$('#sizes button').forEach(b=>{const soft=+b.dataset.v>native*1.05;b.classList.toggle('soft',soft);b.title=soft?'Larger than your photo can deliver sharply':'';});
  $('#expNote').textContent=native>=2048?'Your photo has enough detail for every size.':'Your photo stays sharp up to about '+native+' px at this zoom. Sizes marked ↑ are upscaled and may look soft.';}
let miniT=0;function miniSoon(now){if(tab!=='export')return;clearTimeout(miniT);miniT=setTimeout(drawMini,now?0:100);}
function drawMini(){if(!st.src||tab!=='export')return;const S=192,c=off(3,S);render(c.getContext('2d'),S,{clean:true,pad:exportPad()});
  const dpr=devicePixelRatio||1;$$('.mini').forEach(m=>{const px=Math.round(+m.dataset.s*dpr);m.width=m.height=px;const x=m.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,px,px);});}

/* ===== 13a-autosave.js ===== */
/* ---------- autosave: the session is kept in this browser (IndexedDB) and comes back on the next visit ---------- */
const AUTO_KEY='session';let autoReady=false,autoT=0;
function idbOpen(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('no indexedDB'));
  const r=indexedDB.open('token-workshop',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function idbDo(mode,fn){const d=await idbOpen();try{return await new Promise((res,rej)=>{const t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));
  t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error);});}finally{d.close();}}
async function autosaveNow(){clearTimeout(autoT);if(!autoReady||!st.src)return;
  try{const e=await embedImage();await idbDo('readwrite',s=>s.put({meta:projectMeta(e),img:e.bytes,name:$('#fname').value,size:st.exportSize,at:Date.now()},AUTO_KEY));}catch(err){}}
function autosaveSoon(){if(!autoReady)return;clearTimeout(autoT);autoT=setTimeout(autosaveNow,2000);}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')autosaveNow();});
addEventListener('pagehide',autosaveNow);
async function autoRestore(){
  try{const r=await idbDo('readonly',s=>s.get(AUTO_KEY));
    if(r&&validMeta(r.meta)&&r.img instanceof Uint8Array&&r.img.length<LIMITS.file&&HIST.a.length<=1){
      await restoreProject({meta:r.meta,img:r.img},'Welcome back. Your last session was restored.');
      if(typeof r.name==='string')$('#fname').value=r.name.slice(0,80);
      if([256,512,1024,2048].includes(r.size)){st.exportSize=r.size;syncUI();}}}
  catch(err){}
  autoReady=true;}

/* ===== 13b-table.js ===== */
/* ---------- table-size preview: the token as it will look small, on the chosen preview background ---------- */
let stripOn=false,stripT=0;
function stripSoon(){if(!stripOn)return;clearTimeout(stripT);stripT=setTimeout(drawStrip,140);}
function drawStrip(){if(!stripOn||!st.src)return;const dpr=Math.min(2,devicePixelRatio||1),S=Math.round(120*dpr),big=mk();big.width=big.height=S;
  render(big.getContext('2d'),S,{clean:true,pad:exportPad()});
  $$('#tableStrip canvas').forEach(c=>{const px=+c.dataset.px,n=Math.round(px*dpr);c.width=c.height=n;c.style.width=c.style.height=px+'px';
    const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(big,0,0,n,n);});}
function setStrip(on){stripOn=on;$('#tableStrip').hidden=!on;$('.canvas-col').classList.toggle('with-strip',on);store.set('tw_table',on?'1':'0');$('#mTable').setAttribute('aria-checked',String(on));if(on)drawStrip();}
$('#mTable').onclick=()=>{closeMenu();setStrip(!stripOn);};

/* grid cells are a tenth of the board width in pixels, set here so they stay square on the board and on the wide, short strip */
{const col=$('.canvas-col'),boardEl=$('#board'),sync=()=>{const w=boardEl.clientWidth;if(w)col.style.setProperty('--cell',(w/10)+'px');};
 new ResizeObserver(sync).observe(boardEl);sync();}

/* ===== 14-keyboard-boot.js ===== */
/* ---------- keyboard ---------- */
addEventListener('keydown',e=>{
  if(e.key==='Alt'){st.alt=true;updBadge();draw();}
  const t=e.target,typing=t.matches&&t.matches('input[type=text],input[type=number],textarea,select,[contenteditable]'),mod=e.ctrlKey||e.metaKey;
  if(mod&&!e.altKey){const k=e.key.toLowerCase();
    if(k==='s'){e.preventDefault();exportPng();return;}
    if(!typing){if(k==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}if(k==='y'){e.preventDefault();redo();return;}}}
  if(typing||mod||document.querySelector('dialog[open]'))return;
  const onCanvas=document.activeElement===cv,k=e.key,free=onCanvas||t===document.body;
  if(st.mag){if(k==='Enter'){e.preventDefault();magFinish();return;}if(k==='Escape'){e.preventDefault();magCancel();draw();return;}if(k==='Backspace'||k==='Delete'){e.preventDefault();magBack();return;}}
  if(k===' '&&free){e.preventDefault();if(!st.space){st.space=true;cv.style.cursor='grab';updBadge();}return;}
  if((k==='Delete'||k==='Backspace')&&free){e.preventDefault();clearSel();return;}
  const low=k.toLowerCase();
  if(low==='v')goTool('move');else if(low==='w')goTool('select');else if(low==='b')goTool('brush');else if(low==='l')goTool('lasso');else if(low==='e')goTool('magnet');else if(low==='i'&&tab==='popout')toggleIso();else if(low==='m'&&tab==='popout')toggleMask();else if(low==='p')togglePrev();
  else if(onCanvas&&st.tool!=='move'&&(k.startsWith('Arrow')||k==='Enter'))kbCursor(e);
  else if(k==='['){st.brush=clamp(st.brush-2,2,40);SLI.brush.sync();draw();}else if(k===']'){st.brush=clamp(st.brush+2,2,40);SLI.brush.sync();draw();}
  else if(k==='?'){$('#helpDlg').showModal();}
  else if(onCanvas){const step=e.shiftKey?.05:.01;let h=true;
    if(k==='ArrowLeft')st.ix-=step;else if(k==='ArrowRight')st.ix+=step;else if(k==='ArrowUp')st.iy-=step;else if(k==='ArrowDown')st.iy+=step;
    else if(k==='+'||k==='=')zoomKey(1,e.shiftKey);else if(k==='-'||k==='_')zoomKey(-1,e.shiftKey);else if(k==='0')resetView();else h=false;
    if(h){e.preventDefault();viewChanged();commitSoon();}}});
addEventListener('keyup',e=>{if(e.key==='Alt'){st.alt=false;updBadge();draw();}if(e.key===' '&&st.space){st.space=false;cv.style.cursor='';updBadge();}});
addEventListener('blur',()=>{st.alt=false;st.space=false;cv.style.cursor='';updBadge();});

/* ---------- keyboard cursor: Select and Brush can be used without a pointer ---------- */
function kbCursor(e){e.preventDefault();const S=cv.width,k=e.key;
  if(!st.kc){const c=toTok({x:S/2,y:S/2});st.kc={x:c.x,y:c.y};}
  if(k.startsWith('Arrow')){const d=(e.shiftKey?5:1)*S/100/st.vz;
    st.kc.x=clamp(st.kc.x+(k==='ArrowRight'?d:k==='ArrowLeft'?-d:0),0,S);st.kc.y=clamp(st.kc.y+(k==='ArrowDown'?d:k==='ArrowUp'?-d:0),0,S);
    const sx=st.kc.x*st.vz+st.vx*S,sy=st.kc.y*st.vz+st.vy*S;
    if(sx<.1*S)st.vx+=(.1*S-sx)/S;if(sx>.9*S)st.vx-=(sx-.9*S)/S;if(sy<.1*S)st.vy+=(.1*S-sy)/S;if(sy>.9*S)st.vy-=(sy-.9*S)/S;clampView();
    if(st.tool==='brush')st.hover={x:st.kc.x,y:st.kc.y};}
  const q=toImg(geom(S,effPad()),st.kc.x,st.kc.y);
  if(k==='Enter'){const mode=e.shiftKey?'sub':curMode();
    if(st.tool==='select')wandStart(q.u,q.v,mode);
    else if(st.tool==='brush'){startPaint();dab(q.u,q.v,brushR(),mode==='sub'?0:255);if(mode!=='sub'&&!st.selCount)st.selCount=1;st.popDirty=true;endPaint();}}
  draw();}
/* ---------- toolbar: one tab stop, arrow keys move between the buttons ---------- */
const toolBtns=()=>[...document.querySelectorAll('.tools .tbtn')];
function rove(keep){const all=toolBtns(),ok=b=>!b.disabled&&b.offsetParent;
  let h=keep&&ok(keep)?keep:all.find(b=>b.getAttribute('aria-pressed')==='true'&&ok(b))||all.find(ok);
  all.forEach(b=>b.tabIndex=b===h?0:-1);}
{const bar=document.querySelector('.tools');
 bar.addEventListener('focusin',e=>{if(e.target.matches('.tbtn'))rove(e.target);});
 bar.addEventListener('keydown',e=>{const all=toolBtns().filter(b=>!b.disabled&&b.offsetParent),i=all.indexOf(document.activeElement);if(i<0)return;
   const m={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];let n=-1;
   if(m)n=(i+m+all.length)%all.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=all.length-1;
   if(n>=0){e.preventDefault();all[n].focus();}});
 syncers.push(()=>rove());}
/* ---------- sync every control from state (undo/redo, looks, load) ---------- */
function syncUI(){syncers.forEach(f=>f());updExport();}

/* ---------- phone: while typing the file name, hide the preview and tab bar so the field stays visible ---------- */
{const f=$('#fname');
 f.addEventListener('focus',()=>{if(!DESKTOP.matches){document.body.classList.add('kb');setTimeout(()=>f.scrollIntoView({block:'center'}),60);}});
 f.addEventListener('blur',()=>document.body.classList.remove('kb'));
 f.addEventListener('keydown',e=>{if(e.key==='Enter')f.blur();});
 f.addEventListener('input',autosaveSoon);}

/* ---------- boot ---------- */
applyTheme();buildLooks();
loadSample();
applyMode();applyFine();setTab('image');syncUI();commit();draw();
if(!store.get('tw_coach'))$('#coach').hidden=false;
rove();{const t=store.get('tw_table');setStrip(t===null?DESKTOP.matches:t==='1');}autoRestore();

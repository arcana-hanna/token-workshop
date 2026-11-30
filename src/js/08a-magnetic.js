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

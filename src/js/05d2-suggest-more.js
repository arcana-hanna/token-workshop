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

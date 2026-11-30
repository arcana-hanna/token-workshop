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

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

/* Explicit portal routes win over saved preferences. Physics and score IDs stay shared. */
(()=>{
 const requested=new URLSearchParams(location.search).get('controls');let saved='touch';try{saved=localStorage.getItem('arc.golf.controls')||saved;}catch{}
 const mode=(requested||saved)==='motion'?'motion':'touch',label=mode==='motion'?'Motion':'Touch';
 function url(href){const u=new URL(href,location.href);if(u.origin===location.origin&&/\/(?:golf(?:-games|-motion)?|daily)\.html$/.test(u.pathname)&&!u.searchParams.has('controls')&&!u.searchParams.has('choose'))u.searchParams.set('controls',u.pathname.endsWith('/golf-motion.html')?'motion':mode);return u.href;}
 window.GolfControls={mode,isMotion:mode==='motion',label,url};
 window.addEventListener('DOMContentLoaded',()=>{
  document.body.dataset.controls=mode;if(requested)try{localStorage.setItem('arc.golf.controls',mode);}catch{}
  const portal=document.querySelector('.golf-intro'),host=portal||document.querySelector('#daily-lobby')||document.querySelector('#round-rules');
  if(portal){
   document.title='Golf · '+label+' | OffTask';document.getElementById('golf-portal-title').textContent='Golf · '+label;
   document.getElementById('golf-portal-description').textContent=(mode==='motion'?'Swing your phone. Set your aim, shape airborne shots, and swing through.':'Trace your swing. Take it back, then sweep through with your finger.')+' Four daily courses and seven skill challenges, with Normal, Pro, and Tour rankings.';
   const switcher=document.createElement('a');switcher.className='golf-portal-switch';const other=mode==='motion'?'touch':'motion';switcher.href='golf-games.html?controls='+other+'&difficulty='+GolfDifficulty.read();switcher.textContent='Switch to '+(other==='motion'?'Motion':'Touch')+' golf';portal.querySelector('p').after(switcher);
   document.querySelector('.motion-labs').hidden=mode!=='motion';
  }else if(host){
   const picker=document.createElement('label');picker.className='difficulty-picker golf-control-picker';picker.textContent='Swing controls';const select=document.createElement('select');select.setAttribute('aria-label','Swing controls');select.innerHTML='<option value="touch">Touch · trace your swing</option><option value="motion">Motion · swing your phone</option>';select.value=mode;picker.append(select);if(host.id==='round-rules')host.after(picker);else document.querySelector('#daily-difficulty').closest('label').before(picker);
   select.onchange=()=>{try{localStorage.setItem('arc.golf.controls',select.value);}catch{}const u=new URL(location.href);u.searchParams.set('controls',select.value);const d=document.querySelector('[aria-label="Forgiveness mode"]');if(d)u.searchParams.set('difficulty',d.value);location.href=u.href;};
   const note=document.createElement('p');note.className='muted';note.textContent='Touch and Motion have separate rankings and daily attempts for Normal, Pro and Tour.'+(mode==='motion'?' Set Aim & shape, then tap Ready. Swing back and return on the same plane. Longer backswings and quicker returns add distance; putts need only a small pendulum.':'');picker.after(note);
  }
  function decorate(root){const links=[...(root.matches?.('a[href]')?[root]:[]),...(root.querySelectorAll?.('a[href]')||[])];for(const a of links){const original=a.href,next=url(original);if(next!==original)a.href=next;if(new URL(a.href,location.href).pathname.endsWith('/golf-games.html')&&!a.classList.contains('golf-portal-switch')&&!a.classList.contains('golf-mode-choice')&&!new URL(a.href).searchParams.has('choose')){a.setAttribute('aria-label','Back to golf games');if(['All golf games','Golf games'].includes(a.textContent.trim()))a.textContent='Golf games';}}}
  decorate(document);new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)decorate(n);}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a)a.href=url(a.href);},true);
 });
})();

// Opens one game straight from its card, using the same buttons a player would.
(()=>{
 const box=document.getElementById('launcher'),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const press=async(sel,tries=60)=>{for(let i=0;i<tries;i++){const el=document.querySelector('[data-do="'+sel+'"]');if(el&&!el.disabled){el.click();return true}await wait(50)}return false};
 const home=()=>!document.body.dataset.phase||document.body.dataset.phase==='home';
 let busy=false;
 async function start(game){
  if(busy)return;busy=true;document.body.classList.add('launching');
  let me=0;try{me=Math.max(0,Math.min(19,+localStorage.getItem('party-char')||0))}catch{}
  for(const a of ['solo','cpu'+me,'games','single','play'+game])if(!await press(a))break;
  document.body.classList.remove('launching');busy=false;show()
 }
 const show=()=>{const on=home()&&!busy;if(box.hidden===on)box.hidden=!on;if(on)box.scrollTop=0};
 box.addEventListener('click',e=>{const b=e.target.closest('[data-game]');if(b)start(b.dataset.game)});
 new MutationObserver(()=>{if(!busy)show()}).observe(document.body,{attributes:true,attributeFilter:['data-phase']})
})();

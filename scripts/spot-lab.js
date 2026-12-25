// QA page for the Spotlight engine. /qa-spot?game=52&seats=4&view=phone|tv&me=0
// Runs a private room on a simulated clock, so a shot is repeatable.
(()=>{
 const q=new URLSearchParams(location.search),g=+(q.get('game')||52),n=+(q.get('seats')||4),tv=q.get('view')==='tv';
 let seed=+(q.get('seed')||7);Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const C=PartyCore,me=tv?-1:+(q.get('me')||0),BORN=1e6;
 document.body.className='arena live festival '+(tv?'display':'');
 Object.assign(document.body.dataset,{game:g,spotlight:C.directional(g)?'stick':[53,59,61].includes(g)?'buttons':'field',phase:'action',crowd:n>7?'large':'small'});
 for(const e of document.querySelectorAll('main>*:not(#world)'))e.style.display='none';
 PartyVenues?.show(g,document.getElementById('sky'));
 const s={game:g,phase:'action',me,now:BORN,since:BORN,until:BORN+4e4,input:{},people:Array.from({length:n},(_,i)=>({name:C.names[(i*3)%20],char:(i*3)%20,bot:tv||i!==me||q.get('bots')==='all'}))};
 const def=C.festival.games[g]||{};if(def.kind&&def.kind!=='solo')C.teams.prepare(s,g);
 C.world(s,g,BORN);
 const scene=PartyArt.create(document.getElementById('stage')),motion=C.motion(),guide=document.getElementById('guide'),ctx=guide.getContext('2d'),world=document.getElementById('world');
 let at=BORN,seq=0,script=[];
 const muted=q.get('sound')!=='1';let audio;Spot.audio.bind({muted:()=>muted,audio:()=>audio??=new AudioContext()});
 function snap(){s.now=s.world.at;const plain=JSON.parse(JSON.stringify({...s,world:s.world}));motion.accept(plain,at,0,true)}
 snap();
 function draw(paint){
  let w=s.world;const poses=motion.frame(at),b=w.b.map((p,i)=>({...p,...poses[i]}));
  w={...w,b,visualT:w.t+Math.max(0,Math.min(.65,(at-w.at)/1000))};
  def.preview?.(w,false);
  if(scene.spot){scene.spot.skip=!paint;if(scene.spot.tier)scene.spot.tier=0}
  scene.frame((at-BORN)/1000+5,{people:s.people,game:g,me,arenaState:{b,f:[],edge:5},world:w,phase:'action',now:at,labels:true,winners:[]});
  if(!paint)return;
  const W=world.clientWidth,H=world.clientHeight;guide.width=W;guide.height=H;ctx.clearRect(0,0,W,H);
  if(def.hud){ctx.save();def.hud(w,me,{ctx,labels:[],project:scene.project,text(){},ms:at,people:s.people});ctx.restore()}
  if(me>=0)PartyDirector.sideline(ctx,w,me,scene.project,W)
 }
 window.lab={s,scene,get w(){return s.world},get t(){return (at-BORN)/1000},
  // Queue inputs: {at:1.2,i:0,v:[1,0],skill:true,button:0}
  plan(list){script=list.slice().sort((a,b)=>a.at-b.at)},
  to(sec,dt=33){
   const end=BORN+sec*1000;
   while(at<end-.5){
    at=Math.min(end,at+dt);
    while(script.length&&BORN+script[0].at*1000<=at){
     const a=script.shift(),i=a.i??Math.max(0,me),p=s.world.b[i];
     s.people[i].bot=false;p.hold=a.v||[0,0];
     if(i===me&&a.skill)Spot.press({game:g,axis:p.hold,button:a.button||0,ready:def.ready?.(s.world,p,i)??!p.wait});
     C.drive(s.world,i,p.hold,a.skill?'skill':null,Math.round(at-BORN),a.button||0)
    }
    for(const [i,p] of s.world.b.entries())if(p.hold&&!s.people[i].bot)C.drive(s.world,i,p.hold);
    const before=s.world.at;C.tick(s,at);if(s.world.at!==before)snap();
    draw(false)
   }
   draw(true);
   const info=document.getElementById('stage').getContext('webgl2');info?.finish();
   return {t:+((at-BORN)/1000).toFixed(2),scores:s.world.b.map(p=>+(p.score||0).toFixed(1)),cam:scene.spot&&{...scene.spot.cam.state}}
  },
  live(){let prev=performance.now();const loop=now=>{at+=Math.min(60,now-prev);prev=now;C.tick(s,at);snap();draw(true);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
 };
 if(q.get('play')!=null)lab.live();
 document.title='ready'
})();

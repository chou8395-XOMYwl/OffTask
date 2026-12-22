import assert from 'node:assert/strict';
import './worker/party-api.mjs';

const C=globalThis.PartyCore;
function room(n,g){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'P'+char})),input:{}};
 C.lobby(s,10000);
 assert.ok(C.intro(s,g,10000));
 C.update(s,s.until);
 return s
}
function random(seed){
 return ()=>((seed=seed*16807%2147483647)-1)/2147483646
}
// Synthetic reactions exercise the actual room scoring. Model a
// first-timer following cues, a practised player and an 8 Hz blind cycle.
// Aim for the stripe on expert runs. A newcomer reacts when it lights.
function run(n,g,profile,seed){
 const s=room(n,g),rand=random(seed);
 const strategies=s.start.map((_,i)=>profile==='hint'?(i?'casual':'hint'):profile==='mixed'?['casual','mash','skilled','casual'][i%4]:
  profile==='crowd'?(i?'mash':'casual'):profile);
 const jitter=(mean,range)=>Math.round(mean+range*(2*rand()-1));
 const results=[];
 while(s.phase==='quick'){
  const q=s.extra,counts={11:4,15:1,27:9,28:4,29:3,45:1};
  const before=s.start.map(p=>p.score);
  const count=counts[g];
  function next(i,k,now){
   const p=s.start[i],style=strategies[i],fast=style==='skilled',spam=style==='mash';
   if(style==='hint')return p.done?Infinity:now+10;
   if(spam)return now+(profile==='mash'?125:k?jitter(130,20):jitter(170,140));
   if(q.rhythm){
    if(k>=q.path.length)return Infinity;
    return q.first+k*q.beat+(fast?jitter(15,75):jitter(87,117))
   }
   // Bridge is the speed event. Test sustained 4–5 Hz, faster taps,
   // and a slower builder who runs out of time but still earns credit.
   if(g===15)return now+(style==='slow'?365:fast?jitter(165,30):jitter(225,45));
   if(g===45){
    if(k>=q.hurdles.length)return Infinity;
    const h=C.taps.cone(q,now,k);
    return h.at+(fast?jitter(-h.ideal,110):jitter(-h.window+350,120))
   }
   if(p.done)return Infinity;
   if(p.miss>=0)return Math.max(p.lock+50,now+jitter(fast?340:510,100));
   return now+(fast?jitter(335,100):jitter(590,160))
  }
  const queue=s.start.map((_,i)=>({i,k:0,t:next(i,0,q.open),early:0,late:0}));
  for(;;){
   let event=queue[0];
   for(const e of queue)if(e.t<event.t)event=e;
   const {i,k,t}=event;
   if(t>=q.end)break;
   const p=s.start[i],key=C.taps.expected(q,p,t);
   const style=strategies[i],fast=style==='skilled',spam=style==='mash';
   // One player ignores the preview and taps 350 ms after the mint cue.
   if(style==='hint'&&!C.taps.glassHint(q,p,t-350)){event.t=t+10;continue}
   let choice=spam?k%count:q.rhythm?q.path[k]:key;
   if(style!=='hint'&&!spam&&count>1&&p.miss<0){
    const prob=g===28?(fast?.009:.035)*q.level:g===29?(fast?.035:.085)*q.level:fast?.025:.085;
    // Only use a visible clue if there was time to react before this tap.
    const trail=g===29&&C.taps.glassHint(q,p,t-180);
    if(!trail&&rand()<prob){
     const wrong=Array.from({length:count},(_,j)=>j).filter(j=>j!==choice);
     choice=wrong[Math.floor(rand()*wrong.length)];
     if(q.broken?.[p.pos]&(1<<choice))choice=key
    }
   }
   const pos=p.pos;
   assert.ok(C.taps.submit(s,i,s.turn,[[p.seq+1,choice,t]],t+90));
   if(t<q.open+4000)event.early+=p.pos-pos;
   if(t>=q.end-4000)event.late+=p.pos-pos;
   event.t=next(i,++event.k,t)
  }
  for(const [i,p] of s.start.entries()){
   const a={style:strategies[i],total:p.score,score:p.score-before[i],level:q.level,pos:p.pos,
    finished:Number(!!p.done),errors:p.errors||p.falls||0,opening:queue[i].early,closing:queue[i].late};
   if(q.rhythm){
    a.finished=Number(a.pos>=Math.ceil(q.path.length*.6));
    a.errors=q.path.length-p.pos
   }
   if(g===15)a.seconds=(q.end-q.open)/1000;
   if(g===45){
    const hit=k=>Number(!!(p.cones&(1<<k)));
    a.opening=hit(0)+hit(1)+hit(2);
    a.closing=hit(15)+hit(16)+hit(17)
   }
   results.push(a)
  }
  C.update(s,s.until)
 }
 assert.equal(s.phase,'done');
 return results
}
function trials(n,g,profile){
 const samples=[];
 for(let j=0;j<24;j++){
  const seed=g*101+n*301+j*5001;
  Math.random=random(seed);
  samples.push(...run(n,g,profile,seed+801))
 }
 return (key='score',level,style)=>{
  const f=samples.filter(v=>(!level||v.level===level)&&(!style||v.style===style));
  return f.reduce((a,e)=>a+e[key],0)/f.length
 }
}
// A crowd can reveal one bad pane per row. Runners get a personal
// correction immediately after a fall or if they are running out of time.
{
 const s=room(3,29),q=s.extra,safe=q.path[0],a=(safe+1)%3,b=(safe+2)%3;
 for(const [i,key] of [a,b].entries()){
  assert.ok(C.taps.submit(s,i,s.turn,[[1,key,q.open+100]],q.open+120));
  assert.ok(C.taps.glassHint(q,s.start[i],q.open+130));
  assert.equal(s.start[i].cracks,1<<key)
 }
 assert.equal(q.broken[0],1<<a);
 const p=s.start[2];
 q.front=3;
 assert.ok(!C.taps.glassHint(q,p,q.open+130));
 assert.ok(C.taps.glassHint(q,p,q.open+750));
 q.front=0;
 assert.ok(!C.taps.glassHint(q,p,q.open+750));
 assert.ok(C.taps.glassHint(q,{...p,at:q.end-1100},q.end-550))
}
const original=Math.random;
try{
 for(const n of [2,5,12]){
  let wins=0,draws=0;
  for(let j=0;j<100;j++){
   const seed=29*101+n*301+j*5001;
   Math.random=random(seed);
   const [watch,...others]=run(n,29,'hint',seed+801).slice(-n);
   const best=Math.max(...others.map(a=>a.total));
   assert.ok(watch.finished&&watch.total>=33,'Assisted crossings should still be valuable');
   wins+=Number(watch.total>best);draws+=Number(watch.total===best)
  }
  assert.ok(wins+draws<40,'Waiting for all clues dominates at '+n+' players');
  if(process.env.TAP_STATS)console.log('Glass Dash hint-only wins / ties over 100 matches at',n,wins,draws)
 }
 for(const g of [11,15,27,28,29,45])for(const n of [2,5,12]){
  const mash=trials(n,g,'mash'),casual=trials(n,g,'casual'),skilled=trials(n,g,'skilled');
  const log={mash:mash(),casual:casual(),skilled:skilled()};
  if(g===11||g===27){
   assert.ok(casual()>mash()*1.25&&skilled()>casual()*1.2);
   assert.ok(casual('opening')>3&&casual('closing')>3)
  }else if(g===15){
   const slow=trials(n,g,'slow');
   assert.ok(casual('seconds')>=13&&casual('seconds')<=16);
   assert.ok(mash('seconds')<skilled('seconds')&&skilled('seconds')<casual('seconds'));
   assert.equal(slow('seconds'),20);
   assert.equal(slow(),54);
   assert.equal(mash(),64);
   Object.assign(log,{slowSeconds:slow('seconds'),casualSeconds:casual('seconds'),
    skilledSeconds:skilled('seconds'),mashSeconds:mash('seconds')})
  }else if(g===45){
   // Gold is now wide enough for a 350±120 ms reaction on all three.
   // A moving precision target, rather than unavoidable spills, separates skill.
   assert.equal(casual('opening'),3);
   assert.equal(casual('closing'),3);
   assert.ok(skilled()>casual()&&casual()>mash()+10);
   Object.assign(log,{firstThree:casual('opening'),lastThree:casual('closing')})
  }else{
   const last=g===29?3:5;
   assert.ok(casual('finished',1)>.9&&casual('finished',last)>.7);
   assert.ok(casual('errors',last)>casual('errors',1)&&skilled()>casual());
   assert.ok(skilled()>mash());
   const mixed=trials(n,g,'mixed');
   assert.ok(mixed('score',null,'casual')>mixed('score',null,'mash'));
   if(g===28){
    assert.ok(mash('finished',5)<.12);
    assert.ok(skilled()>casual()*1.2&&casual()>mash()*2)
   }
   else if(n>2){
    const crowd=trials(n,g,'crowd');
    log.crowdMash=crowd('score',null,'mash');
    log.crowdCasual=crowd('score',null,'casual');
    assert.ok(log.crowdCasual>log.crowdMash)
   }
   Object.assign(log,{casualFirst:casual('finished',1),casualLast:casual('finished',last),mashLast:mash('finished',last),
    mixedMash:mixed('score',null,'mash'),mixedCasual:mixed('score',null,'casual')})
  }
  if(process.env.TAP_STATS)console.log(g,n,Object.entries(log).map(([k,v])=>k+'='+v.toFixed(2)).join(' '))
 }
}finally{Math.random=original}
console.log('Tap challenge checks passed for 2, 5 and 12 seats. All six contests reached results.');

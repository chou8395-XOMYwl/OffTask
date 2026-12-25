// Shared phone prediction and room scoring. Every level uses a new turn number.
(()=>{
const C=globalThis.PartyCore;
const arcade=[11,14,15,21,26,45],games=[27,28,29,...arcade],rand=n=>Math.floor(Math.random()*n);
// Repeats enter after the first two measures. No long single-key runs.
// Glass can jump across the full board, including straight from left to right.
function pattern(game,n,level){
 const a=[];
 for(let i=0;i<n;i++){
  const choices=Array.from({length:game===29?3:4},(_,k)=>k)
   .filter(k=>a[i-1]!==k||level>=3&&a[i-2]!==k);
  a.push(choices[rand(choices.length)])
 }
 return a
}
// [steps, full-path preview in milliseconds]. Each step has three lanes.
const bridges=[[5,3100],[7,2975],[9,2850]];
const retryMs=620;
// The worker advances the room before applying a packet. Keep a team
// result open exactly as long as an on-time final hit can still arrive.
const transitMs=400;
// Give a runner time to recall the next step before showing the mint
// lane. Otherwise a single fast leader reveals the rest of the route.
function glassHint(q,p,at){
 if(at<q.open||at>=q.end||p.done)return false;
 const pause=at-Math.max(q.open,p.at);
 // A later packet may have advanced the leader already. Judge a delayed
 // step against the leader at that tap, so recall credit survives a reorder.
 const behind=q.front>=p.pos+2&&(q.frontAt?.[p.pos+2]??0)<=at;
 const lastChance=q.end-at<(q.path.length-p.pos)*690;
 // A trailing player gets a short chance to recall the lane. A fall
 // or a looming deadline still shows the mint cue just as quickly.
 return p.litRow===p.pos||p.miss>=0||pause>=(lastChance?340:behind?700:1450)
}
function speedBonus(q,at,p){
 const cap=3;
 // The first clean landing on a friend's light saves half a second
 // on the speed calculation, without extending the shared deadline.
 const assist=q.glass&&p?.rescuedAt?500:0;
 const speed=Math.max(1,Math.min(cap,Math.ceil(cap*(q.end-at+assist)/(q.end-q.open))));
 // Forgive the first fall for speed. The no-falls award is separate,
 // and no fall removes a step or the two points for finishing.
 return q.glass?Math.max(0,speed-Math.max(0,(p?.falls||0)-1)):speed
}
const maxRows=Math.max(...bridges.map(([rows])=>rows));
const checkpoints={14:9,21:5,26:3};
function contest(s,q){
 const active=s.people.flatMap((p,i)=>p.left?[]:[i]);
 if(s.game===29){q.rounds=bridges.length;q.count=5;q.broken=Array(q.path.length).fill(0);q.front=0;q.frontAt=[]}
 if(s.game===27){
  q.gold=[3000,7000,11000,15000,18000].map(dt=>({open:q.open+dt,winners:[]}));
  q.chase=q.gold.at(-1).open;
  q.showdown=active.length>1
 }
 if(active.length<2&&!s.sides)return;
 if(s.sides&&[11,15].includes(s.game)){
  q.crews=s.sides;
  if(s.game===11){q.rush=[0,0];q.charge=[0,0];s.parcelClock=[]}
  else {q.crossings=[null,null];s.bridgeTaps=[[],[]];s.crewChangedAt=[0,0]}
  return
 }
 if(s.game===28){
  // Keep the two bands together for all five verses.
  const previous=s.extra?.bands;
  q.bands=previous||s.sides||s.people.map((_,i)=>active.indexOf(i)&1);
  q.wins=s.extra?.wins||[0,0];
  if(s.sides)s.sides=q.bands;
 }else if(checkpoints[s.game]){
  q.interval=checkpoints[s.game];q.flags=[]
 }
}
function battle(q,players,people){
 // Each drummer contributes the same weight, even on uneven teams.
 // Center strikes score double and the final hit is worth twice as much.
 const points=[0,0],size=[0,0],played=[0,0],finish=[0,0];
 let perfect=true;
 players.forEach((p,i)=>{
  if(people[i].left)return;
  const k=q.bands[i];
  size[k]++;played[k]+=p.pos;points[k]+=p.pos+(p.clean||0)+p.bonus;
  if(!p.done||p.clean!==q.path.length)perfect=false;
  else finish[k]+=p.at-q.open
 });
 const active=size.every(Boolean);
 const values=points.map((v,k)=>v/(size[k]||1));
 const margin=values[0]-values[1];
 const result={values,winner:!active||Math.abs(margin)<1e-6?-1:Number(margin<0),active,
  progress:played.map((v,k)=>v/(size[k]||1))};
 // Only use speed when every active drummer played perfectly. Average
 // the accepted final taps per band so extra seats and late polls are fair.
 if(active&&perfect&&!q.rhythm){
  result.finish=finish.map((v,k)=>v/size[k]);
  const delta=result.finish[0]-result.finish[1];
  if(Math.abs(delta)>=500)result.winner=Number(delta>0)
 }
 return result
}
// Settle once on the server. A late poll can skip the result animation.
function settle(s){
 const q=s.extra;
 if(!q.bands||q.result)return;
 q.result=battle(q,s.start,s.people);
 if(q.wins&&q.result.winner>=0)q.wins[q.result.winner]++;
 else if(q.wins&&(q.result.finish||q.rhythm&&q.result.active&&q.result.values[0]>0)){q.wins[0]++;q.wins[1]++}
}
// A fresh tray follows each grab, even after a blast. The whole room
// draws from the same shuffled trays. No tap can reach the end of the deck.
function parcelStart(s,now){
 const open=now+1200,end=open+20000,cargo=[],deck=[];
 while(cargo.length<Math.ceil((end-open)/225)+1){
  const n=cargo.length;
  const tray=['gold','box',n%3===2?'raid':n>=5&&n%2?'bomb':'box','bomb'];
  for(let k=3;k;k--){
   const j=rand(k+1);[tray[j],tray[k]]=[tray[k],tray[j]]
  }
  const k=tray.indexOf('gold');
  if(deck.at(-1)===k){
   const j=(k+1+rand(3))%4;[tray[k],tray[j]]=[tray[j],tray[k]]
  }
  cargo.push(tray.map(t=>({gold:'g',box:'p',raid:'r',bomb:'b'})[t]).join(''));deck.push(tray.indexOf('gold'))
 }
 s.extra={arcade:11,open,end,count:4,target:0,cargo,deck,express:true,path:[],crews:s.sides||undefined};
 s.start=s.people.map((_,i)=>({score:0,pos:0,seq:0,at:0,lock:0,miss:-1,crew:s.sides?.[i],tray:0}));
 delete s.parcelClock;
 C.phase(s,'quick',now,(end+850-now)/1000)
}
function grabParcel(q,p,key,at){
 const kind=({g:'gold',p:'box',r:'raid',b:'bomb'})[q.cargo[p.tray]?.[key]];
 if(!kind)return false;
 // A clean run unlocks a special delivery. Keep collecting gold to save
 // it for later, or trade it in now. Taking a bag also breaks the chain.
 if(q.express){
  p.express=kind==='box'&&p.goldChain===3;
  p.goldChain=kind==='gold'?Math.min(3,(p.goldChain||0)+1):0
 }
 p.tray++;p.at=at;p.last=key;p.loot=kind;p.stole=-1;
 p.miss=kind==='bomb'?key:-1;
 p.lock=at+(p.miss>=0?780:225);
 if(p.miss<0)p.pos++;
 // Predict only the local pickup. The authority settles inter-player steals.
 p.gain=p.express?4:kind==='gold'?2:kind==='raid'&&!q.crews?3:kind==='bomb'?-Math.min(1,p.score):1;
 p.score+=p.gain;
 return true
}
// Replay just the last network window in tap order, so two thieves and a
// late delivery settle identically regardless of the order packets arrive.
// Shield a victim for 1.4s and never take points from the same crew.
function raid(s,i,at,now){
 const log=s.parcelClock??={hits:[],base:s.start.map(()=>({score:0,robbed:0,by:-1,stole:-1,gain:0}))};
 log.hits.push([at,i,s.start[i].loot,!!s.start[i].express]);
 log.hits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const ledger=log.base.map(v=>({...v}));
 let sealed=0;
 for(const [index,[t,seat,kind,express]] of log.hits.entries()){
  const row=ledger[seat];row.stole=-1;
  row.gain=express?4:kind==='gold'?2:kind==='bomb'?-Math.min(1,row.score):1;
  if(kind==='raid'){
   for(let j=0;j<ledger.length;j++){
    const rival=ledger[j];
    if(s.sides[j]===s.sides[seat]||s.people[j].left||!rival.score||rival.robbed&&t-rival.robbed<1400)continue;
    if(row.stole<0||rival.score>ledger[row.stole].score)row.stole=j
   }
   if(row.stole>=0){
    const victim=ledger[row.stole];
    victim.score--;victim.robbed=t;victim.by=seat;row.gain++
   }
  }
  row.score+=row.gain;
  if(t<now-transitMs){
   sealed=index+1;
   if(!(log.hits[index+1]?.[0]<now-transitMs))log.base=ledger.map(v=>({...v}))
  }
 }
 if(sealed)log.hits.splice(0,sealed);
 ledger.forEach((v,j)=>Object.assign(s.start[j],v))
}
// Compatibility for a stamp round already open at deployment.
// The last 400 ms of teammates' clean matches may arrive out of order.
// Replay only that small window using validated input time. A simultaneous
// batch that fills the meter starts the boost for the following taps, so
// packet order never decides which teammate gets double points.
function parcelHit(s,i,p,at,now,k,size){
 if(p.retry)return;
 const q=s.extra,clocks=s.parcelClock??=[];
 const clock=clocks[k]??={charge:q.charge[k],rush:q.rush[k],hits:[]};
 const hits=clock.hits;
 hits.push([at,i,p.double,4*size]);
 hits.sort((a,b)=>a[0]-b[0]);
 let {charge,rush}=clock,sealed=0;
 for(let j=0;j<hits.length;){
  const time=hits[j][0],double=time<rush&&time>rush-3000;
  let limit=hits[j][3];
  do{
   const hit=hits[j++],row=s.start[hit[1]];
   row.score+=Number(double)-Number(hit[2]);
   if(row.at===time)row.double=double;
   hit[2]=double;
   if(!double)charge++;
   limit=Math.max(limit,hit[3])
  }while(j<hits.length&&hits[j][0]===time);
  if(charge>=limit){charge=0;rush=time+3000}
  if(time<now-400){sealed=j;clock.charge=charge;clock.rush=rush}
 }
 if(sealed)hits.splice(0,sealed);
 q.charge[k]=charge;q.rush[k]=rush
}
// One tap lays one plank. Crews share the load, so a fast builder
// can keep tapping past their share and odd team sizes race the same distance.
const bridgeTarget=64,bridgeSeconds=20,hammerMs=660,hammerWindup=1250;
// One shared optional swing. Only the room awards planks, with the time
// of the pairing tap used for both partners, even if their packets cross.
function hammerHit(s,k,size,recent){
 const crew=s.start.flatMap((p,i)=>p.slamAt&&p.crew===k&&!s.people[i].left?[i]:[])
  .sort((a,b)=>s.start[a].slamAt-s.start[b].slamAt);
 const pair=s.start[crew[1]]?.slamAt;
 for(const i of crew){
  const p=s.start[i],reward=size===1||pair?9:6;
  for(let j=p.slamBonus||0;j<reward;j++){
   recent.push([j<6||!pair?p.slamAt:Math.max(pair,p.slamAt),i]);
   p.pos++
  }
  p.slamBonus=reward;p.score=p.pos
 }
}
function crewHit(s,i,p,at,now){
 const q=s.extra,k=q.crews[i];
 const size=s.people.filter((a,j)=>!a.left&&q.crews[j]===k).length;
 if(q.arcade===11)return parcelHit(s,i,p,at,now,k,size)
 // Only the last 400 ms of a crew's taps can still arrive out of order.
 // Keep this small ledger off the wire and use event times for the finish.
 const recent=s.bridgeTaps[k]=s.bridgeTaps[k].filter(([t,j])=>t>=now-400&&!s.people[j].left);
 recent.push([at,i]);
 const before=recent.length;
 if(p.slamAt===at)hammerHit(s,k,size,recent);
 const progress=s.start.reduce((v,a,j)=>v+(!s.people[j].left&&q.crews[j]===k?a.pos:0),0);
 if(recent.length>before){
  // Cache the exact on-screen deck interval earned by this strike, including
  // previously earned +6s promoted to +9. One event per hitter at most.
  const bursts=q.hammerDeck??=[[],[]],extra=recent.length-before;
  bursts[k].push([Math.floor((progress-extra)/size),Math.ceil(progress/size),now])
 }
 // Same future cue for both crews. Do not start a partial bonus at timeout.
 if(!q.hammer&&progress*2>=size*q.target&&now+1650+hammerMs<q.end)q.hammer=now+1650;
 const extra=progress-size*q.target;
 if(extra<0)return;
 recent.sort((a,b)=>b[0]-a[0]);
 const time=Math.max(s.crewChangedAt?.[k]||0,recent[extra]?.[0]??at);
 cross(s,k,time,now)
}
function cross(s,k,time,now){
 const q=s.extra;
 if(time>=q.end)return;
 q.crossings[k]=Math.min(time,q.crossings[k]??Infinity);
 // Accept a photo finish and already-sent taps from the other phones.
 q.end=Math.min(q.end,q.crossings[k]+126);
 s.until=Math.min(s.until,now+1550)
}
// A smaller crew can already be across without another tap. Do not
// backdate a new finish to an earlier tap made with a larger crew.
function bridgeLeave(s,i,now){
 const q=s.extra;
 if(!q?.crossings||q.finish||now>=q.end)return;
 const k=q.crews[i];
 (s.crewChangedAt??=[0,0])[k]=now;
 if(q.hammerDeck)q.hammerDeck[k]=[]; // deck scale just changed
 const match=C.teams.totals(15,q.crews,s.people,s.start);
 if(q.crossings[k]==null&&match.size.every(Boolean)&&match.values[k]>=q.target)cross(s,k,now,now)
}
function bridgeResult(s){
 const q=s.extra;
 const values=C.teams.totals(s.game,q.crews,s.people,s.start).values.map((v,k)=>q.crossings[k]!=null?q.target:Math.min(q.target,v));
 const first=q.crossings.map(t=>t??Infinity);
 const photoFinish=first.every(Number.isFinite)&&Math.abs(first[0]-first[1])<=125;
 const winner=photoFinish?-1:
  first.some(Number.isFinite)?Number(first[1]<first[0]):values[0]===values[1]?-1:Number(values[1]>values[0]);
 return {values,winner,photoFinish}
}
function goldRush(q,at){
 return q.gold?.find(g=>at>=g.open&&at<g.open+1700);
}
// At the final flash the target dives to the dotted hole, then hops
// every half second until caught. Skipping holes never adds hits. Use
// the same clock and deck for prediction, TV, reconnects and scoring.
function moleOffset(q,p,at){
 if(!q.chase||at<q.chase)return 0;
 return p.caught??(1+Math.floor((at-q.chase)/500))
}
function moleHole(q,p,at,ahead=0){
 // The gold chase uses one room-wide path, even if one player hit
 // 50 moles and another hit 10. Resume private decks after a catch.
 if(q.showdown&&p.caught==null&&at>=q.chase)return q.deck[moleOffset(q,p,at)+ahead];
 if(q.showdown&&ahead&&at<q.chase&&at>=q.chase-500)return q.deck[1];
 return q.deck[p.pos+moleOffset(q,p,at)+ahead]
}
function goldClaim(s,i,p,at){
 const prize=goldRush(s.extra,at);
 if(!prize||prize.winners.some(a=>a.i===i))return;
 // The gold window belongs to everyone, once per seat.
 prize.winners.push({i,at});p.score+=3;
 if(s.extra.showdown&&prize.open===s.extra.chase&&!p.spoiled&&s.people.some((r,j)=>j!==i&&!r.left)){
  prize.first=Math.min(at,prize.first??Infinity);
  (prize.clean??=[]).push({i,at})
 }
}
// Wait for all presses within the 100 ms photo finish to arrive.
// A persisted round or late poll cannot lose or duplicate the award.
function settleGold(s,now){
 const prize=s.extra.gold?.at(-1);
 if(!prize?.first||prize.fast||now<=prize.first+100+transitMs)return false;
 prize.fast=prize.clean.filter(w=>w.at<=prize.first+100).map(w=>w.i);
 for(const i of prize.fast)s.start[i].score+=2;
 return true
}
function claim(s,i,p,at){
 const q=s.extra;
 if(!q.interval||p.pos%q.interval)return;
 const index=p.pos/q.interval-1;
 const flag=q.flags[index]??={first:at,winners:[]};
 flag.first=Math.min(flag.first,at);
 flag.winners.push({i,at});
 p.score+=2;p.flags=(p.flags||0)+1;
 flag.winners=flag.winners.filter(w=>{
  if(w.at<=flag.first+100)return true;
  s.start[w.i].score-=2;s.start[w.i].flags--;return false
 })
}
// Cone Hop. Every lane shares the same crossings and takeoff stripe.
// Change the beat between sprints so a steady stream of taps cannot win.
// [gap, gold width, bright notch before contact] in ms. The gold stripe
// opens at least half a second before impact. The precision notch inside
// it alternates near and far, so hitting the first signal is never enough
// to earn a perfect race. Each gap still leaves room to land after jitter.
const coneCourse=[
 [2100,610,290],[1780,575,145],[1670,540,280],[1840,565,165],[1480,560,120],[1650,535,285],
 [1390,550,185],[1580,530,275],[1290,570,130],[1510,520,220],[1200,545,120],[1390,565,290],
 [1160,540,135],[1500,570,110],[1110,520,275],[1300,510,140],[1200,560,120],[1060,500,185]
];
// Preserve races underway during a release until their finish.
const oldWidths=[610,575,540,565,475,535,435,515,435,365,460,415,365,430,365,375,410,355];
// Pink cones launch a challenge two beats down the track. Each wave is a
// permutation of seats, so even a full house can send only one per lane.
// Freeze the order for this race. A departure never redirects a live throw.
const launches=[2,6,10,14];
function coneRival(q,seat,i){
 const n=q.racers?.length,k=launches.indexOf(i),j=q.racers?.indexOf(seat);
 return n>1&&j>=0&&k>=0?q.racers[(j+1+k%(n-1))%n]:-1
}
function coneStart(s,now){
 const open=now+950;
 let at=open;
 const hurdles=coneCourse.map(([gap,width],i)=>at+=i?Math.max(1020,width+600,gap+40*(rand(11)-5)):gap);
 const end=at+1300,target=hurdles.length;
 const racers=s.people.flatMap((p,i)=>p.left?[]:[i]);
 s.extra={arcade:45,notches:true,open,end,count:1,target,hurdles,racers,waves:0,deck:Array(target).fill(0),path:[],seed:rand(0x7fffffff)};
 // Vary the white stripe on the middle stretch. Preserve the full
 // gold takeoff interval and leave the opener and finale predictable.
 // This deck travels with the room. A rejoin never redraws the targets.
 const bends=[[0,0,0,0],[30,50,-40,-15],[-45,45,-55,55],[30,55,-40,-55]];
 s.extra.stripes=bends[s.extra.seed%4].slice();
 s.start=s.people.map(()=>({score:0,pos:0,seq:0,lock:0,miss:-1,at:0,cleared:-1,jump:-1,
  cones:0,perfect:false,clean:0,gain:0,bonus:0,sent:0,centers:0,returns:0,boost:0}));
 C.phase(s,'quick',now,(end+450-now)/1000)
}
// Share the width of the boardwalk at the runners' feet with the TV
// nameplates. Perspective changes the lane width farther down the track.
const coneSpan=n=>n===1?.715:n===2?.772:.802;
// The UI uses this exact function for the moving obstacles, the stripe,
// the perfect stripe inside it and the last three double-point cones.
function cone(q,ms,i=q.hurdles.findIndex(t=>t>=ms)){
 if(i<0||i>=q.hurdles.length)return null;
 const at=q.hurdles[i],left=at-ms,window=q.notches?coneCourse[i][1]:oldWidths[i];
 const wave=q.racers?.length>1?launches.findIndex(k=>k<=i&&i<k+4):-1,shot=launches[wave];
 const shift=i>=4&&i<12?(q.stripes?.[i%4]||0):0;
 const ideal=q.notches?Math.max(94,coneCourse[i][2]+shift):Math.round(.55*window);
 return {i,at,left,window,ideal,margin:80-i*2,counter:40-i,wave,shot,launch:i===shot,
  double:i>=q.hurdles.length-3,lit:left>=0&&left<=window}
}
function coneTap(q,p,key,at){
 if(key!==0)return false;
 const h=cone(q,at);
 // A late tap immediately after a spill must not consume the next cone.
 if(!h||h.i>0&&at<q.hurdles[h.i-1]+240)return false;
 p.at=at;p.last=0;p.jump=h.i;
 // Give a very early jumper enough runway to recover once. Once the
 // obstacle is close, commit through contact even on repeated presses.
 p.lock=h.left>1180?at+610:Math.max(at+600,h.at+240);
 p.miss=h.lit?-1:0;
 p.perfect=h.lit&&Math.abs(h.left-h.ideal)<=h.margin;
 p.gain=h.lit?(p.perfect?2:1)*(h.double?2:1):0;
 if(h.lit){
  p.cleared=h.i;p.cones|=1<<h.i;p.pos++;
  // A pink clear always pays the thrower, even against a perfect block.
  if(h.launch){p.sent|=1<<h.i;p.gain++}
  p.score+=p.gain;p.bonus+=p.gain-1;
  if(p.perfect){p.clean++;p.centers|=1<<h.i}
  if(Math.abs(h.left-h.ideal)<=h.counter)p.returns|=1<<h.i
 }
 return true
}
// Replace the normal cone, never stack an extra jump. A clear blocks it,
// a tighter center jump takes the bonus and a spill pays the sender. Keep the
// room's entire transit allowance, including a tap on the contact frame.
function coneResult(a,b,impact){
 const bit=1<<impact;
 return (b.returns??b.centers)&bit?b:b.cones&bit?null:a
}
function coneWaves(s,now){
 const q=s.extra;
 let changed=false;
 while(q.waves<launches.length){
  const i=launches[q.waves];
  if(now<=q.hurdles[i+2]+transitMs)break;
  q.waves++;changed=true;
  for(const from of q.racers){
   const a=s.start[from];
   if(!(a.sent&(1<<i))||s.people[from].left)continue;
   const to=coneRival(q,from,i);
   if(to<0||s.people[to].left)continue;
   const winner=coneResult(a,s.start[to],i+2);
   if(winner){winner.score++;winner.bonus++;winner.boost++}
  }
 }
 return changed
}
// Solo opponents jump by the same rules. Rebuild each reaction from the
// course seed so a missed frame or a reconnect cannot change the finish.
function coneBots(s,now){
 const q=s.extra;
 let changed=false;
 s.people.forEach((player,seat)=>{
  if(!player.bot||player.left)return;
  const p=s.start[seat],tier=(seat-1)%3;
  for(let i=p.jump+1;i<q.hurdles.length;i++){
   const h=cone(q,now,i);
   let bits=q.seed^Math.imul(1+seat*31+i,0x9e3779b9);
   bits=Math.imul(bits^(bits>>>16),0x7feb352d);
   bits=Math.imul(bits^(bits>>>15),0x846ca68b);
   bits=(bits^(bits>>>16))>>>0;
   const roll=bits%100,drift=((bits>>>8)%100)/100,miss=11+tier*12+Math.floor(i*.55);
   const lead=roll<miss?h.window+80+drift*135:
    roll<miss+38-tier*14?h.ideal+(drift-.5)*h.margin*1.6:
    h.ideal+((bits&256)?1:-1)*(h.margin+8+drift*55);
   const at=Math.max(p.lock,h.at-Math.max(0,Math.round(lead)));
   if(at>now)break;
   if(!tap(q,p,0,at))break;
   p.seq++;changed=true
  }
 });
 return changed
}
function arcadeStart(s,now){
 if(s.game===45)return coneStart(s,now);
 if(s.game===11)return parcelStart(s,now);
 const g=s.game,open=now+1350,deck=[];
 const count=({11:3,14:9,15:1,21:9,26:1})[g];
 const target=g===15?bridgeTarget:g===26?12:0;
 const end=open+({11:20000,14:24000,15:bridgeSeconds*1000,21:20000,26:22100})[g];
 while(g!==15&&deck.length<450){
  const choices=Array.from({length:count},(_,i)=>i);
  while(choices.length){
   let k=rand(choices.length);
   if(count>1&&choices.length===count&&deck.at(-1)===choices[k])k=(k+1)%count;
   deck.push(choices.splice(k,1)[0])
  }
 }
 const hurdles=[];
 let mark=open;
 if(g===26)for(let i=0;i<target;i++){
  mark+=2100-60*i;hurdles.push(mark)
 }
 s.extra={arcade:g,count,target,open,end,deck,path:[],hurdles};
 contest(s,s.extra);
 s.start=s.people.map((_,i)=>({score:0,pos:0,seq:0,lock:0,miss:-1,bonus:0,at:0,cleared:-1,crew:s.extra.crews?.[i]}));
 C.phase(s,'quick',now,(end+800-now)/1000)
}
const jumpWindow=610;
function hurdle(q,at){
 const i=q.hurdles.findIndex(t=>t>=at);
 return {i,left:i<0?Infinity:q.hurdles[i]-at}
}
function arcadeTap(q,p,key,at){
 const g=q.arcade;
 if(g===45)return coneTap(q,p,key,at);
 if(q.cargo)return grabParcel(q,p,key,at);
 if(g===15){
  if(key!==0||at>=(q.crossings?.[p.crew]??Infinity))return false;
  // A miss is still a normal plank. Holding off for half a second
  // distinguishes a deliberate strike from continuous rapid tapping.
  if(q.hammer&&!p.slamAt&&at>=q.hammer&&at<q.hammer+hammerMs&&at-p.at>=500&&p.at<=q.hammer-450)p.slamAt=at;
  p.at=at;p.last=0;p.pos++;p.score=p.pos;
  if(!q.crews&&p.pos>=q.target)p.done=true;
  return true
 }
 p.at=at;p.last=key;
 if(g===26){
  const {i,left}=hurdle(q,at);
  // One early jump can land in time for another try on this cone.
  // A second blind tap commits the jump, so spamming still loses.
  if(i>=0&&left>jumpWindow&&p.early!==i){p.lock=at+425;p.early=i}
  else p.lock=at+1140;
  if(i<0||left>jumpWindow||i===p.cleared){p.miss=key;return true}
  p.cleared=i
 }else if(q.deck[p.pos]!==key){
  p.miss=key;
  if(g===11){
   // Leave the glowing answer visible for a moment. Repeated errors
   // slow the conveyor a little more so cycling bins can't win.
   p.repeated=at-p.wrongAt<1900;p.wrongAt=at;
   p.double=false;p.lock=at+(p.repeated?590:425)
  }else p.lock=at+310;
  return true
 }
 if(g===11){
  // All retries score one. Only clean matches earn or charge doubles.
  p.retry=p.miss>=0;
  p.lock=at+(p.retry?(p.repeated?280:180):120)
 }
 p.miss=-1;p.pos++;p.score++;
 if(q.crews&&g===11){
  p.double=!p.retry&&at>q.rush[p.crew]-3000&&at<q.rush[p.crew];
  if(p.double)p.score++
 }
 return true
}
function start(s,now){
 if(arcade.includes(s.game))return arcadeStart(s,now);
 const g=s.game,level=s.leg+1;
 s.leg=level;
 if(g===28){
  const q=C.beats.chart(level,now);
  contest(s,q);s.extra=q;
  s.start=s.people.map((_,i)=>({score:s.start?.[i].score||0,pos:0,seq:0,lock:0,miss:-1,bonus:0,at:0}));
  C.phase(s,'quick',now,(q.end+(q.bands?1690:1080)-now)/1000);
  return
 }
 const [n,show]=g===27?[0,0]:bridges[level-1],beat=650;
 const open=now+950+show;
 const end=open+(g===27?20000:3200+n*575);
 const path=pattern(g,n,level);
 // Shared shuffled deck. No adjacent duplicate holes or fixed nine-hit loop.
 const deck=[];
 if(g===27)for(let j=0;j<36;j++){
  const bag=[0,1,2,3,4,5,6,7,8];
  while(bag.length){
   let k=rand(bag.length);
   if(bag.length===9&&bag[k]===deck.at(-1))k=(k+1)%9;
   deck.push(bag.splice(k,1)[0])
  }
 }
 const q={open,end,beat,path,deck,level,glass:g===29};
 contest(s,q);s.extra=q;
 s.start=s.people.map((_,i)=>({score:s.start?.[i].score||0,pos:0,seq:0,lock:0,miss:-1,bonus:0,at:0}));
 C.phase(s,'quick',now,(end+(q.bands?1950:850)-now)/1000);
}
function expected(q,p,at=p.at){return q.chase?moleHole(q,p,at):q.rhythm?q.path[(p.note??-1)+1]:q.arcade===15?0:q.cargo?q.deck[p.tray]:(q.deck.length?q.deck:q.path)[p.pos]}
// A light belongs to one recipient for this bridge. Only a runner's
// explicit use reveals the current pane, so a helper cannot steal recall
// from another runner. Taps use the regular sequenced queue on every device.
function lightTarget(players,people){
 let seat=-1;
 players.forEach((p,i)=>{
  if(p.done||p.gift!=null||people[i].bot||people[i].left)return;
  if(seat<0||p.pos<players[seat].pos||p.pos===players[seat].pos&&p.at<players[seat].at)seat=i
 });
 return seat
}
function lightAction(q,p,key,at){
 if(!q.glass||q.finished||at<q.open||at>=q.end||at<p.lock)return false;
 if(key===3&&p.done&&!p.sent){
  p.sent=at;
  return true
 }
 if(key===4&&p.gift!=null&&p.litRow==null&&p.giftAt<=at&&!p.done&&!glassHint(q,p,at)){
  p.litRow=p.pos;p.litAt=at;
  return true
 }
 return false
}
function tap(q,p,key,at){
 if(q.glass&&Number.isInteger(key)&&key>=3)return lightAction(q,p,key,at);
 if(q.result||at<q.open||at>=q.end||p.done||at<p.lock||!Number.isInteger(key))return false;
 if(q.rhythm)return C.beats.strike(q,p,key,at);
 if(q.arcade)return arcadeTap(q,p,key,at);
 const mole=q.deck.length>0;
 if(q.glass&&(((q.broken?.[p.pos]||0)|(p.cracks||0))&(1<<key)))return false;
 // Read the hint before updating p.at. A correction after a fall
 // still earns a step but cannot count as an unassisted landing.
 // After a fall, credit one memory pick per 340 ms landing. Rapid taps can still cross
 // and earn speed points, without also rewarding a blind sweep of all lanes.
 const recall=q.glass&&(!p.pos||at-p.at>=110)&&(!p.falls||p.recallAt==null||at-p.recallAt>=340)&&!glassHint(q,p,at);
 p.at=at;p.last=key;
 // A touch already landing when the mole dives gets 85 ms of grace.
 // Freeze the offset after the first catch, even for a late delivery.
 const chasing=mole&&at>=q.chase&&p.caught==null;
 const grace=chasing&&(!q.showdown||at-q.chase>=85)&&key===moleHole(q,p,at-85);
 if(key!==expected(q,p,at)&&!grace){
  // A first slip is quick to fix. On the same note, leave the drum
  // glowing longer after another miss so rolling all four keys loses time.
  if(chasing&&q.showdown)p.spoiled=true;
  p.lock=at+(mole?175:q.glass?retryMs:p.tries?510:280);p.miss=key;
  if(q.glass){p.cracks=(p.cracks||0)|(1<<key);p.falls=(p.falls||0)+1}
  else if(!mole){p.errors=(p.errors||0)+1;p.tries=(p.tries||0)+1}
  return true
 }
 if(chasing){
  p.caught=moleOffset(q,p,grace?at-85:at);
  // Do not leave the struck hole up twice when transferring from
  // the shared chase back to a different point in the private deck.
  if(q.showdown&&q.deck[p.pos+1+p.caught]===key)p.caught++
 }
 // Pay on landing so the phone and the TV show the same recall reward
 // even if this runner runs out of time or falls on a later step.
 if(q.glass&&p.pos===p.litRow&&p.miss<0)p.rescuedAt=at;
 if(recall){p.recalled=(p.recalled||0)+1;p.recallAt=at;p.score++}
 if(!mole&&!q.glass){
  p.cleanHit=!p.tries;
  if(p.cleanHit){p.clean=(p.clean||0)+1;p.score++}
 }
 p.miss=-1;p.pos++;p.score++;p.cracks=0;p.tries=0;
 if(!mole&&p.pos===q.path.length){
  if(q.glass){
   // Only a real fall spoils a clean crossing. Taps on a pane already
   // cracked by a rival are ignored before any scoring or lockout.
   p.cleanBonus=p.falls?0:2;
   p.memoryBonus=p.recalled||0;
   p.bonus=2+speedBonus(q,at,p)+p.cleanBonus
  }else p.bonus=1;
  p.score+=p.bonus;p.done=true
 }
 return true
}
// A packet can include several fast taps. Ignore already committed events on retry.
function submit(s,i,turn,batch,now){
 if(s.phase!=='quick'||s.turn!==turn||i<0||!s.people[i]||s.people[i].bot||s.people[i].left||
    !Array.isArray(batch)||!batch.length||batch.length>24)return false;
 const q=s.extra,p=s.start[i],count=q.count??(s.game===27?9:s.game===28?4:3);
 if(batch.some(a=>!Array.isArray(a)||a.length!==3||!a.every(Number.isSafeInteger)||a[1]<0||a[1]>=count))return false;
 const prev=p.seq;
 for(const [seq,key,time] of batch){
  if(seq!==p.seq+1)continue;
  p.seq=seq;
  // Server clock caps interpolation and never lets a delayed packet undo a miss.
  const at=Math.min(now,Math.max(now-transitMs,time));
  if(at<p.at+(s.game===27?65:45))continue;
  if(q.glass&&key>=3){
   if(key===4)lightAction(q,p,key,at);
   else if(key===3){
    const target=lightTarget(s.start,s.people);
    if(target>=0&&lightAction(q,p,key,at)){
     p.helped=target;
     Object.assign(s.start[target],{gift:i,giftAt:now})
    }
   }
   continue
  }
  const accepted=tap(q,p,key,at);
  if(accepted&&s.played)s.played[i]=true;
  if(accepted&&q.cargo&&q.crews)raid(s,i,at,now);
  else if(accepted&&p.miss<0){if(q.crews)crewHit(s,i,p,at,now);else claim(s,i,p,at)}
  if(accepted&&q.arcade===15&&p.done)q.end=at+1;
  if(accepted&&q.glass){
   // The first crack on each row is a clue for everyone. Keep further
   // cracks on that runner's phone so a crowd can't solve the entire row
   // by cycling lanes. Every fall still reveals a personal retry hint.
   if(p.miss>=0)q.broken[p.pos]||=1<<key;
   else{
    q.front=Math.max(q.front||0,p.pos);
    const times=q.frontAt??=[];
    times[p.pos]=Math.min(times[p.pos]??Infinity,at)
   }
  }
  if(s.game===27&&accepted){
   if(p.miss<0&&q.gold)goldClaim(s,i,p,at);
   // Only accepted swings, including misses. Enough for a fast burst between TV polls.
   const recent=(q.whacks??={})[i]??=[];
   recent.push([seq,at,key,p.pos,p.miss<0]);
   if(recent.length>8)recent.shift()
  }
 }
 return prev!==p.seq
}
function update(s,now,complete){
 const q=s.extra;
 let advanced=s.game===27&&settleGold(s,now);
 if(q.arcade===45){
  advanced=coneBots(s,now);
  if(coneWaves(s,now))advanced=true
 }
 if(q.crossings&&now>=q.end+410&&!q.finish)q.finish=bridgeResult(s);
 if(now>=s.until){
  if(q.arcade===11)delete s.parcelClock;
  settle(s);
  if(q.arcade||s.game===27||q.level>=(q.glass?bridges.length:5))complete(s,now);
  else start(s,now);
  return true
 }
 const all=s.start.every((p,i)=>p.done||s.people[i].left);
 if(!q.finished&&s.game!==27&&(all||q.bands&&now>=q.end+transitMs)){
  settle(s);q.finished=true;
  s.until=Math.min(s.until,now+(q.bands||q.interval?1600:1100));return true
 }
 return advanced
}
C.taps={lightTarget,moleHole,cone,coneSpan,coneRival,coneResult,bridgeTarget,bridgeSeconds,hammerMs,hammerWindup,bridgeLeave,goldRush,speedBonus,glassHint,retryMs,maxRows,battle,checkpoints,games,arcade,hurdle,jumpWindow,start,expected,tap,submit,update}
})();

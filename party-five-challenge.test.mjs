// Replay a mixed room at the server's 50 ms timestep. These are scripted
// inputs, not human benchmarks. The repeat player taps the same control at
// 4 Hz. New players steer at 5 Hz, with 450–800 ms button reactions and
// occasional errors. Practiced players steer at 10 Hz and time their bumps.
// For the shoe race, compare like-skilled partners as a pair.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival;
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const styles=['repeat','new','practiced'];
function room(g,n,seed){
 const s={people:Array.from({length:n},(_,char)=>({name:'Play '+char,char})),input:{}};
 C.lobby(s,1000);
 const original=Math.random;
 let order=seed;
 try{
  Math.random=()=>((order=order*16807%2147483647)-1)/2147483646;
  assert(C.intro(s,g,1000));C.update(s,s.until)
 }finally{Math.random=original}
 return s
}
function run(g,n,seed,policy){
 const s=room(g,n,seed),w=s.world,game=F.games[g],a=w.play;
 if(g===41)for(const [j,d] of a.pairs.entries()){
  for(const i of d.seats)if(i>=0&&i<n)policy[i]=styles[(j+seed)%3]
 }
 const slots=Array.from({length:n},(_,i)=>({offset:(i*13+seed)%5,advance:0}));
 const press=(i,x)=>F.button(w,i,{beat:F.buttonKey(w,i),vector:[x,0],waiting:g===43&&!a.cue});
 const early=[],late=[];
 for(let t=0;w.at<s.until;t++){
  for(let i=0;i<n;i++){
   const p=w.b[i],slot=slots[i],style=policy[i],pro=style==='practiced';
   const noise=k=>F.rand(103*seed+137*i+257*a.round+k*79);
   if(a.result){slot.go=0;continue}
   if(style==='repeat'){
    if((t+slot.offset)%5)continue;
    if(g===41||g===43)press(i,g===43?1:-1);
    else C.drive(w,i,[0,0],'skill');
    continue
   }
   if(g===43){
    // Some beginners take the first safe +3. Others wait until red and
    // react. Practiced players risk the fifth pump on the easier openers.
    const delay=pro?(a.round<=2?.70:.31)+noise(1)*.16:.45+noise(1)*.35;
    const when=!pro&&noise(2)<.36?a.go+1.1:a.warn+delay;
    if(!p.pick&&game.prompt(w,i)&&w.t>=when)press(i,1);
    continue
   }
   if(g===41){
    const side=game.prompt(w,i);
    if(!side){slot.go=0;continue}
    if(!slot.go){
     slot.advance++;
     slot.go=t+Math.round((pro?5:9)+noise(slot.advance)*(pro?4:7))
    }
    if(t>=slot.go){
     press(i,noise(slot.advance+41)<(pro?.025:.095)?-side:side);
     slot.go=0
    }
    continue
   }
   if(g===44){
    if((t+i)%2)continue;
    const brush=game.target(a,w.t-1-(pro?.16:.38))+(pro?.07:.19)*Math.sin(6*w.t+seed+i);
    C.drive(w,i,[0,brush],t<2?'skill':null);
    continue
   }
   if(w.t-a.start<(pro?.3:.65)+noise(1)*(pro?.23:.48)||(t+i)%(pro?2:4))continue;
   const f=g===42?a.rafts[a.cue]:a.holes.reduce((u,v)=>F.len(u,p)<F.len(v,p)?u:v);
   const r=f.r??a.radius,dist=F.len(f,p),inside=dist<=r;
   const angle=noise(3)*6.28,offset=pro?.3:.55;
   const x=f.x+offset*Math.cos(angle)-p.x,z=f.z+offset*Math.sin(angle)-p.z;
   const stick=Math.hypot(x,z)<(pro?.35:.65)?[0,0]:[x,z];
   const lateBump=a.end-w.t<((pro?.24:.55)+noise(4)*(pro?.18:.55));
   const fire=inside?lateBump&&(pro||noise(5)<.48):dist>2.6&&pro;
   C.drive(w,i,stick,fire?'skill':null)
  }
  const resolved=a.result;
  C.tick(s,w.at+50);
  // Compare opening/closing outcomes. Measure a full heat finish in the
  // race, saved turns in the arenas, share of the five-point balloon
  // and the fraction of possible credit in each seven-second brush window.
  if(!resolved&&a.result&&g===41){
   for(let i=0;i<n;i++){
    const d=a.pairs[w.b[i].pair];
    if(a.round===1)early.push(+d.done);
    if(a.round===3)late.push(+d.done)
   }
  }
  if(!resolved&&a.result&&(g===40||g===42||g===43)){
   const marks=w.b.slice(0,n).map(p=>g===43?p.prize/5:Number(!!p.prize));
   if(a.round<=2)early.push(...marks);
   if(a.round>=7)late.push(...marks)
  }
  if(g===44&&w.t===8)early.push(...w.b.map(p=>p.credit/70));
  if(g===44&&w.t===16)late.push(...w.b.map(p=>p.credit));
  if(g===44&&!resolved&&a.result)w.b.forEach((p,i)=>late[i]=(p.credit-late[i])/70)
 }
 assert(a.result);
 if(g===41)for(const d of a.pairs){
  const [x,y]=d.seats.map(i=>w.b[i]);
  if(x.joined&&y.joined)assert.equal(x.score,y.score)
 }
 return {scores:w.b.slice(0,n).map(p=>p.score),early,late}
}
for(const g of [40,41,42,43,44])for(const n of [2,4,12]){
 const vals=styles.map(()=>[[],[],[]]);
 for(let j=0;j<18;j++){
  const policy=Array.from({length:n},(_,i)=>styles[(i+j)%3]);
  const res=run(g,n,311*(j+1),policy);
  for(const [k,list] of [res.scores,res.early,res.late].entries())
   list.forEach((v,i)=>vals[styles.indexOf(policy[i%n])][k].push(v))
 }
 const avg=vals.map(row=>row.map(items=>+mean(items).toFixed(2)));
 const [repeat,fresh,practiced]=avg,label=F.games[g].title+' ('+n+')';
 assert(fresh[0]>repeat[0]+.5,label+' rewards paying attention');
 assert(practiced[0]>fresh[0]+1,label+' rewards practice');
 assert(fresh[1]>=.5&&fresh[2]>0,label+' accessible opening and achievable finish');
 assert(practiced[2]>=.55,label+' experienced players can handle closing turns');
 console.log(label+' mean points, repeat / new / practiced = '+avg.map(v=>v[0]).join(' / '))
}
// Reproduce the crowd that used to tie for first in 56 of 100 rounds.
// Use one style for the entire room so a few practiced players cannot
// mask a scoring system that flattens almost all beginner standings.
for(const style of ['new','practiced']){
 let tied=0;
 for(let j=1;j<=100;j++){
  const {scores}=run(40,12,311*j,Array(12).fill(style));
  const high=Math.max(...scores);
  assert(high>0&&scores.every(v=>Number.isInteger(v)&&v>=0&&v<=170));
  if(scores.filter(v=>v===high).length>1)tied++
 }
 assert(tied<=15,'Cookie Crusher should usually separate 12 equally experienced players');
 console.log('Cookie Crusher on 12 seats, '+style+': '+tied+'/100 first-place ties')
}
// Can the CPU pair finish a tight final heat? Race friends with 550 ms
// mean response time, jitter and a 7% error rate. Both teams can earn
// first on a photo finish, so track the count of unfinished heats directly.
{
 let human=0,cpu=0,timeout=0,finals=0;
 const G=F.games[41];
 for(let j=1;j<=24;j++){
  const s=room(41,2,j),w=s.world,a=w.play,due=[0,0];
  w.seed=197*j;
  for(let t=0;w.at<s.until;t++){
   for(let i=0;i<2;i++){
    const side=G.prompt(w,i);
    if(!side){due[i]=0;continue}
    if(!due[i])due[i]=w.at+430+F.rand(j*311+i*137+t)*240;
    if(w.at>=due[i]){
     const pick=F.rand(j*113+i*23+t)<.07?-side:side;
     F.button(w,i,{beat:F.buttonKey(w,i),vector:[pick,0]});
     due[i]=0
    }
   }
   const done=a.result;
   C.tick(s,w.at+50);
   if(!done&&a.result){
    const [pair,rivals]=a.pairs;
    if(pair.won)human++;
    if(rivals.won)cpu++;
    if(!pair.done&&!rivals.done)timeout++;
    if(a.round===3&&rivals.done)finals++
   }
  }
 }
 assert(human>=18&&cpu>=18&&timeout<18,'Either pair can win most heats in time');
 assert(finals>=5&&finals<=22,'CPU rivals can finish the final heat with room to miss');
 console.log('Two Left Feet over 72 heats including ties',{human,cpu,timeout,finals})
}
// Exercise equal-speed players at both ends of the reaction range. Compare
// party awards as well as raw steps, because near ties amplify small biases.
for(const [lag,jitter,error] of [[300,100,.025],[600,300,.1]]){
 const G=F.games[41],gaps=[],awards=[];
 for(let j=1;j<=64;j++){
  const s=room(41,5,1777*j),w=s.world,due=Array(5).fill(0);
  const odd=w.play.pairs.at(-1).seats[0];
  s.series={round:1,rounds:1};
  let seed=531*j;
  const draw=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  while(w.at<s.until){
   for(let i=0;i<5;i++){
    const side=G.prompt(w,i);
    if(!side){due[i]=0;continue}
    if(!due[i])due[i]=w.at+lag+(2*draw()-1)*jitter;
    if(w.at>=due[i]){
     F.button(w,i,{beat:F.buttonKey(w,i),vector:[draw()<error?-side:side,0]});
     due[i]=0
    }
   }
   C.tick(s,w.at+50)
  }
  assert(w.pairPace.length>0&&w.pairPace.length<=48);
  for(const i of [-1,odd])assert(!('pairPace' in C.snapshot(s,i,false,w.at).world));
  C.update(s,s.until);
  const gap=values=>values[odd]-mean(values.filter((_,i)=>i!==odd));
  gaps.push(gap(s.start.map(p=>p.score)));
  assert(s.people.some(p=>p.earned>0));
  awards.push(gap(s.people.map(p=>p.earned)))
 }
 console.log('Auto Pal gap at '+lag+' ms',mean(gaps),mean(awards));
 assert(Math.abs(mean(gaps))<1.6&&Math.abs(mean(awards))<2.4,'A helper should keep pace with the room')
}

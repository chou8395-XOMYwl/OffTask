import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import {restoreBriefing} from './scripts/party-legacy-room.mjs';
const C=globalThis.PartyCore;
const view=(s,i=-1)=>JSON.parse(JSON.stringify(C.snapshot(s,i,i===0,s.since)));
function make(game,n=6){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Guest '+char})),input:{}};
 C.lobby(s,10000);
 assert.ok(restoreBriefing(s,game,10010));
 C.update(s,s.until);
 return s
}
for(const id of [2,16,17,19]){
 const s=make(id,12);
 const prompts=s.people.map((_,i)=>view(s,i).card.starter);
 assert.equal(new Set(prompts).size,12);
 assert.ok(prompts.every(Boolean));
 const replies=s.people.map((_,i)=>view(s,i).card.quick);
 assert.equal(new Set(replies).size,12);
 assert.ok(replies.every(v=>v&&v.length<=100));
 assert.ok(replies.every(v=>!JSON.stringify(view(s)).includes(v)));
 assert.ok(C.accept(s,0,replies[0],s.since+1000));
 assert.equal(s.input[0],replies[0]);
 assert.equal(view(s).card,null);
 for(let i=1;i<11;i++)assert.ok(C.accept(s,i,'My private reply '+i,s.since+1200));
 assert.ok(C.update(s,s.since+1200));
 assert.equal(s.until,s.since+20000);
 assert.equal(s.phase,'write');
 assert.equal(view(s).choices.length,0);
 C.update(s,s.until);
 assert.equal(s.phase,'vote');
 assert.equal(view(s,0).card.starter,undefined);
 assert.equal(view(s,0).card.quick,undefined);
 assert.ok(view(s).choices.every(c=>!c.author&&!c.motive&&!c.mine));
}
const launch=(i,at)=>({body:i%3,boost:(i+1)%3,at});
for(let n=2;n<=12;n++){
 const s=make(12,n);
 let duration=Infinity;
 for(let flight=1;flight<=2;flight++){
  assert.equal(s.leg,flight);
  assert.equal(view(s).card,null);
  assert.equal(view(s).builds,undefined);
  const {open,red}=view(s).jet;
  assert.ok(open>s.since&&red>open&&red<s.until);
  assert.ok(red-open<duration);
  duration=red-open;
  for(let i=0;i<n;i++){
   const {id}=s.extra.teams[i],card=view(s,i).card;
   assert.equal(card.plan,undefined);
   assert.ok(card.crew.length===2||card.crew.length===3);
   assert.ok(card.crew.every(other=>s.extra.teams[other].id===id));
   assert.equal(view(s).people[i].flight,undefined);
   assert.ok(!C.accept(s,i,launch(i,open-1),open-1));
   for(const bad of [undefined,null,0,[0,1,2,3],{...launch(i,open),body:-1},{...launch(i,open),boost:3},launch(i,NaN),launch(i,red-1)])
    assert.ok(!C.accept(s,i,bad,open));
   const at=red-275+i*19;
   assert.ok(C.accept(s,i,launch(i,at),at+121));
   assert.ok(view(s,i).people[i].ready);
   assert.ok(!C.accept(s,i,launch(i,at),at+145));
   assert.deepEqual(view(s).people[i].flight,{...launch(i,at),points:6})
  }
  C.update(s,red+132);
  const {builds,phase}=view(s);
  assert.equal(phase,'reveal');
  assert.equal(builds.length,n);
  assert.ok(builds.every(b=>b.sync&&!b.boom&&b.points===8));
  assert.deepEqual(view(s).people.map(p=>p.ignition),builds.map(b=>red-275+b.i*19));
  C.update(s,s.until)
 }
 assert.equal(s.phase,'done');
 assert.ok(s.start.every(({score})=>score===16))
}
// Only the launch is committed. A reconnect preserves the rig and timing.
// A departed partner cannot cancel a valid launch or give a free sync award.
{
 let s=make(12,6);
 const {open,red}=view(s).jet;
 const partner=view(s,0).card.crew.find(i=>i!==0);
 const other=s.people.findIndex((_,i)=>i!==0&&i!==partner);
 const leaving=view(s,other).card.crew.find(i=>i!==other);
 assert.ok(C.accept(s,0,launch(0,open),open));
 s=JSON.parse(JSON.stringify(s));
 assert.deepEqual(view(s,0).people[0].flight,{...launch(0,open),points:1});
 assert.ok(!C.accept(s,0,launch(0,red-1),red-1));
 assert.equal(view(s).card,null);
 s.people[leaving].left=true;
 assert.ok(C.accept(s,other,launch(other,red-100),red+280));
 assert.ok(!C.accept(s,partner,launch(partner,red-1),red+380));
 assert.ok(!C.accept(s,partner,launch(partner,red),red));
 C.update(s,s.until);
 assert.equal(s.phase,'reveal');
 assert.deepEqual(s.start.map(p=>p.score),s.people.map((_,i)=>i===0?1:i===other?6:0));
 assert.ok(!view(s).builds.some(b=>b.sync));
 assert.ok(view(s).people[partner].boom)
}
// A saved legacy briefing can finish, but cannot be started as new practice.
for(const g of [12,20,23]){
 const s={people:C.names.slice(0,4).map((name,char)=>({char,name})),input:{}};
 C.lobby(s,8000);assert(!C.intro(s,g,8100));assert(restoreBriefing(s,g,8100));
 assert(!C.groupPractice(s,8150))
}
for(const game of [20,23]){
 const s=make(game);
 let time=1e6;
 for(let i=0;i<(game===20?3:1);i++){
  assert.ok(s.until-s.since<time);assert.ok(s.until-s.since>=10000);time=s.until-s.since;
  assert.equal(view(s).sides,undefined);
  s.people.forEach((_,j)=>C.accept(s,j,j%2));
  assert.equal(view(s).sides,undefined);
  C.update(s,s.since+2700);
  assert.deepEqual(view(s).sides.counts,[3,3]);
  C.update(s,s.until)
 }
}
{
 const s=make(22);
 const spy=s.extra.spy;
 for(let i=0;i<s.people.length;i++)assert.ok(C.accept(s,i,[10100,4444]));
 C.update(s,s.since+3000);
 assert.equal(view(s).oddArtist,undefined);
 assert.equal(view(s).fooled,undefined);
 for(let i=0;i<s.people.length;i++){
  const target=s.choices.findIndex(c=>c.i!==spy&&c.i!==i);
  assert.ok(C.accept(s,i,target))
 }
 C.update(s,s.since+2000);
 assert.equal(view(s).oddArtist,spy);
 assert.equal(view(s).choices.reduce((sum,c)=>sum+c.count,0),5);
 assert.equal(view(s).fooled,5);
 assert.equal(s.start[spy].score,4)
}
{
 let s=make(18);
 for(let i=0;i<6;i++)assert.ok(C.accept(s,i,[10100,2121,5090,8090]));
 C.update(s,s.since+1000);
 assert.equal(s.phase,'bet');
 assert.equal(view(s).winner,undefined);
 assert.ok(view(s).race.every(r=>r.speed===undefined));
 s.extra.race[0].speed=1;s.extra.race[1].speed=1.25;
 for(let i=0;i<6;i++)assert.ok(C.accept(s,i,Number(i>0)));
 C.update(s,s.since+2000);
 assert.equal(s.phase,'race');
 assert.equal(s.extra.winner,-1); // A pre-upgrade speed cannot win before someone boosts.
 assert.deepEqual(s.extra.winners,[]);
 for(let i=0;i<4;i++){
  const t=s.since+100+i*970;
  Object.assign(s.people[0],{stamp:t,emote:2});
  C.update(s,t);C.update(s,t+50);
  s=JSON.parse(JSON.stringify(s));
  assert.equal(view(s).cheers[0],Math.min(3,i+1))
 }
 assert.deepEqual(view(s).power,[3.5,0]);
 assert.deepEqual(view(s).perfectBoosts,[1,0,0,0,0,0]);
 assert.equal(view(s).winner,0);
 for(let i=1;i<6;i++)Object.assign(s.people[i],{stamp:s.since+5600,emote:2});
 C.update(s,s.until);
 assert.deepEqual(s.start.map(p=>p.score),[8,0,3,0,3,0]);
 assert.equal(s.phase,'done')
}
console.log('Saved and current social rounds passed private writing, one-tap suggestions, rocket launch timing, drawing guesses, readable clocks and server-scored creature boosts.')

// All non-authors get the same number of chances to back each joke, even
// when the last page is shorter. Drafts survive reconnection and timeout.
for(const game of [2,16,17,19])for(const n of [3,5,7,10,11,12]){
 let s=make(game,n);
 for(let i=0;i<n;i++)assert(C.accept(s,i,'Line '+i));
 C.update(s,s.since+2000);
 let pages=0,funds=0;
 while(s.phase==='vote'){
  pages++;
  const tv=view(s);
  assert.equal(!!tv.approvals,game!==16);
  const totals=s.choices.map(()=>0);
  const investment=tv.choices.length===3&&[7,10,11].includes(n)?750:1000;
  if(game===16){assert.equal(tv.investment,investment);funds+=n*investment}
  assert(!('myLikes' in tv));
  assert(!('likeSeq' in tv));
  for(let i=0;i<n;i++){
   const options=s.choices.flatMap((c,k)=>i===c.i?[]:[k]);
   const self=s.choices.findIndex(c=>c.i===i);
   assert(!C.accept(s,i,[self]));
   assert(!C.accept(s,i,[-1]));
   assert(!C.accept(s,i,[s.choices.length]));
   assert(!C.accept(s,i,[options[0],options[0]]));
   assert(!C.accept(s,i,{likes:[options[0],options[0]],seq:1}));
   assert(!C.accept(s,i,{likes:[options[0]],seq:0}));
   if(game===16||game===17&&i===s.extra.subject){
    assert(!view(s,i).approvals);
    assert(!C.accept(s,i,options));
    assert(!C.accept(s,i,{likes:[options[0]],seq:1}));
    assert(C.accept(s,i,options[0]));
    assert(!C.accept(s,i,options[1]));
    totals[options[0]]+=game===16?investment:n<5?1:2;
    assert.equal(view(s).editorPick,undefined);
    continue
   }
   options.forEach(k=>totals[k]++);
   assert(C.accept(s,i,{likes:options.slice(0,1),seq:1}));
   assert(C.accept(s,i,{likes:options,seq:3}));
   assert(!C.accept(s,i,{likes:[],seq:2}));
   s=JSON.parse(JSON.stringify(s));
   assert.deepEqual(view(s,i).myLikes,options);
   assert.equal(view(s,i).likeSeq,3);
   assert(!view(s,i).people[i].ready);
   if(i<n-1)assert.deepEqual(view(s,i+1).myLikes,game===17&&s.extra.subject===i+1?undefined:[]);
   assert(!('myLikes' in view(s)));
   assert(view(s).choices.every(c=>c.author==null&&c.count==null&&!c.motive));
   if(i%2){
    assert(C.accept(s,i,options));
    assert(!C.accept(s,i,[]));
    assert(!C.accept(s,i,{likes:[],seq:4}));
    assert(view(s,i).people[i].ready);
   }
  }
  C.update(s,s.until);
  assert.equal(s.phase,'reveal');
  assert.deepEqual(view(s).choices.map(c=>c.count),totals);
  if(game===17)assert.equal(view(s).editorPick,s.choices.findIndex(c=>c.i!==s.extra.subject));
  C.update(s,s.until);
 }
 assert.equal(pages,n<=5?1:Math.ceil(n/4));
 assert.equal(s.phase,'done');
 const sum=s.start.reduce((a,p)=>a+p.score,0);
 assert.equal(sum,game===16?funds:game===17?(n-1)**2+(n<5?1:2)*pages+n:n*n);
 if(game===2||game===19)assert(s.start.every(p=>p.score===n&&p.voted));
}
{
 const s=make(2,3);
 for(let i=0;i<3;i++)assert(C.accept(s,i,'Excuse '+i));
 C.update(s,s.since+2600);
 for(let i=0;i<3;i++){
  const ballot=[s.choices.findIndex(c=>c.i!==i)];
  assert(C.accept(s,i,{likes:ballot,seq:1}));
  assert(C.accept(s,i,[])); // Done with no selections overrides earlier approvals.
 }
 C.update(s,s.since+900);
 assert.equal(s.phase,'reveal');
 assert(s.start.every(p=>!p.score));
}
{
 const s=make(22,4);
 for(let i=0;i<4;i++)assert(C.accept(s,i,[12345,6789]));
 C.update(s,s.since+1200);
 assert(!view(s).subjects);
 assert(!view(s).approvals);
 assert(!C.accept(s,1,[]));
 assert(!C.accept(s,1,{likes:[0],seq:1}));
 C.update(s,s.until);
 assert.deepEqual(view(s).subjects,s.extra.pair);
}
// A single thief at each of several tables can succeed in the same deal.
// No phone gets opponents' choices until all tables finish.
for(let n=6;n<=12;n++){
 const s=make(20,n);
 let previous;
 for(let deal=1;deal<=3;deal++){
  assert.equal(s.leg,deal);
  const {tables}=view(s);
  assert(tables.every(t=>t.length>=3&&t.length<=4));
  assert.deepEqual(tables.flat().sort((a,b)=>a-b),s.people.map((_,i)=>i));
  for(let i=0;i<n;i++){
   assert.deepEqual(view(s,i).tables,tables);
   if(previous)assert.notDeepEqual(previous.find(t=>t.includes(i)),tables.find(t=>t.includes(i)));
  }
  previous=tables;
  for(const t of tables)for(const [seat,i] of t.entries()){
   assert(C.accept(s,i,Number(seat<(deal===2?2:1))));
   assert(!view(s).sides)
  }
  C.update(s,s.since+3000);
  const {sides}=view(s);
  assert.equal(s.phase,'reveal');
  for(const t of tables)for(const [seat,i] of t.entries())
   assert.equal(sides.earned[i],deal===2?(seat<2?0:3):seat===0?6:3);
  C.update(s,s.until)
 }
}
{
 const s=make(20,6);
 const [a,b]=s.extra.tables;
 for(const i of a)assert(C.accept(s,i,1));
 for(const i of b)assert(C.accept(s,i,0));
 s.people[a[1]].left=true;
 s.people[a[2]].left=true;
 assert.deepEqual(view(s).tables[0],[a[0]]);
 C.update(s,s.until);
 assert.equal(view(s).sides.earned[a[0]],6);
 C.update(s,s.until);
 assert.equal(view(s).tables,undefined);
}
console.log('Verified fair approvals, private reconnect drafts, per-table steals, rotation, and no early drawing reveal.')

// Rotate the guest. A minority can match even if the rest of the room is wrong.
for(let n=3;n<=12;n++){
 const s=make(23,n),seen=new Set();
 for(let round=0;round<3;round++){
  if(round){C.lobby(s,s.since+30);assert(restoreBriefing(s,23,s.since+300));C.update(s,s.until)}
  assert.equal(s.legs,1);assert.equal(s.until-s.since,10000);
  const guest=view(s).spotlight,friend=(guest+1)%n;
  assert(!seen.has(guest));seen.add(guest);
  for(let i=0;i<n;i++){
   assert.equal(view(s,i).spotlight,guest);
   assert(C.accept(s,i,Number(i===guest||i===friend)));
   assert(!view(s).sides&&!('myPick' in view(s))&&!('spotlights' in view(s)));
   assert.equal(view(s,friend).sides,undefined);
  }
  C.update(s,s.since+1700);
  assert.equal(view(s).sides.answer,1);
  assert.deepEqual(view(s).sides.earned,s.people.map((_,i)=>i===friend||i===guest&&n===3?3:0));
  C.update(s,s.until);assert.equal(s.phase,'done')
 }
}
{
 const s=make(23,5),guest=view(s).spotlight;
 s.people[guest].left=true;
 for(let i=0;i<5;i++)if(i!==guest)assert(C.accept(s,i,0));
 C.update(s,s.until);
 assert.equal(view(s).sides.answer,undefined);
 assert.deepEqual(view(s).sides.earned,s.people.map((_,i)=>guest===i?0:3));
 C.update(s,s.until);assert.equal(s.phase,'done')
}

{
 const s=make(12,3);
 const {open,red}=s.extra.jet;
 for(const [i,at] of [open,open+(red-open)/2,red-1].entries())assert(C.accept(s,i,launch(i,at),at));
 C.update(s,s.until);
 assert.deepEqual(s.start.map(p=>p.score),[1,4,6]);
 assert(view(s).people.every(p=>p.ignition===p.flight.at))
}

// The first visible frame of every gold cheer counts at zero network latency.
{
 const s=make(18,3);
 for(let i=0;i<3;i++)assert(C.accept(s,i,[10100,2121]));
 C.update(s,s.until);
 for(let i=0;i<3;i++)assert(C.accept(s,i,i%2));
 C.update(s,s.until);
 for(let j=0;j<3;j++){
  const stamp=s.since+j*1800+640;
  assert(C.boostGold(stamp-s.since));
  Object.assign(s.people[0],{emote:2,stamp});
  C.update(s,stamp);C.update(s,stamp+4);
  assert.equal(view(s).perfectBoosts[0],j+1)
 }
}
for(const n of [2,3]){
 assert.ok(!C.pool(n).includes(9));
 const s=make(10,n);
 assert.equal(s.world.b.length,n);
 assert(s.people.every(p=>!p.bot))
}

// Every reveal has a deadline. A ready vote is optional, carries no points,
// and survives a reconnect without disclosing answers on the next page.
for(const game of [2,16,17,19])for(const auto of [false,true]){
 let s=make(game,12);
 for(let i=0;i<12;i++)assert(C.accept(s,i,'Funny line '+i));
 C.update(s,s.since+1000);
 const authors=new Set();
 let elapsed=0;
 for(let page=1;page<=3;page++){
  assert.equal(s.phase,'vote');assert.equal(view(s).heat,page);
  assert.equal(s.until-s.since,14000);
  assert(!C.accept(s,0,'nextGroup'));
  assert(view(s).choices.every(c=>c.author===undefined&&c.count===undefined));
  assert(view(s).people.every(p=>!p.ready));
  for(let i=0;i<12;i++){
   const val=s.choices.findIndex(c=>c.i!==i);
   assert(C.accept(s,i,view(s,i).approvals?[val]:val))
  }
  C.update(s,s.since+3200);
  assert.equal(s.phase,'reveal');
  const start=s.since,deadline=s.until;
  assert.equal(deadline-start,4000+1000*(game===19)+1000*(page===3));
  const before=structuredClone(s.start);
  for(const c of view(s).choices){assert(!authors.has(c.author));authors.add(c.author)}
  assert(!C.accept(s,-1,'nextGroup'));assert(!C.accept(s,0,true));
  for(let i=0;i<11;i++)assert(C.accept(s,i,'nextGroup',start+650));
  assert(!C.accept(s,0,'nextGroup'));
  s=JSON.parse(JSON.stringify(s));
  assert(view(s,0).people[0].ready);
  C.update(s,start+1000);
  assert.equal(s.until,deadline);assert.equal(s.phase,'reveal');
  if(!auto){
   assert(C.accept(s,11,'nextGroup',start+1200));C.update(s,start+1200);
   assert.equal(s.phase,'reveal');assert.equal(s.until-start,game===19?2800:2200)
  }
  elapsed+=s.until-start;C.update(s,s.until);
  assert.deepEqual(s.start,before)
 }
 assert.equal(authors.size,12);assert.equal(s.phase,'done');
 assert(elapsed<21000);
}
console.log('Fast group reveals, unanimous advance, private votes and preserved scores passed for previously saved writing rounds.');

// A 12-phone writing party gets three complete fresh deals before recycling.
// A new rematch also passes the editor, artist and spotlight around the room.
for(const g of [2,16,17,19,22,23]){
 const n=12,s=make(g,n),recent=new Set(),special=new Set();
 for(let j=0;j<12;j++){
  if(j){C.lobby(s,s.since+30);assert(restoreBriefing(s,g,s.since+300));C.update(s,s.until)}
  if([2,16,17,19].includes(g)&&j<3){
   for(let i=0;i<n;i++){
    const q=view(s,i).card.quick;
    assert(q&&q.length<=100&&!recent.has(q));
    recent.add(q)
   }
  }
  if(g===17||g===22){
   const lead=g===17?s.extra.subject:s.extra.spy;
   assert(!special.has(lead));special.add(lead)
  }
  if(g===23){
   const lead=s.extra.spotlight;
   assert(!special.has(lead));special.add(lead);
   C.update(s,s.until);C.update(s,s.until);
   assert.equal(s.phase,'done')
  }
 }
 if(g===17||g===22||g===23)assert.equal(special.size,n)
}
// Time warnings go only to the pending player. A missing odd artist
// cannot erase the gallery, award a false majority or reveal either word.
for(const g of [2,16,17,18,19,22]){
 let s=make(g,12);
 const missing=g===22?s.extra.spy:11;
 for(let i=0;i<12;i++)if(i!==missing)assert(C.accept(s,i,s.phase==='draw'?[10500,12]:'Idea '+i));
 C.update(s,s.since+2500);
 assert.equal(s.until-s.since,20000);
 assert(view(s,missing).shortened);
 assert(!view(s,(missing+1)%12).shortened);
 assert(!view(s).shortened);
 if(g===22){
  C.update(s,s.until);
  assert.equal(s.phase,'vote');assert(view(s).gallery);assert.equal(s.choices.length,11);
  assert(!view(s).subjects);assert(!view(s).oddArtist);
  const i=s.choices[0].i;
  assert(!C.accept(s,i,0));assert(C.accept(s,i,1));
  s=JSON.parse(JSON.stringify(s));C.update(s,s.until);
  assert.equal(s.start[s.choices[1].i].score,1);
  assert(!view(s).subjects);assert(!view(s).oddArtist)
 }
}
// The final Group Chat ballot offers exactly one private two-way challenge.
// A guess is optional. It can be changed before Done and persisted on timeout.
for(const n of [3,5,7,12]){
 let s=make(19,n);
 for(let i=0;i<n;i++)assert(C.accept(s,i,'Reply '+i));
 C.update(s,s.until);
 while(s.extra.heat<s.extra.heats.length-1){
  assert(!view(s,0).roleQuiz);C.update(s,s.until);C.update(s,s.until)
 }
 assert(!view(s).roleQuiz);
 for(let i=0;i<n;i++){
  const q=view(s,i).roleQuiz;
  assert.equal(q.options.length,2);assert(!('correct' in q));
  const author=s.choices[q.target].i;
  assert.notEqual(author,i);
  const answer=q.options.findIndex(x=>s.cards[author].tip==='Secret goal · '+x);
  assert(answer>=0);
  assert(!C.accept(s,i,{seq:1,likes:[],role:-1}));
  assert(!C.accept(s,i,{seq:1,likes:[],role:2}));
  assert(C.accept(s,i,{seq:1,likes:[],role:answer}));
  assert(!C.accept(s,i,{seq:1,likes:[],role:1-answer}));
  s=JSON.parse(JSON.stringify(s));
  assert.equal(view(s,i).roleQuiz.pick,answer);
  assert(!('roleResult' in view(s,i)));assert(!view(s).roleQuiz);
  if(i%2)assert(C.accept(s,i,{final:true,likes:[],role:1-answer}))
 }
 C.update(s,s.until);
 assert.equal(s.phase,'reveal');
 assert(!view(s).roleQuiz);assert(!('roleResult' in view(s)));
 for(let i=0;i<n;i++){
  assert.equal(view(s,i).roleResult,i%2===0);
  assert.equal(s.start[i].score,Number(i%2===0))
 }
}
console.log('Fresh suggestions, rotating featured seats, private deadlines, gallery voting and role guesses passed.')

// Run the actual private storage functions with a fresh phone context on
// each reload. No network or host objects are available to these functions.
{
 const client=readFileSync('public/party.js','utf8');
 const body=client.slice(client.indexOf("const draftSlot="),client.indexOf('function socialPanel('));
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 function tab(state,els){
  const phone={state,trial:false,sessionStorage:storage,draw:[],$:id=>els[id],addEventListener(){}};
  runInNewContext(body,phone);
  return phone
 }
 for(const g of [2,16,17,18,19,22]){
  const s=make(g),player={...view(s,1),code:'ABCD'},drawing=s.phase==='draw';
  const nodes=drawing?{sketch:{stamps:[[0,3]]}}:{quip:{value:'Still composing',oninput(){}}};
  let phone=tab(player,nodes);
  if(drawing)phone.draw=[10022,202,421];
  phone.saveSocialDraft();
  assert.equal(store.size,1);
  const restored=drawing?{sketch:{}}:{quip:{value:'',oninput(){}}};
  phone=tab(player,restored);phone.restoreSocialDraft(player);
  if(drawing){
   assert.deepEqual([...phone.draw],[10022,202,421]);
   assert.deepEqual([...restored.sketch.stamps[0]],[0,3])
  }else assert.equal(restored.quip.value,'Still composing');
  assert.deepEqual(s.input,{});
  for(const change of [{turn:player.turn+1},{code:'WXYZ'},{me:0},{since:player.since+1}]){
   phone.saveSocialDraft();
   const next={...player,...change};
   const fresh=drawing?{sketch:{}}:{quip:{value:'',oninput(){}}};
   const newPhone=tab(next,fresh);newPhone.restoreSocialDraft(next);
   assert.equal(newPhone.draw.length,0);assert(!fresh.quip?.value);assert.equal(store.size,0)
  }
 }
}
console.log('Private drawing and writing drafts survived same-turn reloads only.')

// Verify the actual TV and phone reveal helpers against public snapshots.
{
 const client=readFileSync('public/party.js','utf8');
 const ui={face:p=>'['+p.char+']',esc:String};
 for(const [start,end] of [['socialReplay','resultsSides'],['partBoard','crowd']])
  runInNewContext(client.slice(client.indexOf('function '+start+'('),client.indexOf('function '+end+'(')),ui);
 for(const n of [2,4,6,12]){
  const s=make(20,n),tables=s.extra.tables||[s.people.map((_,i)=>i)];
  for(const [k,t] of tables.entries()){
   for(const [p,i] of t.entries())assert(C.accept(s,i,Number(p<2),s.since+(k?8200:1900)));
   assert.equal(ui.socialReplay(view(s)),'');
   assert.equal(s.until-s.since,15000)
  }
  C.update(s,s.since+8300);
  for(const [k,t] of tables.entries()){
   const replay=ui.socialReplay(view(s,t[0]));
   assert(replay.includes('Busted!')&&replay.includes('['+t[0]+']')&&replay.includes('['+t[1]+']'));
   if(tables.length>1)assert(replay.includes('Table '+(k+1)));
   assert(ui.socialReplay(view(s)).includes(replay))
  }
  C.update(s,s.until);assert.equal(s.until-s.since,9000);
  for(let i=0;i<n;i++)assert(C.accept(s,i,i===0?1:0,s.since+5500));
  C.update(s,s.until);assert.equal(ui.socialReplay(view(s)),'');
  C.update(s,s.until);assert.equal(s.until-s.since,13000)
 }
 for(const missing of [false,true]){
  const s=make(23,4),guest=s.extra.spotlight;
  for(let i=0;i<4;i++)if(!missing||i!==(guest+1)%4)assert(C.accept(s,i,Number(i===guest)));
  assert(!view(s).sides);
  C.update(s,s.until);
  const replay=ui.socialReplay(view(s));
  assert.equal(replay.includes('Fooled everyone!'),!missing);
  if(!missing)assert(replay.includes('['+guest+']'))
 }
 for(let n=3;n<=12;n++){
  const s=make(18,n);
  assert(C.accept(s,0,[18731,2309]));
  const tv=view(s),row=ui.partBoard(tv);
  assert.equal((row.match(/data-piece=/g)||[]).length,n);
  assert.equal((row.match(/Head/g)||[]).length,s.extra.racers);
  assert(!JSON.stringify(tv).includes('18731')&&!tv.race&&!tv.builders);
  assert(tv.people[0].ready);
  const phone=ui.partBoard(view(s,1),true);
  assert(!phone.includes('data-piece="0"')&&phone.includes('data-piece="1"'))
 }
}
for(const burn of [4500,3300]){
 const open=100000,red=open+burn,jet={open,red};
 const before=C.jets.launchTarget(jet,[{},{}]);
 assert(Math.abs(before.left+before.width-85)<1e-8);
 assert(Math.abs(before.width*burn/85-800)<1e-8);
 const first={flight:{at:red-1200}};
 const live=C.jets.launchTarget(jet,[{},first]);
 assert.equal(live.end,red-400);
 for(const delta of [800,801])assert.equal(C.jets.launchTarget(jet,[first,{flight:{at:first.flight.at+delta}}]).possible,delta===800)
}
console.log('Shared preflight, private part locks, table replays, next-deal timing and spotlight surprises passed.');

// Exercise the actual flat renderer and button for all three lanes. A
// rejoined supporter must see their own cue and never submit a fourth clap.
{
 const client=readFileSync('public/party.js','utf8');
 const noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 const control={dataset:{},classList:{toggle:noop},firstElementChild:{},setAttribute:noop,querySelectorAll:()=>[]};
 const elements={sprintBoost:control,race:{getContext:()=>ctx},finish:{}};
 const ui={C,now:()=>at,$:id=>elements[id],reactedAt:0,trace:noop,chime:noop};
 runInNewContext(client.slice(client.indexOf('function race(s){'),client.indexOf('function effect(a){')),ui);
 const s=make(18,12);
 let at=s.since;
 for(let i=0;i<12;i++)assert(C.accept(s,i,[18723,5418]));
 C.update(s,s.until);
 for(let i=0;i<12;i++)assert(C.accept(s,i,i%3));
 C.update(s,s.until);
 for(let i=0;i<3;i++){
  const phone=view(s,i),gate=C.sprintObstacle(i,0);
  at=s.since+850;ui.race(phone);assert.equal(control.dataset.do,'cheer2');
  at=s.since+gate.open-1;ui.race(phone);assert(control.disabled);
  at++;ui.race(phone);
  assert.equal(control.dataset.do,'cheer3');assert.equal(control.firstElementChild.textContent,'Jump!');
  assert(!control.disabled&&elements.finish.textContent.includes(gate.name));
  ui.reactedAt=Date.now();ui.race(phone);
  assert(control.disabled&&control.firstElementChild.textContent==='Jumping!');
  ui.reactedAt=0;phone.jumps[i]=1;at=s.since+gate.close;
  ui.race(phone);assert(control.disabled&&control.firstElementChild.textContent==='Cleared!');
  delete phone.jumps;ui.race(phone);assert.equal(control.firstElementChild.textContent,'Sprint!')
 }
}
console.log('Flat track, responsive jump controls, lane timing, reconnects and legacy heats passed.');

// A shared two-seat rail follows an early launch on both phones and TV.
// With several crews the TV retains the common target painted at preflight.
for(const n of [2,12]){
 const s=make(12,n),{open,red}=s.extra.jet;
 const mount=me=>{
  const el=()=>({style:{},classList:{toggle(){},contains(){return false}},setAttribute(){}});
  const elements={},deck={...el(),querySelector:q=>elements[q]??=el(),querySelectorAll:q=>q==='.jetSwap'?[el(),el()]:[]};
  const panel={querySelector:()=>deck};
  C.jets.mount(view(s,me),{panel,esc:String,chime(){},fire(){}});
  return ()=>{deck.frame(view(s,me),open+350);return elements['.jetRail u'].style.left}
 };
 const tv=mount(-1),first=mount(0),mate=s.extra.teams.findIndex((x,i)=>i!==0&&x.id===s.extra.teams[0].id);
 const second=mount(mate),common=tv();
 assert.equal(first(),common);assert.equal(second(),common);
 const at=open+300;
 assert(C.accept(s,0,launch(0,at),at));
 assert.notEqual(first(),common);
 assert.equal(first(),second());
 assert.equal(tv(),n===2?first():common);
 assert(red>at+800)
}

// Use the public ballot renderer with real seat snapshots. Until ballots
// close there is no odd artist, candidate or close-up to inspect.
{
 const source=readFileSync('public/party.js','utf8');
 let time=0,delay,cut,remove,strokes=[];
 const panel={append(el){cut=el},querySelectorAll:()=>[]};
 const ui={
  panel,PartyStandings:{score:String},now:()=>time,btn:(a,h)=>h,esc:String,face:()=>'',question:()=>'',trace:(_,answer)=>strokes.push(answer),
  document:{createElement:()=>({remove(){cut=null},querySelectorAll(){
   return Array.from({length:(this.innerHTML.match(/<canvas/g)||[]).length},()=>({getContext:()=>({})}))
  }})},
  setTimeout(fn,ms){remove=fn;delay=ms}
 };
 runInNewContext(source.slice(source.indexOf('function artCloseup('),source.indexOf('function question(')),ui);
 for(const n of [3,6,12]){
  const s=make(22,n),odd=s.extra.spy,decoy=(odd+1)%n;
  for(let i=0;i<n;i++)assert(C.accept(s,i,[10412,7000+i]));
  C.update(s,s.until);
  assert.equal(s.phase,'vote');
  time=s.since+1100;
  ui.voteWall(view(s),true,false);assert(!cut);assert(!strokes.length);
  for(let i=0;i<n;i++)assert(C.accept(s,i,s.choices.findIndex(c=>c.i===(i===decoy?odd:decoy))));
  C.update(s,s.until);
  assert.equal(s.phase,'reveal');
  for(const me of [-1,odd,decoy]){
   time=s.since+1300;ui.voteWall(view(s,me),me<0,true);
   assert.equal(delay,1700);
   assert.deepEqual(strokes,[[10412,7000+odd],[10412,7000+decoy]]);
   assert(cut.innerHTML.includes('Impostor')&&cut.innerHTML.includes('Decoy'));
   assert(s.extra.pair.every(label=>cut.innerHTML.includes(label)));
   remove();strokes=[];
   time=s.since+3200;ui.voteWall(view(s,me),me<0,true);assert(!cut&&!strokes.length)
  }
  time=s.since;ui.voteWall({...view(s),gallery:true},true,true);assert(!cut&&!strokes.length)
 }
}
console.log('Impostor reveal compares locked drawings on the same clock with no private or late replay.');

// A shared launch target stays visible even as individual crews call
// for their last partner. Never announce a sync for a solo launch.
for(const gap of [800,801]){
 const s=make(12,12),{open}=s.extra.jet;
 const first=0,partner=s.extra.teams.findIndex((v,i)=>i!==first&&v.id===s.extra.teams[first].id);
 const part=()=>({style:{},classList:{toggle(){},contains:()=>false,add(){}}});
 const pilots=s.people.map((p,i)=>{
  const fields={};return {...part(),dataset:{pilot:i},querySelector:k=>fields[k]??=part()}
 });
 const nodes={},deck={...part(),querySelector:k=>nodes[k]??=part(),querySelectorAll:k=>k==='[data-pilot]'?pilots:[]};
 C.jets.mount(view(s),{panel:{querySelector:()=>deck},esc:String,chime(){}});
 const sign=i=>pilots[i].querySelector('b').textContent;
 deck.frame(view(s),open);assert(sign(partner).startsWith('Crew'));
 const at=open+500;
 assert(C.accept(s,first,launch(first,at),at));
 deck.frame(view(s),at+30);assert.equal(sign(partner),'Launch!');
 assert.equal(pilots.filter((_,i)=>sign(i)==='Launch!').length,1);
 assert(C.accept(s,partner,launch(partner,at+gap),at+gap));
 deck.frame(view(s),at+gap);
 assert.equal(sign(partner)==='Sync +2',gap===800);assert.equal(sign(first),sign(partner))
}
console.log('Crew-specific launch calls and 800 ms shared bonus lights passed.');

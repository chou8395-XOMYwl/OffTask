import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-guide.js';
import './public/party-fanfare.js';
globalThis.window={matchMedia:()=>({matches:false})};
globalThis.document={hidden:false};
const C=globalThis.PartyCore;
const notes=[],animate=[];
function e(id){return {id,hidden:true,textContent:'',dataset:{},animate:()=>animate.push(id)}}
const nodes={},$=id=>nodes[id]??(nodes[id]=e(id));
const audio={state:'running',currentTime:16,createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),createOscillator:()=>({frequency:{setValueAtTime(hz){notes.push(hz)},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}})};
let views=0;
for(const reduced of [true,false])for(const hidden of [true,false])for(const mute of [true,false])
for(const partyMode of ['couch','remote','hybrid'])for(const [me,paired] of [[-1,true],[0,true],[0,false],[1,true],[1,false]]){
 window.matchMedia=()=>({matches:reduced});
 document.hidden=hidden;
 const shouldPlay=(me===-1||!paired&&(me===0||partyMode!=='couch'))&&!mute&&!hidden;
 const fan=PartyFanfare.create({$,muted:()=>mute,audio:()=>audio});
 const room={people:[0,1,2].map(char=>({name:'Player'+char,char})),input:{}};
 C.lobby(room,100000);C.intro(room,28,100000);
 const r={...C.snapshot(room,me,me===0,100000),screenOn:paired,partyMode};
 const start=room.until;
 notes.length=0;animate.length=0;
 fan.transition(r,null,start-6000);
 assert.ok($('startCue').hidden);
 for(let n=5;n>=1;n--){
  const now=start-n*1000;
  fan.frame(r,now);fan.frame(r,now-4);fan.frame(r,now+4);fan.frame(r,now+100);
  assert.equal($('startNumber').textContent,String(n));
 }
 assert.equal(animate.length,reduced?0:5);
 assert.deepEqual(notes,shouldPlay?[523,261.5,587,293.5,659,329.5,784,392,880,440]:[]);
 fan.frame(r,start);fan.frame(r,start+380);
 assert.ok(!$('startCue').hidden&&$('goCue').hidden);
 assert.equal($('startNumber').textContent,'1');
 C.update(room,start+380);
 const q={...C.snapshot(room,me,me===0,start+380),screenOn:paired,partyMode};
 // New rhythm charts need a count-in and no GO overlay. The pickup
 // fires once even if the network estimate straddles its onset.
 fan.transition(q,r,start+385);
 notes.length=0;
 fan.frame(q,q.quick.first-2*q.quick.beat);
 fan.frame(q,q.quick.first-q.quick.beat);
 fan.frame(q,q.quick.first);fan.frame(q,q.quick.first-5);fan.frame(q,q.quick.first+15);
 assert.ok($('goCue').hidden);
 assert.deepEqual(notes,shouldPlay?[784,784,164,110,[392,493.88,587.33,783.99][q.quick.path[0]]]:[]);
 // An older in-flight memory round still needs GO after the preview.
 q.quick={...q.quick,rhythm:false};
 fan.transition(q,r,start+385);
 notes.length=0;
 assert.ok($('startCue').hidden&&$('goCue').hidden);
 fan.frame(q,q.quick.open-1);assert.ok($('goCue').hidden);
 fan.frame(q,q.quick.open);assert.ok(!$('goCue').hidden);
 fan.frame(q,q.quick.open-5);fan.frame(q,q.quick.open+40);fan.frame(q,q.quick.open+205);
 fan.frame(q,q.quick.open+645);assert.ok($('goCue').hidden);
 assert.deepEqual(notes,shouldPlay?[523,659,784,1047]:[]);
 notes.length=0;
 fan.transition(r,q,start-1720);
 assert.equal($('startNumber').textContent,'2');
 assert.equal(notes.length,shouldPlay?2:0,'no audio replay flood after reconnect');
 fan.transition(null,r,start-950);
 assert.ok($('startCue').hidden&&$('goCue').hidden);
 views++;
}
console.log("Countdown passed", views, "audio, clock and reduced motion scenarios.")

// An idle room has no pending game choices. Random draw keeps them private,
// and a second ballot always starts with fresh votes, even at 12 players.
for(const n of [2,3,12]){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Player '+char}))};
 const t=150000;
 const all=C.pool(n);
 for(const g of all){
  C.lobby(s,t);
  assert.equal(C.voteAt(s,0,1),false);
  assert.equal(s.world.gateCount,0);
  assert.ok(C.intro(s,g,t));
  const tv=C.snapshot(s,-1,false,t);
  const player=C.snapshot(s,0,true,t);
  assert.equal(player.phase,'intro');
  for(let i=0;i<n;i++)assert.ok(C.accept(s,i,true,t+123));
  C.update(s,t+123);
  const until=t+5123;
  assert.equal(s.until,until);
  const fan=PartyFanfare.create({$,muted:()=>true,audio:()=>null});
  for(const intro of [player,tv]){
   intro.until=until;
   fan.transition(intro,null,t+123);
   assert.equal($('startNumber').textContent,'5');
   assert.equal($('startTip').textContent,C.lesson(intro).goal);
   assert.ok($('startTitle').textContent);
   assert.ok($('startRole').textContent);
   fan.frame(intro,until-1);assert.equal($('startNumber').textContent,'1')
  }
  C.update(s,until-1);
  assert.equal(s.phase,'intro');
  C.update(s,until);
  const r=C.snapshot(s,-1,false,until);
  fan.transition(r,tv,until);
  assert.ok($('startCue').hidden);
  assert.equal($('goCue').hidden,!!r.quick||[36,43,46,47].includes(r.game));
  if(r.game===46){
   const go=r.world.born+r.world.play.go;
   fan.frame(r,go-1);assert($('goCue').hidden);
   fan.frame(r,go);assert.equal($('goCue').textContent,'FIGHT!');
   assert(!$('goCue').hidden)
  }
  if(r.game===48)assert.equal($('goCue').textContent,'HOLD BOTH!');
  if(r.game===38)assert.equal($('goCue').textContent,'AIM!');
  if(r.game===49)assert.equal($('goCue').textContent,'BUILD!');
  if(r.game===51)assert.equal($('goCue').textContent,'STEER!');
  if(r.game===21||r.game===26){
   const lead=C.snapshot(s,r.lead,false,until);
   assert.equal(PartyFanfare.opening(r).word,'Watch!');
   assert.equal(PartyFanfare.opening(lead).word,r.game===21?'Hide!':'Pick!')
  }
  if(r.game===43){
   assert.match(C.festival.games[43].banner(r.world),/WAIT/);
   fan.frame(r,until+270);assert.ok($('goCue').hidden)
  }
  if(r.quick){
   fan.frame(r,r.quick.open-1);assert.ok($('goCue').hidden);
   fan.frame(r,r.quick.open);assert.equal($('goCue').hidden,!!r.quick.rhythm)
  }
 }
 for(const mode of ['vote','random','vote']){
  C.lobby(s,t);
  assert.ok(C.startSeries(s,{mode,rounds:8},t));
  const visible=mode==='vote'?3:0; // Only these pads accept votes.
  assert.equal(s.world.gateCount,visible);
  for(const me of [-1,0,n-1]){
   const view=C.snapshot(s,me,me===0,t);
   assert.equal(view.offers.length,3);
   assert.deepEqual(view.votes,Array(visible).fill(0));
   assert.equal(new Set(view.offers).size,3);
   assert.ok(view.offers.every(g=>all.includes(g)))
  }
  assert.equal(C.voteAt(s,0,3),false);
  assert.equal(C.voteAt(s,0,1),mode==='vote');
  const picked=s.offers[1];
  C.update(s,s.until);assert.equal(s.phase,'intro');
  if(mode==='vote')assert.equal(s.game,picked);
  assert.ok(all.includes(s.game))
 }
}
console.log('Castle voting and synchronized starts passed for all eligible games with 2, 3 and 12 seats.');

// A room can have empty lanes, crew helpers and an uneven split. Stage
// only identities already public on that screen, one number per seat.
let starts=0;
for(let n=2;n<=12;n++)for(const game of C.pool(n)){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'P<'+char}))};
 C.lobby(s,100);C.intro(s,game,111);
 const tv=C.snapshot(s,-1,false,140);
 const cast=PartyFanfare.lineup(tv);
 const ids=tv.people.flatMap((p,i)=>p.left?[]:[i]);
 assert.deepEqual(cast.groups.flat(2).sort((a,b)=>a-b),ids);
 assert.deepEqual(cast.self,[]);
 if(tv.sidesBySeat)for(const [side,group] of cast.groups.entries())
  assert(group.flat().every(i=>tv.sidesBySeat[i]===side));
 if(game===8)assert.deepEqual(cast.groups[0],[[tv.lead]]);
 for(let i=0;i<n;i++){
  const phone=C.snapshot(s,i,i===0,140);
  const a=PartyFanfare.lineup(phone);
  assert.deepEqual(a.groups,cast.groups);
  assert.equal(a.self[0],i);
  assert(a.self.every(j=>j===i||tv.pairs?.some(row=>row.includes(i)&&row.includes(j))))
 }
 const fan=PartyFanfare.create({$,muted:()=>true,audio:()=>null,face:()=>'',esc:t=>t.replaceAll('<','&lt;')});
 fan.transition(tv,null,s.until-3100);
 const html=$('startWings').innerHTML;
 assert.equal((html.match(/data-player=/g)||[]).length,ids.length);
 assert(!html.includes('P<'));
 if(game===22)assert(!/spy|impostor|artist/i.test(html));
 const seat=Math.floor(n/2);
 tv.people[seat].left=true;
 fan.frame(tv,s.until-2080);
 assert(!$('startWings').innerHTML.includes('data-player="'+seat+'"'));
 const remaining=PartyFanfare.lineup(tv).groups.flat(2);
 assert(!remaining.includes(seat));assert.equal(remaining.length,ids.length-1);
 starts++
}
console.log('Checked countdown numbers, roles and partner groupings across '+starts+' room lineups.');

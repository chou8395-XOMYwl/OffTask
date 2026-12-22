// Disposable, local round for one phone. All input uses the same action,
// tap and simulation functions as the match. Never copy a secret, answer,
// turn or player record from the room into the practice state.
(()=>{
 const C=globalThis.PartyCore;
 const social=[18,22];
 function start(intro,now){
  const g=intro.game;
  if(intro.phase!=='intro'||intro.me<0||!C.menu.includes(g))return;
  const mine=intro.people[intro.me].char,lead=intro.lead===intro.me?0:1;
  const pool=[...new Set([mine,0,11,6,13,...C.names.keys()])];
  // Targets, team ratios and the starting grid should resemble this room.
  const withTeams=intro.sidesBySeat&&[4,21,26,35,36].includes(g);
  // C.intro supplies its own CPU painter. Recreating it here would
  // turn a solo trial into an extra, inactive human seat.
  const active=intro.people.filter(p=>!p.left&&(g!==14||!p.bot)).length;
  const count=social.includes(g)?Math.max(active,C.catalog[g][2]||1):
   g===45?1:withTeams||g===8||g===13||g>=40||intro.sidesBySeat?active:1;
  const people=pool.slice(0,count).map((char,i)=>({char,name:C.names[char],led:i!==lead}));
  const room={people,input:{}};
  C.lobby(room,now);
  if(!C.intro(room,g,now))return;
  // Match the real side even for games where the two teams run in
  // opposite directions. The local user is always seat zero.
  if(intro.sidesBySeat&&room.sides&&[11,15,28].includes(g)){
   // Move the practicing player to seat zero without changing the
   // actual crew sizes, bonus thresholds or bridge lengths.
   const others=intro.people.flatMap((p,i)=>!p.left&&i!==intro.me?[i]:[]);
   room.sides=[intro.me,...others].map(i=>intro.sidesBySeat[i])
  }else if(intro.sidesBySeat&&room.sides&&!C.teams.bosses.includes(g)&&
      room.sides[0]!==intro.sidesBySeat[intro.me]){
   room.sides=room.sides.map(v=>1-v);
   if(room.world)C.world(room,g,now)
  }
  room.until=now;
  C.update(room,now);
  if(room.world){
   // Choose roles as in the real room first. Local computer opponents
   // must count as a team when the live-room disconnect check runs.
   room.practice=true;
   room.people.forEach((p,i)=>p.bot=i>0)
  }
  // Give the user a genuine attempt even if they picked practice late.
  // A computer boss makes the first choice without waiting on a phone.
  if(room.phase==='duel'&&room.lead>0){
   if(g===21)C.accept(room,room.lead,Math.floor(Math.random()*9),now);
   if(g===26)C.accept(room,room.lead,0,now);
   C.update(room,now)
  }
  return room
 }
 function advance(room,now){
  // Supply synthetic inputs only inside this practice room. The roles
  // that wait for replies should see the result of their own choices.
  const q=room.extra;
  // Crew scores depend on every seat. Let local partners and rivals play
  // at a relaxed pace so a first-time builder can keep up.
  if(room.phase==='quick'&&(q.crews||q.bands)&&now>=q.open&&now<q.end){
   for(let i=1;i<room.people.length;i++){
    if(q.rhythm){C.beats.rehearse(room,i,now);continue}
    const p=room.start[i],gap=room.game===15?232+(i%4)*16:(q.bands?490:640)+i*30;
    if(p.done||now-Math.max(p.at,q.open)<gap)continue;
    // Give local practice partners the same pause before the shared swing.
    if(q.hammer&&now>=q.hammer-850&&now<q.hammer+120+i*17)continue;
    const key=q.cargo&&q.cargo[p.tray].includes('r')&&(i+p.tray)%2===0?q.cargo[p.tray].indexOf('r'):C.taps.expected(q,p);
    // Each practice drummer retries one note, leaving room for a beginner to win.
    const retry=q.bands&&!p.errors&&p.pos===(q.level+i)%q.path.length;
    C.taps.submit(room,i,room.turn,[[p.seq+1,retry?(key+1)%4:key,now]],now)
   }
  }
  if(room.phase==='team'&&q.jet){
   for(let i=1;i<room.people.length;i++){
    const at=q.jet.red-450-90*(i%4);
    if(!(i in room.input)&&now>=at)C.accept(room,i,{body:i%3,boost:(i+1)%3,at},now)
   }
  }
  if(room.phase==='duel'&&q){
   if(room.game===14&&q.mode==='paint'&&!q.cpu){
    const k=Math.floor((now-room.since)/1200);
    if(k>0&&k!==q.demoStroke){
     q.demoStroke=k;
     C.accept(room,room.sides.findIndex(v=>v!==room.sides[0]),(k*5)%9,now)
    }
   }
   if(room.game===21&&q.stage==='hide'&&room.lead>0)
    C.accept(room,room.lead,Math.floor(Math.random()*9),now);
   if(room.game===26&&q.stage==='pick'&&room.lead>0)C.accept(room,room.lead,room.leg%2?0:1,now);
   if((q.stage==='seek'||q.stage==='dodge')&&now>room.since+1100){
    for(let i=1;i<room.people.length;i++)if(i!==room.lead)
     C.accept(room,i,q.stage==='seek'?
      (i<=C.hide.need(room.people.length-1)-(room.leg%2?0:2)?q.key:q.bait?.key??(q.key+1)%9):i%2,now)
   }
  }
  C.update(room,now)
 }
 globalThis.PartyPractice={start,advance,isSocial:g=>social.includes(g)}
})();

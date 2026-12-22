// Party format, private phone prompts and scoring. Never send unrevealed entries to a display.
(()=>{
const C=globalThis.PartyCore,bank=globalThis.PartyPrompts;
C.names.push('Pogo','Nori','Glaze','Churro','Zap','Squish','Tofu','Rex','Gloop','Clonk','Toot','Pop','Mel','Pinchy','Puff','Fungo');
C.icons=['🐥','🐱','🐶','🐸','🐰','🐧','🍩','🦁','⭐','🐙','🐼','🦖','🫧','🤖','🐘','🍿','🍉','🦀','🐡','🍄'];
// Null slots retire games without changing the IDs stored on phones and in live rooms.
const catalog=[
 ["Bumper Carts", "Drive over prizes. Every third pickup adds an automatic +3!"],
 ["Bubble Bump", "Tap a rival to bump them or drag to set power. You’re back every launch!"],
 null,
 ["Last Slice", "Grab stars. Jump the red bar and land near rivals to bump them!"],
 ["Hotel Havoc", "Carry a bag to a bell. Keep it away from the bag monster!"],
 ["Soda Sprint", "Deliver to gold. Sprint into rivals to bump them aside!"],
 ["Hammer Time", "Grab gold stars or tap Whack when a rival enters your ring. Both score!"],
 ["Photobomb", "Get in the ring before the flash. Pose to bump rivals out!"],
 ["The Clawfather", "Move the claw and release to follow. Toys, wake up and Dash on red!"],
 ["Meteor Munch", "Catch falling stars! Chomp to reach farther and bump rivals. Dodge pink rocks."],
 ["Sock Monster", "Jump the vacuum to shake out socks. Get hit and you drop up to two!"],
 ["Parcel Pop", "Grab gold parcels and purple bags. Watch out for bombs!"],
 null,
 ["Getaway Drivers", "Race four laps! Tap Boost to start, then boost on gold to overtake."],
 ["Turf Tumble", "Steal the CPU’s tiles! Tap a star to splash two at once."],
 ["Bridge Blitz", "Tap Build as fast as you can. One tap adds one plank!"],
 null,
 null,
 ["Drawn Together", "Draw a racer part. Back a creature, boost on gold, then jump the final obstacle!", 3],
 null,
 null,
 ["Who Moved?", "Tap the penguin that wiggles. A different one takes over after every hit."],
 ["The Impostor Artist", "Draw your secret word with shapes or doodles. Tap the odd drawing.", 3],
 null,
 ['Pass the Panic','If you get the package, tap four times to pass it to the nearest player. Dodge five pops for a survival bonus.'],
 ['Pocket Portals','Flip your portal clockwise or counterclockwise to route the parcel. Score when it arrives at your numbered target.'],
 ["Bumper Blitz", "Jump over pink or duck under blue boss rollers.",2],
 ['Mole Mayhem','Tap each mole. Chase the final gold mole as it jumps!'],
 ['Beat Blitz','Tap each drum when its note hits the gold ring. The final star scores double!'],
 ['Glass Dash','Three bridges! Score +2 for each first try before a mint hint.']
];
for(const [id,arena] of Object.entries(C.festival?.games||{})){
 // Keep the old simulation available only to rooms already playing it.
 if(+id===37){catalog[id]=null;continue}
 catalog[id]=[arena.title,arena.short,arena.kind==='solo'?1:2]
}
catalog[45]=['Cone Hop','Jump on gold. Clear pink to send a roller and earn +1!'];
C.games=catalog.map(a=>a?.[0]??'Party round');C.catalog=catalog;
const pick=a=>a[Math.floor(Math.random()*a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ids=s=>s.people.map((p,i)=>p.bot||p.left?-1:i).filter(i=>i>=0);
// The original boards at 9, 24 and 25 are also reserved for older rooms.
const playable=catalog.map((_,i)=>i).filter(i=>catalog[i]&&![9,24,25].includes(i));
const menu=[27,28,29,...playable.filter(i=>i<27||i>29)];
C.menu=menu;
const pool=n=>playable.filter(i=>n>=(catalog[i][2]||1));
const available=s=>{
 const games=pool(ids(s).length);
 if(s.practice)for(const key of Object.keys(C.festival?.games||{}))if(menu.includes(+key)&&!games.includes(+key))games.push(+key);
 return games
};
const plaza=s=>['lobby','ballot','roulette'].includes(s.phase);
// A castle is a voting target only during a host-started ballot.
const ballot=s=>s.phase!=='ballot'?[]:s.offers.map((g,j)=>s.world?.b.filter((p,i)=>p.gate===j&&!s.people[i].left&&!s.people[i].bot).length||0);
function voteAt(s,i,j){
 if(s.phase!=='ballot'||!Number.isInteger(j)||s.offers[j]==null||!s.world.b[i]||s.people[i].left||s.people[i].bot)return false;
 const p=s.world.b[i];
 p.gate=j;
 // A button vote is valid in midair. It can't interrupt the fall.
 if(!p.fall&&!p.launched)Object.assign(p,C.gate(j),{vx:0,vz:0,mx:0,mz:0});
 return true
}
const countdownMs=5000;
function phase(s,name,now,sec=0){
 // Leave room for both parts of the example. Even a full-length practice
 // drawing gets to the vote or the boost race before rehearsal expires.
 if(s.warmup){
  const sample={write:20,draw:20,bet:8,vote:12,reveal:5};
  sec=Math.min(sec,sample[name]??sec)
 }
 s.practicing=[];delete s.practiceClock;delete s.practiceCap;
 s.phase=name;s.since=now;s.until=sec?now+sec*1000:0;s.input={};s.turn=(s.turn||0)+1
}
// The 12s private rehearsal gets a decision window. Polls keep a seat
// connected but only an explicit retry can renew a hold. Even rotating
// retries cannot pause the same multiplayer intro for more than a minute.
const rehearsalMs=12000;
function holdPractice(s,i,now){
 if(s.warmup)return false;
 if(s.phase!=='intro'||!ids(s).includes(i)||i in s.input)return false;
 const held=s.practicing??=[];
 if(!held.length&&s.until-now<=countdownMs)return false;
 if(!s.practice){
  s.practiceCap??=now+60000;
  if(now+rehearsalMs>s.practiceCap)return false;
  (s.practiceClock??={})[i]={release:now+rehearsalMs,end:Math.min(s.practiceCap,now+30000)}
 }
 if(!held.includes(i))held.push(i);
 return true
}
function canResume(s,i,now){
 return s.phase==='intro'&&s.practicing?.includes(i)&&!s.practice&&
  now>=(s.practiceClock?.[i]?.release??s.since+rehearsalMs)
}
function resume(s,i,now){
 if(!canResume(s,i,now))return false;
 s.practicing=s.practicing.filter(k=>k!==i);
 if(!s.practicing.length)s.until=now+countdownMs+3500;
 return true
}
// Keep seat numbers fixed through practice and live play. On Remote phones
// allow a short app switch or a longer network interruption. The picker and
// the roster must agree, including friends returning from the waiting list.
function readyForRound(s,p,now,betweenGames=false){
 if(!p||p.left||p.bot)return false;
 const remote=s.partyMode==='remote';
 if(remote&&p.hiddenAt!=null&&now-p.hiddenAt>=20000)return false;
 return !Number.isFinite(p.seen)||now-p.seen<=(remote&&!betweenGames?45000:60000)
}
function lineUp(s,now){
 if(s.practice)return;
 const roster=[...s.people,...(s.resting||[])].filter(p=>!p.left&&!p.bot);
 // Retain the one-minute reconnect window between scheduled games.
 const fresh=p=>readyForRound(s,p,now,s.phase==='break');
 if(!roster.some(fresh))return;
 const waiting=roster.filter(p=>!fresh(p));
 if(!waiting.length&&!s.resting?.length)return;
 s.people=roster.filter(fresh);s.resting=waiting;
 for(const p of waiting){p.earned=0;if(s.series?.everyone)p.lowRound=0}
}
function lobby(s,now,again=false){
 delete s.warmup;delete s.warmed;delete s.upNext;
 if(!again&&s.resting?.length){
  s.people.push(...s.resting);s.resting=[]
 }
 s.people=s.people.filter(p=>!p.left&&!p.bot);
 if(!again){
  delete s.reel;s.series=null;s.leg=s.legs=0;s.bridgeTaps=null;
  s.people.forEach(p=>{p.total=p.earned=0})
 }
 s.start=null;s.choices=[];s.prompt='';s.cards=[];s.outcome=null;s.tally=[];s.game=-1;s.extra=null;C.teams.prepare(s,-1);
 if(s.practice)addBots(s);
 C.world(s,-1,now);s.world.gateCount=0;s.offers=[];s.draw=null;phase(s,'lobby',now)
}
// Alternate physical contests with short choices and group drawing.
// Build the schedule once for the entire room. Re-check head count at launch.
function rotateGame(s,choices){
 const recent=s.recentGames||[];
 const age=g=>recent.lastIndexOf(g);
 const oldest=Math.min(...choices.map(age));
 return pick(choices.filter(g=>age(g)===oldest))
}
function partyMix(s,n){
 if(n<2)return null;
 const choose=options=>rotateGame(s,options);
 const arena=choose([30,31,38]),team=choose([32,33,34,39]),boss=choose([35,36]);
 const action=choose([27,29,13,7,0,3,6,8,10,42,45]);
 if(n===2)return [arena,choose([46,47]),team,28,boss,choose([41,50]),action,1];
 return [arena,choose([47,43,46]),team,choose([41,50]),boss,choose([18,22]),action,choose([1,49])]
}
// Space out the cue-based rounds with target games. Rotate each slot on
// replay so a three-game party can sample all eight tap games.
function tapParty(s,full){
 if(full)return [27,15,14,28,21,45,11,29];
 if(!s.recentGames?.length)return [28,27,29];
 return [rotateGame(s,[28,45,15]),rotateGame(s,[27,21,11]),rotateGame(s,[29,14])]
}
// Prefer the least recently played games within each slot. A shuffled
// card can be previewed on the host phone, but the room validates it.
const finishes=[1,7,30,40,42,43,45,46,47,54,55,56];
const spotlight=[54,58,53,60,55,59,61,52,56,57];
const actions=[7,30,27,0,3,6,8,10,13,42,45];
function remix(s,n){
 const eligible=pool(n),list=[];
 // The action slot has its own rotation. A game appearing as a finale
 // or a warm opener does not consume its place in this eleven-game cycle.
 const order=s.recentActions||[];
 const first=Math.min(...actions.map(g=>order.lastIndexOf(g)));
 const action=rotateGame(s,actions.filter(g=>order.lastIndexOf(g)===first));
 for(const bag of [[38,40,7,27,0,10,1,52,54],n>=3?[18,22]:[41,50],[39,32,34,33,11,14,5,15,61],[47,48,41,28,43,29,46,60],null,[13,51,44,50,49,31,53,56,58],[35,36,8,4,26,21,55,57,59],finishes]){
  if(!bag){list.push(action);continue}
  const choices=bag.filter(g=>g!==action&&eligible.includes(g)&&!list.includes(g));
  list.push(rotateGame(s,choices))
 }
 // The social round moves around while the opener and closer stay physical.
 const slot=pick([1,3,5]);
 [list[1],list[slot]]=[list[slot],list[1]];
 return list
}
function teamMix(s){
 const bosses=[],teams=[];
 for(let i=0;i<5;i++){
  if(i<3)bosses.push(rotateGame(s,C.teams.bosses.filter(g=>menu.includes(g)&&!bosses.includes(g))));
  teams.push(rotateGame(s,[5,11,14,15,28,32,33,34,39,61].filter(g=>!teams.includes(g))))
 }
 return [teams[0],bosses[0],teams[1],bosses[1],teams[2],bosses[2],teams[3],teams[4]]
}
function everyoneMix(s,n){
 if(n>=2&&s.hasHostedEveryone)return remix(s,n);
 if(n===1)return [38,7,32,1,30,39,0,34];
 const choose=options=>rotateGame(s,options);
 const action=choose(actions);
 if(n===2)return [38,47,choose([32,34,39]),choose([41,50]),action,11,26,1];
 return [38,choose([41,50]),choose([32,34,39]),choose([47,43,48]),action,
  choose([18,22]),choose([11,14,15]),1]
}
// Group by what friends actually do on their phones. These are pacing
// hints only. Eligibility, host selections and the no-repeat pool still win.
const families=[
 [3,10,45,47,54],                 // Collect and jump over hazards
 [18,22],                   // Draw together
 [28,29,41,48,60], [11,14,27,21],// Follow cues, claim a target
 [7,30,31,40,42,52], [1,6,0,55],       // Claim a spot, knock rivals away
 [4,5,32], [34,39,33],  // Shuttle / collect, team sports
 [8,36], [26,35,46], [13,38,51,56], [15,43], [44,49,58], [50,61], [53], [57], [59]
];
const family=g=>families.findIndex(group=>group.includes(g));
// Change who plays with whom as well as which buttons they use.
// These are soft preferences. A short pool can still offer every game.
function format(g){
 if(g===8||C.teams.bosses.includes(g))return 'boss';
 if(C.teams.formats[g])return 'team';
 if([41,50].includes(g))return 'partners';
 if([18,22].includes(g))return 'social';
 return 'solo'
}
const openers=[0,3,7,10,14,15,27,30,32,34,38,39,42,45,47,52,54,55];
function offerGames(unused,used,series){
 const bag=shuffle(unused),choices=[],last=family(used.at(-1)),recent=family(used.at(-2));
 const long=series?.rounds>=4,opener=long&&series.round===1,finale=long&&series.round===series.rounds;
 const lastFormat=used.length?format(used.at(-1)):null;
 const played=used.slice(-2).map(format);
 // Keep doors distinct and let the room decide. Random mode draws the
 // best fit from the shuffled bag; shuffle its visible door separately.
 while(bag.length&&choices.length<3){
  const rank=g=>{
   const f=family(g),kind=format(g);
   let cost=(f===last?10000:0)+(choices.some(k=>family(k)===f)?1000:0)+(f===recent?24:0);
   if(!long)return cost;
   if(choices.some(k=>format(k)===kind))cost+=280;
   if(kind===lastFormat)cost+=110;
   if(!choices.length&&(opener&&!openers.includes(g)||finale&&!finishes.includes(g)))cost+=210;
   if(played.includes(kind))cost+=kind==='solo'?2:9;
   return cost
  };
  const best=bag.reduce((a,b)=>rank(b)<rank(a)?b:a);
  choices.push(...bag.splice(bag.indexOf(best),1))
 }
 return choices
}
function next(s,now){
 if(!ids(s).length){lobby(s,now);return}
 const series=s.series;
 if(series.quick){
  lobby(s,now,true);
  const list=series.playlist||[27,28,29],index=series.round-1;
  if(series.finale&&index===list.length-1&&ids(s).length>1){
   const eligible=available(s).filter(g=>finishes.includes(g)&&!series.used.includes(g));
   const first=eligible.includes(list[index])?list[index]:rotateGame(s,eligible);
   const candidates=eligible.filter(g=>g!==first);
   if(candidates.length>=2){
    const second=rotateGame(s,candidates),third=rotateGame(s,candidates.filter(g=>g!==second));
    s.offers=shuffle([first,second,third]);s.world.gateCount=3;
    phase(s,'ballot',now,10);return
   }
  }
  if(!available(s).includes(list[index])){
   const valid=available(s),fresh=valid.filter(g=>!series.used.includes(g));
   const reserve=fresh.filter(g=>!list.includes(g));
   list[index]=pick(offerGames(reserve.length?reserve:fresh.length?fresh:valid,series.used))
  }
  intro(s,list[index],now);return
 }
 let unused=available(s).filter(g=>!series.used.includes(g));
 if(!unused.length){series.used=[];unused=available(s)}
 // The first draw still uses the castles. Later draws play over the podium.
 // Re-check eligibility after lineUp, in case a phone left during results.
 const queued=s.upNext;
 const prev=s.world;
 lobby(s,now,true);
 if(!series.vote&&queued!=null){
  const chosen=unused.includes(queued)?queued:offerGames(unused,series.used,series)[0];
  intro(s,chosen,now);return
 }
 // Choose from the players actually present when the host starts.
 const draw=offerGames(unused,series.used,series);
 s.offers=shuffle(draw);
 if(series.round===1&&prev?.g===-1&&prev.b.length===s.people.length){
  s.world=prev;s.world.at=now;
  for(const p of prev.b){
   p.gate=-1;
   // The setup dialog may have interrupted a held stick.
   p.mx=p.mz=0
  }
 }
 s.world.gateCount=series.vote?s.offers.length:0;
 // Random castles are scenery, never voting triggers. Pick once in the
 // room so late TV frames and every phone agree on the door and arrival.
 if(!series.vote){
  const other=s.offers.filter(g=>family(g)!==family(series.used.at(-1)));
  const game=series.rounds>=4?draw[0]:pick(other.length?other:s.offers);
  s.draw={door:s.offers.indexOf(game),at:now+3600}
 }
 phase(s,series.vote?'ballot':'roulette',now,series.vote?16:6);
}
function startSeries(s,d,now){
 const spotlightTen=d.mode==='spotlightTen',freshFive=d.mode==='freshFive',newSix=d.mode==='newSix';
 const everyone=d.mode==='everyone';
 if(everyone&&ids(s).length<2&&!s.practice)return false;
 const mix=d.mode==='mix',rivals=d.mode==='rivals',tour=d.mode==='tour',bosses=d.mode==='bosses';
 if((mix||rivals||(tour||spotlightTen)&&!s.practice||bosses)&&ids(s).length<2)return false;
 // Keep the first tour accessible. Alternate the two kinds of group contest.
 const playlist=spotlightTen?spotlight.slice():newSix?[46,47,48,49,50,51]:freshFive?[40,41,43,44,42]:everyone?everyoneMix(s,ids(s).length):tour?[30,32,35,34,31,36,33,40]:bosses?[35,21,36,26,4]:
  rivals?teamMix(s):mix?partyMix(s,ids(s).length):
  d.mode==='instant'||d.mode==='quick'?tapParty(s,d.mode==='instant'):null;
 if(everyone&&Array.isArray(d.lineup)){
  const allowed=pool(ids(s).length);
  if(ids(s).length<2||d.lineup.length!==8||new Set(d.lineup).size!==8||!d.lineup.every(g=>allowed.includes(g))||!finishes.includes(d.lineup[7]))return false;
  playlist.splice(0,8,...d.lineup)
 }
 const n=playlist?playlist.length:Number(d.rounds);
 if(!Number.isInteger(n)||n<1||n>menu.length||!ids(s).length)return false;
 delete s.reel;
 s.series={playlist,spotlightTen,freshFive,newSix,mix,rivals,tour,bosses,everyone,quick:!!playlist,soloRace:!!playlist&&!spotlightTen&&!tour&&!everyone&&!freshFive&&!newSix&&ids(s).length===1,rounds:n,round:1,used:[],vote:d.mode==='vote'};
 if(everyone){
  s.series.finale=!!(ids(s).length>=2&&(d.finale===true||s.hasHostedEveryone&&d.finale!==false));
  if(ids(s).length>=2&&actions.includes(playlist[4]))s.recentActions=[...(s.recentActions||[]).filter(g=>g!==playlist[4]),playlist[4]];
  s.hasHostedEveryone=true
 }
 // A new series starts from zero, including any phones still reconnecting.
 for(const p of [...s.people,...(s.resting||[])]){p.total=p.earned=0;delete p.lowRound}
 if(everyone)for(const p of s.resting||[])p.lowRound=0;
 next(s,now);return true;
}
function pickPortal(s,now){
 if(!ids(s).length){lobby(s,now);return}
 const a=ballot(s),different=s.offers.filter(g=>family(g)!==family(s.series.used.at(-1)));
 const k=s.phase==='roulette'?(s.offers[s.draw?.door]??pick(different.length?different:s.offers)):pick(s.offers.filter((g,j)=>a[j]===Math.max(...a)));
 const eligible=available(s),fresh=eligible.filter(g=>!s.series.used.includes(g));
 const fallback=()=>pick(offerGames(fresh.length?fresh:eligible,s.series.used));
 const chosen=eligible.includes(k)?k:fallback();
 if(s.series.finale&&s.series.playlist)s.series.playlist[s.series.round-1]=chosen;
 intro(s,chosen,now)
}
function addBots(s,count=4){
 while(s.people.length<count){
  let char=C.names.findIndex((_,i)=>!s.people.some(p=>p.char===i));s.people.push({char,bot:true,name:C.names[char]})
 }
}
function intro(s,g,now){
 if(!available(s).includes(g))return false;
 delete s.warmup;delete s.warmed;
 if(!s.series)delete s.reel;
 delete s.moment;
 s.people=s.people.filter(p=>!p.left&&!p.bot);s.game=g;
 // Keep participation for a whole game, including earlier legs. It belongs
 // to the room, not the phone. Never count Ready, rejoining or plaza input.
 // Bubble Bump tracks valid launches in its replay, excluding canceled swipes.
 s.played=g===1?null:{};
 s.leg=0;s.bridgeTaps=null;
 s.lastGuest=null;
 s.spotlights=null;
 s.roundPicks=null;
 s.legs=1;
 if(s.series)s.series.used.push(g);
 s.recentGames=[...(s.recentGames||[]).filter(id=>id!==g),g].slice(-menu.length);
 s.choices=[];s.cards=[];s.outcome=null;s.extra=null;s.start=null;s.world=null;s.tally=[];s.last=null;
 if(s.practice&&C.festival?.games[g]||g===45&&s.people.length===1)addBots(s);
 // Solo uses the same duel as a full room. This seat lasts only until
 // the next lobby or intro and never counts toward the player minimum.
 if(g===14&&s.people.length===1){
  const char=s.people[0].char===13?7:13;
  s.people.push({char,bot:true,name:C.names[char]})
 }
 C.teams.prepare(s,g);
 if(C.live.includes(g)){
  // Keep small groups on the same footing. A lone pair gets a CPU pair
  // to race, while odd groups use a helper on the last set of shoes.
  // Falling targets and the vacuum already scale to two or three guests.
  const needsRivals=g<38&&![9,10].includes(g);
  if(!s.sides&&(s.people.length===1||needsRivals||g===39||g===41&&s.people.length===2))addBots(s);
  if(g===50&&s.people.length<=3)addBots(s,s.people.length+2);
  C.world(s,g,now);
  if(s.world.sides)s.sides=s.world.sides
 }
 phase(s,'intro',now,18);return true
}
// Pair up launch crews. An odd group gets a final trio and nobody sits out.
function teams(s){
 const active=ids(s);
 if(s.leg===1||!s.buildOrder)s.buildOrder=shuffle(active);
 const order=s.buildOrder.filter(i=>active.includes(i));
 // Change partners and move all three seats of an odd crew where possible.
 if(s.leg===2&&order.length>3)order.push(...order.splice(0,order.length%2?3:1));
 return s.people.map((_,i)=>{
  const k=order.indexOf(i);
  return {id:k<0?0:Math.min(Math.floor(k/2),Math.max(0,Math.floor(order.length/2)-1))}
 })
}
const parts=['🪑 Seat','🔥 Jet','🛞 Wheel','🪠 Plunger'];
const split=['Share','Steal'];
// With only two players a thief would otherwise never lose. Trap beats
// Steal, Steal beats Share, and Share scores safely against a trap.
const headsUp=[...split,'Trap'];
// Shuffle once. Rotate each row by a different amount on subsequent deals
// so tables change, including in a six-player room with only two tables.
function dealTables(s){
 const seats=ids(s);
 if(s.leg===1||!s.dealOrder)s.dealOrder=shuffle(seats);
 const order=s.dealOrder.filter(i=>seats.includes(i));
 if(order.length<6)return;
 const n=Math.ceil(order.length/4);
 const tables=Array.from({length:n},()=>[]);
 order.forEach((seat,i)=>{
  const row=Math.floor(i/n);
  const offset=s.leg===1?0:s.leg===2?row:n===2?Math.floor(row/2):2*row;
  tables[(i+offset)%n].push(seat)
 });
 return tables
}
const dilemmas=[
 ['Best pet?','Tiny dragon','Giant duck'],['Better superpower?','Fly','Turn invisible'],
 ['Dream vacation?','Beach','Mountains'],['Better midnight snack?','Pizza','Ice cream'],
 ['What belongs on pizza?','Pineapple','Absolutely no pineapple'],['Which would you ride?','Flying toast','Turbo snail'],
 ['Better roommate?','A talking cat','A cooking robot'],['Give up forever?','Coffee','Chocolate'],
 ['Which would you rather have?','Spaghetti hair','Pancake feet'],['Pick a sidekick','Disco frog','Ninja hamster']
];
const pairs=[['Wedding','Funeral'],['Shark','Dolphin'],['Cactus','Christmas tree'],['Burger','Birthday cake'],['Cowboy','Pirate'],['Alien','Robot'],['Bat','Butterfly'],['French fries','Bouquet']];
const tasks=['Start a romance','Act like a lawyer','Make it worse','Answer the wrong group','Sell an absurd cure','Blame a bird','Make it sound haunted','Ask for a refund'];
// History stays in the room, including across a rematch. Never send future prompts.
function fresh(s,key,deck,count=1){
 s.history??={};
 const seen=s.history[key]||[],all=deck.map((_,i)=>i);
 const unused=shuffle(all.filter(i=>!seen.includes(i)));
 const take=[...unused,...shuffle(all.filter(i=>seen.includes(i)))].slice(0,count);
 s.history[key]=[...seen,...take].slice(-Math.max(1,deck.length-count));
 return take.map(i=>deck[i])
}
// Counts live on the player, so a seat change does not inherit a friend's
// history. Ties are shuffled. A rematch starts with the least featured guest.
function roleOrder(s,key){
 const previous=s.lastRole?.[key];
 const priority=i=>2*(s.people[i][key]||0)+Number(s.people[i].char===previous);
 return shuffle(ids(s)).sort((a,b)=>priority(a)-priority(b))
}
function feature(s,i,key){
 if(s.warmup)return;
 const p=s.people[i];
 if(p){
  p[key]=(p[key]||0)+1;
  (s.lastRole??={})[key]=p.char
 }
}
// One shared rehearsal runs on the room clock with normal inputs, teams,
// privacy and display links. Keep the untouched match board server-side.
// Never roll back connection leases, departures, host changes or TV pairing.
// Include both burns and their reveals. An 18-second cutoff ends
// the faster launch just before the engine reaches gold.
const warmupSeconds=g=>[18,22].includes(g)?40:g===12||g===50?30:18;
function groupPractice(s,now){
 if(s.phase!=='intro'||!menu.includes(s.game)||s.practice||s.warmup||!ids(s).length||
    !s.practicing?.length&&s.until-now<=countdownMs)return false;
 const g=s.game;
 const saved={world:s.world,roundPicks:s.roundPicks,sides:s.sides?.slice()||null,
  lead:s.lead,legs:s.legs,prompt:s.prompt||''};
 delete s.warmed;
 phase(s,'intro',now,4);
 s.warmup={id:now+'-'+s.turn,ends:s.until+1000*warmupSeconds(g),saved,turn:s.turn};
 if(saved.world){
  // These two boards determine the claw or pairings at creation. Others
  // use a separate seed so the scored challenge stays a surprise.
  if(g===8||g===41||g===50)s.world=JSON.parse(JSON.stringify(saved.world));
  else C.world(s,g,now);
  s.world.b.forEach((p,i)=>{if(s.people[i].left)p.left=true})
 }
 if(g===23)s.roundPicks=fresh(s,'dilemma',[...dilemmas,...bank.dilemmas],1);
 if(g===20)s.roundPicks=fresh(s,'deal',bank.deals,3);
 return true
}
function finishPractice(s,now,play=false){
 if(!s.warmup)return false;
 const {saved,turn}=s.warmup;
 delete s.warmup;
 // Bubble Bump numbers launches from one and creates temporary opponents.
 if(s.game===1)s.people=s.people.filter(p=>!p.bot);
 s.turn=Math.max(turn,s.turn);
 Object.assign(s,saved,{leg:0,last:null,lastGuest:null,cards:[],choices:[],tally:[],
  extra:null,outcome:null,teamResult:null,start:null,played:s.game===1?null:{},bridgeTaps:null});
 for(const k of ['crewChangedAt','parcelClock','buildOrder','dealOrder'])delete s[k];
 if(s.world)s.world.b.forEach((p,i)=>{if(s.people[i].left)p.left=true});
 s.warmed=true;
 // The host can launch immediately. Otherwise give everyone a short
 // briefing and allow the host to repeat before the full countdown.
 phase(s,'intro',now,play?countdownMs/1000:13);
 return true
}
function startGame(s,now){
 delete s.warmed;
 if(s.duelMode){
  s.extra={};s.start=s.people.map(()=>({score:0}));
  return C[s.duelMode].start(s,now)
 }
 if(C.taps.games.includes(s.game))return C.taps.start(s,now);
 const g=s.game,n=s.people.length;
 if(C.live.includes(g)){
  s.world.at=s.world.born=now;
  const duration=C.festival?.games[g]?.seconds??(g===13?C.kartRace.limit/1000:g===8?5*Object.values(C.clawTiming).reduce((sum,ms)=>sum+ms,0)/1000:30);
  phase(s,'action',now,duration);return
 }
 if(g===1){C.setup(s,g,now);s.since=now;return}
 s.leg=(s.leg||0)+1;
 if(s.leg===1)s.start=s.people.map(()=>({score:0}));
 const quickDeal=g===20&&s.leg>1&&s.extra?.quickTable;
 s.cards=s.people.map(()=>({}));s.extra={};s.choices=[];s.tally=[];s.outcome=null;
 // Pre-update rooms can still finish a round already at the briefing.
 const x=s.extra;s.prompt=catalog[g]?.[1]||'';
 if(bank.starters[g]){
  const starters=shuffle(bank.starters[g]);
  const quick=bank.quick[g]?fresh(s,'quick'+g,bank.quick[g],n):[];
  s.cards.forEach((c,i)=>{c.starter=starters[i];c.quick=quick[i]})
 }
 if(g===2){
  s.prompt=fresh(s,'excuse',bank.excuses)[0];phase(s,'write',now,36)
 }else if(g===12){
  s.prompt=fresh(s,'build',bank.builds)[0];
  C.jets.start(s,teams(s),now)
 }else if(g===23){
  const [prompt,...options]=s.roundPicks[s.leg-1];s.prompt=prompt;
  const order=s.spotlights||ids(s),active=order.filter(i=>!s.people[i].left);
  const lead=order.slice(s.leg-1).concat(order).find(i=>active.includes(i)&&i!==s.lastGuest)??active[0];
  x.spotlight=s.lastGuest=lead;feature(s,lead,'mindTurns');
  s.cards.forEach((q,i)=>{
   q.options=options;
   q.tip=i===lead?'Pick secretly. Can your friends guess it?':'Guess what '+(s.people[lead]?.name||'your friend')+' will pick!'
  });
  phase(s,'team',now,10)
 }else if(g===16){
  s.prompt=fresh(s,'pitch',bank.pitches)[0];phase(s,'write',now,38)
 }else if(g===17){
  const who=x.subject=roleOrder(s,'editorTurns')[0];feature(s,who,'editorTurns');
  // A compulsory double vote could never be beaten by a three-seat editor.
  x.editorWeight=ids(s).length<5?1:2;
  s.prompt=fresh(s,'news',bank.headlines)[0].replace('{name}',()=>s.people[who].name);
  phase(s,'write',now,35)
 }else if(g===18){
  const racers=Math.max(2,Math.ceil(n/4));x.racers=racers;
  s.prompt='Build a racer together!';
  s.cards.forEach((q,i)=>{q.piece=Math.floor(i/racers);q.tip='Creature '+(i%racers+1)+' · Draw '+['a head','a belly','legs','a ridiculous hat'][Math.floor(i/racers)]});
  phase(s,'draw',now,s.series?.rounds>1?22:33)
 }else if(g===19){
  s.prompt=fresh(s,'chat',bank.chats)[0];
  const goals=fresh(s,'chatRole',[...tasks,...bank.motives].map((goal,j)=>({goal,line:bank.chatLines[j]})),n);
  s.cards.forEach((q,i)=>{q.tip='Secret goal · '+goals[i].goal;q.quick=goals[i].line});phase(s,'write',now,36)
 }else if(g===20){
  s.prompt=s.roundPicks?.[s.leg-1]||'Share or steal?';
  if(quickDeal)s.prompt='Quick deal! · '+s.prompt;
  x.tables=dealTables(s);
  const duo=ids(s).length===2;
  s.cards.forEach(q=>{
   if(duo){
    q.options=headsUp;
    q.tip='Share always earns 3. Steal beats Share. Trap catches a thief!';
    return
   }
   q.options=split;
   q.tip='Share for 3 points. Steal for 6 if you’re the only thief'+(x.tables?' at your table':'')+'. Two or more thieves get 0.'
  });
  phase(s,'team',now,quickDeal?9:16-s.leg)
 }else if(g===22){
  const pair=shuffle(fresh(s,'pair',[...pairs,...bank.pairs])[0]);
  const who=x.spy=roleOrder(s,'artistTurns')[0];feature(s,who,'artistTurns');x.pair=pair;
  s.prompt='One drawing will be different.';
  s.cards.forEach((q,i)=>q.tip='Draw this in secret · '+pair[Number(i===who)]);phase(s,'draw',now,s.series?.rounds>1?24:35)
 }
}
function accept(s,i,v,now=Date.now()){
 const accepted=submitMove(s,i,v,now);
 // A quick table speeds up only the following deal. Never cut off
 // a slow table or disclose any of its moves before the reveal.
 if(accepted&&s.game===20&&s.phase==='team'&&now>=s.since&&now<=s.since+5000){
  const seats=s.extra.tables?.find(t=>t.includes(i))??ids(s);
  const table=seats.filter(j=>!s.people[j].left);
  if(table.length>1&&table.every(j=>j in s.input))s.extra.quickTable=true
 }
 if(accepted&&s.played&&s.phase!=='intro'&&s.phase!=='reveal')s.played[i]=true;
 return accepted
}
function submitMove(s,i,v,now){
 if(i<0||!s.people[i]||s.people[i].left||s.people[i].bot)return false;
 if(s.phase==='duel'&&s.duelMode==='turf')return C.turf.accept(s,i,v,now);
 if(i in s.input)return false;
 if(s.phase==='duel')return C[s.duelMode].accept(s,i,v,now);
 if(s.phase==='intro'){if(s.warmup||v!==true)return false;s.input[i]=true;return true}
 if(s.phase==='reveal'&&s.extra?.heats?.length>1&&v==='nextGroup'){
  s.input[i]=true;return true
 }
 // One private approval per answer. Store the latest selection as taps
 // happen so a timeout or reconnect cannot erase an already saved laugh.
 if(s.phase==='vote'&&s.extra?.likes&&!(s.game===17&&s.extra.subject===i)&&typeof v==='object'&&v){
  const quiz=s.extra.quiz?.[i],role=v.role;
  if(role!=null&&(!quiz||!Number.isInteger(role)||!quiz.options[role]))return false;
  const final=Array.isArray(v)||quiz&&v.final===true&&role!=null;
  const likes=Array.isArray(v)?v:v.likes;
  if(!Array.isArray(likes)||likes.length>s.choices.length||new Set(likes).size!==likes.length||
    !likes.every(k=>Number.isInteger(k)&&s.choices[k]&&s.choices[k].i!==i))return false;
  if(final)s.input[i]=likes.slice();
  else{
   if(!Number.isSafeInteger(v.seq)||v.seq<1||v.seq<=(s.extra.likes[i]?.seq||0))return false;
   s.extra.likes[i]={seq:v.seq,likes:likes.slice()}
  }
  if(quiz)quiz.pick=role??null;
  return true
 }
 // Phones already in the room may still submit their single favorite.
 if(s.phase==='aim'||s.phase==='write'||s.phase==='vote'&&s.game===2)return C.input(s,i,v);
 const card=s.cards[i]||{},g=s.game;
 if(s.phase==='draw'){
  if(!Array.isArray(v)||!v.length||v.length>260||!v.every(a=>Number.isInteger(a)&&a>=0&&a<20000))return false
 }else if(s.phase==='team'&&s.extra?.jet){
  return C.jets.accept(s,i,v,now)
 }else if(s.phase==='team'&&card.size){
  if(!card.options||!Array.isArray(v)||!v.length||v.length>card.size||!v.every(k=>Number.isInteger(k)&&card.options[k]))return false;
  if(g===12&&card.plan){
   // Save prefixes to the worker so a player still scores after a timeout or reconnect.
   const saved=s.extra.progress[i]||[];
   if(v.length<=saved.length||saved.some((part,k)=>v[k]!==part))return false;
   s.extra.progress[i]=v.slice();
   if(v.length<card.size)return true
  }else if(v.length!==card.size)return false;
  if(g===12)(s.extra.times??={})[i]=now
 }else if(s.phase==='vote'){
  if(!Number.isInteger(v)||!s.choices[v]||s.choices[v].i===i)return false
 }else if(s.phase==='guess'||s.phase==='team'||s.phase==='bet'){
  if(!Number.isInteger(v)||!card.options?.[v])return false
 }else return false;
 s.input[i]=v;return true
}
// First place can be shared. Other ties split their occupied ranks.
// A zero in a scored round earns last place even in a twelve-player tie.
function placement(scores,value){
 if(scores.length<2)return Math.max(0,Math.min(10,Math.round(value)));
 const ahead=scores.filter(a=>a>value).length;
 if(!ahead)return 10;
 if(value===0)return 1;
 const tied=scores.filter(a=>a===value).length;
 return Math.max(1,Math.round(10-9*(ahead+(tied-1)/2)/(scores.length-1)))
}
// A tiny public souvenir, made from a finished play. Never keep a room
// object or a player record in the reel. Seat indices can change on rejoin.
function souvenir(s){
 const w=s.world,g=s.game,active=ids(s);
 if(s.outcome?.abandoned||!s.start||!active.length)return;
 const badge=(i,detail)=>{
  const p=s.people[i];if(!p||p.left||p.bot)return;
  return {name:p.name,char:p.char,game:g,detail}
 };
 const best=(metric,detail,low=false)=>{
  const list=active.map(i=>[i,metric(i)]).filter(([,v])=>Number.isFinite(v)&&v>0)
   .sort((a,b)=>(low?1:-1)*(a[1]-b[1]));
  if(list.length&&list[0][1]!==list[1]?.[1])return badge(list[0][0],detail(list[0][1]))
 };
 if(g===7&&w?.highlight){
  const h=w.highlight,m=badge(h.center,'Stole the center · Photo '+h.shot);
  if(m)m.photo=h.winners.map(i=>{
   const [x,z,pose]=h.places[i];
   return [s.people[i].char,Math.round(50+21*(x-h.x)),Math.round(50+21*(z-h.z)),pose,i===h.center]
  });
  return m
 }
 if(g===43&&w)return best(i=>w.b[i]?.closestBank,v=>'Banked '+Math.round(v)+' ms before the pop',true);
 if(g===45)return best(i=>s.start[i]?.clean,v=>v+' perfect jump'+(v===1?'':'s'));
 if(g===46&&w)return best(i=>w.b[i]?.wins,v=>v+' bout'+(v===1?'':'s')+' won');
 if(g===49&&w)return best(i=>w.b[i]?.builtPoints,v=>'Earned '+v+' from building');
 if([13,48,51,53,56].includes(g)&&w)return best(i=>w.b[i]?.finishMs,v=>'Crossed in '+(v/1000).toFixed(2)+'s',true);
 if(g===18)return best(i=>s.extra?.perfectBoosts?.[i],v=>v+' golden boost'+(v===1?'':'s'));
 if(g===22&&s.extra?.fooled>0)return badge(s.extra.spy,'Fooled '+s.extra.fooled+' rival'+(s.extra.fooled===1?'':'s'));
 if([0,1,3,6,10,27,30,31,38,40,42,52,54,55,57,58,59,60].includes(g)){
  const field=active.filter(i=>Number.isFinite(s.start[i]?.score)).sort((a,b)=>s.start[b].score-s.start[a].score);
  if(field.length>1&&s.start[field[0]].score-s.start[field[1]].score===1&&s.start[field[1]].score>0)
   return badge(field[0],'Won by a single point')
 }
}
function complete(s,now){
 if(s.warmup){finishPractice(s,now);return}
 // Settle the survival bonus before converting game scores to party standings.
 C.awardSurvival(s);C.teams.settle(s);
 s.moment=souvenir(s);
 if(s.moment&&s.series){
  const {photo,...note}=s.moment;
  s.reel=[note,...(s.reel||[]).filter(m=>m.char!==note.char||m.name!==note.name)].slice(0,3)
 }
 s.world=null;
 if(!s.series){phase(s,'done',now);return}
 const scores=ids(s).map(i=>s.start[i].score);
 for(let i of ids(s)){
  let earned=placement(scores,s.start[i].score);
  if((s.game===45||s.game===13&&scores.length===1)&&s.people.some(p=>p.bot)){
   earned=10-3*s.start.filter(a=>a.score>s.start[i].score).length
  }else if(s.game===41||s.game===50){
   // Rank distinct pairs. An odd last player should be worth as much as
   // any other team, and a two-person room races the computer pair.
   const pairs=new Map();
   s.start.forEach((row,j)=>{if(!s.people[j].left)pairs.set(row.pair,Math.max(pairs.get(row.pair)??0,row.score))});
   earned=placement([...pairs.values()],s.start[i].score)
  }else if((s.series.spotlightTen||s.series.tour||s.series.everyone||s.series.freshFive||s.series.newSix)&&(s.practice||(s.series.freshFive||s.series.newSix)&&scores.length===1)&&!s.sides){
   const ahead=s.start.filter(a=>a.score>s.start[i].score).length;
   earned=10-3*ahead
  }
  if(s.series.soloRace&&s.game!==13)earned=s.start[i].score;
  // Eight 20-point landings and one star fill the ten-point solo scale.
  if(s.game===40&&scores.length===1&&!(s.series.tour||s.series.everyone||s.series.freshFive))earned=Math.round(s.start[i].score/17);
  if(scores.every(a=>a===0))earned=0;
  if(s.teamResult){
   const {winner,values,size}=s.teamResult;
   earned=!size.every(Boolean)||(!values.some(Boolean)&&scores.every(v=>!v))?0:winner<0?5:winner===s.sides[i]?10:3
  }
  if(s.game===8&&s.outcome){
   const {claw,catches,misses}=s.outcome;
   earned=catches===misses?(catches?5:0):(claw===i)===(catches>misses)?10:1
  }
  // No placement points for an untouched avatar, including training
  // against bots. An active player can still score after a bad start.
  const participated=s.start[i].started??(!s.played||s.played[i]);
  if(!participated||s.outcome?.abandoned)earned=0;
  // Drop one result exactly once, at the end. The final standings show
  // the net gain so that a player can reconstruct their previous total.
  if(s.series.everyone){
   const p=s.people[i];
   p.lowRound=Math.min(p.lowRound??earned,earned);
   if(s.series.round===s.series.rounds)earned-=p.lowRound
  }
  s.people[i].earned=earned;s.people[i].total=(s.people[i].total||0)+earned
 }
 const final=s.series.round>=s.series.rounds;
 if(!final&&!s.series.quick&&!s.series.vote){
  const used=s.series.used??=[s.game];
  const allowed=available(s),fresh=allowed.filter(g=>!used.includes(g));
  const draw=offerGames(fresh.length?fresh:allowed,s.series.used,{...s.series,round:s.series.round+1});
  s.upNext=s.series.rounds>=4?draw[0]:pick(draw)
 }
 phase(s,final?'done':'break',now,s.upNext!=null?6:8)
}
function reveal(s,now,lines,sec=9){
 s.outcome=lines;phase(s,'reveal',now,sec)
}
// A launch belongs to a whole crew. Never publish any builder's blueprint.
function ignition(s,id){
 const x=s.extra,crew=ids(s).filter(i=>x.teams[i].id===id);
 if(crew.length<2||!crew.every(i=>x.times[i]&&x.recipes[id].every((k,j)=>x.progress[i]?.[j]===k)))return 0;
 return Math.max(...crew.map(i=>x.times[i]))
}
function tallyTeams(s,now){
 let g=s.game,x=s.extra,a=s.input,lines=[],earned=s.people.map(()=>0);
 if(g===20||g===23){
  const opts=s.cards[0].options;
  const counts=opts.map((_,k)=>ids(s).filter(i=>a[i]===k).length);
  const tie=counts[0]===counts[1];
  x.sides={counts,opts,picks:s.people.map((p,i)=>p.left?null:a[i]??null),earned};
  const guest=g===23?x.spotlight:null;
  const choice=guest!=null&&!s.people[guest].left?a[guest]:null;
  const matched=choice!=null?counts[choice]-1:0;
  if(choice!=null)x.sides.answer=choice;
  if(choice!=null&&matched===0&&ids(s).length>1&&ids(s).every(i=>i in a))x.sides.stumped=true;
  const duo=g===20&&opts.length===3;
  const thieves=x.tables?.map(t=>t.filter(i=>!s.people[i].left&&a[i]===1).length);
  lines.push(choice!=null?s.people[guest].name+' picked '+opts[choice]+' · '+matched+' matched!':
   !counts.some(Boolean)?'No picks this round':duo?
    (counts.reduce((a,b)=>a+b,0)===1?'No rival pick':counts[2]&&counts[1]?'Caught the thief!':counts[0]&&counts[1]?'Clean getaway!':counts[0]===1?'Safe share!':'Same move!'):thieves?
   (thieves.some(n=>n===1)?'Got away with it!':thieves.some(Boolean)?'Thieves collided!':'Everyone shared!'):g===20?(counts[1]===1?'One thief got away!':counts[1]?'Thieves collided!':'Everyone played it safe'):
    (guest!=null?'No guest pick · ':'')+(tie?'Tie!':opts[counts[0]>counts[1]?0:1]+' wins!')+' · '+counts.join(' to '));
  for(const i of ids(s)){
   const k=a[i];
   const stolen=thieves?thieves[x.tables.findIndex(t=>t.includes(i))]:counts[1];
   earned[i]=k==null?0:duo?(k===0?3:counts[k-1]?(k===1?6:3):0):
    g===20?(k===0?3:stolen===1?6:0):
    choice!=null?(i===guest?matched*2>=ids(s).length-1:k===choice)?3:0:tie?1:counts[k]===Math.max(...counts)?3:0;
   lines.push(s.people[i].name+' · '+(opts[k]||'Timed out')+' · +'+earned[i])
  }
 }else if(g===12&&x.jet){
  C.jets.tally(s,earned,lines)
 }else if(g===12&&x.progress){
  const builders=ids(s);
  x.builds=builders.map(i=>{
   const {id}=x.teams[i],parts=x.progress[i]||[];
   return {i,id,correct:x.recipes[id].map((part,k)=>part===parts[k])}
  });
  const launches=x.recipes.map((_,id)=>ignition(s,id));
  // A two- or three-person room has one rocket. Keep the shared launch
  // bonus, but let individual build speed break an otherwise automatic tie.
  const oneCrew=launches.length===1;
  const first=oneCrew?Math.min(...builders.map(i=>x.times[i]??Infinity)):Math.min(...launches.filter(Boolean));
  for(const b of x.builds){
   b.team=!!launches[b.id];
   b.fast=b.team&&(oneCrew?x.times[b.i]:launches[b.id])<=first+200;
   if(x.syncWindow&&b.team){
    const firstMate=Math.min(...builders.filter(i=>x.teams[i].id===b.id).map(i=>x.times[i]));
    b.sync=launches[b.id]-firstMate<=x.syncWindow
   }
   earned[b.i]=b.correct.filter(Boolean).length+Number(b.team)+Number(b.fast||!!b.sync);
   lines.push(s.people[b.i].name+' · +'+earned[b.i])
  }
 }else{
  // Finish any round started on the previous reader/builder rules.
  x.builds=ids(s).flatMap(i=>{
   const {id,reader,partner}=x.teams[i];if(reader)return [];
   const correct=x.recipes[id].map((v,j)=>v===a[i]?.[j]);
   return [{i,partner,correct}]
  });
  const perfect=x.builds.filter(b=>b.correct.every(Boolean));
  const first=Math.min(...perfect.map(b=>x.times?.[b.i]??Infinity));
  for(const b of x.builds){
   const count=b.correct.filter(Boolean).length;
   // Share a photo finish across closely timed submissions.
   b.fast=count===4&&Number.isFinite(first)&&x.times[b.i]<=first+250;
   earned[b.i]=count+Number(b.fast);
   if(!s.people[b.partner].left)earned[b.partner]=Math.max(earned[b.i],earned[b.partner]);
   lines.push(s.people[b.i].name+' · '+count+'/4 correct'+(b.fast?' · +1 speed':''))
  }
 }
 s.start.forEach((p,i)=>p.score+=earned[i]);
 reveal(s,now,lines,x.tables?6:s.leg<s.legs?(ids(s).length>7?5:4):6)
}
// Keep each artist's pen color through assembly, race and replay. This
// is cosmetic and deterministic. Pen size and stroke count never add speed.
const laneInk=[0xf23486,0x1688ff,0x04b78a],partInk=[0,0xff9125,0xa58aff,0x30dccc];
C.racerInk=(lane,piece)=>partInk[piece]||laneInk[lane];
function creatures(s){
 const n=s.extra.racers;
 return Array.from({length:n},(_,k)=>{
  let pieces=s.people.map((p,i)=>i%n===k?s.input[i]||[]:null).filter(Boolean);
  const fill=[[12050,2530,5530,6550,5570,2570,2050],[11050,3040,6030,9060,7530,6010,3040],[11030,7530,9010,11070,7570,9090]];
  for(let i=0;i<3;i++)if(!pieces[i]?.length)pieces[i]=fill[i];
  // Every design starts even. Only the players' boosts change the pace.
  return {pieces,speed:1}
 })
}
// Cheers give the illustrated racer a short burst. Average across its backers
// so a smaller fan club can win. Clients never choose the effective timestamp.
function boostGold(ms){
 return ms>=0&&ms<=5400&&ms%1800>=640&&ms%1800<1480
}
// Share the obstacle clock with both renderers. The fourth action uses
// a separate emote so a late boost cannot jump the obstacle by accident.
const sprintFinishMs=8400;
function sprintObstacle(lane,ms){
 const open=6270+lane*360,close=open+660;
 // Keep the hurdle ahead of the whole sled when the light first turns
 // gold, even on the narrow track. Contact still lands exactly on close.
 const distance=Math.max(-1,Math.min(1,(close-ms)/1350));
 return {name:['Log','Crate','Spring'][lane],open,close,lit:ms>=open&&ms<close,
  distance,travel:distance*(2-Math.abs(distance))}
}
const creditsAt=s=>s.since+(s.extra?.jumps?sprintFinishMs:6000);
function placeRacers(s){
 const x=s.extra;
 let win=0;
 x.race.forEach((r,k)=>{
  const fans=x.backers[k],sum=fans.reduce((n,i)=>n+x.cheers[i]+(x.perfectBoosts?.[i]||0)*.5+Number(x.jumps?.[i]===1),0);
  r.power=sum/Math.max(1,fans.length);
  r.speed=r.base*(1+.115*r.power);
  if(r.speed>x.race[win].speed)win=k
 });
 // Equal boosts share the finish. Do not declare a winner by lane order
 // or award a race where nobody ever boosted or cleared a hurdle.
 x.winners=x.cheers.some(Boolean)||x.jumps?.includes(1)?x.race.flatMap((r,k)=>Math.abs(r.speed-x.race[win].speed)<1e-8?[k]:[]):[];
 x.winner=x.winners.length===1?x.winners[0]:-1;
 s.start.forEach((p,i)=>p.score=Number(x.winners.includes(i%x.race.length)&&x.drew[i])*3+
  Number(x.winners.some(k=>x.backers[k].includes(i)))*5)
}
function raceCheers(s){
 const x=s.extra;
 if(s.game!==18||!x?.cheers)return false;
 let changed=false;
 for(const [lane,fans] of x.backers.entries())for(const i of fans){
  const p=s.people[i],t=p?.stamp;
  if(!t||p.left||t<s.since||x.seen[i]>=t)continue;
  const ms=t-s.since;
  if(p.emote===3&&x.jumps&&!x.jumps[i]&&ms>5400&&ms<sprintFinishMs){
   const {open,close}=sprintObstacle(lane,ms);
   // One attempt per supporter. Cover the same short delivery grace as gold.
   x.jumps[i]=ms>=open&&ms<close+95?1:-1;
   x.seen[i]=t;changed=true;continue
  }
  if(p.emote!==2||ms>5400||x.cheers[i]>=3)continue;
  // The server dates cheers. A short grace period covers phone-to-room delay.
  if(x.perfectBoosts&&(boostGold(t-s.since)||boostGold(t-s.since-95)))x.perfectBoosts[i]++;
  x.seen[i]=t;x.cheers[i]++;changed=true
 }
 if(changed)placeRacers(s);
 return changed
}
function startHeat(s,k,now){
 s.extra.heat=k;
 s.extra.likes=s.game===16?null:{};delete s.extra.editorPick;
 s.choices=s.extra.heats[k];s.tally=[];s.outcome=null;
 // Smaller ballots have fewer competing pitches. Pool the same funding
 // per pitch even when 7, 10 or 11 entries cannot be split evenly.
 if(s.game===16)s.extra.investment=s.choices.length<s.extra.heats[0].length?750:1000;
 // One optional challenge on the last ballot. Never expose the author,
 // another phone's puzzle or the solution before the reveal.
 if(s.game===19&&k===s.extra.heats.length-1){
  const motives=[...tasks,...bank.motives],unused=motives.filter(m=>!s.cards.some(c=>c.tip==='Secret goal · '+m));
  s.extra.quiz=s.people.map((p,i)=>{
   const target=pick(s.choices.flatMap((c,j)=>c.i===i?[]:[j]));
   const goal=s.cards[s.choices[target].i].tip.slice('Secret goal · '.length);
   const options=shuffle([goal,pick(unused)]);
   return {target,options,correct:options.indexOf(goal)}
  })
 }
 const chars=s.choices.reduce((sum,c)=>sum+c.answer.length,0);
 // Allow a few more seconds to read a particularly wordy group.
 const base=s.extra.heats.length>1&&chars<=180?6:8;
 phase(s,'vote',now,base+2*s.choices.length+Math.min(7,Math.max(0,Math.ceil((chars-180)/36))))
}
function social(s,now){
 let g=s.game,n=s.people.length;
 const acting=ids(s).filter(i=>!(s.phase==='team'&&s.cards[i].recipe));
 const waiting=acting.filter(i=>!(i in s.input)).length;
 if(now<s.until&&waiting){
  // No silent handset can hold a mostly finished room for another 30 seconds.
  // Always allow at least 20 seconds for a drawing or an answer.
  if(acting.length>=3&&waiting===1&&['write','draw'].includes(s.phase)){
   const end=Math.max(s.since+20000,now+9000);
   if(end<s.until){s.until=end;s.extra.shortened=true;return true}
  }
  return false
 }
 if(s.phase==='team'){tallyTeams(s,now);return true}
 if(s.phase==='guess'){
  const lines=[];
  for(const i of ids(s)){
   const c=s.cards[i],ok=c.correct===s.input[i];s.start[i].score+=ok?5:0;
   lines.push(s.people[i].name+' · '+c.options[c.correct]+(ok?' · +5':''))
  }
  reveal(s,now,lines);return true
 }
 if(s.phase==='bet'){
  const x=s.extra;
  x.backers=x.race.map((r,k)=>{r.base=1;return ids(s).filter(i=>s.input[i]===k)});
  x.perfectBoosts=s.people.map(()=>0);x.cheers=s.people.map(()=>0);x.seen=s.people.map(()=>0);
  x.jumps=s.people.map(()=>0);
  placeRacers(s);
  phase(s,'race',now,10.5);return true
 }
 if(s.phase==='draw'&&g===18){
  if(!ids(s).some(i=>s.input[i]?.length)){
   reveal(s,now,['No drawings this time.'],4);return true
  }
  s.extra.drew=s.people.map((p,i)=>!!s.input[i]?.length);
  s.extra.race=creatures(s);s.cards=s.cards.map(()=>({options:s.extra.race.map((_,i)=>'Creature '+(i+1))}));
  phase(s,'bet',now,s.series?.rounds>1?8:16);return true
 }
 if(['draw','write'].includes(s.phase)){
  let list=Object.entries(s.input).map(([i,answer])=>({i:+i,answer}));
  s.choices=shuffle(list);
  if(!list.length){reveal(s,now,['Nobody submitted.'],4);return true}
  if(list.length===1){s.tally=[0];reveal(s,now,['Only one entry this time.'],5);return true}
  if(s.phase==='write'){
   // Every non-author can approve each entry once regardless of page size.
   // Keep unrevealed entries server-side until their turn.
   const heats=s.choices.length<=5?1:Math.ceil(s.choices.length/4);
   s.extra.heats=Array.from({length:heats},(_,k)=>s.choices.filter((_,j)=>j%heats===k));
   startHeat(s,0,now);return true
  }
  if(g===22){
   // Keep submitted art in play even if the odd artist missed the deadline.
   // Do not reveal a secret word or an absent player in gallery mode.
   s.extra.gallery=!list.some(c=>c.i===s.extra.spy);
   s.prompt=s.extra.gallery?'Gallery vote! Pick your favorite drawing.':shuffle(s.extra.pair).join(' or ')+'?'
  }
  // Keep free play leisurely. In a mixed set budget one second per
  // submitted drawing plus scanning time, even if some seats went away.
  const fastGallery=g===22&&s.series?.rounds>1;
  phase(s,'vote',now,fastGallery?Math.max(10,3+list.length):Math.max(17,n*2));return true
 }
 if(s.phase==='vote'){
  let lines=[];
  const voters=ids(s).filter(i=>g!==22||s.extra.gallery||i!==s.extra.spy);
  const ballots=voters.map(i=>s.input[i]??s.extra?.likes?.[i]?.likes);
  s.tally=s.choices.map((c,j)=>ballots.filter(v=>Array.isArray(v)?v.includes(j):v===j).length*(g===16?(s.extra.investment??1000):1));
  if(g===17&&!s.people[s.extra.subject]?.left){
   const pick=s.input[s.extra.subject];
   if(Number.isInteger(pick)){s.extra.editorPick=pick;s.tally[pick]+=(s.extra.editorWeight??2)-1}
  }
  // Reward joining the audience once, not once per page or per like.
  // Keep the actual vote counts on the cards. A pass is still allowed.
  if(s.extra?.likes){
   const authors=new Set(s.extra.heats.flat().map(c=>c.i));
   ballots.forEach((vote,k)=>{
    const i=voters[k],row=s.start[i];
    if(authors.has(i)&&!row.voted&&(Array.isArray(vote)?vote.length:Number.isInteger(vote))){
     row.voted=true;row.score++
    }
   })
  }
  for(let [j,c] of s.choices.entries())s.start[c.i].score=s.tally[j]+Number(!!s.start[c.i].voted);
  if(g===19&&s.extra.quiz){
   for(const i of voters){
    const q=s.extra.quiz[i];
    if(q.pick===q.correct)s.start[i].score++
   }
  }
  if(g===22&&s.extra.gallery){
   const top=Math.max(...s.tally);
   lines.push(!top?'Gallery · No votes':s.tally.filter(v=>v===top).length>1?'Gallery · Shared favorite!':'Gallery · Crowd favorite!')
  }else if(g===22){
   let spy=s.extra.spy;
   const submitted=s.choices.some(c=>c.i===spy);
   // The same challenge at three or twelve seats. Only real guesses
   // from the other players count toward the impostor's majority.
   const guesses=ids(s).filter(i=>i!==spy&&s.input[i]!=null);
   const fooled=guesses.filter(i=>s.choices[s.input[i]]?.i!==spy).length;
   const detected=guesses.length-fooled;
   const reward=!submitted||!fooled||fooled<detected?0:fooled===detected?3:4;
   s.start.forEach((p,i)=>p.score=i===spy?reward:s.choices[s.input[i]]?.i===spy?3:0);
   lines.push(s.people[spy].name+' drew '+s.extra.pair[1]+'. Everyone else drew '+s.extra.pair[0]+'.');
   s.extra.fooled=fooled
  }
  // On a multi-page ballot everyone just read these cards. Give the
  // secret roles or a wordy group a little longer, then move on together.
  const pages=s.extra?.heats?.length||0;
  const detail=g===19||s.choices.reduce((total,c)=>total+c.answer.length,0)>210;
  const seconds=pages>1?4+Number(detail)+Number(s.extra.heat+1===pages):g===22?(s.series?.rounds>1?6:9):7;
  reveal(s,now,lines,seconds);return true
 }
 return false
}
// The board and the final results use the same team calculation.
function points(w){
 const g=w.g;
 if(g===15)return w.b.map(p=>Math.round(p.teamScore||0));
 if(g!==11)return w.b.map(p=>p.score);
 const team=w.b.filter((_,i)=>i!==w.lead);
 const mean=team.reduce((sum,p)=>sum+p.score,0)/team.length;
 const lead=w.b[w.lead].score*(g===9?2/team.length:1);
 return w.b.map((_,i)=>Math.round(i===w.lead?lead:mean))
}
function finishLive(s,now){
 const w=s.world,g=s.game;
 if(g===8&&w.claw)s.outcome={claw:w.lead,catches:w.claw.catches,misses:w.claw.misses};
 s.start=points(w).map((score,i)=>{
  const p=w.b[i],row={score};
  if(g===41||g===50)row.pair=p.pair;
  if(C.survivalModes[g])row.firstLoss=p.firstLoss??null;
  // Team totals are shared. Party points require a personal move.
  if(s.played||p.started!=null||w.play)row.started=g===41?!!p.joined:!!p.started;
  return row
 });
 complete(s,now)
}
// v187 rooms can wake up between ticks, before a game's first physics
// step. Repair the board before a drive or TV snapshot can see it.
function upgradeBoard(room,people,g,now){
 const w=room.world,a=w?.play,p=w?.b?.[0];
 if(!a||!p||w.g!==g||w.b.length!==people.length||
    g===53&&a.beat==null||g===58&&!a.cloth||g===59&&p.express==null||
    g===60&&!a.flares||g===61&&a.boilers?.[0]?.distance==null){
  // These objectives changed units or controls. Reuse the original
  // seats and teams without calling intro(), which would log another
  // game in the playlist and remove absent players.
  room.world=C.world({people,sides:room.sides,lead:room.lead},g,now)
 }else if(g===52&&p.samples==null){
  for(const pilot of w.b){pilot.samples=0;pilot.precision=0}
 }else if(g===54&&!a.prize||g===57&&a.serial==null){
  C.festival.games[g].before(w)
 }else if(g===55&&!a.zaps){
  a.zaps=[];
  // A v187 rail hit could already have paid out while still coasting.
  for(const q of a.pod?[a.pod]:w.b)if(q.coast?.far===false)q.coast=null
 }else if(g===56&&p.liftAt==null){
  for(const rider of w.b)Object.assign(rider,{liftAt:-5,landed:-5,drift:0,foamAt:-5})
 }else return false;
 return true
}
function upgradeSpotlight(s,now){
 const {game,people,warmup,world}=s;
 // A rehearsal holds the untouched scoring board in a separate save.
 // Fix it even when the practice timer has already run out.
 const saved=warmup&&upgradeBoard(warmup.saved,people,game,now);
 if(warmup&&now>=warmup.ends)return saved;
 const changed=upgradeBoard(s,people,game,now);
 if(s.world!==world){
  s.played={};
  phase(s,'intro',now,warmup?4:18);
  if(warmup)Object.assign(warmup,{turn:s.turn,id:now+'-'+s.turn,ends:s.until+1000*warmupSeconds(game)})
 }
 return changed||!!saved
}
function update(s,now){
 const upgraded=(s.phase==='intro'||s.phase==='action')&&spotlight.includes(s.game)&&upgradeSpotlight(s,now);
 return advanceRoom(s,now)||upgraded
}
function advanceRoom(s,now){
 const k=s.phase;
 if(k!=='lobby'&&!ids(s).length){lobby(s,now);return true}
 if(s.warmup&&now>=s.warmup.ends)return finishPractice(s,now);
 if(k==='done')return false;
 // Redraw a saved pre-update ballot before any phone votes for a retired game.
 if((k==='ballot'||k==='roulette')&&s.offers.some(g=>!menu.includes(g))){
  next(s,now);return true
 }
 // If an entire side leaves a live match, skip the orphaned arena. Nobody earns
 // points by staying alone and the next selection uses the actual room size.
 if(!s.practice&&(k==='action'||k==='intro'&&s.world||k==='quick'&&s.sides)){
  const players=ids(s);
  const alone=s.game===8&&s.world&&s.people.some(p=>p.left)&&
   (s.people[s.world.lead].left||players.length<2);
  if(alone||s.sides&&new Set(players.map(i=>s.sides[i])).size<2){
   s.start??=s.people.map(()=>({score:0}));
   s.outcome={abandoned:true};
   complete(s,now);return true
  }
 }
 if(k==='duel')return C[s.duelMode].update(s,now,complete);
 if(k==='quick')return C.taps.update(s,now,complete);
 if(plaza(s)||k==='action'){
  if(!s.world){lobby(s,now);return true}
  let w=s.world,started=w.at,expired=k!=='lobby'&&now>=s.until;
  if((k==='lobby'||k==='roulette')&&w.gateCount){
   w.gateCount=0;
   for(const p of w.b)p.gate=-1
  }
  if(k==='roulette'&&s.draw){
   const door=s.draw.door,eligible=available(s);
   if(!eligible.includes(s.offers[door])){
    // A team may have disappeared during the draw. Choose a visible
    // alternative first and replay the winning door before the briefing.
    const alt=s.offers.findIndex(g=>eligible.includes(g));
    if(alt<0){
     const pool=eligible.filter(g=>!s.series.used.includes(g));
     s.offers=offerGames(pool.length?pool:eligible,s.series.used)
    }
    s.draw={door:Math.max(0,alt),at:Math.max(now+400,s.draw.at)};
    s.until=s.draw.at+2400;return true
   }
   if(now>=s.draw.at){
    if(expired){pickPortal(s,now);return true}
    // Animate the final positions on the clients from this fixed pose.
    if(w.at<s.draw.at){C.tick(s,s.draw.at);return true}
    return false
   }
  }
  const moving=s.practice||k!=='lobby'||w.b.some(p=>p.fall||p.shield||p.press&&w.at-p.press<1500||Math.abs(p.vx)+Math.abs(p.vz)>.05);
  if(moving&&now-w.at>=50)C.tick(s,expired?s.until:now);
  if(k==='action'&&s.game===13&&w.raceEnd){
   // Give the pack a brief run to the stripe, then rank remaining karts
   // by progress. No one can stall the room by leaving a phone idle.
   s.until=Math.min(s.until,w.raceEnd);
   expired=now>=s.until||w.b.every(p=>p.left||p.finishMs!=null||!p.started)
  }
  if(k==='action'&&(expired||w.play?.finished||w.claw?.phase==='done'||s.game===15&&w.b.every(p=>p.finished))){
   finishLive(s,now);return true
  }
  if(expired){pickPortal(s,now);return true}
  return w.at!==started
 }
 if(k==='intro'&&s.practicing?.length){
  const count=s.practicing.length;
  s.practicing=s.practicing.filter(i=>!s.people[i]?.left&&!(i in s.input)&&
   (s.practice||now<(s.practiceClock?.[i]?.end??s.since+30000)));
  if(s.practicing.length)return s.practicing.length!==count;
  // The original deadline may have expired minutes ago. Always restore
  // the full countdown and a short reading window for anyone still deciding.
  s.until=now+countdownMs+(ids(s).every(i=>s.input[i])?0:3500);
  return true
 }
 if(k==='intro'&&now<s.until&&ids(s).every(i=>s.input[i])&&s.until-now>countdownMs){
  s.until=now+countdownMs;return true
 }
 if(k==='intro'&&now>=s.until){
  startGame(s,now);
  return true
 }
 if(k==='break'&&now>=s.until){lineUp(s,now);s.series.round++;next(s,now);return true}
 if(k==='reveal'&&s.extra?.heats?.length>1){
  if(now<s.until){
   if(!ids(s).every(i=>s.input[i]===true))return false;
   // Even simultaneous taps leave enough time to see who won.
   const earliest=s.since+(s.game===19?2800:2200);
   if(now<earliest){
    if(s.until<=earliest)return false;
    s.until=earliest;return true
   }
  }
  if(s.extra.heat+1<s.extra.heats.length)startHeat(s,s.extra.heat+1,now);
  else complete(s,now);
  return true
 }
 if(k==='reveal'&&s.legs>1&&s.leg<s.legs&&now>=s.until){startGame(s,now);return true}
 if(k==='race'&&raceCheers(s)&&now<s.until)return true;
 // Give every screen the credits together, after the last obstacle has cleared.
 if(k==='race'&&now>=creditsAt(s)&&now<s.until&&s.extra?.drew&&!s.extra.credits){
  s.extra.credits=true;return true
 }
 if((k==='race'||k==='reveal')&&now>=s.until){complete(s,now);return true}
 if((s.game===1||s.game===2&&!s.extra)&&!['intro','break','reveal'].includes(k)){
  let changed=C.advance(s,now);if(s.phase==='done')complete(s,now);return changed
 }
 if(['team','write','draw','vote','guess','bet'].includes(k))return social(s,now);
 return false
}
function snapshot(s,i,host,now){
 const out=C.view(s,i,host,now),w=s.world;
 if(s.phase==='break'||s.phase==='done'){
  if(s.phase==='break'&&s.upNext!=null)out.upNext=s.upNext;
  if(s.moment)out.moment=s.moment;
  if(s.phase==='done'&&s.series&&s.reel?.length)out.reel=s.reel
 }
 if(host&&(s.phase==='lobby'||s.phase==='done')){out.recentGames=s.recentGames||[];out.recentActions=s.recentActions||[]}
 if(s.warmup)out.warmup={id:s.warmup.id,ends:s.warmup.ends};
 if(s.warmed&&s.phase==='intro')out.warmed=true;
 if(s.phase==='intro'){
  out.practicing=(s.practicing||[]).slice();
  if(!s.practice&&out.practicing.length){
   const held=out.practicing.includes(i)?[i]:out.practicing;
   out.practiceEnds=Math.max(...held.map(j=>s.practiceClock?.[j]?.end??s.since+30000));
   out.retryUntil=(s.practiceCap??s.since+30000)-rehearsalMs
  }
  if(host){
   const absent=out.practicing.find(k=>k!==i&&canResume(s,k,now));
   if(absent!=null)out.awayPractice=absent
  }
 }
 if((w?.g===41||w?.g===50)&&s.phase==='intro')out.pairs=w.play.pairs.map(d=>d.seats.map(j=>s.people[j]?.left?-1:j));
 Object.assign(out,{leg:s.leg,legs:s.legs,since:s.since,offers:['ballot','roulette'].includes(s.phase)?s.offers:[],draw:s.phase==='roulette'?s.draw:null,votes:ballot(s),series:s.series,card:i<0?null:s.cards?.[i],outcome:s.outcome});
 if(s.sides){
  Object.assign(out,{sidesBySeat:s.sides,sides:s.sides,lead:s.lead,teamResult:s.teamResult,tagValue:w?.tagValue});
  if(s.phase==='duel')out.duel=C[s.duelMode].view(s,i,now)
 }
 if(i>=0&&s.extra?.shortened&&['draw','write'].includes(s.phase)&&!(i in s.input))out.shortened=true;
 if(s.game===22&&s.extra?.gallery)out.gallery=true;
 if(s.game===19&&i>=0&&s.extra?.quiz?.[i]){
  const {target,options,pick,correct}=s.extra.quiz[i];
  if(s.phase==='vote')out.roleQuiz={target,options,pick};
  if(s.phase==='reveal'&&pick!=null)out.roleResult=pick===correct
 }
 if(s.game===23&&s.extra?.spotlight!=null){
  out.spotlight=s.extra.spotlight;
  if(s.phase==='team')out.publicOptions=s.cards[0].options
 }
 if(s.game===20&&s.phase==='team')out.publicOptions=s.cards[0].options;
 if(s.game===20&&s.extra?.tables&&['team','reveal'].includes(s.phase)){
  out.tables=s.extra.tables.map(t=>t.filter(j=>!s.people[j].left))
 }
 if(s.phase==='reveal'&&s.game===17&&s.extra?.editorPick!=null)out.editorPick=s.extra.editorPick;
 if(s.phase==='vote'&&s.extra?.likes&&!(s.game===17&&s.extra.subject===i)){
  out.approvals=true;
  if(i>=0){
   const saved=s.extra.likes[i];
   out.myLikes=i in s.input?[].concat(s.input[i]):saved?.likes?.slice()||[];
   out.likeSeq=saved?.seq||0
  }
 }
 if(s.game===17&&s.extra?.subject!=null){
  out.subject=s.extra.subject;out.editorWeight=s.extra.editorWeight??2
 }
 if(s.extra?.heats){
  out.heat=s.extra.heat+1;out.heats=s.extra.heats.length;
  if(s.game===16)out.investment=s.extra.investment??1000
 }
 if(s.phase==='reveal'&&s.extra?.sides)out.sides=s.extra.sides;
 if(s.phase==='race'){
  out.backers=s.extra.backers;
  if(s.extra.credits&&now>=creditsAt(s))out.builders=s.extra.drew.flatMap((yes,j)=>yes?[j]:[]);
  if(s.extra.cheers){
   if(s.extra.jumps)out.jumps=s.extra.jumps;
   out.cheers=s.extra.cheers;out.perfectBoosts=s.extra.perfectBoosts;
   out.power=s.extra.race.map(r=>r.power);
  }
 }
 if(s.phase==='reveal'&&s.game===12&&s.extra?.builds)out.builds=s.extra.builds;
 if(s.phase==='reveal'&&s.game===22)out.fooled=s.extra?.fooled;
 if(['vote','bet'].includes(s.phase)&&i>=0&&Number.isInteger(s.input[i]))out.myPick=s.input[i];
 if(s.phase==='quick'){
  out.quick=s.extra;
  if(i>=0&&s.extra.whacks){const {whacks,...phone}=s.extra;out.quick=phone}
 }
 if(out.card){
  out.card={...out.card};delete out.card.correct;
  if(s.phase!=='write'){delete out.card.starter;delete out.card.quick}
  if(s.game===12&&out.card.plan){
   if(s.phase==='team'){
    const group=s.extra.teams[i].id;
    out.card.progress=s.extra.progress[i]||[];
    out.card.crew=ids(s).filter(j=>i!==j&&s.extra.teams[j].id===group);
    if(s.extra.syncWindow){
     const first=Math.min(...out.card.crew.map(j=>s.extra.times[j]??Infinity));
     if(Number.isFinite(first))out.card.syncUntil=first+s.extra.syncWindow
    }
   }else delete out.card.plan
  }
  const mate=s.extra?.teams?.[i];
  if(s.phase==='team'&&s.game===12&&!s.extra.jet&&mate&&!out.card.plan&&!mate.reader&&s.people[mate.partner].left){
   out.card.title='Your partner left';out.card.tip='Build '+s.extra.recipes[mate.id].map(k=>parts[k]).join(' · ')
  }
 }
 if(s.extra?.jet&&['team','reveal'].includes(s.phase))C.jets.view(s,out,now);
 else if(s.game===12&&['team','reveal'].includes(s.phase))out.people.forEach((p,j)=>{
  if(s.extra.progress){
   p.crew=s.extra.teams[j].id;
   // Public assembly lamps never reveal a blueprint or a choice of parts.
   p.fitted=s.extra.progress[j]?.length||0;
   p.ignition=ignition(s,p.crew)
  }
  else p.reader=s.extra.teams[j].reader
 })
 if(s.resting?.length&&['break','done'].includes(s.phase)){
  out.absent=s.resting.map(({name,char,total})=>({name,char,total:total||0,earned:0}))
 }
 if(s.series?.everyone&&s.phase==='done')out.people.forEach((p,j)=>p.dropped=s.people[j].lowRound??0);
 out.people.forEach((p,j)=>{p.total=s.people[j].total||0;p.earned=s.people[j].earned||0});
 if(w&&s.phase!=='intro'){
  const {real,guesses,burst,seed,pairPace,...rest}=w;
  out.world={...rest,b:w.b.map(({curse,...p},j)=>{
   // A ticket and its direction belong to its owner until the train
   // arrives. Other screens can show who is ready without revealing a lane.
   if(w.g===59&&!w.play.result&&i!==j){
    p.reserved=p.signal>=0;p.signal=-1;p.berth=-1;p.mx=0;p.mz=0
   }
   return {...p,...curse===3?{large:true}:{},...i===j?{curse}:{}}
  })};
 }
 if(w){out.lead=w.lead;if(i>=0&&s.game===26)out.curse=w.b[i]?.curse}
 if(s.extra?.race){out.race=s.extra.race.map(({pieces,speed})=>({pieces,speed:s.phase==='race'?speed:undefined}));out.winner=s.extra.winner;out.winners=s.extra.winners}
 if(s.game===19&&s.phase==='reveal')out.choices.forEach(c=>c.motive=s.cards[c.author].tip);
 if(s.game===22&&s.phase==='reveal'&&s.extra.fooled!=null){
  out.oddArtist=s.extra.spy;out.subjects=s.extra.pair
 }
 return out
}
Object.assign(C,{remix,warmupSeconds,groupPractice,finishPractice,holdPractice,resume,rehearsalMs,readyForRound,lineUp,boostGold,sprintObstacle,sprintFinishMs,points,pool,plaza,lobby,voteAt,countdownMs,phase,accept,startSeries,intro,pickPortal,update,snapshot});
})();

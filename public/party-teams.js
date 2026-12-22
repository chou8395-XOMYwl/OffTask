// All clients and the room worker use the same sides and standings.
// Leave the original solo courses available as practice.
(()=>{
 const C=globalThis.PartyCore;
 const formats={
  4:['Bell Brawl','Manager','Runners','Take bags to bells. Tap Ding to push the bag monster back!'],
  5:['Cup Clash','Berry','Blue','Deliver to gold. Sprint into rivals to bump them aside!'],
  11:['Parcel Rally','Berry','Blue','Grab parcels! Purple bags steal from rivals. Avoid bombs!'],
  14:['Turf Tumble','Berry','Blue','Paint over rival tiles! Tap a star to splash two at once.'],
  15:['Bridge Buddies','Berry','Blue','Tap Build fast. At halfway, pause and strike together on gold!'],
  21:['Penguin Bluff','Trickster','Seekers','One player hides. Everyone else taps the bird that wiggles twice.'],
  26:['Bumper Blitz','Boss','Runners','Dodge the boss’s rollers. Jump over pink or duck under blue!'],
  28:['Band Battle','Berry','Blue','Hit the glowing drums on the beat. Win the most verses to rock the crowd!']
 };
 const modes={14:'turf',21:'hide',26:'dodge'};
 const bosses=[4,21,26];
 const pair=(g,n)=>n>=2&&formats[g];
 const title=(g,n)=>pair(g,n)?.[0]||C.games[g];
 function prepare(s,g){
  const n=s.people.length;
  s.sides=null;s.lead=null;s.teamResult=null;s.duelMode=null;
  if(!pair(g,n))return;
  s.duelMode=modes[g]||null;
  const seats=s.people.map((_,i)=>i);
  if(bosses.includes(g)){
   // Rotate the starring role across the room, even across play-again.
   const unplayed=seats.filter(i=>!s.people[i].led);
   if(!unplayed.length)s.people.forEach(p=>delete p.led);
   const pool=unplayed.length?unplayed:seats;
   s.lead=pool[Math.floor(Math.random()*pool.length)];
   if(s.practice){
    // Give a solo player both sides of the chase on successive boss rounds.
    s.lead=s.cpuTurn?1:0;
    s.cpuTurn=!s.cpuTurn
   }
   s.people[s.lead].led=true;
   s.sides=seats.map(i=>Number(i!==s.lead))
  }else{
   // Keep familiar alternating seats on the first rehearsal. Rematches
   // must change partners, not just swap the two band colors.
   const history=g===28?'lastBand':'lastCrew';
   const remix=n>=3&&s.people.some(p=>p[history]!=null);
   if(g!==28||remix)for(let i=n-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[seats[i],seats[j]]=[seats[j],seats[i]]
   }
   if(remix&&s.people.every(p=>p[history]!=null)&&
      seats.every((i,j)=>s.people[i][history]===(s.people[seats[0]][history]^(j%2)))){
    [seats[0],seats[1]]=[seats[1],seats[0]]
   }
   s.sides=s.people.map((_,i)=>seats.indexOf(i)%2);
   s.people.forEach((p,i)=>p[history]=s.sides[i])
  }
 }
 // Each side of a duel already gets the same round points. Manager
 // versus runners uses the two totals. Uneven cooperative crews use means.
 function totals(g,sides,people,players){
  const raw=[0,0],size=[0,0];
  players.forEach((p,i)=>{
   if(!people[i]||people[i].left||people[i].bot&&g!==4&&g!==5&&g!==14&&!C.festival?.games[g])return;
   size[sides[i]]++;raw[sides[i]]+=p.score
  });
  const values=raw.map((v,k)=>g===4?v:v/(size[k]||1));
  const diff=values[0]-values[1];
  return {values,size,winner:Math.abs(diff)<1e-6?-1:diff>0?0:1}
 }
 function settle(s){
  if(!s.sides)return;
  const match=totals(s.game,s.sides,s.people,s.start);
  if(s.game===15&&s.extra?.finish){
   match.winner=s.extra.finish.winner;
   match.values=s.extra.finish.values;
   if(s.extra.finish.photoFinish)match.photoFinish=true
  }
  if(s.game===28&&s.extra?.wins){
   match.values=s.extra.wins;
   match.winner=match.values[0]===match.values[1]?-1:Number(match.values[1]>match.values[0])
  }
  if(!match.size.every(Boolean))match.winner=-1;
  s.teamResult=match
 }
 C.teams={formats,modes,bosses,title,prepare,totals,settle}
})();

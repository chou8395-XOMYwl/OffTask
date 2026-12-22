// Test fixtures for rooms persisted before a deployment. Their current
// turns can finish, but C.intro must refuse every fresh request.
export const oldWritingGames = [2,16,17,19];
export function restoreBriefing(s,game,now){
 const C=globalThis.PartyCore;
 if(!oldWritingGames.includes(game)&&![12,20,23].includes(game))return C.intro(s,game,now);
 if(C.intro(s,game,now))throw new Error('Retired game accepted by a new room');
 Object.assign(s,{game,world:null,leg:0,legs:game===12?2:game===20?3:1,start:null,played:{},choices:[],cards:[],tally:[],extra:null});
 // Rotate the saved examples independently of the current catalog.
 const seq=s.fixtureIndex=(s.fixtureIndex??-1)+1;
 if(game===20)s.roundPicks=Array.from({length:3},(_,i)=>'Deal '+(3*seq+i));
 if(game===23){
  s.roundPicks=[['Pick '+seq,'Tea','Coffee']];
  s.spotlights=s.people.map((_,i)=>(i+seq)%s.people.length);
  s.lastGuest=null
 }
 C.phase(s,'intro',now,18);
 return true
}

// Band Battle plays on the shared room clock. Each note has one opportunity
// for each seat. A late packet uses the same bounded tap time as Cone Hop.
(()=>{
 const C=globalThis.PartyCore;
 const tempo=[660,590,525,465,415];
 function chart(level,now){
  const beat=tempo[level-1],window=Math.floor(beat*.418),center=Math.floor(beat*.19);
  const open=now+2*beat+320-window,first=open+window,path=[];
  for(let j=0;j<level+5;j++){
   // Two consecutive strikes on a pad make a fill in the faster verses.
   const choices=[0,1,2,3].filter(k=>path[j-1]!==k||level>2&&path[j-2]!==k);
   path.push(choices[Math.floor(Math.random()*choices.length)])
  }
  return {level,beat,window,center,open,first,path,deck:[],rhythm:true,count:4,
   end:first+(path.length-1)*beat+window+1}
 }
 const time=(q,k)=>q.first+k*q.beat;
 const slot=(q,at)=>Math.floor((at-q.first+q.window)/q.beat);
 function strike(q,p,key,at){
  const k=slot(q,at),delta=at-time(q,k);
  if(key<0||key>=q.count||k<0||k>=q.path.length||k<=(p.note??-1)||Math.abs(delta)>q.window)return false;
  const good=key===q.path[k];
  p.streak=good?(k===(p.note??-1)+1?(p.streak||0)+1:1):0;
  p.note=k;p.at=at;p.last=key;p.miss=good?-1:key;
  p.cleanHit=good&&Math.abs(delta)<=q.center;
  p.gain=good?(p.cleanHit?2:1)*(k===q.path.length-1?2:1):0;
  if(good){
   p.pos++;p.score+=p.gain;
   p.hits=(p.hits||0)|(1<<k);
   if(p.cleanHit)p.clean=(p.clean||0)+1;
   if(k===q.path.length-1)p.bonus=p.gain/2
  }else p.errors=(p.errors||0)+1;
  if(k===q.path.length-1)p.done=true;
  return true
 }
 // Stay on the clock after a hitch. Practice drummers hit a blend of
 // center and edge strikes, with one intentional slip in each verse.
 function rehearse(room,i,now){
  const q=room.extra,p=room.start[i];
  const k=Math.min(q.path.length-1,Math.floor((now-q.first)/q.beat));
  if(k<0||k<=(p.note??-1))return;
  const at=time(q,k)+((k+2*i)%3?Math.round(q.window*.7):15);
  if(now<at||now-at>400)return;
  const slip=k===(q.level+i)%(q.path.length-1),key=(q.path[k]+Number(slip))%4;
  C.taps.submit(room,i,room.turn,[[p.seq+1,key,at]],now)
 }
 C.beats={chart,time,slot,strike,rehearse}
})();

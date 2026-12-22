// Competition ranking. Seat order only determines display order within a tie.
(()=>{
 function rank(s,points,total=false){
  const showBots=!s.series||[13,41,45,50].includes(s.game)&&!total||(s.series.spotlightTen||s.series.tour||s.series.newSix||s.series.freshFive||s.series.everyone)&&!s.sidesBySeat&&!total;
  const rows=s.people.flatMap((player,i)=>player.left||!showBots&&player.bot?[]:
   [{...player,i,score:total?player.total:points?.[i]??s.start?.[i]?.score??0}]);
  if(total&&s.absent)for(const p of s.absent)rows.push({...p,i:s.people.length+rows.length,score:p.total,away:true});
  if((s.game===41||s.game===50)&&!total){
   // Share one place and one result for each pair, including a helper
   // after a disconnect. Party totals are still per human.
   const pairs=new Map();
   for(const p of rows){
    const key=s.world?.b[p.i].pair??s.start?.[p.i]?.pair??p.i;
    if(!pairs.has(key))pairs.set(key,[]);
    pairs.get(key).push(p)
   }
   rows.length=0;
   for(const crew of pairs.values()){
    const focus=crew.find(p=>p.i===s.me)||crew[0];
    rows.push({...focus,score:Math.max(...crew.map(p=>p.score)),name:crew.map(p=>p.name).join(' + '),members:crew.map(p=>p.i),mate:crew.find(p=>p!==focus)?.char})
   }
  }
  // The highlighted face depends on whose phone this is. Ties always
  // use the pair's first seat, even when the viewer is the second.
  rows.sort((a,b)=>b.score-a.score||(a.members?.[0]??a.i)-(b.members?.[0]??b.i));
  rows.forEach((p,j)=>p.rank=j&&rows[j-1].score===p.score?rows[j-1].rank:j+1);
  return rows
 }
 function time(el,remaining,duration,preview=false,label=''){
  const seconds=Math.max(0,Math.ceil(remaining/1000));
  const value=label||seconds+'s';
  if(el.textContent!==value)el.textContent=value;
  const part=Math.max(0,Math.min(100,Math.round(100*remaining/Math.max(1,duration))));
  if(el.dataset.part!==String(part)){
   el.dataset.part=String(part);
   el.style.setProperty('--remaining',part+'%')
  }
  el.classList.toggle('urgentTime',!preview&&!label&&seconds<=5);
  el.classList.toggle('previewTime',preview);
 }
 const money=n=>'$'+n.toLocaleString('en-US');
 const formatted=(n,game)=>globalThis.PartyCore?.festival?.games[game]?.result?.(n);
 const score=(n,game)=>game===13?globalThis.PartyCore.kartRace.live(n):game===16?money(n):globalThis.PartyCore?.festival?.games[game]?.live?.(n)??formatted(n,game)??n;
 const points=(n,game)=>game===13?globalThis.PartyCore.kartRace.result(n):game===16?money(n):formatted(n,game)??n+(n===1?' pt':' pts');
 globalThis.PartyStandings={rank,time,points,score}
})();

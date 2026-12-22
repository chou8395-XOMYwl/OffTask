// Every client samples the same room clock. The selected door is independent
// of where guests ran, and entering it never touches a vote or player score.
(()=>{
 const C=globalThis.PartyCore;
 const clamp=u=>Math.min(1,Math.max(0,u));
 function draw(s,ms,still=false){
  if(!s?.draw||s.phase!=='roulette'||!s.offers.length)return;
  const age=ms-s.draw.at,count=s.offers.length;
  const locked=age>=0,lap=clamp((ms-s.since)/(s.draw.at-s.since));
  // Four passes around the plaza, slowing to a stop above the winning arch.
  const remaining=Math.ceil((1-lap)**1.45*count*4);
  const door=locked?s.draw.door:still?-1:(s.draw.door+count*4-remaining)%count;
  return {door,locked,age,count,still}
 }
 function fly(view,bodies){
  if(!view?.locked)return;
  const {age,door,still}=view,gate=C.gate(door);
  // The castle itself stands behind its round doormat. Aim for the arch,
  // then shrink the whole character inside it, including their floor marker.
  bodies.forEach((p,i)=>{
   if(p.left)return;
   const delay=340+Math.min(600,i*65),v=clamp((age-delay)/1120);
   if(v<=0)return;
   const t=still?0:v*v*(2-v),bend=Math.sin(t*Math.PI),sign=i%2?-1:1;
   const sway=bend*(.55+(i%3)*.21)*sign;
   p.x=p.x+(gate.x-p.x)*t+sway;
   p.z=p.z+(-4.01-p.z)*t+.42*bend;
   p.air=p.fall=p.shield=p.launched=0;
   p.pull={height:still?0:bend*(1.24+.25*(i%3))+.53*t,
    lean:still?0:bend*sign*.95,scale:still?1-clamp((v-.66)*3):1-t**3};
  })
 }
 globalThis.PartyParade={draw,fly}
})();

const assert=require('node:assert/strict'),E=require('./public/golf-engine'),F=require('./public/golf-difficulty'),M=require('./public/golf-modes');
function hit(speed,u,difficulty){return F.apply(E.driveStrike({...E.strikeResponse('driver',u,175*E.rad,speed,0,0),u,speed,face:0,path:0}),difficulty);}
function distance(h){const f=E.flight(h,'driver',{course:M.course('drive')});while(!f.ended)E.stepFlight(f);return f.x;}
for(const speed of [300,600,1200,2200,3500,10000]){
 const center=hit(speed,0,'normal');
 for(const difficulty of ['normal','pro','tour']){
  assert.equal(hit(speed,0,difficulty).velocity,center.velocity,'centered power unchanged');
  let prior=Infinity;
  for(let u=0;u<=16;u+=.125){
   const h=hit(speed,u,difficulty),mirror=hit(speed,-u,difficulty);
   assert(h.velocity<=prior+1e-10,'progressive contact loss');
   if(Number.isFinite(prior))assert(prior-h.velocity<center.velocity*.03,'no abrupt speed cliff');
   prior=h.velocity;
   assert.equal(h.velocity,mirror.velocity,'heel/toe symmetry');
   assert(h.efficiency>=.43-1e-10&&h.efficiency<=1,'contact retains Long Drive energy floor');
   assert(Math.abs(h.ballMph/h.clubheadMph-h.smashFactor)<1e-9,'honest speed stats');
   if(h.rating==='Mishit')assert(h.efficiency<.65,'Mishit must mean substantial contact loss');
   if(h.efficiency>=.85)assert(['Clean','Pure','Flushed'].includes(h.rating),'near full power cannot read Mishit');
   const n=hit(speed,u,'normal'),p=hit(speed,u,'pro'),t=hit(speed,u,'tour');
   assert(n.velocity>=p.velocity-1e-10&&p.velocity>=t.velocity-1e-10,'difficulty ordering');
  }
 }
}
const near=hit(3500,.5,'tour'),large=hit(3500,6,'tour');
assert.equal(near.rating,'Clean');assert(distance(near)>400,'a fast almost-centered drive can be long');
assert.equal(large.rating,'Mishit');assert(distance(large)>70&&distance(large)<160,'large contact miss loses distance without a dead ball');
assert(distance(hit(3500,6,'tour'))<distance(hit(3500,3,'tour')));
console.log('Long Drive forgiveness passed: smooth symmetric loss, honest ratings, narrower Tour tolerance, unchanged centered power, speed telemetry. Tour examples:',Math.round(distance(near))+' yd Clean,',Math.round(distance(large))+' yd Mishit.');

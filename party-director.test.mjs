import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-director.js';
const C=globalThis.PartyCore;
const {frame,rehearse}=globalThis.PartyDirector;
let wide=true,reduced=false;
globalThis.matchMedia=query=>({matches:query.includes('aspect-ratio') ? wide : reduced});

// Check the front, back, and sides in normalized screen space. The virtual
// joystick and bottom buttons occupy the lower part of portrait screens.
for(const game of [1,...C.live]){
 for(const [w,h,phone] of [[320,568,true],[393,852,true],[768,1024,true],[1280,720,false],[1920,1080,false]]){
  for(const dense of [false,true]){
   const f=frame(game,w,h,phone,false,dense);
   const s=Math.sin(f.pitch),c=Math.cos(f.pitch);
   const edge=game===1 ? 4.9 : game===3 ? 3.5 : 4;
   for(const z of [-edge,edge]){
    const half=game===3 ? 3.5 : 4.7;
    const mul=f.perspective ? f.distance/(f.distance-z*c+f.lift*s) : 1;
    const x=.5+half*mul*h/(f.height*w);
    const y=f.center+(z*s+f.lift*c)*mul/f.height;
    assert.ok(x<1 && y>.09 && y<(phone ? .76 : .92),JSON.stringify({game,w,h,dense,x,y}));
   }
  }
 }
}

// Intro actors must never consume a player's turn, expose room names,
// or modify the authoritative round. Small phones use the compact demo.
let clock=125000;
// Only selectable arenas have an intro. Old rooms can still render retired games.
for(const game of C.live.filter(g=>C.menu.includes(g))){
 const room={people:Array.from({length:12},(_,char)=>({name:'Seat '+char,char})),input:{}};
 C.lobby(room,clock);
 assert.ok(C.intro(room,game,clock));
 const screen=C.snapshot(room,-1,false,clock);
 const before=JSON.stringify(screen);
 wide=false;
 assert.equal(rehearse(screen,clock),undefined);
 wide=true;
 const demo=rehearse(screen,clock);
 for(let i=0;i<=20;i++){
  const view=demo.advance(clock+i*200);
  assert.equal(view.me,-1);
  assert.equal(view.world.g,game);
  assert.equal(view.people.length,4);
  assert.ok(view.people.every(p=>p.bot&&!p.name.startsWith('Seat ')));
  assert.ok(view.world.b.every(p=>Number.isFinite(p.x+p.z)));
 }
 reduced=true;
 assert.equal(rehearse(screen,clock).advance(clock+2000).world.at,clock);
 reduced=false;
 assert.equal(JSON.stringify(screen),before);
 clock+=23000;
}
console.log('Checked arena framing and private previews for all live games.');

// The real Dash action must make the shared lesson readable at low and high
// frame rates. The first rival is able to come back before the shower.
for(const ms of [20,125,250]){
 const demo=rehearse({game:30},clock);
 let view,at=0;
 const sample=end=>{
  while(at<end){
   at=Math.min(end,at+ms);
   view=demo.advance(clock+at)
  }
  return view.world
 };
 const dry=(w,i)=>w.play.flowers.some(f=>C.festival.len(f,w.b[i])<=w.play.radius);
 const initial=sample(600);
 assert.ok(dry(initial,0)&&dry(initial,1)&&!dry(initial,2)&&dry(initial,3));
 const hold=sample(1300);
 assert.equal(hold.b[1].shoveBy,0);
 assert.ok(dry(hold,0)&&!dry(hold,1));
 const charge=sample(2300);
 assert.equal(charge.b[3].shoveBy,2);
 assert.ok(dry(charge,2)&&!dry(charge,3));
 const splash=sample(4000);
 assert.equal(splash.b[0].shoveBy,1);
 assert.ok(splash.play.result&&splash.play.safe===2);
 assert.deepEqual(splash.b.map(p=>p.score>0),[false,true,true,false]);
 assert.ok(sample(6000).play.round>1)
}

// A local rehearsal moves the aim across the jumpers, then one jumps
// over the locked stripe. The simulation gives the other two a real hit.
for(const interval of [25,250]){
 const demo=rehearse({game:35},clock);
 let at=0;
 function sample(ms){
  while(at<ms){at=Math.min(ms,at+interval);demo.advance(clock+at)}
  return demo.advance(clock+at).world
 }
 const w=sample(200),game=C.festival.games[35];
 assert.match(game.hint(w,w.lead),/0 lined up/);
 sample(750);assert.match(game.hint(w,w.lead),/3 in your stripe/);
 sample(1100);assert.equal(w.play.stage,'windup');assert.ok(w.play.stripe.fast);
 sample(2500);assert.equal(w.play.hits,2);assert.equal(w.b.filter(p=>p.pass===1).length,1)
}

// Phones and Help use compact animated examples. Include the action name,
// a rival landing clear of the target, and a contact cue for every new move.
globalThis.window={};
await import('./public/party-demo.js');
for(const [game,action,me=1] of [
 [3,'Jump'],[4,'Ding'],[5,'Sprint'],[7,'Pose'],[9,'Chomp'],[10,'Jump'],
 [30,'Dash'],[31,'Boogie'],[32,'Bite'],[33,'Honk'],[34,'Kick']
]){
 const sidesBySeat=[4,5,32,33,34].includes(game)?[0,1]:null;
 const html=window.PartyDemo({game,me,sidesBySeat,lead:0});
 assert.ok(html.includes(action)&&html.includes('pd-burst')&&html.includes('pd-toss'),'example missing for '+game);
 if(game===30)assert.match(html,/pd-dashTwice/);
 assert.doesNotMatch(html,/NaN|undefined/);
}
console.log('Checked Dash recovery in the first shower and all phone bump examples.');

// Sloppy Strokes puts the pad in a separate column on a landscape phone.
// A portrait tablet can have the same canvas aspect but needs room below it.
for(const [w,h] of [[667,375],[844,390],[1363,936]]){
 const f=frame(44,Math.round(w*.63),h,true,false,true,true);
 const front=f.center+(4*Math.sin(f.pitch)+f.lift*Math.cos(f.pitch))/f.height;
 const back=f.center+(-4*Math.sin(f.pitch)+(f.lift-1)*Math.cos(f.pitch))/f.height;
 assert.ok(back*h>100&&front<.91,'split drawing area must clear header and footer');
}

// The vertical games must not drift towards overhead on a portrait
// phone or between the lesson and the live round.
for(const [w,h,phone] of [[320,568,true],[390,844,true],[844,390,true],[768,1024,true],[1280,720,false],[1920,1080,false]]){
 for(const n of [2,4,8,12]){
  const lens=(game,preview=false)=>frame(game,w,h,phone,preview,n>7,false,n);
  for(const [game,deg,lo,hi] of [[46,5,-2.35,2.5],[47,7,-1.25,3.75],[49,4,-2.30,3.65]]){
   const f=lens(game);
   assert.equal(f.perspective,false);
   assert.equal(f.pitch,lens(game,true).pitch);
   assert.ok(Math.abs(f.pitch*180/Math.PI-deg)<.001);
   const yy=y=>f.center+(f.lift-y)*Math.cos(f.pitch)/f.height;
   assert.ok(yy(hi)>.14&&yy(lo)<(phone?.70:.91)&&f.height*w/h>=10.7);
  }
  for(const game of [7,8,13,38,39,41,43,48])
   assert.equal(lens(game).pitch,lens(game,true).pitch);
  assert.ok(lens(41).pitch<lens(7).pitch&&lens(39).pitch<lens(8).pitch);
  assert.ok(lens(43).pitch<lens(13).pitch&&lens(13).pitch<lens(48).pitch);
  assert.ok(!lens(38).perspective&&!lens(8).perspective);
 }
}

// Sweep from the farthest corner to the winning door. The last of twelve
// guests must remain visible while everybody else is already in flight.
await import('./public/party-parade.js');
const {island}=globalThis.PartyDirector;
for(const [w,h] of [[1280,454],[390,388],[300,200],[844,238]]){
 const edge={x:4.75,z:3.5},other={x:-4.75,z:-3.5};
 const shared=island(w,h,edge,true,false);
 assert.deepEqual(shared,island(w,h,other,true,false));
 assert.deepEqual(shared,island(w,h,edge,false,true));
 assert.deepEqual(shared,island(w,h,edge,false,false,null,true));
 assert.ok(island(w,h,other,false,false).x<0);
 for(const door of [0,1,2])for(let age=0;age<2400;age+=40){
  const p={x:door?-4.75:4.75,z:3.5};
  const parade={locked:true,age,door,still:false};
  PartyParade.fly(parade,Array(11).fill({left:true}).concat(p));
  if(p.pull?.scale<=.1)continue;
  const f=island(w,h,p,true,false,parade,false);
  const ground=.444-.023*p.z*p.z-.012*p.x*p.x*Math.max(0,Math.min(1,(p.z+4)*.65));
  const x=p.x-f.x,z=p.z-f.z,y=ground+(p.pull?.height||0)-f.y;
  const c=Math.cos(f.pitch),s=Math.sin(f.pitch);
  const units=f.distance/(f.distance-z*c-y*s)/f.height;
  assert.ok(Math.abs(x*units*h/w)<.5&&Math.abs((z*s-y*c)*units)<.5);
 }
}

// Preserve the angle from the four-actor lesson to the actual group.
// Project a back-row jump apex, front seat label and full court width.
let courtsChecked=0;
for(const game of [0,1,3,4,5,6,7,8,10,13])for(const n of [2,4,7,8,12]){
 const ref=frame(game,1280,720,false,false,n>7,false,n);
 const z=game===1?4.9:3.5,half=game===3?3.5:game===1?4.9:4.75;
 const up=({0:1.8,1:1.2,3:1.92,4:2.02,5:1.68,6:2.1,7:1.55,8:3.5,10:1.92,13:1.6})[game];
 for(const [w,h,phone] of [[320,568,true],[390,844,true],[844,390,true],[768,1024,true],[1280,720,false],[1920,1080,false]]){
  const lens=frame(game,w,h,phone,false,n>7,false,n);
  assert.equal(lens.pitch,ref.pitch);
  const intro=frame(game,w,h,phone,true,n>7,false,n);
  assert.equal(lens.pitch,intro.pitch);assert.equal(lens.perspective,intro.perspective);
  const a=Math.sin(lens.pitch),b=Math.cos(lens.pitch),d=lens.distance;
  const scale=(z,y)=>lens.perspective?d/(d-z*b-(y-lens.lift)*a):1;
  const row=(z,y)=>lens.center+(z*a+(lens.lift-y)*b)*scale(z,y)/lens.height;
  assert(row(-z,up)>.105&&row(z,-1.12)<(phone&&w<h?.68:.88),JSON.stringify({w,h,n,game,back:row(-z,up),front:row(z,-1.12)}));
  assert(scale(z,0)/scale(-z,0)<1.17,'far actors must remain distinguishable');
  assert(half*scale(z,1.32)*h/(w*lens.height)<.49);
  courtsChecked++
 }
}
wide=true;reduced=false;
for(const game of [0,3,4,5,6,7,8,10,13]){
 const room={people:Array.from({length:12},(_,char)=>({char,name:'Guest '+char})),input:{}};
 C.lobby(room,clock);C.intro(room,game,clock);
 const view=rehearse(C.snapshot(room,-1,false,clock),clock).advance(clock+50);
 assert.equal(view.people.length,4);assert.equal(view.rehearsalSeats,12)
}
console.log('Verified',courtsChecked,'matched TV, phone and preview shots through 12 players.');
for(const step of [20,137,250]){
 const lesson=rehearse({game:3},clock);
 for(let at=0;at<2400;at+=step)lesson.advance(clock+at);
 const w=lesson.advance(clock+2400).world;
 assert(C.chargedLanding(w,w.b[0])&&w.b[0].air>0);
 for(let at=2400;at<2800;at+=step)lesson.advance(clock+at);
 lesson.advance(clock+2800);
 assert.equal(w.b[1].shoveBy,0);assert.equal(w.b[0].comboAt,2.7);
 assert(w.b[0].score>=4)
}

// The four demo actors teach the sightline used in the actual room.
// A tag range, cake and goal line have the same scale at either end.
for(const game of [30,31,32,33,34,35,36,38,39,40,42]){
 for(const n of [2,4,7,8,12]){
  const room={people:Array.from({length:n},(_,char)=>({name:'Seat '+char,char})),input:{}};
  C.lobby(room,clock);C.intro(room,game,clock);const s=C.snapshot(room,-1,false,clock);
  const demo=rehearse(s,clock).advance(clock);
  assert.equal(demo.crowded,s.people.length>7);
  const test=frame(game,760,490,false,true,demo.crowded,false,4);
  for(const [width,height,phone] of [[320,568,true],[390,844,true],[844,390,true],[768,1024,true],[1280,720,false],[1920,1080,false]]){
   const camera=frame(game,width,height,phone,false,s.people.length>7,false,n);
   assert.equal(camera.pitch,test.pitch);
   assert.equal(camera.perspective,false);
   assert.equal(test.perspective,false);
   const [z,top]=({32:[-3.4,2.8],33:[-2.54,3.48],35:[-3.4,3.65],36:[-3.4,2.54],39:[-2.52,3.0]})[game]??[-3.4,1.69];
   const y=camera.center+(z*Math.sin(camera.pitch)+(camera.lift-top)*Math.cos(camera.pitch))/camera.height;
   assert(y>(phone?.17:.151),'keep the back row visible '+JSON.stringify({game,n,width,y}));
   assert(camera.height*width/height>=10.69)
  }
  clock+=20000
 }
}
console.log('Verified consistent shot scale and back-row clearance across 360 TV and phone views.');

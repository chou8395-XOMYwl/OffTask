const assert=require('node:assert/strict'),E=require('./public/precision-engine.js');
const swipe=({x=210,dx=0,up=100,bend=0,dt=120}={})=>[{x,y:530,t:0},{x:x+dx/2+bend,y:530-up/2,t:dt/2},{x:x+dx,y:530-up,t:dt}];
function settle(r){for(let i=0;i<2500&&(r.flights.length||r.landed.some(d=>r.clock-d.at<.65));i++)r.step(.008);assert.equal(r.flights.length,0);}
function aim(id,h,dx=0){const up=45+125*(h.y-E.configs[id].range[0])/10,bx=210+50*(h.x-dx/up*.62*h.y)/(1+h.y/8);return swipe({x:bx-dx,dx,up});}
let scored=0;
for(const id of Object.keys(E.configs)){
 for(const h of E.targets(id))for(const dx of [-20,0,20]){const r=new E.Round(id);r.throw(aim(id,h,dx));settle(r);assert.equal(r.score,h.pts,`${id}/${h.i} diagonal ${dx}`);assert.equal(r.lastDistance.meters,h.y);scored++;}
 const r=new E.Round(id);assert(!r.throw(swipe({up:5})));for(let i=0;i<11;i++)assert(r.throw(swipe()));assert(!r.throw(swipe()));assert(!r.finished);settle(r);assert(r.finished);assert.equal(r.events.filter(e=>e.type==='end').length,1);
 const reload=new E.Round(id);reload.throw(swipe({x:170,dx:25}));assert.equal(E.project(reload.lastX,0,0).x,195);assert.equal(E.project(reload.lastX,0,0).y,550);
 const h=E.targets(id)[0],rr=new E.Round(id),f={p:{x:h.x+h.r,y:h.y,z:h.z+.2},v:{x:0,y:0,z:-2},spin:0,bounced:true,rolling:false,age:0,trail:[]};rr.flights=[f];rr.step(.03);assert(f.v.z>0);assert.equal(rr.score,0);
 // Missing shots visibly rebound and roll instead of disappearing at floor contact.
 const floor=new E.Round(id),ball={id:1,p:{x:-5,y:5,z:.17},v:{x:1,y:1,z:-2},spin:0,bounced:true,age:1,trail:[]};floor.flights=[ball];floor.step(.02);assert.equal(floor.flights.length,1);assert(ball.v.z>=0);const y=ball.p.y;floor.step(.2);assert(ball.p.y>y);settle(floor);assert(floor.lastDistance.meters>5);
}
// Both signs of diagonal must keep going that way before and after the net; no target recalculation.
for(const dx of [-30,30]){const r=new E.Round('net');r.throw(swipe({x:210-dx,dx,up:95}));let prev=210;while(r.flights.length&&r.flights[0].p.y<14){r.step(.008);if(!r.flights.length)break;const f=r.flights[0],x=E.project(f.p.x,f.p.y,f.p.z).x;assert((x-prev)*dx>=-1e-6);prev=x;}assert(r.events.some(e=>e.text==='NET BOUNCE'));}
const held=E.heldPosition({x:320,y:370});assert.equal(E.project(held.x,held.y,held.z).x,320);assert.equal(E.project(held.x,held.y,held.z).y,370);
const paused=swipe({dx:-20});paused.push({...paused.at(-1),t:270});assert.equal(E.gesture('disc',paused).heading,E.gesture('disc',paused.slice(0,-1)).heading);
const roll=new E.Round('skee');roll.throw(swipe());let ramp=false,launch=false;for(let i=0;i<500&&roll.flights.length;i++){const f=roll.flights[0];roll.step(.008);if(f.rolling&&f.p.y>2){ramp=true;assert(Math.abs(f.p.z-E.rampHeight(f.p.y))<.001);}if(!f.rolling){assert(f.v.z>0);launch=true;break;}}assert(ramp&&launch);
const bounced=new E.Round('cups');bounced.throw(swipe({x:195,up:27}));settle(bounced);assert(bounced.score>0);assert(bounced.events.some(e=>e.text==='TABLE BOUNCE'));
const caught=new E.Round('disc');caught.throw(aim('disc',E.targets('disc')[2]));settle(caught);assert.equal(caught.score,9);assert.equal(caught.landed.length,1);caught.step(3);assert.equal(caught.landed.length,1);assert.equal(new E.Round('disc').landed.length,0);
const cups=new E.Round('cups');cups.throw(aim('cups',cups.targets()[0]));settle(cups);assert.equal(cups.targets().length,9);assert.equal(cups.budget,11);
const bonus=new E.Round('cups');bonus.shots=11;bonus.cleared=new Set(Array.from({length:10},(_,i)=>i));bonus.step(.01);assert.equal(bonus.budget,21);assert(!bonus.finished);bonus.cleared=new Set(Array.from({length:10},(_,i)=>i));bonus.step(.01);assert.equal(bonus.budget,30);for(let i=0;i<12;i++){bonus.cleared=new Set(Array.from({length:10},(_,i)=>i));bonus.step(.01);}assert.equal(bonus.budget,66);
console.log(`Passed: ${scored} straight/diagonal scoring paths, unbroken net direction, exact release tracking and reload, release pauses, floor bounce/roll/fade, physical ramp launch, distance readings, cup bonuses, settled discs and shot limits.`);

const reposition=new E.Round('net');assert(!reposition.throw(swipe({x:300,dx:30,up:5})));assert.equal(E.project(reposition.lastX,0,0).x,330);assert.equal(reposition.shots,0);
// Every Skee-Ball and Net Bounce pocket accepts floor rolls and low rising/descending bounces.
for(const id of ['skee','net'])for(const h of E.targets(id))for(const [z,vz] of [[.16,0],[.3,1],[.45,-1]]){
 const r=new E.Round(id),f={id:1,p:{x:h.x,y:h.y-h.r-.1,z},v:{x:0,y:4,z:vz},spin:0,bounced:true,rolling:false,age:1,trail:[]};r.flights=[f];for(let i=0;i<100&&r.flights.length;i++)r.step(.008);assert.equal(r.score,h.pts,`${id} pocket ${h.i} z${z}`);assert.equal(r.makes,1);r.step(1);assert.equal(r.makes,1);
}
const pocket=E.targets('net')[0];assert(E.pocketEntry({x:pocket.x,y:pocket.y-3,z:.15},{x:pocket.x,y:pocket.y+3,z:.15},pocket));assert(!E.pocketEntry({x:pocket.x,y:pocket.y-3,z:2},{x:pocket.x,y:pocket.y+3,z:2},pocket));assert(!E.pocketEntry({x:pocket.x+2,y:pocket.y-3,z:.15},{x:pocket.x+2,y:pocket.y+3,z:.15},pocket));
for(const missedNet of [true,false]){const r=new E.Round('net');r.flights=[{id:1,p:{x:pocket.x,y:pocket.y,z:.16},v:{x:0,y:.1,z:0},spin:0,bounced:missedNet,missedNet,age:1,trail:[]}];r.step(.1);assert.equal(r.score,0,'Net contact is still required');}
console.log('Passed: all 8 pockets accept rolls, rising and descending rebounds; fast crossings, overhead/side misses, one score per ball and required net contact.');
const toleranceHits=E.targets('net').map(h=>{let hits=0;const up=45+125*(h.y-5)/10,x=E.project(h.x,h.y).x;for(const du of [-12,-6,0,6,12])for(const dx of [-10,-5,0,5,10]){const r=new E.Round('net');r.throw([{x:x+dx,y:530,t:0},{x:x+dx,y:530-up-du,t:120}]);settle(r);if(r.score===h.pts)hits++;}return hits;});assert(toleranceHits[0]>toleranceHits[1]&&toleranceHits[0]>toleranceHits[2]);assert.equal(E.targets('net')[0].y,9);console.log('Passed: 3pt target has the widest tested scoring tolerance:',toleranceHits);

// Cup openings allow a modest near-center miss without changing point values.
for(const h of E.targets('cups'))for(const side of [-1,1]){
 const r=new E.Round('cups');r.flights=[{id:1,p:{x:h.x+side*.58,y:h.y,z:h.z+.25},v:{x:0,y:0,z:-2},spin:0,age:0,trail:[]}];settle(r);assert.equal(r.score,h.pts);assert.equal(r.makes,1);assert.equal(r.targets().length,9);
}
const tableRoll=new E.Round('cups');tableRoll.throw(swipe({x:200,up:27}));settle(tableRoll);assert(tableRoll.events.filter(e=>e.text==='TABLE BOUNCE').length<=4,'Settled balls roll without repeated table impact sounds');
console.log('Passed: all ten cups accept slightly off-center entries, clear once, and table rebounds settle without repeated impact sounds.');

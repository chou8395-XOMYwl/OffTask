import assert from 'node:assert/strict';
import {rig,room} from './scripts/spot-check.mjs';
const {env,spot}=rig(52),S=env.Spot,{cam,fx,ctx}=spot;
// Springs land on their goal at any frame rate and never explode on a stall.
for(const fps of [20,30,60,120]){
 const s=new S.Spring(0,5,.5);s.kick(20);
 for(let i=0;i<fps*2;i++)s.step(1/fps,1);
 assert(Math.abs(s.x-1)<.01,'spring at '+fps);
 s.step(30,1);assert(Number.isFinite(s.x)&&Math.abs(s.x-1)<.05)
}
// The rig never yaws, even with every effect at once, so touch directions
// always match the picture. Shake dies out in under a second.
const corners=[{x:-5,z:-3.8},{x:5,z:-3.8},{x:-5,z:3.8},{x:5,z:3.8},{x:0,z:-3.8,y:1.5}];
for(const [W,H,phone] of [[390,844,true],[320,568,true],[844,390,true],[1280,720,false],[1024,768,false]]){
 cam.resize(W,H,phone,false,false);cam.reset();
 for(let i=0;i<90;i++)cam.update(1/60,{points:corners,tilt:50,span:99},null,false);
 // At rest, every corner of the arena sits inside the unobstructed area.
 for(const p of corners){
  const [x,y]=cam.project(p.x,p.z,p.y||0);
  assert(x>=-1&&x<=W+1&&y>=cam.safe.top*H-3&&y<=H*(1-cam.safe.bottom)+3,JSON.stringify({W,H,p,x,y}))
 }
 const still=cam.state.x;
 cam.shake(1);cam.kick(1,0,.3);cam.tip(3);cam.punch(.1);
 for(let i=0;i<90;i++){
  cam.update(1/60,{points:corners,tilt:50,span:99},null,false);
  assert(Math.abs(cam.cam.position.x-cam.state.x)<1e-9,'camera yawed');
  assert(Math.abs(cam.state.x-still)<1.6,'shake too wide')
 }
 assert.equal(cam.state.trauma,0);assert(Math.abs(cam.state.x-still)<.02)
}
// A dash to the far edge may outrun the springs, never the picture.
cam.resize(390,844,true,false,false);cam.reset();
{
 const me={x:-4.6,z:0,vx:0,vz:0},shot=()=>({points:corners.map(p=>({...p})),tilt:62,span:6.9,x:Math.max(-2,Math.min(2,me.x))});
 for(let i=0;i<60;i++)cam.update(1/60,shot(),me,false);
 for(let i=0;i<40;i++){me.x=Math.min(4.6,me.x+.4);me.vx=24;cam.update(1/60,shot(),me,false);const [x]=cam.project(me.x,me.z);assert(x>20&&x<370,'lost the player at '+x)}
}
// Hit-stop is short and local. Flashes cannot strobe.
fx.hitStop([1],5);assert(fx.frozen(1)&&!fx.frozen(0));
fx.update(.12);assert(fx.frozen(1));fx.update(.02);assert(!fx.frozen(1),'hit-stop outlived its cap');
{
 let shown=0;const quad=spot.scene.children.flatMap(o=>o.children).find(o=>o.renderOrder===30),a=()=>quad.material.uniforms.a.value;
 let prev=0;for(let i=0;i<60;i++){fx.flash(0xffffff,1);fx.update(1/60);const v=a();assert(v<=.32);if(v>prev+.05)shown++;prev=v}
 assert(shown<=3,'flashed '+shown+' times in a second')
}
// Effects live in fixed pools.
for(let i=0;i<200;i++)fx.burst({x:0,z:0,n:20,color:0xffffff});
assert(fx.count<=420);for(let i=0;i<60;i++)fx.update(.05);assert.equal(fx.count,0);
// Edges are silent on first sight, fire once per change and reset per round.
assert.equal(ctx.edge('probe',3),false);assert.equal(ctx.edge('probe',3),false);assert.equal(ctx.edge('probe',4),true);assert.equal(ctx.edge('probe',4),false);
// A value that flickers on a slow link still counts once, and a new round clears it.
assert.equal(ctx.once('express'),true);assert.equal(ctx.once('express'),false);
// Drawing the local player in front must not move them on the picture.
{
 const {spot}=rig(52),{s,tick,done}=room(52,4);
 for(let ms=0;ms<1500;ms+=40){tick(ms);spot.frame(5+ms/1000,{people:s.people,world:{...s.world,b:s.world.b.map(p=>({...p})),visualT:s.world.t},me:0,now:1e6+ms})}
 const a=spot.cast.seats[0],true_=spot.project(a.x,a.z,a.y),shown=spot.project(a.base.position.x,a.base.position.z,a.base.position.y);
 assert(a.base.position.z>a.z+.2);assert(Math.hypot(true_[0]-shown[0],true_[1]-shown[1])<.5);
 assert.equal(spot.cast.seats[1].base.scale.x,1);done()
}
// Joining halfway through a game never replays old hits or points.
{
 const {spot}=rig(52),{s,tick,done}=room(52,6);tick(12000);let pops=0,hits=0;
 spot.fx.pop=()=>pops++;spot.ctx.hit=()=>hits++;
 spot.frame(5,{people:s.people,world:{...s.world,visualT:s.world.t},me:0,now:s.now+12000,labels:true});
 assert(s.world.b.some(p=>p.score>0));assert.equal(pops+hits,0);done()
}
// Every sound recipe is optional. No audio context is not an error.
for(const name of S.audio.names())assert.equal(S.audio.play(name),false);
assert.throws(()=>S.add(52,{build(){},draw(){}}),/Duplicate/);assert.throws(()=>S.add(99,{}),/build/);
console.log('Spotlight engine: springs, framing, no-yaw camera, hit-stop, flash limit, pools and late joins verified.');
// Avoid losing most of a round on a slow TV before the effects scale down.
// An isolated stall or backgrounded tab must not have the same effect.
{
 const {spot,env,tokens}=rig(52,{W:1280,H:720}),{s,done}=room(52,12);
 let t=1;
 const paint=dt=>spot.frame(t+=dt,{people:s.people,world:s.world,me:-1,labels:true});
 paint(0);paint(.45);paint(.016);
 env.document.hidden=true;
 for(let i=0;i<6;i++)paint(.4);
 env.document.hidden=false;
 assert.equal(spot.tier,0);
 for(let i=0;i<5;i++)paint(.36);
 assert.equal(spot.tier,2);
 for(let i=0;i<5;i++)paint(.115);
 assert.equal(spot.tier,3);
 tokens[0].className='tag index holder';spot.leave();
 assert.equal(spot.tier,0);
 assert(tokens.every(el=>el.hidden&&el.className==='tag'));
 done()
}

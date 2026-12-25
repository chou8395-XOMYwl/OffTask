import assert from 'node:assert/strict';
import {rig,room} from './scripts/spot-check.mjs';

const games=[0,3,4,5,6,7,8,10,13];
let frames=0;
// Reuse the stage as a party does. A full room needs compact seat numbers,
// while a smaller group must fit wide names without losing the player's ID.
for(const [W,H,n,me] of [[320,568,12,10],[960,540,4,-1],[1280,720,12,-1]]){
 const {spot,tokens,env}=rig(games[0],{W,H});
 let time=5;
 for(const g of games){
  assert(env.Spot.handles(g),'missing boardwalk view '+g);
  const {s,tick,done}=room(g,n,13+n+g);
  for(const p of s.people)p.name='WWWWWWWW Guest';
  for(const t of [0,50,200,550,900,1250,1625,2200,2700,3400,4200,5100]){
   tick(t);
   const w=s.world,before=JSON.stringify(s),at=g+' at '+t+'ms on '+W+'x'+H;
   spot.frame(time+=.05,{world:w,people:s.people,me,now:w.at,labels:true,phase:'action'});
   assert.equal(JSON.stringify(s),before,'render changed room '+at);
   assert(Object.values(spot.cam.state).every(Number.isFinite),'invalid camera '+at);
   const boxes=[];
   for(const [i,token] of tokens.entries()){
    const p=w.b[i],visible=p&&!p.out&&!p.left&&(me<0||me===i);
    // Getaway Drivers already paints its own kart numbers.
    assert.equal(token.hidden,!visible||g===13,'wrong tag visibility '+i+' in '+at);
    if(!visible)continue;
    const a=spot.cast.seats[i];
    assert(a?.base.visible,'missing actor '+i+' in '+at);
    const [x,y]=spot.project(a.x,a.z,a.y+.35);
    assert(x>=0&&x<=W&&y>=0&&y<=H,'lost actor '+i+' in '+at);
    if(token.hidden)continue;
    assert.equal(token.textContent,me>=0?'YOU':'P'+(i+1)+(n>6?'':' WWWWWWWW'),at);
    const [X,Y]=token.style.transform.match(/-?\d+px/g).map(parseFloat);
    const half=me<0?parseFloat(token.style.maxWidth)/2:25;
    assert(half>0&&X>=half&&X<=W-half,'clipped name '+at);
    const safe=spot.cam.safe;
    assert(Y>=H*safe.top+10&&Y<=H*(1-safe.bottom)-10,'tag inside toolbar '+at);
    assert(spot.labels.some(q=>Math.abs(q.x-X)<=.5&&Math.abs(q.y-Y)<=.5&&q.half>=half),'unreserved tag '+at);
    for(const b of boxes)assert(Math.abs(b.x-X)>=b.half+half||Math.abs(b.y-Y)>=23,'overlapping tags '+at);
    boxes.push({x:X,y:Y,half})
   }
   frames++
  }
  done()
 }
 spot.leave();
 assert(tokens.every(el=>el.hidden&&!el.style.maxWidth),'lingering boardwalk tags')
}
console.log('All 9 boardwalk games passed',frames,'phone and TV frames, safe names, seat visibility and room integrity.');

// Only the last two room ticks can save a press. A new objective or
// a reversal invalidates an old press even if the cooldown just ended.
for(const change of ['same','reverse','order','photo','early','stun']){
 const {s,tick,done}=room(change==='order'?5:change==='photo'?7:0,4);
 done();s.people.forEach(person=>person.bot=false);
 const w=s.world,p=w.b[0],C=globalThis.PartyCore;
 p.wait=change==='early'?.15:.10;
 C.drive(w,0,[1,0],'skill');
 assert.equal(!!p.queuedTap,change!=='early',change);
 if(change==='reverse')C.drive(w,0,[-1,0]);
 if(change==='order')p.served++;
 if(change==='photo')w.shot++;
 if(change==='stun')p.dizzy=.25;
 tick(100);
 assert.equal(!!p.queuedTap,false);
 assert.equal(p.stamp===w.at,change==='same',change);
 const stamp=p.stamp;tick(200);
 assert.equal(p.stamp,stamp,'one press must fire at most once')
}

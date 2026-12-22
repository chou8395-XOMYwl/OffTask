import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival;
function room(g,n=4){
 const s={input:{},people:Array.from({length:n},(_,char)=>({char,name:'Pal'+char}))};
 C.lobby(s,1000);C.intro(s,g,1000);C.update(s,s.until);return s
}
const put=(p,x,z)=>Object.assign(p,{x,z,mx:0,mz:0,vx:0,vz:0});
const tick=(s,ms)=>C.tick(s,s.world.at+ms);
const tap=(w,p)=>C.drive(w,w.b.indexOf(p),[0,0],'skill');
const views=(s,fn)=>[-1,0,s.people.length-1].forEach(i=>fn(C.snapshot(s,i,i===0,s.world.at).world));
// The rescue meter is shared by the boss, TV and private phones.
{
 const s=room(4),w=s.world,b=w.b[w.lead],[a,p,q]=w.b.filter(x=>x!==b);
 put(b,0,0);put(a,0,.25);put(p,2,2);put(q,2,-2);
 a.score=1;a.bag=1;tick(s,50);views(s,v=>assert.equal(C.bellCharge(v),1));
 tick(s,950);put(p,0,-.1);p.score=p.bag=1;tick(s,50);
 views(s,v=>assert.equal(C.bellCharge(v),2));
 tap(w,q);views(s,v=>assert.equal(C.bellCharge(v),0))
}
// A relay is one shared chance to complete the order. Disconnecting,
// serving the drink first, or letting the rally expire cancels the bonus.
for(const mode of ['help','disconnect','served','timeout']){
 const s=room(5),w=s.world,p=w.b[0],q=w.b.find(x=>x!==p&&x.team===p.team);
 const foe=w.b.find(x=>x.team!==p.team);
 put(q,0,0);put(p,.4,.8);put(foe,-.65,0);
 q.started=true;assert(C.shove(w,foe,q));
 assert.equal(C.cupMate(w,p),q);tap(w,p);
 views(s,v=>assert.equal(v.b[0].relaySeat,w.b.indexOf(q)));
 if(mode==='disconnect')s.people[w.b.indexOf(q)].left=true;
 if(mode==='served'){q.served=1;q.score=3}
 if(mode==='timeout'){p.boost=0;tick(s,1650)}
 const dest=w.items[p.table];put(p,dest.x,dest.z);
 const saved=JSON.parse(JSON.stringify(s));tick(s,50);tick(saved,50);
 assert.equal(p.score,3);assert.equal(q.score,mode==='help'||mode==='served'?3:0);
 assert.equal(!!w.relay,mode==='help');
 assert.equal(saved.world.b[w.b.indexOf(q)].score,q.score)
}
// A fake cannot award a catch, and a red drop is still steerable.
{
 const s=room(8),w=s.world,p=w.b[w.lead],q=w.b.find(x=>x!==p);
 put(q,.2,0);w.claw.misses=2;
 C.drive(w,w.lead,[.4,0]);tick(s,50);
 views(s,v=>{assert.equal(v.claw.feintAt,.05);assert.equal(v.claw.phase,'aim')});
 tick(s,650);assert.equal(w.claw.feintAt,.05);assert.equal(w.claw.catches,0);
 tap(w,p);assert.equal(w.claw.phase,'drop');tick(s,800);
 assert.equal(w.claw.phase,'result');tick(s,1450);
 assert(w.claw.faked&&!w.claw.feintAt)
}
// A delayed answer to a planted bump reverses contact. Simultaneous
// taps instead block each other. Seat order, rejoin and TV agree.
for(const attacker of [0,1])for(const delay of [0,250,300]){
 const s=room(30,4),w=s.world,p=w.b[attacker],q=w.b[1-attacker];
 tick(s,4750);const a=w.play;a.angle=a.drift=0;
 tick(s,Math.round((a.end-w.t-.9)*1000));
 for(const body of w.b.slice(2))put(body,-3,1);
 const f=a.flowers[0];put(p,f.x-.45,0);put(q,f.x+.45,0);
 tap(w,p);tick(s,delay);
 views(s,v=>assert.equal(F.games[30].action(v,1-attacker),'Block!'));
 const restored=JSON.parse(JSON.stringify(s));tap(w,q);tap(restored.world,restored.world.b[1-attacker]);
 tick(s,350);tick(restored,350);
 assert.equal(p.shoveBy,delay?1-attacker:undefined);
 assert.equal(q.shoveBy,undefined);assert.equal(q.defended,0);
 assert.equal(restored.world.b[attacker].shoveBy,p.shoveBy);
 assert.equal(p.defended,delay?-1:0)
}
// A planted change of direction draws a swing but grants no immunity.
{
 const s=room(36),w=s.world,p=w.b[w.lead],g=w.b.find(x=>x!==p);
 tick(s,550);tap(w,g);assert.equal(g.tagEnd,0);
 C.drive(w,w.lead,[0,1]);tick(s,200);put(g,p.x+1.55,p.z);g.wait=g.guideUntil=0;
 tap(w,g);C.drive(w,w.lead,[0,-1]);tick(s,50);
 views(s,v=>assert(v.play.juked));assert.equal(g.tagEnd,0);
 assert.equal(w.play.immune,0);assert(!w.play.dodged)
}
// A delayed neutral stomp after wave two must still settle within its
// four seconds, even when a distant player is hit at the outer edge.
{
 const s=room(35,12),w=s.world,b=w.b[w.lead];
 tick(s,10050);tap(w,b);
 views(s,v=>assert(v.play.hang&&!v.play.stripe));
 tick(s,1900);assert.equal(w.play.stage,'result');
 assert.equal(w.play.scores[0]+w.play.scores[1],1)
}
console.log('Six arena updates passed shared TV/Remote snapshots, reversal, rescue, recovery and rejoin.');

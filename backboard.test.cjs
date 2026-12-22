const assert=require('node:assert/strict');const {boardGeometry,backboardContact}=require('./public/physics.js');
for(const pts of [2,4,7]){
 const h={x:0,y:8,z:2.75,r:.6,pts},b=boardGeometry(h),v={x:.3,y:10,z:-1};
 const previous={x:0,y:b.y-.4,z:3.4},next={x:0,y:b.y+.5,z:3.3};
 const hit=backboardContact(previous,next,v,h);assert(hit,'Swept collision missed');assert(hit.v.y<0);assert(hit.p.y<b.y);assert(Math.hypot(...Object.values(hit.v))<Math.hypot(...Object.values(v)));
 assert.equal(backboardContact({...previous,x:2},{...next,x:2},v,h),null);
 assert.equal(backboardContact({...previous,z:b.top+1},{...next,z:b.top+1},v,h),null);
 const rear=backboardContact(next,previous,{x:0,y:-10,z:0},h);assert(rear&&rear.v.y>0);
 assert.equal(backboardContact(previous,{...previous,y:previous.y-.1},{x:0,y:-1,z:0},h),null);
 if(pts<=4){const t=(hit.v.z+Math.sqrt(hit.v.z**2+20*(hit.p.z-h.z)))/10;assert(Math.hypot(hit.p.x+hit.v.x*t-h.x,hit.p.y+hit.v.y*t-h.y)<h.r-.08,'Side-board sweet spot did not return toward basket');}
}
console.log('Passed: swept front/back impacts, board boundaries, no energy gain, and forgiving side-board banks.');

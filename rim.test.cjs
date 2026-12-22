const assert=require('node:assert/strict');const {rimContact}=require('./public/physics.js');
const h={x:0,y:8,z:2.75,r:.6};
assert.equal(rimContact({x:0,y:8,z:2.9},{x:0,y:0,z:-3},h),null);
let hit=rimContact({x:.6,y:8,z:2.92},{x:.4,y:1,z:-3},h);assert(hit);assert(hit.v.z>0);assert(Math.hypot(hit.v.x,hit.v.y,hit.v.z)<Math.hypot(.4,1,-3));
const inner=rimContact({x:.48,y:8,z:2.87},{x:0,y:0,z:-3},h);assert(inner.v.x<0);const outer=rimContact({x:.72,y:8,z:2.87},{x:0,y:0,z:-3},h);assert(outer.v.x>0);
assert.equal(rimContact({x:.6,y:8,z:2.92},{x:0,y:0,z:3},h),null);
console.log('Passed: clean swishes, upward rebounds, energy loss, inner-rim bounce-in, outer-rim bounce-out, no repeated separating collision.');

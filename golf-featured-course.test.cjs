const assert=require('node:assert/strict'),D=require('./public/daily-core'),A=require('./public/golf-gesture');
// Featured practice is available before the ranked transition; rankings keep the published course.
assert.equal(D.course('2026-12-11','links').version,2);
const preview=D.featuredCourse('2026-12-11');assert.equal(preview.title,'Creekside Corner');assert.equal(preview.par,12);assert.deepEqual(preview.holes.map(h=>h.design),['dogwood','bell','azalea']);
let featured=0,mixed=0;
for(let i=0;i<365;i++){
 const date=new Date(Date.UTC(2026,11,12+i)).toISOString().slice(0,10),c=D.strategicCourse(date,'links'),sat=new Date(date+'T12:00:00Z').getUTCDay()===6;
 assert.equal(!!c.featured,sat);assert.deepEqual(c,D.strategicCourse(date,'links'));assert.equal(c.par,sat?12:13);
 if(sat){featured++;assert.deepEqual(c.holes.map(h=>h.design),['dogwood','bell','azalea']);assert.deepEqual(c.holes,D.featuredCourse(date).holes);}else mixed++;
 assert(!D.course(date,'par3').featured);assert(D.course(date,'par3').holes.every(h=>h.par===3));
}
assert.equal(featured,53);assert.equal(mixed,312);
const h=preview.holes[0],pond=h.hazards.find(h=>h.type==='water'),dry=h.routes[1];
assert.equal(D.surface(h,dry.x,dry.y),'fairway','right apron is a genuine dry bailout');
assert.equal(D.surface(h,h.greenCenter.x,h.greenCenter.y-26),'water','left green miss enters the pond');
const start={x:h.greenCenter.x,y:h.greenCenter.y-17},r=D.simulate(h,start,{club:'putter',aim:-Math.PI/2,samples:A.guideTrace(42,'putter')});
assert.equal(r.penalty,1);assert(r.drop);assert(!['water','out'].includes(D.surface(h,r.drop.x,r.drop.y)));assert(Math.hypot(r.drop.x-start.x,r.drop.y-start.y)<12,'drop remains near the crossed bank');
console.log('Featured courses: year-long Saturday schedule, ordered 11–12–13-inspired sequence, stable daily par, independent Par-3 rotation, dry bailout and physical pond/drop passed.');

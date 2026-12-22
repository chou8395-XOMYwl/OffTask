const assert=require('node:assert/strict'),F=require('./public/golf-difficulty'),E=require('./public/golf-engine'),A=require('./public/golf-gesture'),D=require('./public/daily-core'),M=require('./public/golf-modes');
assert.equal(F.modes.pro.tolerance,.75);assert.equal(F.modes.tour.tolerance,.5);
for(const id of Object.keys(E.clubs)){
 const raw=A.replay(A.guideTrace(id==='putter'?22:90,id),id).hit;
 const h=id==='driver'?E.driveStrike(raw):id==='putter'?raw:A.guidedStrike(raw,id,{degrees:90,referenceSpeed:raw.speed});
 assert.strictEqual(F.apply(h,'normal'),h,'Normal is exactly unchanged');
 for(const diff of ['pro','tour']){const centered=F.apply(h,diff);assert.equal(centered.ballMph,h.ballMph);assert.equal(centered.clubheadMph,h.clubheadMph);}
 for(const u of [-6,6]){const base={...h,u,curve:u*.01},pro=F.apply(base,'pro'),tour=F.apply(base,'tour');assert.ok(tour.ballMph<pro.ballMph&&pro.ballMph<base.ballMph);assert.ok(Math.abs(tour.curve)>Math.abs(pro.curve));assert.equal(tour.u,u,'Reported contact remains the measured offset');assert.ok(Math.abs(tour.ballMph/tour.clubheadMph-tour.smashFactor)<1e-8);}
}
for(const mode of Object.keys(M.modes)){const ids=['normal','pro','tour'].map(d=>M.board(mode,d));assert.equal(new Set(ids).size,3);for(const difficulty of ['normal','pro','tour']){assert.deepEqual(M.parseBoard(M.board(mode,difficulty)),{mode,difficulty,controls:'touch'});for(const r of M.rankings(mode,difficulty))assert.ok(difficulty==='normal'?!r.board.endsWith('-pro')&&!r.board.endsWith('-tour'):r.board.endsWith('-'+difficulty));}}
for(const club of D.bag){const raw=A.replay(A.guideTrace(club.base==='putter'?22:90,club.base).map(p=>({...p,r:p.r+10})),club.base).hit;assert.ok(raw);const n=D.strike(club,raw,'normal'),p=D.strike(club,raw,'pro'),t=D.strike(club,raw,'tour');assert.ok(t.efficiency<p.efficiency&&p.efficiency<n.efficiency,club.id);}
console.log('Passed: Normal identity, centered power preserved, 25%/50% tolerance, increasing contact/dispersion penalties for all clubs, honest telemetry, distinct score and metric board IDs.');

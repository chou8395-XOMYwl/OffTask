const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const D=require('./public/daily-core'),E=require('./public/golf-engine'),A=require('./public/golf-gesture');
const env={DailyGolf:D,GolfSwing:E,GolfGesture:A};env.window=env;vm.runInNewContext(fs.readFileSync('public/golf-planner.js','utf8'),env);const estimate=env.GolfPlanner.fullSwingRange;
for(const club of D.bag){for(const difficulty of ['normal','pro','tour'])for(const shape of [-100,0,100]){const result=estimate(club.id,'fairway',difficulty,shape);assert(Number.isFinite(result.total)&&result.total>0,club.id);assert(Number.isFinite(result.carry)&&result.carry>=0);if(club.base==='putter'){assert.equal(result.carry,0);assert.equal(result.total,estimate(club.id,'fairway',difficulty,0).total);}}
 if(club.base!=='putter'){const fair=estimate(club.id),rough=estimate(club.id,'rough'),sand=estimate(club.id,'sand');assert(sand.carry<rough.carry&&rough.carry<fair.carry,'launch lie changes club range');}
}
const before=JSON.stringify(D.practiceCourse('2026-12-11','links'));estimate('driver');assert.equal(JSON.stringify(D.practiceCourse('2026-12-11','links')),before);
console.log('Club range estimates: all 10 clubs, three difficulties, draw/straight/fade, reduced rough/sand carry, straight putting, finite distances and no course mutation passed.');

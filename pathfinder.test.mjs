import assert from 'node:assert/strict';
import {advancedPuzzle,mazeRoute,validRoute,advancedJudge} from './worker/brain-advanced.mjs';
let minDetour=Infinity;
for(let d=0;d<365;d++)for(let i=0;i<5;i++){
 const q=advancedPuzzle('path-audit-'+d,'path',i),count=q.edges.length,edges=q.edges.reduce((n,x)=>n+x.length,0)/2;
 assert(q.fog);assert(q.size>=6);assert(edges-count+1>=4,'multiple independent loops');assert(q.edges.some(x=>x.length===1),'dead ends remain');assert(q.edges.filter(x=>x.length>=3).length>=4,'branching choices');
 assert(validRoute(q,q.answer));assert(q.answer.length<=q.limit&&q.limit<=100);assert.equal(advancedJudge(q,q.answer,0).points,1000);
 const noGate={...q,edges:q.edges.map((ns,a)=>ns.filter(b=>!(q.gate.includes(a)&&q.gate.includes(b))))};assert.equal(mazeRoute(noGate),null,'gate cannot be bypassed');
 const direct=mazeRoute({...q,key:q.start});const detour=q.optimal-direct.length;minDetour=Math.min(minDetour,detour);assert(detour>=2,'key requires a detour');
 assert(q.answer.includes(q.key));assert(q.answer.includes(q.gate[0]));
}
console.log('Pathfinder: 1,825 deterministic solvable mazes; multiple loops, forks, dead ends, required key detours and gates; valid move budgets and consistent 1,000-point optimal scores. Minimum key detour:',minDetour);

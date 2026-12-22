import assert from 'node:assert/strict';
import {brainPuzzle,brainJudge,brainCatalog,brainContentId,practiceBrainPack} from './worker/brain-content.mjs';
import {shapeKey} from './worker/brain-advanced.mjs';
function connected(cells){const seen=new Set([0]),todo=[0];for(const i of todo)cells.forEach((p,j)=>{if(!seen.has(j)&&Math.abs(p[0]-cells[i][0])+Math.abs(p[1]-cells[i][1])===1){seen.add(j);todo.push(j);}});return seen.size===cells.length;}
const logicOrders=new Set();let congruent=0,incongruent=0;
for(let d=0;d<365;d++){
 const seed='2030-'+d,logic=[];
 for(let i=0;i<5;i++){
  const rule=brainPuzzle(seed,'rule',i),props=['shape','color','count','rotation'];
  const valid=props.filter(p=>{const rest=rule.tiles.filter((_,j)=>j!==rule.answer);return rest.every(x=>x[p]===rest[0][p])&&rule.tiles[rule.answer][p]!==rest[0][p];});assert.equal(valid.length,1,'one unambiguous odd-one-out property');
  const rot=brainPuzzle(seed,'rotate',i);assert(rot.options.every(connected));assert(rot.options.every(x=>x.length===rot.cells.length));assert.equal(new Set(rot.options.map(shapeKey)).size,4);
  const q=brainPuzzle(seed,'logic',i);logic.push(q.explanation);assert.equal(brainJudge(q,q.answer,0).points,1000);
 }
 logicOrders.add(logic.join('|').replace(/\d+/g,'#'));
 for(const s of brainPuzzle(seed,'clash',0).schedule)s.ink===s.word?congruent++:incongruent++;
 for(const mode of ['scramble','ladder','trivia']){const pack=practiceBrainPack(seed,mode);assert.equal(new Set(pack.map(brainContentId)).size,5,'practice round repeats');}
}
assert(logicOrders.size>20);assert(congruent>10000&&incongruent>30000);
for(const [word,clue] of brainCatalog('scramble')){assert(/^[A-Z]+$/.test(word));assert(clue.length>3);}
for(const [prompt,...answers] of brainCatalog('trivia')){assert(prompt.length>5);assert.equal(answers.length,4);assert.equal(new Set(answers.map(x=>x.toLowerCase().trim())).size,4,'duplicate choices: '+prompt);}
for(const [path,hints] of brainCatalog('ladder')){assert.equal(hints.length,path.length-2);for(let i=1;i<path.length;i++)assert.equal([...path[i]].filter((x,j)=>x!==path[i-1][j]).length,1);}
const ladder=brainPuzzle('2030-01-01','ladder',0);assert(brainJudge(ladder,ladder.answer,0).details.every(x=>x.includes('✓')));
const seq=brainPuzzle('2030-01-01','sequence',0);assert(brainJudge(seq,seq.answer.slice(0,2),0).details[1].includes('2 / 4'));
console.log('Brainiac audit: 1,825 unambiguous rule grids and connected rotation sets, varied logic order, mixed color signals, 1,095 duplicate-free practice packs, all word/trivia/ladder bank structures, and corrective feedback passed.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import './worker/party-api.mjs';
import './public/party-guide.js';
globalThis.window={};
await import('./public/party-demo.js');

const css=fs.readFileSync(new URL('./public/party-demo.css',import.meta.url),'utf8');
const C=globalThis.PartyCore, demo=window.PartyDemo;
const live=new Set(),examples=new Map();
const actions=new Map([
 [52,'Gust'],[53,['Bounce']],[54,'Dive'],[55,'Pulse'],[56,'Surge'],
 [57,'Pop'],[58,'Zip'],[59,['Left','Middle','Right']],[60,'Dash'],[61,['Pump','Blast']]
]);
let count=0;
for(let n=2;n<=12;n++){
 for(const game of C.pool(n)){
  const room={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{}};
  C.lobby(room,30000);
  assert(C.intro(room,game,30500));
  for(let me=-1;me<n;me++){
   const q=C.snapshot(room,me,me===0,room.since);
   const svg=demo(q);
   assert.match(svg,/^<svg class="partyDemo /);
   assert.doesNotMatch(svg,/NaN|undefined|<script|<foreignObject/);
   assert.equal(svg,demo(q),'replaying an unchanged lesson should not restart its animations');
   if(actions.has(game)){
    const action=actions.get(game);
    const actual=C.festival.games[game].action;
    if(Array.isArray(action))assert.deepEqual(C.festival.games[game].controls,action);
    else assert.equal(typeof actual==='function'?actual(null,me):actual,action);
    for(const label of [action].flat()){
     const button=label==='Pump'?'Pump ×6':label;
     assert(svg.includes('>'+button+'<')||svg.includes('>'+button+'!<'),'Missing action '+game+' '+label);
    }
    for(const beat of ['Start','Input','End'])assert(svg.includes('pd-lesson'+beat));
    if(game===61)assert.equal((svg.match(/class="pd-pumpLevel"/g)||[]).length,6);
   }
   for(const [_,key] of svg.matchAll(/class="(pd-[a-zA-Z]+)"/g))live.add(key);
   const seen=examples.get(game)||'';
   if(!seen.includes(svg))examples.set(game,seen+svg);
   count++
  }
 }
}
assert.equal(examples.size,51);
assert.doesNotMatch(examples.get(59),/Express|Tap twice|Follow X/);
assert.match(examples.get(59),/Tap stop/);
assert.match(examples.get(53),/Wait for gold/);
for(const game of [12,20,23,37]){
 assert(!examples.has(game));
 assert.equal(demo({game,me:-1,sidesBySeat:[0,1]}),'')
}
for(const [g,keys] of [
 [1,['Last intact +5']],[3,['5 sweeps']],[4,['Team Ding','Tag the bag']],
 [5,['Bell 4','Sprint']],[8,['Wake up','Dash!','Grab!']],[13,['Draft to refill']],
 [15,['pd-goldBeat']],[18,['Boost + jump']],[21,['Double wiggle']],[22,['Spot the odd one']],
 [27,['gold mole']],[29,['Help!']],[30,['pd-guardTell','Block!']],[31,['pd-spot']],
 [34,['pd-greenShot','Power!']],[35,['Jump on pink']],[36,['pd-juke','Tag!']],
 [38,['pd-gate','pd-aimHand']],[39,['pd-lateSave']],[43,['Short fuse!']],
 [45,['pd-coneRise','pd-coneDodge','Block!']],[46,['pd-jabL','pd-jabR','pd-guard','+4!']],
 [48,['pd-swimmer','pd-turnBeat']],[49,['pd-placeBeat','pd-boundBeat','pd-flagBeat']],
 [50,['pd-bridgeA','pd-bridgeB','pd-runner']],
 [52,['pd-kiteGlide','pd-blown','pd-lightning']],[53,['pd-bounce','pd-landing','pd-touchGold','60m']],
 [54,['pd-herdWarning','pd-dive','pd-suitcase','pd-robbed']],[55,['pd-field','pd-slingshot','Gold rail']],
 [56,['pd-carve','pd-sails','pd-splashed']],[57,['pd-glint','pd-flower','pd-blasted']],
 [58,['pd-stitch','pd-sew','pd-patch']],[59,['pd-switch','pd-platform','pd-ghost']],
 [60,['pd-firefly','pd-lantern','pd-snatched']],[61,['pd-boilerHeat','pd-pumpLevel','pd-launch','100 m']]
])for(const key of keys)assert(examples.get(g)?.includes(key),'Missing '+key+' in game '+g);
for(const key of live)assert(new RegExp('\\.'+key+'\\b').test(css),key+' is missing its style');
for(const [_,key] of examples.get(61).matchAll(/--fill:(pdPressure[0-5])/g)){
 assert(css.includes('@keyframes '+key+'{'),key+' is missing its movement')
}
for(const [_,key] of css.matchAll(/animation:\s*([\w-]+)/g)){
 if(!['none','var'].includes(key))assert(css.includes('@keyframes '+key+'{'),key+' is missing its movement')
}
console.log('Verified '+count+' TV, host and guest examples for '+examples.size+' games, including '+live.size+' SVG motion classes.');

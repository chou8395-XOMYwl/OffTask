import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import worker from './dist/server/index.js';
for(const path of ['/', '/golf-games.html','/golf.html?mode=drive','/golf.html?mode=wedge&leaderboard=1']){
 const top=await worker.fetch(new Request('https://example.com'+path),{});const html=await top.text();assert(html.includes('id="arc-page"'));assert(html.includes('sound.js?v='));
 const child=await worker.fetch(new Request('https://example.com'+path,{headers:{'Sec-Fetch-Dest':'iframe'}}),{});assert(!(await child.text()).includes('id="arc-page"'));
 const url=new URL(path,'https://example.com');url.searchParams.set('arcframe','1');const flagged=await worker.fetch(new Request(url),{});assert(!(await flagged.text()).includes('id="arc-page"'));
}
const shared={unlock(){},show(){},play(){}};const events={};let contexts=0;const child={window:{parent:{ArcadeSound:shared},AudioContext:class{constructor(){contexts++;}}},document:{readyState:'loading',addEventListener:(type,f)=>events[type]=f}};vm.createContext(child);vm.runInContext(fs.readFileSync('public/sound.js','utf8'),child);assert.equal(child.window.ArcadeSound,shared);assert.equal(contexts,0);for(const type of ['pointerdown','touchend','click','keydown'])assert.equal(events[type],shared.unlock);
console.log('Passed: all public golf/hub routes use persistent shell; frame requests stay unnested; child sound reuses identical parent mixer and forwards gestures without creating an AudioContext.');

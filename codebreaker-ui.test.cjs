const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class El{constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.attrs={};}append(...els){this.children.push(...els);}replaceChildren(...els){this.children=els;}setAttribute(k,v){this.attrs[k]=v;}querySelector(){return this.heading||(this.heading=new El('h2'));}}
const ctx={window:{},document:{createElement:t=>new El(t)}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/brain-extra.js','utf8'),ctx);
const c=new El('section');let sent;ctx.window.BrainExtra.render({q:{kind:'code',guesses:[{guess:[0,1,2,3],exact:2,misplaced:1,marks:['exact','misplaced','exact','absent']}]},c,submit:x=>sent=Array.from(x)});
const entry=c.children.find(x=>x.className==='code-entry code-tiles'),keys=c.children.find(x=>x.className==='extra-keypad');
const button=name=>c.children.find(x=>x.textContent===name);
assert.deepEqual(entry.children.map(x=>x.textContent),['1 ✓','—','3 ✓','—']);
button('Check code').onclick();assert.equal(sent,undefined);
keys.children[4].onclick();keys.children[5].onclick();button('Undo').onclick();button('Undo').onclick();button('Undo').onclick();assert.deepEqual(entry.children.map(x=>x.textContent),['1 ✓','—','3 ✓','—']);
keys.children[1].onclick();keys.children[1].onclick();button('Check code').onclick();assert.deepEqual(sent,[0,1,2,1]);
console.log('Codebreaker UI: exact slots retained, remaining slots filled in order, repeats allowed, incomplete checks blocked and Undo preserves exact matches.');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './public/party-core.js';
import './public/party-world.js';

const window={};
runInNewContext(readFileSync('public/party-photo.js','utf8'),{window});
const C=globalThis.PartyCore;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const face=p=>'<i class="guestFace" data-player="'+p.char+'"></i>';
function rig(){
 const root={writes:0,html:'',set innerHTML(s){this.writes++;this.html=s},replaceChildren(){this.html=''}};
 let sounds=0;
 const {frame}=window.PartyPhoto.create({root,face,esc,chime:()=>sounds++});
 return {root,frame,sounds:()=>sounds}
}
const people=Array.from({length:12},(_,char)=>({name:char?'Party '+char:'"<script>',char}));
// Exercise every possible crowd size. A spectator, a winner, and a late
// arrival see the same frozen cast. A repeat frame must not replay the shutter.
for(let n=0;n<=12;n++)for(const me of [-1,0,11]){
 const winners=people.slice(0,n).map(p=>p.char);
 const places=people.map((p,i)=>[i/15,i/40,i%2===0]);
 const gains=people.map((p,i)=>i>=n?0:i===0?6:i%2?2:5);
 const shot={winners,places,gains,x:0,z:0,at:1000,shot:4};
 const s={people,me},w={g:7,shot:4,items:[{x:-1}],photo:shot};
 const {root,frame,sounds}=rig(),stamp=JSON.stringify(shot);
 frame(s,w,900);
 assert.equal(root.writes,0);
 frame(s,w,1045);
 const html=root.html;
 assert.match(html,/snapRight/);
 assert.doesNotMatch(html,/<script>|NaN|undefined|Infinity/);
 assert.match(html,/4\/7/);
 assert.equal((html.match(/class="snapActor/g)||[]).length,n);
 assert.equal((html.match(/class="snapCrown/g)||[]).length,+!!n);
 assert.equal((html.match(/\bstriking\b/g)||[]).length,Math.ceil(n/2));
 for(const i of winners)assert.ok(html.includes('data-player="'+i+'"'));
 if(!n)assert.match(html,/Camera shy!/);
 else {
  assert.match(html,me===0?/<b>You<\/b>/:/\&lt;script\&gt;/);
  assert.match(html,/<strong>\+6<\/strong>/)
 }
 frame(s,w,1300);
 assert.equal(sounds(),1);
 assert.equal(root.writes,1);
 assert.equal(stamp,JSON.stringify(shot));
 frame(s,w,2800);
 assert.equal(root.html,'');
 frame(s,w,3800);
 assert.equal(root.writes,1);
 frame(s,{...w,items:[{x:1}],photo:{...shot,at:4000}},4950);
 assert.doesNotMatch(root.html,/snapRight/);
 assert.equal(sounds(),1,'late receivers should not hear a stale shutter');
 frame(s,{g:13},5100);
 assert.equal(root.html,'')
}
// Confirm all seven pictures preserve the pre-transition camera and the
// actual awards even though the ring moves the instant the shutter fires.
for(const count of [2,4,7,12]){
 const s={people:people.slice(0,count),me:-1};
 const w=C.world(s,7,10000);
 const {frame,root,sounds}=rig();
 for(let index=1;index<=7;index++){
  const flash=w.born+w.flash*1000;
  C.tick(s,flash-400);
  const {x,z}=w.items[0],before=w.b.map(p=>p.score);
  Object.assign(w.b[0],{x,z});
  C.drive(w,0,[0,0],'skill');
  C.tick(s,flash);
  assert.equal(w.photo.at,flash);
  assert.equal(w.photo.x,x);assert.equal(w.photo.z,z);
  assert.equal(w.shot,index);
  assert.deepEqual(w.photo.gains,w.b.map((p,i)=>p.score-before[i]));
  frame(s,w,flash+180);
  assert.ok(root.html.includes(index+'/7'));
  assert.ok(root.html.includes('+'+Math.max(...w.photo.gains)));
  assert.equal(sounds(),index)
 }
}
console.log('Photobomb passed all 13 cast sizes on phones and TV, repeated frames, late arrival, and seven live shots per room.');

// The encore uses the shared highlight and starts after the last live shot.
{
 const {frame,root}=rig(),s={people,me:-1};
 const photo={shot:7,at:27000,places:people.map(()=>[0,0,false]),gains:[4],winners:[0]};
 const w={photo,items:[],highlight:{...photo,at:4500,shot:1,winners:[0,1],gains:[4,6]}};
 frame(s,w,27900);
 assert.doesNotMatch(root.html,/snapEncore/);
 frame(s,w,28500);
 assert.match(root.html,/snapEncore/);
 assert.match(root.html,/Photo of the round/);
 assert.match(root.html,/1\/7/);
 assert.equal((root.html.match(/class="snapActor/g)||[]).length,2)
}

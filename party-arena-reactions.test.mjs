// Visual accents and their timestamps must agree on a phone, on a TV,
// and after a reconnect. Drawing should never write to a room snapshot.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival;
let seed=1822;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function room(g,n){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{}};
 C.lobby(s,10000);assert(C.intro(s,g,10000));C.update(s,s.until);
 return s
}
const at=(s,t)=>C.tick(s,s.world.born+Math.round(1000*t));
const tap=(w,i)=>C.drive(w,i,[0,0],'skill');
{
 const s={people:[{},{}]},w=C.world(s,31,1000),a=w.play,j=a.types.indexOf(a.cue,3);
 at(s,a.drop);
 w.b.forEach((p,i)=>Object.assign(p,{x:(j%3-1)*3.4+(i?-.46:.46),z:(Math.floor(j/3)-1)*2.6}));
 tap(w,0);at(s,a.drop+.1);tap(w,1);at(s,a.drop+.3);
 assert(Number.isFinite(a.syncAt));assert(w.b.every(p=>p.syncAt===a.syncAt));
 assert(!w.b.some(p=>p.shoveAt));
}
{
 const s=room(32,3),w=s.world,seat=w.sides.indexOf(1);
 const spot=w.play.cakes.find(c=>c.gold);
 Object.assign(w.b[seat],{x:spot.x,z:spot.z});tap(w,seat);
 assert.equal(w.play.quake.team,1);assert.equal(w.play.extraBite.added,w.play.scores[1]-3);
 assert.match(F.games[32].banner(w),/Team bonus/);
}
{
 const s=room(33,3),w=s.world;
 Object.assign(w.b[0],{x:1,z:0});Object.assign(w.b[1],{x:-1.04,z:0});
 tap(w,0);tap(w,1);at(s,.2);
 assert.equal(w.play.duck.by,1);assert.equal(w.b[0].flash,'Slipped away!');
}
{
 const s=room(38,5),w=s.world;
 for(const i of [0,4]){
  C.drive(w,i,C.putt.vector(0,0));assert(C.putt.strike(w,i,0));
 }
 assert(!w.play.cups[1].aces);
 at(s,.65);
 assert.deepEqual(w.play.cups[1].aces,[0,4]);assert.equal(w.play.history.length,1);
}
{
 const s=room(43,4),w=s.world,a=w.play;
 const banner=()=>F.games[43].banner(w);
 at(s,a.end-.1);
 assert(F.button(w,1,{vector:[1,0]}));
 assert(!banner().includes('to spare'));
 at(s,a.end+.2);assert(!banner().includes('to spare'));
 for(const j of [0,2])assert(F.button(w,j,{vector:[1,0],beat:1,pressedAt:w.born+Math.round(1000*a.end)-35}));
 at(s,a.end+.3);
 assert.match(banner(),/2 tied · 35 ms to spare/);
 for(const i of [-1,0,3])assert.equal(F.games[43].banner(C.snapshot(s,i,false,w.at).world),banner());
}
// Exercise the actual client reveal with public snapshots. Late samples
// can change a print even when their score still rounds to the same value.
{
 const src=readFileSync('public/party.js','utf8'),gallery=src.slice(src.indexOf("let inkKey="),src.indexOf("function arenaHUD("));
 const esc=src.slice(src.indexOf('const esc='),src.indexOf('const btn='));
 const cue={},hint={},skills={},panel={hidden:true};
 let writes=0,html='';
 Object.defineProperty(panel,'innerHTML',{set(v){html=v;writes++}});
 const show=Function('C','panel','cue','hint','skills',esc+gallery+';return inkGallery')(C,panel,cue,hint,skills);
 for(const n of [1,2,5,12]){
  const s=room(44,Math.max(2,n)),w=s.world;
  if(n===1)s.people[1].left=true;
  s.people[0].name='<i>Test</i>';
  s.people.forEach(p=>p.bot=true);
  at(s,23.1);assert(w.play.result);
  const tv=C.snapshot(s,-1,false,w.at);
  const before=JSON.stringify(tv);
  show(tv);
  assert.equal(JSON.stringify(tv),before);
  assert.equal(panel.hidden,false);
  assert(cue.hidden&&hint.hidden&&skills.hidden);
  assert.equal(html.match(/<figure/g).length,Math.max(2,n));
  assert.equal(html.match(/class="inkLine"/g).length,n);
  assert(html.includes('&lt;i&gt;Test&lt;/i&gt;'));
  assert.equal(html.includes('Gold line'),n===1);
  assert(!/NaN|undefined/.test(html));
  const prev=writes;
  show(structuredClone(tv));assert.equal(writes,prev);
  const phone=C.snapshot(s,n-1,true,w.at);
  show(phone);assert(html.includes('inkMe')&&html.includes('>You<'));
  if(n===12){
   for(const p of phone.world.b)p.score=23;
   phone.people[1].left=true;
   phone.world.b[0].paint='.'.repeat(220);
   show(phone);assert(html.includes('No ink'));
   assert.equal(html.match(/inkBest/g).length,11);
   const revised='A..A'+'.'.repeat(216);
   phone.world.b[0].paint=revised;show(phone);
   assert(!html.includes('No ink'));
   assert(html.includes('M1 4.0h0M4 4.0h0'));
  }
 }
}
const ctx=new Proxy({createLinearGradient:()=>({addColorStop() {}}),measureText:t=>({width:t.length*7})},{
 get(o,k){return o[k]??((...xs)=>{for(const x of xs)if(typeof x==='number')assert(Number.isFinite(x),String(k))})}
});
const project=(x,z,y=.14)=>[300+52*x,220+51*z-14*y,52];
let frames=0;
for(const g of [30,31,32,33,34,35,36,38,40,42,43,44,51])for(const n of [2,5,12]){
 const s=room(g,n),w=s.world,game=F.games[g];
 s.people.forEach(p=>p.bot=true);
 for(let k=0;k<game.seconds*20;k+=11){
  at(s,(k+1)/20);
  for(const seat of [-1,n-1]){
   const view=structuredClone(w),before=JSON.stringify(view);
   const canvas={width:seat<0?1280:390,height:seat<0?720:470,getContext:()=>ctx};
   if(g===51)game.drawRace(canvas,view,seat,s.people,false);
   else game.hud(view,seat,{ctx,project,people:s.people,text(){},labels:[]});
   if(g===44&&seat>=0&&view.play.result)game.pad(view,seat,ctx,390,110);
   assert.equal(JSON.stringify(view),before,'render changed game '+g);
   frames++
  }
 }
}
console.log('Arena reactions passed '+frames+' TV and personal frames at 2, 5 and 12 seats.');

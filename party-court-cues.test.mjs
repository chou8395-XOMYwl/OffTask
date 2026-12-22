import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival;
const T=createRequire(import.meta.url)('./public/party-three.js');
function room(g,n){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{}};
 C.lobby(s,10000);assert.ok(C.intro(s,g,10001));C.update(s,s.until);
 s.world.seed=513+g+n;
 F.start(s,s.world);
 return s
}
// Verify the foreground treatment keeps a prop's materials shared within
// the model and leaves the stock material used by the rest of the set intact.
{
 const root=new T.Group(),mat=new T.MeshBasicMaterial();
 const parts=[new T.Mesh(undefined,mat),new T.Mesh(undefined,mat)];
 root.add(...parts);F.foregroundProp(root);
 assert.equal(parts[0].material,parts[1].material);
 assert.notEqual(parts[0].material,mat);
 const shader={vertexShader:T.ShaderLib.basic.vertexShader};
 mat.onBeforeCompile(shader);
 assert.equal(shader.vertexShader,T.ShaderLib.basic.vertexShader);
 parts[0].material.onBeforeCompile(shader);
 assert.match(shader.vertexShader,/#include <project_vertex>\s+gl_Position.z =/);
 assert.equal(parts[0].material.depthTest,true)
}
const paths=[];
let points=[],balance=0,frames=0;
function check(...v){assert.ok(v.every(Number.isFinite))}
function point(x,y){check(x,y);points.push([x,y])}
const noop=()=>{};
const ctx={
 save:()=>balance++,restore:()=>balance--,beginPath(){points=[]},
 moveTo:point,lineTo:point,stroke(){assert.ok(points.length>0);paths.push(points)},
 ellipse(...v){check(...v);points.push(v)},arc(...v){check(...v);points.push(v)},
 closePath:noop,fill:noop,clip:noop,rotate:check,scale:check,translate:point,setLineDash:v=>check(...v),
 set lineWidth(v){assert.ok(Number.isFinite(v)&&v>0)}
};
const actual=(x,z)=>[x,z,1];
function draw(w,i,project=actual){
 paths.length=0;
 F.games[w.g].foreground?.(ctx,w,project,i);
 paths.length=0;
 F.games[w.g].hud(w,i,{ctx,project,text:noop});
 assert.equal(balance,0,'unbalanced canvas state');
 frames++;return paths
}
const reaches=(paths,p,r)=>paths.some(path=>path.length>=48&&
 path.every(([x,z])=>Math.abs(Math.hypot(x-p.x,z-p.z)-r)<1e-5));
// The smaller team has more reach, and an early or duplicate Honk must
// never light up the action button. TV shows both radii on the same pad.
{
 const {world:w}=room(33,3),game=F.games[33],pad={x:0,z:0};
 const i=w.b.findIndex(p=>w.play.sizes[p.team]===1);
 const p=w.b[i];Object.assign(p,{x:1.6,z:0});
 const d=w.play.duck;
 assert.ok(reaches(draw(w,-1),pad,1.51));
 assert.ok(reaches(paths,pad,1.67));assert.ok(reaches(draw(w,i),pad,1.67));
 d.land=w.t+.48;assert.equal(game.inRange(w,i),false);
 d.land=w.t+.47;assert.equal(game.inRange(w,i),true);
 C.drive(w,i,[0,0],'skill');assert.equal(d.claims.length,1);
 assert.equal(game.inRange(w,i),false)
}
{
 const {world:w}=room(36,12);w.play.stage='go';
 assert.ok(reaches(draw(w,-1),w.b[w.lead],w.play.range));
}
// Sample complete games, including re-serves, late bonuses and changing
// goals. TV and remote views use deliberately different perspective scales.
for(const g of [30,31,32,33,34,35,36,39])for(const n of [2,5,12]){
 const s=room(g,n),w=s.world;
 for(const p of s.people)p.bot=true;
 let strokes=0;
 for(let j=0;j<F.games[g].seconds*20;j+=5){
  C.tick(s,w.at+250);
  for(const seat of [-1,w.lead,(w.lead+1)%n]){
   const v=C.snapshot(s,seat,seat>=0,w.at).world,before=JSON.stringify(v);
   strokes+=draw(v,seat,(x,z,y=.14)=>{
    const k=(seat<0?135:29)/(1-z*.034-y*.018);
    return [k*x,k*(z*.83-y*.54),k]
   }).length;
   assert.equal(JSON.stringify(v),before,'render changed state for game '+g)
  }
 }
 assert.ok(strokes,'no projected cues for '+g)
}
console.log(frames,'TV and remote HUD frames across 8 arenas passed, including uneven teams and 12-seat crowds.');

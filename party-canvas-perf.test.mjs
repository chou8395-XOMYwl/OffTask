// Count work rather than timing the machine running the suite.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';

const THREE=createRequire(import.meta.url)('./public/party-three.js');
const C=globalThis.PartyCore;
let width=300,height=150,changes=0,clears=0,depth=0;
const labels=[];
const ctx=new Proxy({
 createRadialGradient(){return {addColorStop(){}}},
 save(){depth++},restore(){assert.ok(depth>0);depth--},
 clearRect(x,y,w,h){assert.equal(depth,0);assert.deepEqual([x,y,w,h],[0,0,width,height]);clears++},
 fillText(text){labels.push(text)}
},{get:(obj,k)=>obj[k]??(()=>{})});
const canvas={
 get width(){return width},set width(v){width=v;changes++},
 get height(){return height},set height(v){height=v;changes++},
 getContext:()=>ctx
};
const env={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
env.window=env;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={group,'),env);
const host={clientWidth:3840,clientHeight:2160,insertBefore(){}};
env.document.createElement=()=>canvas;
const stage=env.PartyFallback(host);
const people=Array.from({length:12},(_,char)=>({char,name:'Player'+char}));
const room={people};C.lobby(room,10000);
const draw=t=>{
 labels.length=0;
 stage.frame(t,{people,world:room.world,me:-1,game:-1,now:10000+t*1000,
  arenaState:{b:room.world.b,f:[]}});
 assert.equal(depth,0);
 if(host.clientHeight)for(const p of people)assert.ok(labels.includes(p.name))
};
for(let i=0;i<120;i++)draw(i/60);
assert.equal(changes,2);assert.equal(clears,119);
host.clientHeight=0;draw(2);
assert.equal(changes,2);assert.equal(clears,119);
host.clientHeight=1440;draw(3);
assert.equal(changes,3);assert.equal(clears,119);
host.clientWidth=390;host.clientHeight=844;draw(4);draw(5);
assert.equal(changes,5);assert.equal(clears,120);
assert.equal(stage.project(0,0)[0],195);

// Hidden scenery stays cached. On reentry even a static child must inherit
// all parent and local transforms that changed while it was off stage.
const scene=new THREE.Scene(),group=env.PartyArt.group;
const parent=group(scene,1),roomSet=group(parent,2),item=group(roomSet,3);
const prop=new THREE.Object3D();
item.add(prop);
let visits=0;
prop.updateMatrixWorld=function(force){visits++;THREE.Object3D.prototype.updateMatrixWorld.call(this,force)};
scene.updateMatrixWorld();
assert.equal(visits,1);assert.equal(prop.matrixWorld.elements[12],6);
roomSet.visible=false;
parent.position.x=7;item.position.x=8;
for(let i=0;i<120;i++)scene.updateMatrixWorld(true);
assert.equal(visits,1);
roomSet.visible=true;scene.updateMatrixWorld();
assert.equal(visits,2);assert.equal(prop.matrixWorld.elements[12],17);
console.log('TV backing store reused across 120 frames. Resize, 12 labels, hidden branches and reentry passed.');

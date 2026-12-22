const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const gradient={addColorStop(){}};
const canvas=new Proxy({},{get:(_,name)=>name==='createLinearGradient'||name==='createRadialGradient'?()=>gradient:()=>{},set:()=>true});
const nodes=new Map();function node(id){if(!nodes.has(id))nodes.set(id,{textContent:'',style:{},classList:{toggle(){}},hidden:false,addEventListener(){},getContext(){return canvas;}});return nodes.get(id);}
let script=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
script=script.replace('hud();requestAnimationFrame(frame);',`const logs=[];const drawBoard=board,drawBasket=basket,drawBall=ball;
board=h=>{logs.push({type:'board',id:h.i});drawBoard(h)};
basket=h=>{logs.push({type:'rim',id:h.i});drawBasket(h)};
ball=(p,f)=>{logs.push({type:'ball',f});drawBall(p,f)};
globalThis.testGame={start,launch,advance,draw,logs,flights:()=>flights,hoops:()=>hoops(clock)};`);
const ctx={document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:()=>0,setItem(){}},performance:{now:()=>0},requestAnimationFrame(){},ArcadeCourts:require('./public/courts.js'),ArcadePhysics:require('./public/physics.js'),window:{}};
vm.createContext(ctx);vm.runInContext(script,ctx);const g=ctx.testGame;
let checked=0;
for(const x of [100,110,300,310,320]){
 g.start();g.launch([{x,y:480,t:0},{x,y:390,t:50},{x,y:300,t:100}]);let frames=0;
 for(let i=0;i<300;i++){
  g.advance(.005);const f=g.flights()[0];if(!f?.boardHits)continue;
  const p=ctx.ArcadePhysics.position(f,f.age);const h=g.hoops().find(h=>Math.abs(h.x-p.x)<1.1&&p.y>h.y&&p.y<ctx.ArcadePhysics.boardGeometry(h).y);
  if(!h)continue;g.logs.length=0;g.draw();
  const board=g.logs.findIndex(e=>e.type==='board'&&e.id===h.i),ball=g.logs.findIndex(e=>e.type==='ball'&&e.f===f),rim=g.logs.findIndex(e=>e.type==='rim'&&e.id===h.i);
  assert(board<ball,'Backboard painted over rebounding ball');assert(ball<rim,'Hoop should remain in front of a ball behind the rim');frames++;checked++;
 }
 assert(frames>2,'Must verify multiple visible frames after each board impact');
}
console.log(`Passed: ${checked} rebound frames render the ball in front of its backboard and behind the rim, across both side hoops.`);

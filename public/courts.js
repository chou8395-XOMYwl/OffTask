(function(root){
const list=[
{id:'classic',name:'Neon Classic',tag:'THE ORIGINAL',color:'#39efff',accent:'#ff4bda',bg:'#091325',range:[4.7,11],description:'The original arcade. Build a streak as blockers and moving hoops unlock.',rule:'2 / 3 / 9 points · Difficulty rises every 24 points',feature:'Progressive difficulty'},
{id:'moving',name:'Moving Targets',tag:'CHASE THE RIM',color:'#ffd166',accent:'#3cf5d0',bg:'#192218',range:[5,12.7],description:'All three hoops move. Lead your shot and catch a rim on its next pass.',rule:'Every hoop moves · Backboards travel with them',feature:'Three moving hoops'},
{id:'firewall',name:'Firewall',tag:'FIND THE OPENING',color:'#ff549b',accent:'#ffb45c',bg:'#231125',range:[5.5,12.5],description:'Three moving barriers rise and fall. Find a gap or curl around their edges.',rule:'Three blockers · Timed openings · Spin rewards',feature:'Three timed blockers'},
{id:'bank',name:'Bank District',tag:'PLAY THE ANGLES',color:'#80ffb0',accent:'#35bcff',bg:'#08221c',range:[5.4,14.5],description:'Every basket needs a side-wall bounce first. Use the angled walls to send it home.',rule:'Side-wall bounce required · Backboards still work',feature:'Required wall banks',wallRequired:true},
{id:'deep',name:'Deep Space',tag:'GO THE DISTANCE',color:'#b69aff',accent:'#67dcff',bg:'#100e2d',range:[7,17],description:'A longer court, smaller rims, and a drifting deep target. Make every flick count.',rule:'Deep hoops · Smaller rims · Long flicks',feature:'Long-range precision'},
{id:'five',name:'Five Alive',tag:'PICK YOUR SHOT',color:'#ffad66',accent:'#79faff',bg:'#201523',range:[5,14.5],description:'Five hoops, two moving outer targets, and a deep center shot. Lead the moving rims and keep switching lanes.',rule:'2 / 3 / 4 / 5 / 9 points · Moving outer hoops',feature:'Five hoops · Moving targets',points:'2 / 3 / 4 / 5 / 9 PTS'}
];
const classic=[{h:[[-2.65,5.8,2,.64],[3.25,8.2,4,.59],[0,11,9,.54]],d:[]},{h:[[-2.65,5.8,2,.64],[3.25,8.2,4,.59],[0,11,9,.54]],d:[[0,6.3,4.2,.40,0]]},{h:[[-2.65,5.8,2,.62,.18],[3.15,8.2,4,.57,.3],[0,11,9,.52,.55]],d:[[0,6.3,4.2,.38,.45]]},{h:[[-2.6,5.8,2,.62,.25],[3.05,8.2,4,.57,.4],[0,11,9,.52,.7]],d:[[-.7,6.6,4,.35,.45],[.7,9.2,4,.32,.4]]},{h:[[-2.6,5.8,2,.60,.35],[3.05,8.2,4,.55,.45],[0,11,9,.50,.85]],d:[[0,6.6,4,.35,.7],[0,9.2,4,.32,.6]]}];
list.push(
{id:'cornhole',precision:true,name:'Cornhole',tag:'TOSS · SLIDE · SINK',color:'#ffd294',accent:'#78f1e2',bg:'#2c211a',description:'Soft bags, a sloped board and a three-point hole. Slide in or nudge another bag.',rule:'11 starting bags · Board 1 · Hole 3 · Every 3 hole-ins +1 bag',points:'11 STARTING BAGS'},
{id:'skee',precision:true,name:'Skee-Ball',tag:'ROLL THE RAMP',color:'#ffbd75',accent:'#83edff',bg:'#2c2019',description:'Roll up the ramp into five scoring rings. Roll or bounce into open scoring pockets.',rule:'11 balls · Ramp launch · 2 / 4 / 6 / 9 points',points:'11 BALLS'},
{id:'cups',precision:true,name:'Cup Toss',tag:'SINK THE RACK',color:'#ff70b2',accent:'#ffd16a',bg:'#21142c',description:'Ten cups in a pong rack. Bounce off the table or toss directly in. Clear every cup to earn a new rack and bonus balls: +10, +9, +8…',rule:'11 starting balls · Rack bonuses · No timer',points:'11 STARTING BALLS'},
{id:'net',precision:true,name:'Net Bounce',tag:'BOUNCE TO SCORE',color:'#ffe07b',accent:'#65f4e2',bg:'#152b26',description:'Drive a ball into a spring net and rebound, bounce or roll into scoring pockets.',rule:'11 shots · Net bounce required · 3 / 6 / 9 points',points:'11 SHOTS'},
{id:'disc',precision:true,name:'Disc Golf',tag:'FIND YOUR FLIGHT',color:'#82edbc',accent:'#c3b1ff',bg:'#102b25',description:'Shape a disc past the sideline tree into chain baskets. Longer throws pay more.',rule:'11 throws · Gesture curve · 3 / 6 / 9 points',points:'11 THROWS'});
const get=id=>list.find(c=>c.id===id)||list[0];
function layout(id,stage,t){let hs=[],ds=[];
if(id==='classic'){const s=classic[Math.min(4,stage)];hs=s.h.map((v,i)=>[v[0]+(v[4]||0)*Math.sin(t*(.85+i*.19)+i*1.8),v[1],v[2],v[3]]);ds=s.d.map((v,i)=>({x:v[0]+v[4]*Math.sin(t*1.65+i*2.5),y:v[1],h:v[2],w:v[3]}));}
if(id==='moving')hs=[[-2.4+Math.sin(t*1.1)*.95,6.4,2,.65],[2.4+Math.sin(t*.83+1.5)*1.05,9,4,.61],[Math.sin(t*.72+2)*1.75,12,9,.56]];
if(id==='firewall'){hs=[[-3,6.8,2,.68],[3.1,9.2,4,.63],[0,12,9,.57]];ds=[-1.65,0,1.65].map((x,i)=>({x:x+Math.sin(t*.9+i*2)*.65,y:4.7+i*1.05,h:4.4*(1-Math.max(0,Math.min(1,(Math.sin(t*.9+i*2.1)-.5)/.4))),w:.38})).filter(d=>d.h>.12);}
if(id==='bank')hs=[[-1.65,7,2,.73],[1.65,9,4,.70],[0,12,9,.64]];
if(id==='deep')hs=[[-3,9,2,.57],[3.4,13,4,.53],[Math.sin(t*.42)*.65,16,9,.49]];
if(id==='five')hs=[[-1.8,6,2,.66],[1.8,6,3,.64],[-5.4+Math.sin(t*.85)*.55,10,4,.62],[5.4+Math.sin(t*.95)*.55,10,5,.60],[0,14,9,.56]];
const c=get(id),colors=id==='five'?[c.color,c.accent,'#ff72c7','#b89aff','#ffe18e']:[c.color,c.accent,'#ffe18e'];
return {hoops:hs.map((v,i)=>({x:v[0],y:v[1]+(v[2]===9?0:1.2),z:2.75,pts:id!=='five'&&v[2]===4?3:v[2],r:v[3]*(v[2]===9?.92:1),i,col:colors[i],gold:id==='classic'&&stage>0&&i===Math.floor(t/4)%3&&t%4<1.9})),defenders:ds,walls:id==='bank'?[{a:{x:-3.65,y:.5},b:{x:-2.8,y:13.5},height:5.5},{a:{x:3.65,y:.5},b:{x:2.8,y:13.5},height:5.5}]:[]};
}
const api={list,get,layout};if(typeof module!=='undefined')module.exports=api;else root.ArcadeCourts=api;
})(typeof window!=='undefined'?window:this);

// Remote reads are paced from request starts. Exercise slow links without
// real sleeps or timers and exercise the browser wire format against the API.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {partyApi} from './worker/party-api.mjs';
import './public/party-traffic.js';
const C=globalThis.PartyCore;
const phone={partyMode:'remote',phase:'action',me:0,world:{},people:[{},{},{},{}]};
for(const room of [phone,{...phone,phase:'quick',world:null,quick:{}},{...phone,phase:'duel',world:null,duel:{}}]){
 const net=C.traffic.create();net.sample(120);
 net.begin(false,0);
 const dt=net.nextRead(room);
 assert(dt>=70&&dt<110);
 assert(net.blocked(room,20)>0);
 assert.equal(net.blocked(room,dt),0);
 net.begin(false,dt);
 assert(net.blocked(room,450)>0,'Cap at two simultaneous reads');
 assert.equal(net.drive([0,0],[1,0],false,false,0,false),0);
 net.end(false);net.end(false);
 assert(net.delay(room,dt+12,600)<=dt);
 assert(net.nextRead({...room,people:Array(12).fill({})})>=100);
 assert.equal(net.delay({...room,people:[{}, {bot:true}, {left:true}]},100,205),205);
 assert.equal(net.delay({...room,partyMode:'hybrid'},100,205),205);
 assert(net.delay({...phone,world:null,phase:'vote'},100,580)<300);
 assert.equal(net.delay({...phone,availablePlayers:1},100,420),420);
 net.stalled();net.stalled();
 assert(net.nextRead(room)>dt*2);
}
// A Remote player watching public motion can use one extra read slot
// during a slow reply. Faster polling is unnecessary on working links.
const moving=C.menu.filter(g=>C.live.includes(g)&&![38,41,43,59].includes(g));
assert.equal(moving.length,35);
for(const g of [-1,...moving]){
 const room={...phone,phase:g<0?'lobby':'action',world:{g}};
 const net=C.traffic.create();net.sample(120);
 assert.equal(net.nextRead(room),60);
 assert.equal(net.nextRead({...room,directReady:true}),76);
 assert.equal(net.nextRead({...room,people:Array(8).fill({})}),76);
 assert.equal(net.nextRead({...room,people:Array(12).fill({})}),100);
 net.begin(false,0);
 assert(net.blocked(room,58)>0);
 assert.equal(net.blocked(room,60),0);
 net.begin(false,60);
 assert(net.blocked(room,150)>0,'A third read has to wait');
 net.end(false);
 assert.equal(net.delay(room,150,50),1,'An overdue poll resumes when a slot frees up');
 net.end(false);
 net.begin(true,155);
 assert.equal(net.nextRead(room),76,'A local drive already requests the current room');
 net.end(true);
 net.begin(false,350);net.end(false);
 assert.equal(net.nextRead(room),76);
 net.begin(false,430);net.end(false);
 assert.equal(net.nextRead(room),60,'Restore faster reads after input stops');
 net.stalled();
 assert.equal(net.nextRead(room),net.nextRead({...room,directReady:true}));
 assert(net.nextRead(room)>=130);
}
for(const g of [38,41,43,59]){
 const net=C.traffic.create();net.sample(120);
 assert.equal(net.nextRead({...phone,world:{g}}),76);
}
const src=readFileSync('public/party.js','utf8');
const wire=src.slice(src.indexOf('let visibilityStamp='),src.indexOf('// Keep the local queue'));
const hook=src.slice(src.lastIndexOf("document.addEventListener('visibilitychange'"),src.lastIndexOf('})();'));
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
const key=crypto.randomUUID(),friend=crypto.randomUUID();
let time=Date.now(),code;
const oldNow=Date.now;
Date.now=()=>time;
async function request(data){
 const res=await partyApi(new Request('https://example.com/api/party',{method:'POST',body:JSON.stringify({code,...data})}),env);
 assert.equal(res.status,200);
 return res
}
try{
 const state=await (await request({action:'create',partyMode:'remote',key})).json();
 code=state.code;
 await request({action:'join',key:friend,char:1});
 let last,task,onChange,next,releases=0;
 const doc={hidden:false,addEventListener:(name,f)=>{onChange=f}};
 const mocked=(_,options)=>{
  const body=JSON.parse(options.body);last={body,options};
  return task=request(body)
 };
 const api=Function('document','state','key','code','traffic','fetch','schedule','extra',
  'let trial=null,solo=null,keys,stick;const setAxis=()=>{};'+wire+hook+';return remote;'
 )(doc,state,key,code,C.traffic.create(),mocked,d=>next=d,{release:()=>releases++});
 const guest=async()=>(await request({action:'poll',key:friend})).json();
 const press=async hidden=>{doc.hidden=hidden;onChange();await task};
 await api('poll');const first=last.body;
 await press(true);
 assert.equal(releases,1,'release held buttons on hide');
 assert(last.body.hidden&&last.options.keepalive&&last.body.visibilityStamp>first.visibilityStamp);
 assert.equal(next,3000);
 await request(first);
 time+=21000;
 assert((await guest()).host,'Delayed foreground poll cannot strand a hidden host');
 await press(false);
 assert.equal(next,0);
 assert.equal((await api('poll')).host,false);
 assert.equal(last.body.hidden,undefined);
 assert.deepEqual((await guest()).passHostSeats,[{seat:0,join:0}]);
 state.phase='action';state.world={g:43,play:{cue:0,round:2}};
 await api('poll');assert(!last.body.cueEcho);
 state.world.play.cue=1;
 await api('poll');assert.equal(last.body.cueEcho,2);assert.equal(last.body.turn,state.turn);
 // Older Workers still receive their GO echo while deployments roll.
 // A balloon never echoes, even with a running countdown.
 state.world.play.warn=2.3;
 await api('poll');assert.equal(last.body.cueEcho,undefined);
 state.world.play.result=true;
 await api('poll');assert.equal(last.body.cueEcho,undefined);
 state.partyMode='couch';await api('poll');assert.equal(last.body.visibilityStamp,undefined)
 // Exercise the real request builder without passing a preference or a
 // direct ID. An unsupported phone can always join the same party.
 function phone(rtc){
  const start=Function('key','document','globalThis','RTCPeerConnection','traffic','fetch',`
   let state,code='',trial=null;
   ${wire}
   return async (action,fields={})=>{
    state=await remote(action,fields);code=state.code;return state
   }
  `);
  return start(crypto.randomUUID(),{hidden:false},{PartyDirect:{}},rtc,C.traffic.create(),mocked)
 }
 const host=phone(class {}),other=phone(class {}),legacy=phone(undefined);
 const entered=await host('create',{partyMode:'remote'});
 assert(entered.direct?.id);
 const joined=await other('join',{code:entered.code,char:1});
 assert.deepEqual(joined.direct.peers,[{seat:0,id:entered.direct.id}]);
 assert(!(await legacy('join',{code:entered.code,char:2})).direct);
 assert.deepEqual((await host('poll')).direct.peers,[{seat:1,id:joined.direct.id}]);
 assert(!last.body.directId,'no repeated registrations');
 assert(!(await host('partyMode',{partyMode:'couch'})).direct);
 assert(!(await other('poll')).direct);
 await host('partyMode',{partyMode:'remote'});
 assert((await host('poll')).direct);
 assert.equal((await other('poll')).partyMode,'remote'); // Learn of the host's change.
 assert.equal((await other('poll')).direct.peers.length,1);
}finally{Date.now=oldNow;db.close()}
console.log('Bounded Remote reads, visibility delivery, host recovery, and current GO acknowledgements passed.');

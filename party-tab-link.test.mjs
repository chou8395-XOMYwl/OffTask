// Same-origin controller and TV tabs may have no WebRTC route. Exercise a
// real BroadcastChannel and then deterministic disconnect/reorder scenarios.
import {strict as assert} from 'node:assert';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {BroadcastChannel} from 'node:worker_threads';

const script=readFileSync('public/party-link.js','utf8');
const tv=randomUUID(),ids=Array.from({length:12},()=>randomUUID());
const lobby=(room='ABCD',hub=tv,me=-1)=>({code:room,me,link:{
 id:hub,hub:true,peers:ids.map((id,seat)=>({id,seat}))
}});
const phone=(i,room='ABCD',hub=tv,seat=-1)=>({code:room,me:i,link:{
 id:ids[i],hub:false,peers:[{id:hub,seat}]
}});
const move={v:[.5,0],phase:'lobby',n:1,action:'jump'};
function device(channel=BroadcastChannel,rtc,onReceive){
 const env={BroadcastChannel:channel,RTCPeerConnection:rtc,TextEncoder,crypto:{randomUUID},setTimeout,clearTimeout};
 runInNewContext(script,env);
 const seen=[],signals=[];
 const link=env.PartyLink.create({
  receive(seat,data){seen.push([seat,JSON.parse(JSON.stringify(data))]);onReceive?.(seen)},
  async send(message){signals.push(message)}
 });
 return Object.assign(link,{seen,signals})
}
{
 let timer,done;
 const all=new Promise((resolve,reject)=>{
  timer=setTimeout(()=>reject(Error('tab timeout')),2000);
  done=seen=>{if(seen.length===12)resolve()}
 });
 const screen=device(BroadcastChannel,undefined,done),pads=ids.map(()=>device());
 try{
  screen.update(lobby());
  for(let i=0;i<pads.length;i++){
   const p=pads[i];
   p.update(phone(i));p.update(phone(i));
   assert.equal(p.transport,'tab');
   assert.equal(p.push({...move,seat:(i+1)%12,n:i+1}),true)
  }
  await all;
  assert.deepEqual(screen.seen.map(([seat,m])=>[seat,m.n]).sort((a,b)=>a[0]-b[0]),ids.map((_,i)=>[i,i+1]));
  assert.equal(screen.transport,'');
  assert.equal(screen.push(move),false);
  for(const p of pads){assert.equal(p.seen.length,0);assert.equal(p.signals.length,0)}
 }finally{clearTimeout(timer);screen.close();for(const p of pads)p.close()}
}

const tabs=new Set();
class Tab{
 constructor(name){this.name=name;tabs.add(this)}
 postMessage(data){
  assert.equal(typeof data,'string');
  for(const tab of tabs)if(tab!==this&&tab.name===this.name)tab.onmessage?.({data})
 }
 close(){tabs.delete(this)}
}
{
 const p=device(Tab),s=device(Tab),other=device(Tab);
 const host=randomUUID();
 p.update({...phone(4),key:'PRIVATE',pin:'PRIVATE-PIN',voice:{id:'test'}});
 s.update(lobby());other.update(lobby('WXYZ'));
 assert.equal(tabs.size,25);
 for(const tab of tabs)assert(!tab.name.includes('PRIVATE')&&!tab.name.includes('PRIVATE-PIN')&&!tab.name.includes('voice'));
 const old=[...tabs].find(t=>t.onmessage&&t.name.includes(ids[4])&&t.name.includes('ABCD')).onmessage;
 p.push(move);
 assert.deepEqual(s.seen,[[4,move]]);assert.equal(other.seen.length,0);
 assert.equal(p.push({data:'🍊'.repeat(300)}),false);
 for(const data of ['false','null','"{ }"','no JSON','[]'.repeat(900),new ArrayBuffer(10)])old({data});
 assert.equal(s.seen.length,1);
 const shifted=lobby();
 shifted.link.peers=[{id:ids[4],seat:2}];s.update(shifted);
 p.push(move);old({data:JSON.stringify(move)});assert.equal(s.seen.length,1);
 p.update({...phone(4),me:2});p.push(move);
 assert.deepEqual(s.seen.at(-1),[2,move]);
 s.update(lobby('ABCD',host,0));p.push(move);assert.equal(s.seen.length,2);
 p.update(phone(4,'ABCD',host,0));p.push(move);assert.equal(s.seen.length,3);
 p.update(lobby());assert.equal(p.push(move),false);
 s.update(null);other.close();p.close();assert.equal(tabs.size,0);
 assert.equal(p.transport,'');assert.equal(p.push(move),false)
}
{
 class Blocked{constructor(){throw Error('not allowed')}}
 const a=device(Blocked);a.update(phone(1));assert.equal(a.transport,'');assert.equal(a.push(move),false);a.close();
 class Denied extends Tab{postMessage(){throw Error('disabled')}}
 const b=device(Denied);b.update(phone(0));assert.equal(b.push(move),false);b.close()
}
{
 let pc,c;
 class Peer{
  constructor(){pc=this}
  createDataChannel(label){return c={label,readyState:'connecting',sent:[],bufferedAmount:0,send(x){this.sent.push(x)},close(){}}}
  async createOffer(){return {type:'offer',sdp:'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=candidate:42 1 udp 10000 phone.local 3980 typ host\r\n'}}
  async setLocalDescription(value){this.localDescription=value;this.onicecandidate({candidate:null})}
  close(){}
 }
 const p=device(Tab,Peer),s=device(Tab);
 s.update(lobby());p.update(phone(0));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(p.transport,'tab');p.push(move);assert.equal(s.seen.length,1);
 c.readyState='open';c.onopen();assert.equal(p.transport,'rtc');
 p.push(move);assert.equal(c.sent.length,1);assert.equal(s.seen.length,1);
 c.bufferedAmount=5000;assert.equal(p.push(move),false);assert.equal(s.seen.length,1);
 pc.connectionState='disconnected';pc.onconnectionstatechange();
 assert.equal(p.transport,'tab');p.push(move);assert.equal(s.seen.length,2);
 c.onclose();p.push(move);assert.equal(s.seen.length,3);
 p.close();s.close();assert.equal(tabs.size,0)
}
console.log('Passed 12 real same-browser channels, per-room and seat isolation, late delivery, tab cleanup, restricted browsers and single-route WebRTC handoff.');

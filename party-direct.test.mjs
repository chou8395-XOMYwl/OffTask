// The real Direct play client in synthetic browser contexts. Only the
// signaling mailbox, clock and data-channel transport are test doubles.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync('public/party-direct.js','utf8');
const flush=()=>new Promise(done=>setImmediate(done));
const hint={n:3,at:100000,round:99000,phase:'action',turn:4,seq:6,v:[.25,-1],action:''};
function network(n,{rtc=true,hold=false,loseReply=false}={}){
 let now=100000,mid=0;
 const seats=Array.from({length:n},(_,i)=>i),ids=seats.map(()=>randomUUID()).sort();
 const timers=new Set(),pcs=[],mail=[],requests=[],held=[],delivered=new Set();
 const schedule=(fn,ms)=>{const job={fn,at:now+ms};timers.add(job);return job};
 const sdp=pc=>'v=0\r\ns='+pc.index+'\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'+
  'a=candidate:1 1 UDP 100 203.0.113.1 3014 typ srflx\r\n';
 function channel(label,options){
  return {label,...options,readyState:'connecting',bufferedAmount:0,
   send(data){this.other.onmessage?.({data})},
   open(){this.readyState='open';this.onopen?.()},
   close(){this.readyState='closed';this.onclose?.()}}
 }
 function phone(i){
  const received=[],status=[];
  class Peer{
   constructor(){this.owner=i;this.index=pcs.push(this)-1}
   createDataChannel(label,options){this.options=options;return this.ch=channel(label,options)}
   async createOffer(){return {type:'offer',sdp:sdp(this)}}
   async createAnswer(){return {type:'answer',sdp:sdp(this)}}
   async setLocalDescription(desc){this.localDescription=desc;this.onicecandidate?.({candidate:null})}
   async setRemoteDescription(desc){
    this.other=pcs[Number(desc.sdp.match(/^s=(\d+)/m)[1])];
    if(desc.type!=='answer')return;
    const target=this.other;
    if(!target||target.other!==this||target.closed)throw Error('Stale answer');
    target.ch=channel(this.ch.label,this.options);
    target.ch.other=this.ch;this.ch.other=target.ch;
    target.ondatachannel({channel:target.ch});
    this.ch.open();target.ch.open()
   }
   update(value){this.connectionState=value;this.onconnectionstatechange?.()}
   close(){this.closed=true}
  }
  const env={crypto:{randomUUID},Date:{now:()=>now},setTimeout:schedule,clearTimeout:t=>timers.delete(t)};
  if(rtc)env.RTCPeerConnection=Peer;
  runInNewContext(source,env);
  const client=env.PartyDirect.create({
   async exchange({id,ack,out}){
    requests.push({i,id,ack,out});
    if(hold)return new Promise(resolve=>held.push(resolve));
    for(const m of out){
     // A sender's retries use the same sequence number.
     const key=id+':'+m.seq;
     if(delivered.has(key))continue;
     delivered.add(key);
     mail.push({...m,mid:++mid,from:id})
    }
    if(loseReply&&out.length){loseReply=false;throw Error('Simulated lost reply after delivery')}
    for(const m of mail)if(m.to===id&&m.mid<=ack)m.read=true;
    return {inbox:mail.filter(m=>m.to===id&&!m.read).slice(0,24)}
   },
   receive:(seat,msg)=>received.push([seat,structuredClone(msg)]),
   change:s=>status.push({...s})
  });
  return {...client,received,status}
 }
 const phones=seats.map(phone);
 const view=(i,occupants=seats)=>({code:'ROOM',partyMode:'remote',me:occupants.indexOf(i),
  direct:{id:ids[i],peers:occupants.flatMap((j,seat)=>j===i?[]:[{id:ids[j],seat}])}});
 async function advance(ms){
  const until=now+ms;await flush();
  for(;;){
   const job=[...timers].sort((a,b)=>a.at-b.at)[0];
   if(!job||job.at>until)break;
   now=job.at;timers.delete(job);job.fn();await flush()
  }
  now=until
 }
 async function play(ms,active=seats){
  // Keep regular room snapshots arriving, even without signaling.
  for(let left=ms;left>0;left-=100){
   for(const i of active)phones[i].update(view(i));
   await advance(Math.min(100,left))
  }
 }
 function stop(){
  for(const p of phones)p.close();
  assert.equal(timers.size,0);assert(pcs.every(pc=>pc.closed))
 }
 return {phones,pcs,ids,mail,requests,held,play,advance,stop,view}
}
{
 const t=network(12),{phones,pcs,mail,requests}=t;
 await t.play(100);
 // Only three simultaneous outgoing offers per phone before answers arrive.
 for(let i=0;i<12;i++)assert(pcs.filter(pc=>pc.owner===i&&pc.options).length<=3);
 await t.play(5000);
 assert.equal(pcs.length,132);
 assert.equal(mail.filter(m=>m.type==='offer').length,66);
 assert.equal(mail.filter(m=>m.type==='answer').length,66);
 assert(mail.every(m=>m.read&&(m.from<m.to)===(m.type==='offer')));
 assert(requests.every(r=>r.id===t.ids[r.i]&&r.out.length<=11));
 assert(phones.every(p=>p.ready()&&p.status.at(-1).connected===11));
 assert(pcs.every(pc=>pc.ch.ordered===false&&pc.ch.maxRetransmits===0));
 const settled=requests.length;
 await t.play(21000);
 assert.equal(requests.length,settled,'established channels should not poll the mailbox');
 for(const p of phones)assert(p.push(hint));
 for(let i=0;i<12;i++){
  assert.deepEqual(phones[i].received.map(([j])=>j),phones.map((_,j)=>j).filter(j=>j!==i));
  assert(phones[i].received.every(([,m])=>m.n===hint.n))
 }
 // One congested receiver can't block any of the other ten.
 const slow=pcs.find(pc=>pc.owner===0&&pc.other.owner===1);
 slow.ch.bufferedAmount=10000;
 assert(phones[0].push(hint));
 for(let i=1;i<12;i++)assert.equal(phones[i].received.length,i===1?11:12);
 slow.ch.bufferedAmount=0;
 // Bind to the negotiated remote identity. On departure a surviving
 // peer's seat changes, and even a queued message from the leaver dies.
 const target=phones[1],late=slow.other.ch.onmessage;
 target.update(t.view(1,[1,2]));
 assert(!slow.other.ch.onmessage);
 late({data:JSON.stringify(hint)});
 assert.equal(target.received.length,11);
 phones[2].push({...hint,seat:9});
 assert.equal(target.received.length,12);assert.equal(target.received.at(-1)[0],1);
 t.stop()
}
{
 const t=network(2),[a,b]=t.phones;
 await t.play(16500,[1]);
 assert(!b.ready());assert.equal(t.pcs.length,0);
 // Offer arrives after the answerer's initial 15.5 second watch.
 await t.play(5000);
 assert(a.ready()&&b.ready(),'late offer must be picked up by a reserve poll');
 const pc=t.pcs.find(p=>p.owner===0),before=pc.other.ch.onmessage;
 pc.update('disconnected');assert(!a.ready());assert(!a.push(hint));
 pc.update('connected');assert(a.ready());assert(a.push(hint));
 pc.update('failed');pc.other.update('failed');
 await t.play(7000);
 assert(a.ready()&&b.ready());assert(pc.closed&&pc.other.closed);
 before({data:JSON.stringify(hint)});
 assert.equal(b.received.length,1);
 assert(a.push(hint));assert.equal(b.received.length,2);
 const link=t.pcs.find(p=>p.owner===0&&!p.closed);
 link.ch.bufferedAmount=4096;assert(!a.push(hint));link.ch.bufferedAmount=0;
 assert(!a.push({data:'X'.repeat(600)}));
 for(const data of ['{','null','7','[]','"wrong"',new ArrayBuffer(6),' '.repeat(600)+'{}'])
  link.other.ch.onmessage({data});
 assert.equal(b.received.length,2);
 for(let i=0;i<100;i++)a.push(hint);
 assert(b.received.length<=14,'per-peer burst limit');
 const old=link.other.ch.onmessage,count=b.received.length;
 b.update(null);old({data:'{}'});
 assert(!b.ready());assert(!b.push(hint));assert.equal(b.received.length,count);
 t.stop()
}
{
 for(const rtc of [true,false]){
  const t=network(2,{rtc}),[p]=t.phones,s=t.view(0);
  for(const state of [null,{...s,direct:null},{...s,me:-1},{...s,partyMode:'couch'},
     {...s,partyMode:'hybrid'},{...s,direct:{id:s.direct.id,peers:[]}},...(rtc?[]:[s])]){
   p.update(state);await t.advance(200);assert(!p.ready());assert(!p.push(hint))
  }
  assert.equal(t.requests.length,0);assert.equal(t.pcs.length,0);t.stop()
 }
}
{
 const t=network(2,{hold:true}),[a]=t.phones;
 a.update(t.view(0));await t.advance(100);
 assert.equal(t.held.length,1);
 const offer=t.requests[0].out[0];
 a.update({...t.view(0),code:'NEXT'});
 await t.advance(100);
 assert.equal(t.held.length,2);assert(t.pcs[0].closed);
 t.held[0]({inbox:[{mid:1,call:offer.call,from:offer.to,type:'answer',sdp:offer.sdp}]});
 await t.advance(100);
 assert(!t.pcs[1].other);assert(!a.ready());
 a.close();t.held[1]({inbox:[]});await t.advance(5000);
 assert.equal(t.requests.length,2);t.stop()
}
{
 const t=network(2,{loseReply:true});
 await t.play(5000);
 const attempts=t.requests.flatMap(r=>[...r.out]).filter(m=>m.type==='offer');
 assert(attempts.length>=2);
 assert(attempts.every(m=>m.seq===attempts[0].seq&&m.call===attempts[0].call));
 assert.equal(t.mail.length,2);assert.equal(t.pcs.length,2);
 assert(t.phones.every(p=>p.ready()));t.stop()
}
{
 // Phone 2 receives the newcomer 0's offer during setup with 1, a few
 // snapshots before its own room roster lists that new seat.
 const t=network(3),[a,b,c]=t.phones;
 a.update(t.view(0));b.update(t.view(1));c.update(t.view(2,[1,2]));
 await t.advance(500);
 assert(t.mail.some(m=>m.from===t.ids[0]&&m.to===t.ids[2]&&m.read));
 assert.equal(t.pcs.filter(pc=>pc.owner===2).length,1);
 await t.play(2000);
 assert(t.phones.every(p=>p.ready()));assert.equal(t.pcs.length,6);
 assert(a.push(hint));assert.deepEqual(c.received,[[0,hint]]);
 t.stop()
}
{
 // An unresponsive player cannot occupy all offer slots forever.
 const t=network(6),active=[0,4,5];
 await t.play(17000,active);
 assert(!t.phones[0].ready());assert(t.phones[0].push(hint));
 for(const i of [4,5])assert.deepEqual(t.phones[i].received,[[0,hint]]);
 t.stop()
}
console.log('Remote direct channels passed 66 simultaneous pairs, idle signaling, seat changes, stale replies, pressure drops and recovery.');

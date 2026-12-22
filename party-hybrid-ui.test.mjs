import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {partyApi} from './worker/party-api.mjs';
import './public/party-screen.js';
import './public/party-modes.js';

const baseURL='https://example.com';
for(const partyMode of ['couch','remote','hybrid'])for(const me of [-1,0,3]){
 const s={me,partyMode,screenId:11};
 const invite=new URL(PartyModes.link(baseURL,'ROOM',s));
 assert.equal(invite.searchParams.get('room'),'ROOM');
 assert.equal(PartyModes.localTV('ROOM',invite.searchParams),partyMode==='hybrid'&&me===-1?11:0);
 assert.equal(PartyModes.localTV('BOOK',invite.searchParams),0);
 assert.equal(PartyModes.link(baseURL,'ROOM'),baseURL+'/party.html?room=ROOM');
}
for(const tv of ['-1','0','13','1.3','NaN']){
 assert.equal(PartyModes.localTV('ROOM',new URLSearchParams({room:'ROOM',tv})),0)
}

// The screen manager communicates with the real room API here. Only the DOM,
// browser clock and storage are replaced, so a stale private PIN, a different
// lease or a viewer in the wrong room must fail the same way as on a phone.
let time=Date.now(),code;
Date.now=()=>time;
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){const q=db.prepare(sql);return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}}}};
Object.assign(globalThis,{
 window:{},document:{hidden:false,documentElement:{},body:{classList:{toggle(){},contains(){return false}}},addEventListener(){}},
 addEventListener(){},setInterval:()=>1,location:{origin:'https://example.com'}
});
const keys=Array.from({length:6},()=>crypto.randomUUID());
async function call(i,action='poll',args={}){
 const res=await partyApi(new Request(location.origin+'/api/party',{method:'POST',body:JSON.stringify({key:keys[i],code,action,...args})}),env);
 const result=await res.json();
 if(res.status!==200)throw Object.assign(Error(result.error),{status:res.status});
 return result
}
function device(i,overrides={}){
 const nodes={};
 for(const id of ['tvHub','tvAdd','screenSound','goFull','welcomeScreen','connection','screenId','code']){
  nodes[id]={dataset:{},setAttribute(k,v){this[k]=v}}
 }
 const dialog={open:false,html:'',querySelector(){return null},close(){this.open=false}};
 let s;
 const notices=[];
 const btn=(a,t,c='',attr='')=>'<button data-do="'+a+'" '+attr+'>'+t+'</button>';
 const api=PartyScreen.create({
  $:id=>nodes[id]||(dialog.html.includes('id="'+id+'"')?{}:null),btn,dialog,
  modal(html){dialog.open=true;dialog.html=html},cancel:btn('close','Back'),esc:x=>x,
  sound:()=>false,toast:x=>notices.push(x),getState:()=>s,getKey:()=>keys[i],
  remote:(a,d)=>call(i,a,d),send:async(a,d)=>set(await call(i,a,d)),sync:set,...overrides
 });
 function set(next){const prev=s;s=next;api.update(s,prev)}
 return {api,nodes,dialog,notices,set,read:()=>s,poll:async()=>set(await call(i))}
}

// A suspended tab or slow draw can postpone both the watchdog and the
// response. Give the pending reply one tick, then flag a real outage.
{
 const start=time,observer=device(0),interval=globalThis.setInterval;
 let check;
 globalThis.setInterval=fn=>{check=fn;return 1};
 const s={code:'TEST',me:0,people:[{name:'Test'}],phase:'action',partyMode:'remote'};
 observer.set(s);globalThis.setInterval=interval;
 time+=4300;check();assert(observer.nodes.connection.hidden);
 observer.set(s);time+=1250;check();assert(observer.nodes.connection.hidden);
 time+=4500;check();assert(observer.nodes.connection.hidden);
 time+=1250;check();assert(!observer.nodes.connection.hidden);
 observer.set(s);assert(observer.nodes.connection.hidden);
 time=start
}
const host=device(0),guest=device(1),tv=device(2);
tv.api.tvMode();
for(const label of ['display','displayHybrid','linkScreen'])assert(tv.dialog.html.includes('data-do="'+label+'"'));
tv.dialog.close();
const initial=await call(0,'create',{partyMode:'remote'});
code=initial.code;host.set(initial);guest.set(await call(1,'join'));
assert(!host.nodes.tvAdd.hidden&&guest.nodes.tvAdd.hidden);
host.api.showPin();assert.match(host.dialog.html,/tv:mode:hybrid/);assert.doesNotMatch(host.dialog.html,/tv:pin/);
await host.api.action('tv:mode:hybrid');await guest.poll();
assert(!guest.nodes.tvAdd.hidden);
guest.api.showPin();
assert.doesNotMatch(guest.dialog.html,/tv:mode:|tv:pin/);
assert.match(guest.dialog.html,/Ask the host/);

// Pair two rooms in reverse order. An unrelated TV transition must not
// dismiss the second household's invitation or hijack a player's screen.
const pin=async()=>{
 await host.api.action('tv:pin');
 assert.match(host.dialog.html,/One use/);
 return host.dialog.html.match(/#(\d{6})"/)[1]
};
const first=await pin();host.api.action('tv:setup');const second=await pin();
assert.notEqual(first,second);
tv.set(await call(2,'connectScreen',{pin:first}));await host.poll();
assert(host.dialog.html.includes(second));
assert(tv.nodes.tvAdd.hidden&&!tv.nodes.tvHub.hidden);
assert.equal(tv.nodes.code.dataset.display,'TV 1');
assert(tv.nodes.screenId.textContent.includes('TV 1'));
await call(3,'connectScreen',{pin:second});await host.poll();await guest.poll();
assert.match(host.dialog.html,/TV 2 connected/);
assert(!host.dialog.html.includes(second));
assert.equal(host.read().screenId,0);

// A tab can hold a different identity than the one most recently saved
// for this room in local storage. Lose replies after the real poll executes.
function storage(){
 const map=new Map();
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
}
Object.defineProperties(globalThis,{
 localStorage:{value:storage(),configurable:true},
 sessionStorage:{value:storage(),configurable:true}
});
const seat='offtask-seat-'+code,display='offtask-screen-'+code,joined='joined-'+code;
const store=(id,key)=>localStorage.setItem(id,JSON.stringify({key,expires:time+60000}));
function restart(key,losses){
 const requests=[],signup=[];
 const tab=device(5,{
  getKey:()=>key,setKey:k=>{key=k},signup:(...args)=>signup.push(args),
  async remote(action,args){
   requests.push({action,...args});
   const response=await call(5,action,args);
   if(losses.length)throw Object.assign(Error('Lost reply'),{status:losses.shift()});
   return response
  }
 });
 return {...tab,requests,signup,key:()=>key}
}
const poll=key=>({action:'poll',code,key});
store(seat,keys[1]);
const player=restart(keys[5],[undefined]);
const restoring=player.api.resume(code);
assert(player.api.resuming());
await player.api.resume(code);
await restoring;
assert(!player.api.resuming());
assert.deepEqual(player.requests,[poll(keys[1]),poll(keys[1])]);
assert.equal(player.key(),keys[1]);
assert.equal(player.read().me,1);
assert.equal(player.dialog.html,'');
assert(player.nodes.connection.hidden);
assert.deepEqual(player.notices,[]);

// Both reads fail. The retry button must still resolve to this tab's TV 2,
// even though another tab has since stored a valid key for TV 1.
store(display,keys[2]);sessionStorage.setItem(joined,'display');
const screen=restart(keys[3],[503,undefined]);
await screen.api.resume(code,true,true);
assert(!screen.api.resuming()&&screen.dialog.open);
assert.deepEqual(screen.requests,[poll(keys[3]),poll(keys[3])]);
assert.equal(screen.read(),undefined);
const retry=screen.dialog.html.match(/data-do="retrySeat"([^>]*)>/)[1];
const data=Object.fromEntries([...retry.matchAll(/data-(\w+)="([^"]*)"/g)].map(([,k,v])=>[k,v]));
assert.deepEqual(data,{room:code,tv:'1',session:'1'});
await screen.api.resume(data.room,data.tv==='1',data.session==='1');
assert.deepEqual(screen.requests,[poll(keys[3]),poll(keys[3]),poll(keys[3])]);
assert.equal(screen.read().me,-1);
assert.equal(screen.read().screenId,2);
assert(!screen.dialog.open&&screen.nodes.connection.hidden);

// An unknown key receives a real 403. Drop it immediately and offer signup.
store(seat,keys[5]);sessionStorage.setItem(joined,'player');
const invalid=restart(keys[5],[]);
await invalid.api.resume(code,false,true);
assert.deepEqual(invalid.requests,[poll(keys[5])]);
assert.deepEqual(invalid.signup,[[true,code]]);
assert.equal(localStorage.getItem(seat),null);
assert.equal(sessionStorage.getItem(joined),null);
assert.equal(invalid.read(),undefined);
assert.equal(invalid.dialog.html,'');
assert(!invalid.api.resuming());
await guest.api.action('tv:view:2');await host.api.action('tv:view:1');
assert.match(guest.dialog.html,/Watch TV 2/);assert.match(host.dialog.html,/Watch TV 1/);
time+=9000;await tv.poll();await Promise.all([host.poll(),guest.poll()]);
assert.match(guest.dialog.html,/TV 2 is offline/);assert.match(host.dialog.html,/Watch TV 1/);
await call(3);await guest.poll();
assert.match(guest.dialog.html,/Watch TV 2/);
await guest.api.action('tv:view:0');assert.match(guest.dialog.html,/playing on this phone/);
await host.api.action('tv:mode:remote');
assert.match(host.dialog.html,/All TVs will disconnect/);
assert.equal(host.read().partyMode,'hybrid');
await host.api.action('tv:setup');await host.api.action('tv:mode:couch');await host.api.action('tv:apply:couch');
assert.equal(host.read().screens.length,1);
assert.match(host.dialog.html,/replace the current one/);
await pin();time+=300001;await host.poll();
assert.match(host.dialog.html,/PIN expired/);
await host.api.action('tv:mode:remote');await host.api.action('tv:apply:remote');
assert.equal(host.read().partyMode,'remote');assert.doesNotMatch(host.dialog.html,/tv:view:|tv:pin/);
console.log('TV settings passed the host, personal display, independent PIN, resume retry, invalid seat, reconnect, expiry and TV-first flows.');

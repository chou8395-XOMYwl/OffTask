import assert from 'node:assert/strict';
import './public/party-voice.js';

// Exercise the UI with a deterministic media engine. The independent mesh
// suite checks the WebRTC, microphone and signalling paths.
class Surface{
 constructor(){
  this.hidden=true;this.open=false;this.dataset={};this.handlers={};
  this.style={setProperty(){}};
  this.classList={toggle:(name,value)=>{this[name]=value}}
 }
 setAttribute(k,v){this[k]=v}
 addEventListener(name,f){this.handlers[name]=f}
 showModal(){this.open=true}
 close(){this.open=false}
 contains(){return false}
 querySelectorAll(){return []}
 click(voice,peer){
  assert.ok(this.innerHTML.includes('data-voice="'+voice+'"'),voice+' visible');
  return this.handlers.click({target:{closest:()=>({dataset:{voice,peer}})}})
 }
}
const dock=new Surface(),alerts=[];
let dialog,opened=0,attempts=0,stops=0,resumes=0;
globalThis.document={createElement:()=>new Surface(),body:{append:el=>{dialog=el}}};
const off=()=>({status:'off',id:'',muted:true,error:'',blocked:false,peers:[]});
let v=off(),emit;
const set=x=>{v={...v,...x};emit(v)};
globalThis.PartyVoiceMesh={
 create({change}){
  emit=change;
  return {
   state:()=>v,join(){attempts++;set({status:'joining'})},
   leave(){stops++;set(off())},
   mute(muted){set({muted})},
   silence(id,silenced){set({peers:v.peers.map(p=>p.id===id?{...p,silenced}:p)})},
   resume(){resumes++}
  }
 }
};
const voice=PartyVoice.create({
 $:id=>id==='voiceDock'?dock:null,esc:s=>String(s).replaceAll('<','&lt;').replaceAll('"','&quot;'),
 toast:msg=>alerts.push(msg),sheet:()=>'',onOpen:()=>opened++
});
const player={code:'ABCD',me:1,people:[{name:'Host'},{name:'<You>'}],partyMode:'remote'};
voice.update(null);
voice.update({...player,code:''});
voice.update({...player,me:-1});
voice.open();
assert.equal(dock.hidden,true);
assert.equal(opened,0);
for(const partyMode of ['remote','hybrid','couch']){
 voice.update({...player,partyMode});
 assert.equal(dock.hidden,false);
 dock.click('open');
 assert.ok(dialog.open);
 assert.match(dialog.innerHTML,/IP address/);
 assert.match(dialog.innerHTML,/turns on your mic/);
 assert.match(dialog.innerHTML,/Switching away mutes/);
 dialog.click('close');
 assert.ok(!dialog.open)
}
assert.equal(attempts,0);
dock.click('open');dialog.click('join');
assert.equal(attempts,1);
assert.match(dialog.innerHTML,/Joining voice/);
dialog.handlers.cancel();
assert.equal(stops,1);
dialog.close();
dock.click('open');dialog.click('join');dialog.click('close');
assert.equal(stops,2);
assert.ok(!dialog.open);
dock.click('open');dialog.click('join');
set({status:'error',error:'<Denied>'});
assert.match(dialog.innerHTML,/&lt;Denied/);
assert.match(dialog.innerHTML,/Try joining again/);
dialog.click('join');
const peers=Array.from({length:11},(_,i)=>({id:'v'+i,name:'<Guest '+i+'>',connected:i!==4,failed:i===4,muted:false}));
set({status:'live',error:'',muted:false,id:'me',peers});
assert.match(dialog.innerHTML,/10 of 11/);
assert.match(dialog.innerHTML,/Retry audio/);
assert.doesNotMatch(dialog.innerHTML,/<Guest|<You/);
dialog.click('resume');
set({blocked:true});
assert.match(dialog.innerHTML,/Tap to hear/);
dialog.click('resume');
assert.equal(resumes,2);
dialog.click('peer','v2');
assert.equal(v.peers[2].silenced,true);
assert.equal(v.peers.filter(p=>p.silenced).length,1);
dialog.click('peer','v2');
assert.equal(v.peers[2].silenced,false);
set({blocked:false,peers:[],speaking:true});
assert.ok(dock.voicing);
assert.match(dialog.innerHTML,/first!/);
dialog.click('mute');
assert.ok(v.muted&&!dock.voicing);
set({interrupted:true});
assert.match(dialog.innerHTML,/Mic paused/);
assert.match(dialog.innerHTML,/Tap Unmute/);
assert.equal(dock.dataset.notice,'true');
set({interrupted:false});
assert.match(dialog.innerHTML,/Mic muted/);
assert.equal(dock.dataset.notice,'false');
dialog.click('close');
assert.equal(stops,2);
dock.click('mute');
assert.equal(v.muted,false);
set({status:'reconnecting'});
assert.equal(dock.dataset.notice,'true');
voice.update({},true);
assert.equal(stops,2);
voice.update({...player,screenOn:true,partyMode:'hybrid'});
assert.equal(stops,2);
dock.click('open');
dialog.click('leave');
assert.equal(stops,3);
assert.ok(!dialog.open);
assert.equal(dock.hidden,false);
dock.click('open');dialog.click('join');
set({status:'live',muted:false});
voice.update({...player,code:'EFGH'});
assert.equal(stops,4);
assert.equal(v.status,'off');
assert.ok(!dialog.open);
assert.match(dock.innerHTML,/Voice chat/);
voice.update({...player,code:'EFGH',me:-1});
assert.equal(dock.hidden,true);
assert.equal(stops,5);
voice.update(player);voice.leave();
assert.equal(dock.hidden,true);
assert.equal(stops,6);
console.log('Voice UI passed opt-in across three modes, cancellations, full room, errors, audio retry, mute controls, practice, TV and room changes.');

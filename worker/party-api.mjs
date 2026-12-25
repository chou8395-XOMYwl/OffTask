import '../public/party-core.js';
import '../public/party-world.js';
import '../public/party-beats.js';
import '../public/party-taps.js';
import '../public/party-prompts.js';
import '../public/party-teams.js';
import '../public/party-turf.js';
import '../public/party-hide.js';
import '../public/party-dodge.js';
import '../public/party-festival.js';
import '../public/party-weather.js';
import '../public/party-coops.js';
import '../public/party-ballpit.js';
import '../public/party-bigboss.js';
import '../public/party-putt.js';
import '../public/party-volley.js';
import '../public/party-cookie.js';
import '../public/party-feet.js';
import '../public/party-soup.js';
import '../public/party-panic.js';
import '../public/party-paint.js';
import '../public/party-boxing.js';
import '../public/party-rope.js';
import '../public/party-swim.js';
import '../public/party-summit.js';
import '../public/party-buddy.js';
import '../public/party-road.js';
import '../public/party-skyways.js';
import '../public/party-spark.js';
import '../public/party-rush.js';
import '../public/party-starlight.js';
import '../public/party-firefly.js';
import '../public/party-jets.js';
import '../public/party-show.js';
// A tap can overtake another tap, even when both are on time. Keep a
// short *private* trail on the room, never in the broadcast world. Most
// requests only append. On an inversion replay this seat's affected
// strokes, without rewinding the room clock or another player's state.
function timedTap(C,s,i,d,now,game){
 const {seq,pressedAt,vector,button}=d,w=s.world,p=w.b[i],high=p.actionSeq?.skill||0;
 const extra=s.extra??={},histories=extra.tapHistory??={},round=w.play.round??0;
 let log=histories[i];
 if(!log||log.round!==round||log.born!==w.born)
  log=histories[i]={round,born:w.born,floor:high,events:[]};
 const rows=log.events,cut=now-250-w.born;
 if(seq<=log.floor||rows.some(e=>e.seq===seq))return false;
 // Only genuine, recent press times can reopen an earlier gap. Retain
 // the existing clock clamp for new actions from slower connections.
 const timed=Number.isSafeInteger(pressedAt);
 if(seq<high&&(!timed||pressedAt<now-250||pressedAt>now))return false;
 const at=Math.max(0,(timed?Math.min(now,Math.max(now-250,pressedAt)):w.at)-w.born);
 while(rows.length&&(rows[0].at<cut||rows.length>=10))
  log.floor=Math.max(log.floor,rows.shift().seq);
 if(seq<=log.floor)return false;
 const {fields,restore,after}=game.tapReplay;
 let j=rows.findIndex(e=>at<e.at||at===e.at&&seq<e.seq);
 const rewinding=j>=0;
 if(rewinding){
  const prior=rows[j].before;
  const saved=Object.fromEntries(fields.map((k,n)=>[k,prior[n]]));
  restore?.(w,p,saved);
  Object.assign(p,saved)
 }else j=rows.length;
 const stick={mx:p.mx,mz:p.mz,press:p.press};
 rows.splice(j,0,{at,seq,vector,button});
 for(;j<rows.length;j++){
  const e=rows[j];
  e.before=fields.map(k=>p[k]);
  C.drive(w,i,e.vector,'skill',e.at,e.button)
 }
 // The latest stick sequence was acknowledged independently of taps.
 Object.assign(p,stick);
 if(rewinding)after?.(w,p);
 p.actionSeq={...p.actionSeq,skill:Math.max(high,seq)};
 return true
}
export async function partyApi(req,env){
 const C=globalThis.PartyCore,db=env.DB;
 let now=Date.now();
 const ttl=now+7200000;
 const send=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 const error=(error,status=400)=>send({error},status);
 if(req.method!=='POST')return error('Use POST.',405);
 const body=await req.text();if(body.length>8192)return error('Too long.',413);
 let d;try{d=JSON.parse(body)}catch{}
 if(body.length>2600&&d?.action!=='link')return error('Too long.',413);
 if(!d||typeof d!=='object'||typeof d.key!=='string'||!/^[-a-f0-9]{36}$/.test(d.key))return error('Invalid session.');
 const key=d.key,act=d.action,code=d.code;
 function person(){
  const name=String(d.name||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,14);
  const char=Number.isInteger(d.char)&&C.names[d.char]?d.char:0;
  return {key,name:name||C.names[char],char,seen:now,linkId:crypto.randomUUID()};
 }
 // Displays are spectators, never player seats. Only their numbered slots
 // go over the wire. A lost heartbeat releases that phone's controller
 // immediately on expiry, but doesn't make a returning TV re-pair.
 const modes=['couch','remote','hybrid'],limit=12;
 // Direct play is automatic for supported Remote clients. The public
 // handle and the private mailbox are independent of room and voice keys.
 function enableDirect(s,p,id){
  if(typeof id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))return false;
  if(p.directId===id)return true;
  if([...s.people,...(s.resting||[]),p].some(q=>
     [q.key,q.directId,q.directTicket,q.linkId].includes(id)))return false;
  p.directId=id;p.directTicket=crypto.randomUUID();
  return true
 }
 function directInfo(s,mine){
  const live=p=>p?.key&&p.directId&&p.directTicket&&!p.bot&&!p.left&&p.hiddenAt==null&&now-p.seen<=30000;
  if(s.partyMode!=='remote'||!live(mine))return;
  return {id:mine.directId,peers:s.people.flatMap((p,seat)=>
   p!==mine&&live(p)?[{seat,id:p.directId}]:[])}
 }
 const active=tv=>now-tv.seen<8500;
 // Only a phone and the display it controls can exchange data-channel
 // descriptions. Public handles are independent of session keys, seat
 // numbers, TV slots and voice IDs. Remote rooms never advertise a link.
 function hubFor(s,p){
  if(!p?.key||p.left||p.bot||s.partyMode==='remote')return;
  if(s.partyMode==='hybrid')return s.screens.find(tv=>tv.id===p.screenId&&active(tv));
  return s.screens.find(active)||s.people.find(q=>q.key===s.captain)
 }
 function refreshLinks(s){
  let changed=false;
  if(s.partyMode!=='remote')for(const participant of [...s.people,...s.screens]){
   if(participant.key&&!participant.linkId){participant.linkId=crypto.randomUUID();changed=true}
  }
  if(s.linkMail){
   for(const [id,m] of Object.entries(s.linkMail)){
    const p=s.people.find(q=>q.linkId===id);
    if(m.until<=now||hubFor(s,p)?.linkId!==m.hub){
     delete s.linkMail[id];changed=true
    }
   }
   if(!Object.keys(s.linkMail).length)delete s.linkMail
  }
  return changed
 }
 function linkInfo(s){
  if(s.partyMode==='remote')return;
  const tv=s.screens.find(t=>t.key===key&&active(t));
  const mine=tv||s.people.find(p=>p.key===key);
  const hub=tv||hubFor(s,mine);
  if(!hub||!mine)return;
  const peers=[];
  if(hub===mine){
   s.people.forEach((p,seat)=>{
    if(p===hub||hubFor(s,p)!==hub)return;
    const id=p.linkId,m=s.linkMail?.[id];
    peers.push({id,seat,...m?.offer?{offer:{call:m.call,sdp:m.offer}}:{}})
   })
  }else{
   const m=s.linkMail?.[mine.linkId];
   peers.push({id:hub.linkId,seat:s.people.indexOf(hub),...m?.answer?{answer:{call:m.call,sdp:m.answer}}:{}})
  }
  return {hub:hub===mine,id:mine.linkId,peers}
 }
 function signal(s){
  const {to,type,call,sdp}=d;
  const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x);
  const members=[...s.people,...s.screens];
  if(!uuid(to)||!uuid(call)||members.some(p=>p.key===call||p.linkId===call)||!['offer','answer','clear'].includes(type))
   return error('Invalid controller link.');
  const link=linkInfo(s);
  if(!link||link.hub!==(type==='answer')||!link.peers.some(p=>p.id===to))
   return error('Controller pairing changed.',409);
  const id=link.hub?to:link.id,hub=link.hub?link.id:to;
  const phone=s.people.find(p=>p.linkId===id),m=s.linkMail?.[id];
  if(type!=='clear'){
   if(typeof sdp!=='string'||sdp.length>6144||!/^v=0\r?\n/.test(sdp)||/[^\x20-\x7e\t\r\n]/.test(sdp)||
      /\r(?!\n)/.test(sdp)||members.some(p=>p.key&&sdp.includes(p.key))||sdp.match(/^m=/gmi)?.length!==1||
      !/^m=application \d+ (?:UDP\/)?DTLS\/SCTP (?:webrtc-datachannel|\d+)\r?$/m.test(sdp))
    return error('Expected a data-only controller description.');
   // Mirror the client's local-only address filter, including browser
   // mDNS aliases. No public, reflected, or relayed ICE candidates.
   const local=/^(?:(?:[a-z0-9-]+\.)+local\.?|::1|f[cd][0-9a-f]{2}:[0-9a-f:]+|fe[89ab][0-9a-f]:[0-9a-f:]+|(?:10|127)\.\d+\.\d+\.\d+|(?:192\.168|169\.254|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+)$/i;
   const lines=sdp.split(/\r?\n/),candidates=lines.filter(line=>/^a=candidate:/i.test(line));
   if(lines.some(line=>/^c=/i.test(line)&&!['0.0.0.0','::'].includes(line.split(' ')[2])&&!local.test(line.split(' ')[2]))||
      !candidates.length||candidates.some(line=>!/^a=candidate:\S+ 1 (?:udp|tcp) \d+ \S+ \d+ typ host(?: |$)/i.test(line)||!local.test(line.split(' ')[4])))
    return error('Expected local controller candidates.');
  }
  // At most one pending description per seat. Answering replaces the
  // offer. A delayed answer or clear can never consume a replacement.
  if(type==='offer'){
   if(phone.linkCalls?.includes(call))return m?.call===call&&(m.offer===sdp||m.answer)?false:error('Stale controller offer.',409);
   phone.linkCalls=[call,...(phone.linkCalls||[]).slice(0,2)];
   (s.linkMail??={})[id]={hub,call,offer:sdp,until:now+15000}
  }else{
   if(m?.call!==call)return error('Controller call expired.',409);
   if(type==='clear'){
    delete s.linkMail[id];
    if(!Object.keys(s.linkMail).length)delete s.linkMail
   }
   else if(m.answer)return m.answer===sdp?false:error('Controller already answered.',409);
   else s.linkMail[id]={hub,call,answer:sdp,until:now+15000}
  }
  return true
 }
 // A handoff requires a foreground heartbeat within the regular 12s
 // interval plus network slack. Keep suggested recipients in seat order.
 function eligibleHost(s,p){
  return p.key&&p.key!==s.captain&&!p.left&&!p.bot&&
   (s.partyMode!=='remote'||p.hiddenAt==null&&now-p.seen<=15000)
 }
 function successor(s){
  const choices=s.people.filter(p=>eligibleHost(s,p));
  if(s.partyMode==='remote')choices.sort((a,b)=>b.seen-a.seen);
  return choices[0]
 }
 function handoff(s,next){
  s.captain=next?.key||null;
  s.captainSeen=now;
  s.screenPasses=[]
 }
 function displayInfo(s){
  const mine=s.screens.find(tv=>tv.key===key);
  const player=s.people.find(p=>p.key===key);
  const fallback=s.partyMode==='couch'&&s.screens.length?1:0;
  const screenId=mine?.id??(player?player.screenId??fallback:0);
  // A host may have sent multiple invitations. Match each one to its
  // own success notification without putting a PIN in a room snapshot.
  const screens=s.screens.map(tv=>({id:tv.id,on:active(tv),
   ...s.captain===key&&tv.pairId?{pairId:tv.pairId}:{}}));
  const roster=s.partyMode==='remote'&&['lobby','done'].includes(s.phase);
  const passHostSeats=roster&&s.phase==='lobby'&&key===s.captain?
   s.people.flatMap((p,j)=>eligibleHost(s,p)?[{seat:j,join:p.joinRevision??0}]:[]):[];
  return {partyMode:s.partyMode,screens,screenId,screenOn:screens.some(tv=>tv.id===screenId&&tv.on),link:linkInfo(s),direct:directInfo(s,player),
   ...roster?{availablePlayers:[...s.people,...(s.resting||[])].filter(p=>C.readyForRound(s,p,now)).length}:{},
   ...passHostSeats.length?{passHostSeats}:{},
   ...(mine?.createdRoom&&s.phase==='lobby'?{canHostHere:true}:{})}
 }
 function forgetScreen(s,tv){
  s.screens=s.screens.filter(t=>t!==tv);
  // A new household using a vacated slot must not take over a phone.
  for(const p of [...s.people,...(s.resting||[])])if(p.screenId===tv.id)delete p.screenId
 }
 function changeMode(s,mode){
  if(mode===s.partyMode)return;
  if(mode==='remote')s.screens=[];
  if(mode==='couch'){
   const selected=s.people.find(p=>p.key===s.captain).screenId;
   const keep=s.screens.find(t=>t.id===selected&&active(t))||s.screens.find(active)||s.screens[0];
   s.screens=keep?[{...keep,id:1}]:[]
  }
  for(const p of [...s.people,...(s.resting||[])]){
   delete p.screenId;delete p.hiddenAt;delete p.visibility;delete p.directId;delete p.directTicket
  }
  s.screenPasses=[];s.partyMode=mode
 }
 function removeSeat(s,i){
  const seat=s.people[i];
  if(s.phase==='lobby'){
   s.people.splice(i,1);s.world.b.splice(i,1);
  }else{
   seat.left=true;delete seat.key;delete seat.directId;delete seat.directTicket;
   if(s.world?.b[i])s.world.b[i].left=true;
   if(s.phase==='quick'&&s.game===15)C.taps.bridgeLeave(s,i,now)
  }
  if(s.captain===seat.key||!s.people.some(p=>p.key===s.captain)){
   handoff(s,successor(s))
  }
 }
 if(act==='create'){
  const partyMode=d.partyMode??'couch';
  if(!modes.includes(partyMode))return error('Choose a party mode.');
  if(d.tv&&partyMode==='remote')return error('Start a Remote party on your phone.',409);
  await db.prepare('DELETE FROM party_rooms WHERE expires < ?').bind(now).run();
  const s={people:d.tv?[]:[person()],captain:d.tv?null:key,partyMode,
   screens:d.tv?[{id:1,key,seen:now,createdRoom:true,linkId:crypto.randomUUID()}]:[],screenPasses:[],phase:'lobby',captainSeen:now,input:{}};
  if(partyMode==='remote'&&d.directId)enableDirect(s,s.people[0],d.directId);
  C.lobby(s,now);
  for(let n=0;n<6;n++){
   const alphabet='ABCDEFGHJKLMNPQRTUVWXYZ2346789';
   const id=Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>alphabet[b%alphabet.length]).join('');
   const ok=await db.prepare('INSERT OR IGNORE INTO party_rooms VALUES(?,0,?,?) RETURNING code').bind(id,JSON.stringify(s),ttl).first();
   if(ok)return send({...C.snapshot(s,d.tv?-1:0,!d.tv,now),code:id,revision:0,...displayInfo(s)})
  }
  return error('Please retry.',503);
 }
 if(typeof code!=='string'||!/^[A-Z0-9]{4}$/.test(code))return error('Enter the four-character code.');
 // Compare revisions to merge simultaneous joins, votes and timed transitions.
 for(let retry=0;retry<32;retry++){
  const row=await db.prepare('SELECT * FROM party_rooms WHERE code=? AND expires>?').bind(code,now).first();
  if(!row)return error('Room not found or expired.',404);
  const s=JSON.parse(row.state);
  // A phone can arrive while earlier writes are still being merged.
  // Apply its controls to the latest room step, never to an old request time.
  now=Date.now();
  // Upgrade live single-screen rooms in place, including an unused PIN.
  s.partyMode??='couch';
  s.screens??=s.display?[{id:1,key:s.display,seen:s.displaySeen??now}]:[];
  s.screenPasses??=s.screenPass?[s.screenPass]:[];
  delete s.display;delete s.displaySeen;delete s.screenPass;
  s.screenPasses=s.screenPasses.filter(p=>p.host===s.captain&&p.expires>now);
  // During a game the roster is stable, including for a temporarily disconnected
  // player. In a parked lobby silently free long-abandoned seats, newest host last.
  const stale=p=>s.phase==='lobby'&&now-s.since>45000&&p.key!==key&&p.seen!=null&&
   now-p.seen>90000;
  // Background tabs can still reconnect. Reclaim only the oldest hidden
  // seat after 90s when a new arrival needs the last slot. Use the same
  // rule for the character picker and the atomic join.
  const reclaimable=()=>s.phase==='lobby'&&s.partyMode==='remote'&&s.people.length>=limit&&
   !s.people.some(stale)&&s.people.filter(p=>p.hiddenAt!=null&&now-p.hiddenAt>90000)
    .sort((a,b)=>a.hiddenAt-b.hiddenAt)[0];
  if(act==='seats'){
   const idle=reclaimable();
   const taken=s.people.filter(p=>!p.left&&!p.bot&&!stale(p)&&p!==idle).map(p=>p.char);
   return send({partyMode:s.partyMode,taken,playing:s.phase!=='lobby'})
  }
  if(!s.world&&s.phase==='lobby')C.lobby(s,now);
  let i=s.people.findIndex(p=>p.key===key),change=false;
  let privateFields={},tv=s.screens.find(t=>t.key===key);
  // A phone returning after the reconnect window watches the current game
  // from a public view. Its saved key never becomes a TV or a second player.
  const returning=s.resting?.find(p=>p.key===key);
  if(returning&&!['poll','join','leave'].includes(act))return error('You’re back in the next game.',409);
  if(act==='partyMode'){
   if(s.captain!==key)return error('Only the host can change party mode.',403);
   if(s.phase!=='lobby')return error('Change party mode in the plaza.',409);
   if(!modes.includes(d.partyMode))return error('Choose a party mode.');
   changeMode(s,d.partyMode);change=true
  }
  if(act==='viewScreen'){
   if(i<0)return error('Select a screen on your phone.',403);
   if(!Number.isInteger(d.screenId)||d.screenId<0||d.screenId>limit)return error('Choose a phone or TV.');
   if(d.screenId&&!s.screens.some(t=>t.id===d.screenId&&active(t)))return error('That TV is offline. Try another screen.',409);
   s.people[i].screenId=d.screenId;change=true
  }
  if(act==='screenPin'||act==='connectScreen'){
   if(act==='screenPin'&&s.captain!==key)return error('Only the host can pair a screen.',403);
   if(act==='connectScreen'&&i>=0)return error('Use a separate TV tab or browser.',409);
   if(s.partyMode==='remote')return error('Ask the host to switch to Hybrid in the plaza first.',409);
   const hybrid=s.partyMode==='hybrid';
   if(act==='screenPin'){
    if(hybrid&&s.screens.filter(active).length>=limit)return error('All 12 TVs are connected.',409);
    const used=new Set(s.screenPasses.map(p=>p.pin));
    let number=crypto.getRandomValues(new Uint32Array(1))[0]%1000000;
    while(used.has(String(number).padStart(6,'0')))number=(number+1)%1000000;
    const pin=String(number).padStart(6,'0'),pinUntil=now+300000,pinId=crypto.randomUUID();
    // Keep separate invitations for simultaneous household pairings.
    s.screenPasses=hybrid?s.screenPasses.slice(1-limit):[];
    s.screenPasses.push({host:key,pin,pinId,expires:pinUntil});
    privateFields={pin,pinUntil,pinId};change=true
   }else if(!tv){
    const pass=s.screenPasses.find(p=>p.pin===d.pin);
    if(!pass)return error('Request a fresh TV PIN from the host.',403);
    if(!hybrid)s.screens=[];
    if(s.screens.length>=limit){
     // Keep a temporarily disconnected TV until all slots are occupied.
     const oldest=s.screens.reduce((a,b)=>a.seen<=b.seen?a:b);
     if(active(oldest))return error('All 12 TVs are connected.',409);
     forgetScreen(s,oldest)
    }
    let id=1;while(s.screens.some(t=>t.id===id))id++;
    tv={id,key,seen:now,pairId:pass.pinId};
    s.screens.push(tv);s.screens.sort((a,b)=>a.id-b.id);
    s.screenPasses=s.screenPasses.filter(p=>p!==pass);change=true
   }
  }
  // A TV that opened the room may swap its display session for a new
  // player session. A PIN-paired display never has this permission.
  const playHere=act==='playHere';
  if(playHere&&i<0){
   const owner=s.screens.find(t=>t.createdRoom&&t.key===d.displayKey);
   if(!owner||tv)return error('Only the screen that opened this party can host here.',403);
   if(s.phase!=='lobby')return error('Wait until the party returns to the plaza.',409);
   // Persist the swap, join and host change in one room revision. A
   // rejected character pick or full room must keep the TV connected.
   forgetScreen(s,owner);
   s.screenPasses=[];
  }
  if(s.phase==='lobby'&&(act==='join'||playHere||i>=0||tv)){
   for(let j=s.people.length-1;j>=0;j--)if(stale(s.people[j])){removeSeat(s,j);change=true}
   i=s.people.findIndex(p=>p.key===key)
  }
  if((act==='join'||playHere)&&i<0&&!tv&&!returning){
   if(s.phase!=='lobby')return error('Game in progress. Join when the lobby returns.',409);
   if(s.people.length>=limit){
    const idle=reclaimable();
    if(!idle)return error('This party is full.',409);
    removeSeat(s,s.people.indexOf(idle))
   }
   // A replacement may pick the same nickname, seat and character. Bind a
   // pending handoff to this particular arrival without sending a session key.
   const p=person();
   if(s.partyMode==='remote'&&d.directId)enableDirect(s,p,d.directId);
   p.joinRevision=row.revision+1;
   if(playHere)p.screenId=0;
   else if(s.partyMode==='hybrid'&&s.screens.some(t=>t.id===d.screenId&&active(t)))p.screenId=d.screenId;
   if(s.people.some(q=>q.char===p.char)){
    if(d.strict)return send({error:'That character was picked. Choose another friend.',taken:s.people.map(q=>q.char)},409);
    p.char=C.names.findIndex((_,j)=>!s.people.some(q=>q.char===j));
   }
   if(!d.name)p.name=C.names[p.char];
   i=s.people.push(p)-1;s.world.b.push(C.player(i,i+1,true));
   if(playHere||!s.captain){s.captain=key;s.captainSeen=now;}change=true;
  }
  if(i<0&&!tv&&!returning)return error('Join the room first.',403);
  // A hidden Remote tab can keep its reconnect key without renewing
  // the foreground lease that controls hosting and the next lineup.
  const remote=s.partyMode==='remote',player=returning||s.people[i];
  let hidden=remote&&d.hidden===true;
  if(player){
   // A late poll must not undo a more recent hide or foreground signal.
   // Client stamps only order a short burst. All timeouts use room time.
   if(remote){
    const last=player.visibility;
    const stamp=Number.isSafeInteger(d.visibilityStamp)?d.visibilityStamp:null;
    if(last&&now-last.at<5000&&(stamp==null||stamp<=last.stamp))
     hidden=player.hiddenAt!=null;
    else if(stamp!=null&&stamp!==last?.stamp){
     player.visibility={at:now,stamp};change=true
    }
   }
   if(hidden&&player.hiddenAt==null){player.hiddenAt=now;change=true}
   if(!hidden&&player.hiddenAt!=null){
    delete player.hiddenAt;player.seen=now;change=true
   }
   if(!player.seen||now-player.seen>=12000){player.seen=now;change=true}
   // Also handles a mode change or reload without rejoining the party.
   if(remote&&!hidden&&i>=0&&act==='poll'&&d.directId&&d.directId!==player.directId&&
      enableDirect(s,player,d.directId))change=true;
  }
  if(tv&&now-tv.seen>=3000){
   if(!active(tv))tv.linkId=crypto.randomUUID();
   tv.seen=now;change=true
  }
  // Only an active player can claim an expired host seat.
  const captain=s.people.find(p=>p.key===s.captain);
  if(!hidden&&s.captain===key&&now-s.captainSeen>=12000){s.captainSeen=now;change=true}
  if(!hidden&&act!=='leave'&&i>=0&&s.captain!==key&&
     (remote?!C.readyForRound(s,captain,now):now-s.captainSeen>45000)){
   handoff(s,player);change=true
  }
  // If the only phone to return after the party is on the bench, don't
  // strand it on a spectator screen with no host to start a new party.
  if(remote&&returning&&!hidden&&act!=='leave'&&s.phase==='done'&&
     !s.people.some(p=>C.readyForRound(s,p,now))){
   C.lobby(s,now);i=s.people.indexOf(returning);handoff(s,returning);change=true
  }
  if(act==='passHost'){
   if(i<0||key!==s.captain)return error('Only the host can pass control.',403);
   if(!remote||s.phase!=='lobby')return error('Pass control in the Remote plaza.',409);
   const next=Number.isInteger(d.seat)&&s.people[d.seat];
   if(!next||next.char!==d.char||d.join!==(next.joinRevision??0)||!eligibleHost(s,next))
    return error('That player is unavailable. Choose again.',409);
   handoff(s,next);change=true
  }
  const phase=s.phase,from=s.world?.at;
  if(act!=='link'&&C.update(s,now)){
   // A break ending can remove players who left and shift seat numbers.
   i=s.people.findIndex(p=>p.key===key);
   // Short, deterministic projections don't need to contend with a
   // dozen controllers for the room row. Persist every input, transition,
   // lease change and periodic checkpoint. Views still show the current tick.
   if(act!=='poll'||phase!==s.phase||!['action','lobby'].includes(phase)||
      from==null||now-from>=150)change=true
  }
  const panicSeat=remote&&s.game===43&&s.phase==='action'&&s.people[i];
  if(panicSeat&&C.festival.games[43].offer(s.world,panicSeat,now))change=true;
  if(act==='groupPractice'||act==='startScoring'){
   if(i<0||s.captain!==key)return error('Only the host can run group practice.',403);
   if(act==='groupPractice'){
    if(d.phase!=='intro'||d.turn!==s.turn||!C.groupPractice(s,now))
     return error('Practice closed. The round is starting.',409)
   }else if(!s.warmup||s.warmup.id!==d.id||!C.finishPractice(s,now,true))
    return send({error:'That practice has ended.',roundChanged:true},409);
   change=true
  }
  // Even a late Bubble Bump launch (local launch number 1–5) or a
  // retried phone packet must never cross the practice/scoring boundary.
  // A held joystick or brush keeps sending positions as practice expires.
  // Treat an older practice drive as a read so the first such packet can
  // commit the phase change and return the new board without a retry loop.
  const changedPractice=d.warmupId!==s.warmup?.id;
  const lateDrive=changedPractice&&act==='drive'&&d.phase==='action'&&
   Number.isSafeInteger(d.turn)&&d.turn>0&&d.turn<s.turn&&
   typeof d.warmupId==='string'&&/^\d+-\d+$/.test(d.warmupId);
  if(changedPractice&&!lateDrive&&['drive','move','taps','emote'].includes(act))
   return send({error:'That round has changed.',roundChanged:true},409);
  if(act==='resumePractice'){
   if(i<0||s.captain!==key)return error('Only the host can resume.',403);
   if(d.phase!=='intro'||d.turn!==s.turn||!Number.isInteger(d.seat)||!C.resume(s,d.seat,now))
    return error('That practice hold has changed.',409);
   change=true
  }
  if(act==='practice'){
   if(d.phase!=='intro'||d.turn!==s.turn||!C.holdPractice(s,i,now))
    return error('Practice closed. The round is starting.',409);
   change=true
  }
  if(act==='taps'&&C.taps.submit(s,i,d.turn,d.batch,now)){C.update(s,now);change=true}
  if(act==='drive'&&!changedPractice&&!(s.phase==='roulette'&&s.draw&&now>=s.draw.at)&&i>=0&&d.phase===s.phase&&(d.turn==null||d.turn===s.turn)&&(C.plaza(s)||s.phase==='action')){
   // A release can overtake an earlier direction on mobile connections.
   // Accept legacy clients without a sequence until they refresh.
   const p=s.world.b[i],seq=d.seq;
   if(s.game===38&&d.aimX!==undefined&&!C.putt.valid(d.aimX))return error('Aim within the green.');
   if(seq!=null&&(!Number.isSafeInteger(seq)||seq<1))return error('Invalid input sequence.');
   const plazaAction=C.plaza(s)&&typeof d.skill==='string'&&Object.hasOwn(C.plazaDelays,d.skill);
   if(s.phase==='lobby'&&now-s.world.at>=50)s.world.at=now;
   if(s.phase==='action'&&(s.game===41||s.game===43)){
    if((d.skill===true||d.skill==='skill')&&(seq==null||seq>(p.seq||0))){
     if(C.festival.button(s.world,i,d,now,panicSeat)){
      if(seq!=null)p.seq=seq;
      change=true
     }
    }
   }else{
    const controls=s.phase==='action'&&C.festival.games[s.game]?.controls;
    if(controls&&d.button!=null&&(!Number.isInteger(d.button)||d.button<0||d.button>=(s.game===51?4:controls.length)))return error('Invalid button.');
    const newBrush=s.game===44&&d.turn===s.turn&&seq!=null&&seq>(p.seq||0);
    if(seq==null||seq>(p.seq||0)){
     if(!C.drive(s.world,i,d.vector))return error('Invalid direction.');
     if(seq!=null)p.seq=seq;
     change=true
    }
    // An overtaking stick update can supersede the vector, never the tap.
    const tap=plazaAction?d.skill:s.phase==='action'&&(d.skill===true||d.skill==='skill')?'skill':null;
    // A passing item packet must not swallow a delayed drift release.
    const actionKey=s.game===51&&d.button===1?'raceItem':tap;
    const ordered=controls&&C.festival.games[s.game].tapReplay;
    if(tap&&ordered&&seq!=null&&ordered.active(s.world,p)){
     if(!Array.isArray(d.vector)||d.vector.length!==2||!d.vector.every(Number.isFinite))return error('Invalid button direction.');
     if(timedTap(C,s,i,d,now,C.festival.games[s.game]))change=true
    }else if(tap&&(seq==null||seq>(p.actionSeq?.[actionKey]||0))){
     // An unsequenced legacy action cannot participate in a replay.
     if(ordered&&s.extra?.tapHistory)delete s.extra.tapHistory[i];
     if(seq!=null)p.actionSeq={...p.actionSeq,[actionKey]:seq};
     if(s.game===38)C.putt.strike(s.world,i,d.aimX);
     else if(controls){
      // Judge timed strokes, jumps and blocks by the synchronized press.
      // A direction heartbeat may arrive first. Preserve the newer stick.
      const w=s.world,game=C.festival.games[s.game];
      const at=Number.isSafeInteger(d.pressedAt)?Math.min(now,Math.max(now-250,d.pressedAt)):w.at;
      const current=s.game!==49||d.stage==null||d.stage===w.play.round&&d.mode===w.play.mode;
      if(current){
       if(!game.stick&&!C.drive(w,i,d.vector))return error('Invalid button direction.');
       C.use(w,i,tap,Math.max(0,at-w.born),d.button)
      }
     }
     else if(seq!=null&&seq<p.seq&&C.directional(s.world.g)){
      // The other thumb may have turned or lifted while a skill was
      // in flight. Aim the skill at its original heading only. Restoring
      // the newer steering state prevents a delayed dash resuming a run.
      const {mx,mz,dx,dz,press,autoCart,autoBurst}=p;
      if(!C.drive(s.world,i,d.vector,tap))return error('Invalid direction.');
      Object.assign(p,{mx,mz,dx,dz,press});
      if(s.game===0)p.autoCart=autoCart;
      if(s.game===4)p.autoBurst=autoBurst
     }else C.use(s.world,i,tap);
     change=true
    }
    if(newBrush)C.festival.games[44].trace(s.world,i,d.brush,now);
   }
  }
  if(act==='swap'&&s.phase==='lobby'&&i>=0){
   const target=person().char;
   if(s.people.some((p,j)=>j!==i&&p.char===target))return error('Someone already picked this friend.',409);
   if(s.people[i].name===C.names[s.people[i].char])s.people[i].name=C.names[target];
   s.people[i].char=target;change=true
  }
  if(act==='gate'&&i>=0&&(d.turn==null||d.turn===s.turn)&&C.voteAt(s,i,d.value))change=true;
  if(act==='choose'&&key===s.captain&&s.phase==='ballot'){C.pickPortal(s,now);change=true}
  // Recheck every Remote launch, even when nobody has been benched yet.
  if((act==='series'||act==='start')&&key===s.captain&&
     (remote&&s.phase==='lobby'||s.phase==='done'&&(remote||s.resting?.length))){
   C.lineUp(s,now)
  }
  if(act==='series'){
   if(s.captain!==key)return error('Only the host can start.',403);
   if(!['lobby','done'].includes(s.phase)||!C.startSeries(s,d,now))return error('Choose a party length in the plaza.');
   change=true
  }
  if(act==='leave'){
   if(i>=0){removeSeat(s,i);if(s.phase==='intro'&&s.practicing?.length||s.resting?.length&&!s.people.some(p=>p.key))C.update(s,now)}
   if(tv)forgetScreen(s,tv);
   if(returning)s.resting=s.resting.filter(p=>p.key!==key);
   change=true;
  }else if(act==='freePlay'){
   // Only an individual host selection can return to the game shelf.
   // A delayed request must never cancel a scheduled party.
   if(key!==s.captain||i<0)return error('Only the host can choose the game.',403);
   if(s.series||s.game!==d.game||C.plaza(s))return error('Game selection changed.',409);
   C.lobby(s,now);change=true
  }else if(act==='start'||act==='lobby'){
   if(key!==s.captain)return error('Only the host can do that.',403);
   if(act==='start'){
    if(!C.menu.includes(d.game))return error('That game is no longer available. Refresh to see the current games.');
    if(!['lobby','done'].includes(s.phase)||!C.pool(s.people.filter(p=>p.key).length).includes(d.game))return error('Check the player count for this game.');
    s.series=null;
    if(d.intro||d.game!==1)C.intro(s,d.game,now);
    else {s.world=null;C.teams.prepare(s,-1);s.extra=null;C.setup(s,d.game,now)}
   }else C.lobby(s,now);
   change=true;
  }else if(act==='move'&&d.phase===s.phase&&d.turn===s.turn&&i>=0){
   if(!C.accept(s,i,d.value,now)&&s.phase!=='duel')return error('Try a different move.',409);
   C.update(s,now);change=true;
  }else if(act==='emote'&&i>=0&&(s.phase==='lobby'||(['reveal','race','break','done','write','team','draw','vote','bet'].includes(s.phase)&&d.phase===s.phase&&d.turn===s.turn))&&[1,2,3].includes(d.value)){
   if(now-(s.people[i].stamp||0)>750){
    s.people[i].stamp=now;s.people[i].emote=d.value;change=true;
    // Return the accepted boost or jump in this response, without
    // waiting for the next spectator poll to settle the race.
    if(s.phase==='race'&&s.game===18)C.update(s,now)
   }
  }
  if(s.people.some(p=>p.key)&&!s.people.some(p=>p.key&&p.key===s.captain)){
   const next=successor(s);
   if(next||s.captain){handoff(s,next);change=true}
  }
  if(refreshLinks(s))change=true;
  if(act==='link'){
   const result=signal(s);
   if(result instanceof Response)return result;
   if(result)change=true
  }
  if(change){
   const ok=await db.prepare('UPDATE party_rooms SET revision=revision+1,state=?,expires=? WHERE code=? AND revision=? RETURNING revision').bind(JSON.stringify(s),ttl,code,row.revision).first();
   if(!ok)continue;
  }
  if(act==='link')return send({ok:true});
  const bench=s.resting?.find(p=>p.key===key);
  if(bench)privateFields.waitingSeat={name:bench.name,total:bench.total||0};
  return send({...C.snapshot(s,s.people.findIndex(p=>p.key===key),s.captain===key,now),revision:row.revision+Number(change),code,...displayInfo(s),...privateFields});
 }
 return error('Room busy. Retry.',409);
}

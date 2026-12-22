// Private WebRTC signaling. The room simulation never reads the mailboxes.
// When direct audio fails, relay encrypted packets with a short delivery
// window. Only the two phones hold the keys. Displays never enter the call.
export async function partyVoiceApi(req,env){
 const db=env.DB,now=Date.now(),lease=24000;
 const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
 const fail=(error,status=400)=>reply({error},status);
 if(req.method!=='POST')return fail('Use POST.',405);
 const raw=await req.text();
 if(raw.length>98304)return fail('Voice update too large.',413);
 let data;
 try{data=JSON.parse(raw)}catch{}
 const {key,code,id,op,ack=0,muted=true,out=[]}=data||{};
 const uuid=s=>typeof s==='string'&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(s);
 if(!uuid(key)||!uuid(id)||key===id||typeof code!=='string'||!/^[A-Z0-9]{4}$/.test(code)||
    !['join','sync','leave'].includes(op)||typeof muted!=='boolean'||!Number.isSafeInteger(ack)||ack<0||
    !Array.isArray(out)||out.length>24||out.length&&op!=='sync')return fail('Invalid voice session.');
 // Validate and copy only a single audio negotiation or its ICE candidate.
 const signal=m=>{
  const {to,seq,call,type,data}=m||{};
  if(!uuid(to)||to===id||!uuid(call)||!Number.isSafeInteger(seq)||seq<=0)return;
  let clean;
  if(type==='offer'||type==='answer'){
   if(typeof data!=='string'||data.length>16384||!/^v=0\r?\n/.test(data)||!/^m=audio /m.test(data)||
      data.match(/^m=/gm)?.length!==1||data.includes('\0'))return;
   clean=data
  }else if(type==='ice'){
   if(data===null)clean=null;
   else{
    const {candidate,sdpMid,sdpMLineIndex}=data||{};
    if(typeof candidate!=='string'||candidate.length>1600||!/^(?:candidate:[^\r\n]+)?$/.test(candidate)||
       sdpMid!=null&&(typeof sdpMid!=='string'||sdpMid.length>64)||sdpMLineIndex!=null&&sdpMLineIndex!==0)return;
    clean={candidate,sdpMid:sdpMid??null,sdpMLineIndex:sdpMLineIndex??0}
   }
  }else if(type==='relayKey'&&call===id&&typeof data==='string'&&/^[A-Za-z0-9+/]{87}=$/.test(data)){
   clean=data
  }else if(type==='sound'&&call===id&&Number.isSafeInteger(data?.n)&&data.n>0&&
    typeof data.packet==='string'&&/^[A-Za-z0-9+/]{36,2238}={0,2}$/.test(data.packet)){
   clean={n:data.n,packet:data.packet}
  }else if(type==='retry'&&data===null)clean=null;
  else return;
  return {to,seq,audio:type==='sound',body:JSON.stringify({seq,call,type,data:clean})}
 };
 const messages=out.map(signal);
 if(messages.some(q=>!q))return fail('Invalid audio negotiation.');
 const sql=(text,...args)=>db.prepare(text).bind(...args);
 // The private random ticket changes on every new call, even if the same
 // public identifier is later reused. Old envelopes cannot cross sessions.
 const roster=async()=>(await sql(
  "SELECT json_extract(p.value,'$.key') AS owner,json_extract(p.value,'$.name') AS name,"+
  " json_extract(p.value,'$.char') AS avatar,v.peer,v.ticket,v.muted,v.expires FROM party_rooms r"+
  " JOIN json_each(r.state,'$.people') p LEFT JOIN party_voice_members v"+
  " ON v.room=r.code AND v.seat=json_extract(p.value,'$.key') AND v.expires>?"+
  " WHERE r.code=? AND r.expires>? AND json_extract(p.value,'$.key') IS NOT NULL"+
  " AND NOT coalesce(json_extract(p.value,'$.left'),0) AND NOT coalesce(json_extract(p.value,'$.bot'),0)",
  now,code,now).all()).results;
 const prune=()=>[
  sql('DELETE FROM party_voice_members WHERE expires<=?',now),
  sql('DELETE FROM party_voice_mail WHERE expires<=?',now)
 ];
 if(op==='leave'){
  // Works even if the game leave request won the race on pagehide.
  const mine='SELECT ticket FROM party_voice_members WHERE room=? AND seat=? AND peer=?';
  await db.batch([
   sql('DELETE FROM party_voice_mail WHERE sender IN ('+mine+') OR recipient IN ('+mine+')',code,key,id,code,key,id),
   sql('DELETE FROM party_voice_members WHERE room=? AND seat=? AND peer=?',code,key,id),
   ...prune()
  ]);
  return reply({peers:[],inbox:[]})
 }
 let rows=await roster(),my=rows.find(p=>p.owner===key);
 if(!my)return fail('Join the party on your phone first.',403);
 const expired=()=>fail('Voice session ended. Join again to talk.',409);
 if(op==='join'){
  if(rows.some(p=>p.owner===id||p.owner!==key&&p.peer===id))return expired();
  await db.batch([...prune(),sql(
   'INSERT OR IGNORE INTO party_voice_members(room,seat,peer,ticket,muted,expires) VALUES(?,?,?,?,?,?)'+
   ' ON CONFLICT(room,seat) DO UPDATE SET peer=excluded.peer, muted=excluded.muted, expires=excluded.expires,'+
   ' ticket=CASE WHEN peer=excluded.peer THEN ticket ELSE excluded.ticket END'+
   ' WHERE NOT EXISTS (SELECT 1 FROM party_voice_members WHERE room=? AND peer=? AND seat<>?)',
   code,key,id,crypto.randomUUID(),+muted,now+lease,code,id,key)]);
  rows=await roster();my=rows.find(p=>p.owner===key)
 }
 if(!my||my.peer!==id)return expired();
 const other=rows.filter(p=>p.peer&&p.owner!==key);
 const peers=other.map(p=>({id:p.peer,name:p.name,char:p.avatar,muted:!!p.muted}));
 const writes=[];
 if(my.expires-now<lease-6000||my.muted!==+muted){
  writes.push(sql('UPDATE party_voice_members SET muted=?,expires=? WHERE room=? AND seat=? AND ticket=?',
   +muted,now+lease,code,key,my.ticket));
  if(my.expires-now<lease-6000)writes.push(...prune())
 }
 // One bounded batch per sync, addressed only to current consenting peers.
 // Retries are idempotent. An offline seat cannot accumulate unbounded mail.
 const mail=[];
 for(const m of messages){
  const p=other.find(p=>p.peer===m.to);
  if(p&&(!m.audio||!muted))mail.push({recipient:p.ticket,seq:m.seq,payload:m.body,expires:now+(m.audio?1600:lease)})
 }
 if(mail.length)writes.push(sql(
  "INSERT OR IGNORE INTO party_voice_mail(sender,recipient,seq,payload,expires)"+
  " SELECT ?,json_extract(value,'$.recipient'),json_extract(value,'$.seq'),json_extract(value,'$.payload'),json_extract(value,'$.expires')"+
  " FROM json_each(?) WHERE (SELECT count(*) FROM party_voice_mail WHERE sender=?)<384",
  my.ticket,JSON.stringify(mail),my.ticket));
 if(ack&&op==='sync')writes.push(sql('DELETE FROM party_voice_mail WHERE recipient=? AND mid<=?',my.ticket,ack));
 if(writes.length)await db.batch(writes);
 const pending=(await sql(
  'SELECT mid,sender,payload FROM party_voice_mail WHERE recipient=? AND mid>? AND expires>?'+
  ' AND sender IN (SELECT value FROM json_each(?)) ORDER BY mid LIMIT 32',
  my.ticket,ack,now,JSON.stringify(other.map(p=>p.ticket))).all()).results;
 const inbox=[];
 for(const row of pending){
  const from=other.find(p=>p.ticket===row.sender)?.peer;
  if(from)inbox.push({from,mid:row.mid,...JSON.parse(row.payload)})
 }
 const result={peers,inbox};
 // Optional TURN REST credentials. Never embed the shared secret in a client.
 if(op==='join'&&env.PARTY_TURN_SECRET&&env.PARTY_TURN_URLS){
  const urls=env.PARTY_TURN_URLS.split(',').map(x=>x.trim()).filter(x=>/^turns?:[^\s]+$/.test(x));
  if(urls.length){
   const username=Math.floor(now/1000+7200)+':'+id;
   const bytes=new TextEncoder();
   const secret=await crypto.subtle.importKey('raw',bytes.encode(env.PARTY_TURN_SECRET),{name:'HMAC',hash:'SHA-1'},false,['sign']);
   const signature=await crypto.subtle.sign('HMAC',secret,bytes.encode(username));
   result.iceServers=[{urls:'stun:stun.cloudflare.com:3478'},{urls,username,credential:btoa(String.fromCharCode(...new Uint8Array(signature)))}]
  }
 }
 return reply(result)
}

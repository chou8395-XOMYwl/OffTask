// Remote movement uses data channels only. This endpoint exchanges setup
// messages, never moves or scores. Each new session gets a fresh
// private ticket even if the browser reuses a previous public ID.
export async function partyDirectApi(req,env){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 const fail=(error,status=400)=>reply({error},status);
 if(req.method!=='POST')return fail('Use POST.',405);
 const raw=await req.text();
 if(raw.length>112*1024)return fail('Connection update too large.',413);
 let d;
 try{d=JSON.parse(raw)}catch{}
 const {code,key,id,out=[],ack=0}=d||{};
 const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s);
 if(!uuid(key)||!uuid(id)||id===key||typeof code!=='string'||!/^[A-Z0-9]{4}$/.test(code)||
    !Array.isArray(out)||out.length>12||!Number.isSafeInteger(ack)||ack<0)
  return fail('Invalid connection update.');
 const db=env.DB,now=Date.now(),sql=(q,...args)=>db.prepare(q).bind(...args);
 const room=await sql("SELECT json_extract(state,'$.people') AS people,json_extract(state,'$.resting') AS resting"+
  " FROM party_rooms WHERE code=? AND expires>? AND json_extract(state,'$.partyMode')='remote'",code,now).first();
 const people=room?JSON.parse(room.people):[],owner=people.find(p=>p.key===key&&!p.left&&!p.bot);
 if(!owner)return fail('Join the Remote party first.',403);
 const members=people.concat(JSON.parse(room.resting||'[]'));
 const secrets=members.flatMap(p=>[p.key,p.directTicket]).filter(Boolean);
 const live=p=>uuid(p.key)&&!p.left&&!p.bot&&p.hiddenAt==null&&Number.isFinite(p.seen)&&now-p.seen<=30000&&
  uuid(p.directId)&&uuid(p.directTicket)&&!secrets.includes(p.directId);
 if(!live(owner)||owner.directId!==id)return fail('Direct connection changed.',409);
 // UUID-only audio tickets cannot collide with these addresses.
 const address=p=>'direct:'+code+':'+p.directTicket;
 const mine=address(owner),peers=people.filter(p=>p!==owner&&live(p));
 const other=new Map(peers.map(p=>[p.directId,address(p)]));
 const allowed=new Map(peers.map(p=>[address(p),p.directId]));
 const description=s=>{
  if(typeof s!=='string'||s.length>8192||!/^v=0\r?\n/.test(s)||/[^\x20-\x7e\r\n]/.test(s)||
     /\r(?!\n)/.test(s)||secrets.some(k=>s.includes(k)))return false;
  const lines=s.trimEnd().split(/\r?\n/);
  if(lines.some(l=>!/^[a-z]=/.test(l))||lines.filter(l=>l.startsWith('v=')).length!==1)return false;
  const media=lines.filter(l=>l.startsWith('m='));
  if(media.length!==1||!/^m=application \d{1,5} (?:UDP\/|TCP\/)?DTLS\/SCTP (?:webrtc-datachannel|\d+)$/.test(media[0]))return false;
  const candidates=lines.filter(l=>/^a=candidate:/i.test(l));
  return candidates.length>0&&candidates.every(l=>
   /^a=candidate:\S+ 1 (?:udp|tcp) \d+ \S+ \d{1,5} typ (?:host|srflx|prflx|relay)(?: |$)/i.test(l))
 };
 const mail=[],counts=new Map();
 for(const msg of out){
  const {seq,to,call,type,sdp}=msg||{};
  if(!uuid(to)||to===id||!uuid(call)||secrets.includes(call)||!Number.isSafeInteger(seq)||seq<1||
     !(id<to?type==='offer':type==='answer'||type==='retry')||
     (type==='retry'?sdp!=null&&sdp!=='':!description(sdp)))return fail('Invalid data connection.');
  // A peer may have left while a batch was in flight.
  const recipient=other.get(to);
  if(!recipient)continue;
  const ordinal=(counts.get(to)||0)+1;
  counts.set(to,ordinal);
  mail.push({recipient,seq,ordinal,payload:JSON.stringify({call,type,sdp:type==='retry'?'':sdp})})
 }
 const writes=[];
 if(mail.length){
  writes.push(sql("DELETE FROM party_voice_mail WHERE expires<=? AND sender GLOB 'direct:*'",now));
  // Bound each pair separately. A failed connection to one player must
  // never consume the budget for every other player in a 12-seat room.
  writes.push(sql(
   "INSERT OR IGNORE INTO party_voice_mail(sender,recipient,seq,payload,expires)"+
   " SELECT ?,json_extract(m.value,'$.recipient'),json_extract(m.value,'$.seq'),json_extract(m.value,'$.payload'),?"+
   " FROM json_each(?) m WHERE json_extract(m.value,'$.ordinal')+(SELECT count(*) FROM party_voice_mail"+
   " WHERE sender=? AND recipient=json_extract(m.value,'$.recipient'))<=8",
   mine,now+18000,JSON.stringify(mail),mine))
 }
 // Drop acknowledged descriptions immediately. Keeping just the message
 // number until expiry makes a retry safe even after the reply was lost.
 if(ack)writes.push(sql("UPDATE party_voice_mail SET payload='' WHERE recipient=? AND mid<=? AND payload<>''",mine,ack));
 if(writes.length)await db.batch(writes);
 if(!allowed.size)return reply({inbox:[]});
 const rows=(await sql(
  "SELECT mid,sender,payload FROM party_voice_mail WHERE recipient=? AND mid>? AND expires>? AND payload<>''"+
  " AND sender IN (SELECT value FROM json_each(?)) ORDER BY mid LIMIT 24",
  mine,ack,now,JSON.stringify([...allowed.keys()])).all()).results;
 return reply({inbox:rows.map(row=>({mid:row.mid,from:allowed.get(row.sender),...JSON.parse(row.payload)}))})
}

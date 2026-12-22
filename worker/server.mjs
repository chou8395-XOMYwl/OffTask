import {partyVoiceApi} from './party-voice.mjs';
import {partyDirectApi} from './party-direct.mjs';
import {partyApi} from './party-api.mjs';
import '../public/bloom-core.js';
import {brainApi} from './brain-api.mjs';
import {championsResponse} from './champions.mjs';
import {dailyApi} from './daily-api.mjs';
import '../public/golf-difficulty.js';
import '../public/golf-modes.js';
const GolfModes=globalThis.GolfModes;
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
const nickname=value=>String(value||'').trim().replace(/[^\p{L}\p{N} _.-]/gu,'').slice(0,20);
const cookie=req=>(req.headers.get('cookie')||'').match(/(?:^|;\s*)arc_player=([a-f0-9]{64})(?:;|$)/)?.[1];
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
const FIREBASE_KEY='YOUR_FIREBASE_WEB_API_KEY';
const fail=(message,status=401)=>Object.assign(new Error(message),{status});
async function firebaseUser(req){
 const bearer=req.headers.get('authorization');if(!bearer)return null;
 if(!bearer.startsWith('Bearer ')||bearer.length>10000)throw fail('Please sign in again.');
 const token=bearer.slice(7);let claims;
 try{claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw fail('Please sign in again.');}
 if(claims.aud!=='demo-offtask'||claims.iss!=='https://securetoken.google.com/demo-offtask'||claims.exp<=Date.now()/1000||claims.firebase?.sign_in_provider!=='google.com')throw fail('Please sign in with Google again.');
 // Firebase verifies the token server-side, including disabled/deleted users.
 const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+FIREBASE_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw fail('Your Google session has expired. Please sign in again.');
 const user=(await res.json()).users?.[0];
 if(!user||user.localId!==claims.sub||!user.emailVerified||user.disabled)throw fail('Please use a verified Google account.');
 return user.localId;
}
async function guest(req,env){const token=cookie(req);return token?env.DB.prepare('SELECT p.* FROM players p LEFT JOIN google_accounts a ON a.player_id=p.id WHERE p.id=? AND a.player_id IS NULL').bind(await digest(token)).first():null;}
async function player(req,env){
 const uid=await firebaseUser(req);
 if(uid){const p=await env.DB.prepare('SELECT p.*,a.username FROM google_accounts a JOIN players p ON p.id=a.player_id WHERE a.firebase_uid=?').bind(uid).first();if(!p)throw fail('Choose your username on the All games page first.',409);return p;}
 return guest(req,env);
}
const ARCADE_COURTS=['classic','moving','firewall','bank','deep','five','cups','net','disc','skee','cornhole'];
const ROUND_COURTS=[...ARCADE_COURTS,...Object.keys(GolfModes.modes).flatMap(m=>Object.keys(GolfModes.difficulties).flatMap(d=>['touch','motion'].map(c=>GolfModes.board(m,d,c))))];
const COURTS=[...new Set(['bloom',...ROUND_COURTS,...Object.keys(GolfModes.modes).flatMap(m=>Object.keys(GolfModes.difficulties).flatMap(d=>['touch','motion'].flatMap(c=>GolfModes.rankings(m,d,c).map(r=>r.board))))])];
const courtId=value=>value===undefined||value===null?'classic':COURTS.includes(value)?value:null;
async function leaders(env,court,offset=0,limit=26){return (await env.DB.prepare('SELECT p.name,s.best,s.achieved_at FROM all_court_scores s JOIN players p ON p.id=s.player_id WHERE s.court_id=? ORDER BY s.best DESC,s.achieved_at ASC,s.player_id ASC LIMIT ? OFFSET ?').bind(court,limit,offset).all()).results;}
async function bestFor(env,id,court){return env.DB.prepare('SELECT * FROM all_court_scores WHERE player_id=? AND court_id=?').bind(id,court).first();}
export async function api(req,env){
 const url=new URL(req.url),path=url.pathname;
 if(!env.DB)return json({error:'Leaderboard is temporarily unavailable.'},503);
 if(req.method==='POST'){
  const origin=req.headers.get('origin');if(origin&&origin!==url.origin)return json({error:'Invalid origin.'},403);
  if(!(req.headers.get('content-type')||'').includes('application/json'))return json({error:'JSON required.'},415);
 }
 try{
 if(path==='/api/party/voice')return await partyVoiceApi(req,env);
 if(path==='/api/party/direct')return await partyDirectApi(req,env);
 if(path==='/api/party')return await partyApi(req,env);
 if(path==='/api/brain'||path.startsWith('/api/brain/'))return brainApi(req,env,await player(req,env));
 if(path==='/api/champions'&&req.method==='GET')return championsResponse(req,env,await player(req,env));
 if(path.startsWith('/api/courses')||path.startsWith('/api/daily')||path.startsWith('/api/groups'))return dailyApi(req,env,await player(req,env));
 if(path==='/api/guest'&&req.method==='POST'){
  const raw=await req.text();if(raw.length>512)return json({error:'Request too large.'},413);
  let data;try{data=JSON.parse(raw);}catch{return json({error:'Invalid request.'},400);}
  if(!data||typeof data!=='object'||Array.isArray(data))return json({error:'Invalid request.'},400);
  const name=nickname(data.name);if(name.length<2)return json({error:'Choose a nickname with 2–20 letters or numbers. Spaces, underscores, dots and hyphens are welcome.'},400);
  if(await env.DB.prepare('SELECT 1 FROM google_accounts WHERE username=? COLLATE NOCASE').bind(name).first())return json({error:'That name belongs to a Google account. Choose another nickname or sign in.'},409);
  const old=await guest(req,env);if(old){await env.DB.prepare('UPDATE players SET name=? WHERE id=?').bind(name,old.id).run();return json({name,best:old.best,signedIn:false});}
  const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join(''),id=await digest(token);
  await env.DB.prepare('INSERT INTO players(id,name,best,rounds,achieved_at) VALUES(?,?,0,0,?)').bind(id,name,Date.now()).run();
  return json({name,best:0,signedIn:false},200,{'Set-Cookie':'arc_player='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000'});
 }
 if(path==='/api/account'){
  const uid=await firebaseUser(req);if(!uid)throw fail('Sign in with Google first.');
  let account=await env.DB.prepare('SELECT p.*,a.username FROM google_accounts a JOIN players p ON p.id=a.player_id WHERE a.firebase_uid=?').bind(uid).first();
  if(req.method==='GET')return json({linked:!!account,name:account?.username||null});
  if(req.method!=='POST')return json({error:'Not found.'},404);
  if(account)return json({linked:true,name:account.username});
  const raw=await req.text();if(raw.length>512)return json({error:'Request too large.'},413);
  let body;try{body=JSON.parse(raw);}catch{return json({error:'Invalid request.'},400);}
  const name=String(body.username||'').trim();if(!/^[A-Za-z0-9_]{3,20}$/.test(name))return json({error:'Use 3–20 letters, numbers, or underscores.'},400);
  const old=await guest(req,env),id=old?.id||crypto.randomUUID(),now=Date.now();
  try{await env.DB.batch([
   ...(!old?[env.DB.prepare('INSERT INTO players(id,name,best,rounds,achieved_at) VALUES(?,?,0,0,?)').bind(id,name,now)]:[]),
   env.DB.prepare('INSERT INTO google_accounts(firebase_uid,player_id,username,created_at) VALUES(?,?,?,?)').bind(uid,id,name,now),
   env.DB.prepare('UPDATE players SET name=? WHERE id=?').bind(name,id)
  ]);}catch(e){if(/UNIQUE/.test(e.message))return json({error:'That username or player is already linked. Try another username or sign in again.'},409);throw e;}
  return json({linked:true,name});
 }
 if(path==='/api/player'&&req.method==='GET'){
  const p=await player(req,env);if(!p)throw fail('Choose a guest nickname or sign in to play.');
  return json({name:p.name,best:p.best,signedIn:!!p.username});
 }
 if(path==='/api/hub'&&req.method==='GET'){
  const p=await player(req,env);const courts=await Promise.all(ARCADE_COURTS.map(async id=>{const [top,me]=await Promise.all([leaders(env,id,0,3),p?bestFor(env,p.id,id):null]);return {id,top:top.map(row=>({name:row.name,score:row.best})),yourBest:me?.best??null};}));return json({courts});
 }
 if(path==='/api/leaderboard'&&req.method==='GET'){
  const court=courtId(url.searchParams.get('court'));if(!court)return json({error:'Unknown court.'},400);
  const offset=Math.floor(Math.max(0,Math.min(1000000,Number(url.searchParams.get('offset'))||0)));
  const result=await leaders(env,court,offset);const p=await player(req,env),mine=p?await bestFor(env,p.id,court):null;let me=null;
  if(mine){const rank=await env.DB.prepare('SELECT COUNT(*) + 1 AS rank FROM all_court_scores WHERE court_id=? AND (best > ? OR (best = ? AND (achieved_at < ? OR (achieved_at = ? AND player_id < ?))))').bind(court,mine.best,mine.best,mine.achieved_at,mine.achieved_at,p.id).first();me={name:p.name,best:mine.best,rank:rank.rank};}
  return json({court,entries:result.slice(0,25).map((p,i)=>({name:p.name,score:p.best,rank:offset+i+1})),hasMore:result.length>25,me});
 }
 const p=await player(req,env);if(!p)return json({error:'Choose a guest nickname or sign in to play.'},401);
 if(req.method!=='POST')return json({error:'Not found.'},404);
 const text=await req.text();if(text.length>(path==='/api/golf-score'?512000:path==='/api/bloom/finish'?12000:2048))return json({error:'Request too large.'},413);let data;try{data=JSON.parse(text);}catch{return json({error:'Invalid request.'},400);}
 if(path==='/api/bloom/start'){
  const best=(await bestFor(env,p.id,'bloom'))?.best||0;
  const level=data.level??Math.min(globalThis.Bloom.maxLevel,best+1);
  if(!Number.isInteger(level)||level<1||level>Math.min(globalThis.Bloom.maxLevel,best+1))return json({error:'Clear the previous level first.'},400);
  const id=crypto.randomUUID(),now=Date.now();
  await env.DB.batch([env.DB.prepare('INSERT INTO rounds(id,player_id,started_at,court_id) VALUES(?,?,?,?)').bind(id,p.id,now,'bloom-'+level),env.DB.prepare("DELETE FROM rounds WHERE player_id=? AND court_id LIKE 'bloom-%' AND started_at < ?").bind(p.id,now-86400000)]);
  return json({id,level,best});
 }
 if(path==='/api/bloom/finish'){
  const {id,log}=data;
  if(typeof id!=='string'||id.length!==36)return json({error:'Invalid run.'},400);
  const r=await env.DB.prepare('SELECT * FROM rounds WHERE id=? AND player_id=?').bind(id,p.id).first();
  if(!r||!/^bloom-[0-9]+$/.test(r.court_id))return json({error:'Run expired.'},404);
  const level=Number(r.court_id.slice(6)),now=Date.now();
  if(r.finished_at===null){
   const ticks=globalThis.Bloom.verify(level,parseInt(id.slice(0,8),16),log);
   if(!ticks||now-r.started_at<ticks*1000/60-500)return json({error:'Could not verify the clear.'},400);
   await env.DB.batch([
    env.DB.prepare("INSERT INTO court_scores(player_id,court_id,best,rounds,achieved_at) SELECT ?,'bloom',?,1,? FROM rounds WHERE id=? AND player_id=? AND finished_at IS NULL ON CONFLICT(player_id,court_id) DO UPDATE SET achieved_at=CASE WHEN excluded.best>court_scores.best THEN excluded.achieved_at ELSE court_scores.achieved_at END,best=MAX(court_scores.best,excluded.best),rounds=court_scores.rounds+1").bind(p.id,level,now,id,p.id),
    env.DB.prepare('UPDATE rounds SET finished_at=?,score=? WHERE id=? AND player_id=? AND finished_at IS NULL').bind(now,level,id,p.id)]);
  }
  return json({best:(await bestFor(env,p.id,'bloom')).best});
 }
 if(path==='/api/round'){
  const court=courtId(data.court);if(!court||!ROUND_COURTS.includes(court))return json({error:'Unknown court.'},400);
  const recent=await env.DB.prepare('SELECT started_at FROM rounds WHERE player_id=? ORDER BY started_at DESC LIMIT 1').bind(p.id).first();if(recent&&Date.now()-recent.started_at<1000)return json({error:'Please wait a moment before restarting.'},429);
  const requested=nickname(data.name)||p.name;const reserved=!p.username&&await env.DB.prepare('SELECT 1 FROM google_accounts WHERE username=? COLLATE NOCASE').bind(requested).first();const name=p.username||(reserved?'Guest-'+p.id.slice(0,6):requested),id=crypto.randomUUID(),now=Date.now();
  await env.DB.batch([env.DB.prepare('UPDATE players SET name=? WHERE id=?').bind(name,p.id),env.DB.prepare('INSERT INTO rounds(id,player_id,started_at,court_id) VALUES(?,?,?,?)').bind(id,p.id,now,court),env.DB.prepare('DELETE FROM rounds WHERE player_id=? AND started_at < ?').bind(p.id,now-86400000)]);
  return json({roundId:id,name,court});
 }
 if(path==='/api/golf-score'){
  if(typeof data.roundId!=='string'||data.roundId.length>60||typeof data.court!=='string'||!data.court.startsWith('golf-'))return json({error:'Invalid golf round.'},400);
  const parsed=GolfModes.parseBoard(data.court);if(!parsed)return json({error:'Unknown golf difficulty.'},400);const {mode,difficulty,controls}=parsed,score=GolfModes.validate(mode,data.shots);if(score===null)return json({error:'Invalid golf scorecard.'},400);
  const round=await env.DB.prepare('SELECT * FROM rounds WHERE id=? AND player_id=?').bind(data.roundId,p.id).first();if(!round)return json({error:'Round not found.'},404);
  if(round.court_id!==data.court)return json({error:'Score belongs to a different game.'},400);
  if(round.finished_at)return json({saved:true,court:data.court,best:(await bestFor(env,p.id,data.court))?.best||0});
  const elapsed=Date.now()-round.started_at;if(elapsed<Math.max(1000,data.shots.length*600)||elapsed>21600000)return json({error:'This round could not be verified.'},400);
  const now=Date.now();const metrics=GolfModes.metricRecords(mode,data.shots,difficulty,controls).map(m=>env.DB.prepare('INSERT INTO court_scores(player_id,court_id,best,rounds,achieved_at) SELECT ?,?,?,1,? FROM rounds WHERE id=? AND player_id=? AND finished_at IS NULL ON CONFLICT(player_id,court_id) DO UPDATE SET achieved_at=CASE WHEN excluded.best > court_scores.best THEN excluded.achieved_at ELSE court_scores.achieved_at END,best=MAX(court_scores.best,excluded.best),rounds=court_scores.rounds+1').bind(p.id,m.board,m.score,now,data.roundId,p.id));await env.DB.batch([...metrics,env.DB.prepare('INSERT INTO court_scores(player_id,court_id,best,rounds,achieved_at) SELECT ?,?,?,1,? FROM rounds WHERE id=? AND player_id=? AND finished_at IS NULL ON CONFLICT(player_id,court_id) DO UPDATE SET achieved_at=CASE WHEN excluded.best > court_scores.best THEN excluded.achieved_at ELSE court_scores.achieved_at END,best=MAX(court_scores.best,excluded.best),rounds=court_scores.rounds+1').bind(p.id,data.court,score,now,data.roundId,p.id),env.DB.prepare('UPDATE rounds SET finished_at=?,score=? WHERE id=? AND player_id=? AND finished_at IS NULL').bind(now,score,data.roundId,p.id)]);
  return json({saved:true,court:data.court,best:(await bestFor(env,p.id,data.court)).best});
 }
 if(path==='/api/score'){
  const {roundId,score,shots,makes}=data;
  if(typeof roundId!=='string'||roundId.length>60||![score,shots,makes].every(Number.isSafeInteger)||score<0||score>20000||shots<0||makes<0||makes>shots||score>makes*48||score<makes)return json({error:'Invalid score.'},400);
  const round=await env.DB.prepare('SELECT * FROM rounds WHERE id=? AND player_id=?').bind(roundId,p.id).first();if(!round)return json({error:'Round not found. Play again to post a score.'},404);
  const court=round.court_id;if(court.startsWith('bloom-'))return json({error:'Replay required.'},400);if(court.startsWith('golf-'))return json({error:'Golf requires a golf scorecard.'},400);
  if(data.court&&data.court!==court)return json({error:'Score belongs to a different court.'},400);
  if(round.finished_at)return json({saved:true,court,best:(await bestFor(env,p.id,court))?.best||0});
  const limited=['cups','net','disc','skee','cornhole'].includes(court);let budget=11;if(court==='cornhole'){const holes=data.holes;if(!Number.isSafeInteger(holes)||holes<0||holes>makes||score!==makes+2*holes)return json({error:'Invalid cornhole result.'},400);budget+=Math.floor(holes/3);}if(court==='cups')for(let rack=1;rack<=Math.min(10,Math.floor(makes/10));rack++)budget+=11-rack;if(limited&&(shots!==budget||score>makes*(court==='cups'?6:9)))return json({error:'Invalid 11-shot result.'},400);
  const elapsed=Date.now()-round.started_at;if(elapsed<(limited?1000:30000)||elapsed>21600000||shots>Math.min(1000,elapsed/1000*15+10))return json({error:'This round could not be verified.'},400);
  const now=Date.now();
  const update=court==='classic'?
   env.DB.prepare('UPDATE players SET achieved_at=CASE WHEN rounds=0 OR ? > best THEN ? ELSE achieved_at END,best=MAX(best,?),rounds=rounds+1 WHERE id=? AND EXISTS(SELECT 1 FROM rounds WHERE id=? AND player_id=? AND finished_at IS NULL)').bind(score,now,score,p.id,roundId,p.id):
   env.DB.prepare('INSERT INTO court_scores(player_id,court_id,best,rounds,achieved_at) SELECT ?,?,?,1,? FROM rounds WHERE id=? AND player_id=? AND finished_at IS NULL ON CONFLICT(player_id,court_id) DO UPDATE SET achieved_at=CASE WHEN excluded.best > court_scores.best THEN excluded.achieved_at ELSE court_scores.achieved_at END,best=MAX(court_scores.best,excluded.best),rounds=court_scores.rounds+1').bind(p.id,court,score,now,roundId,p.id);
  await env.DB.batch([update,env.DB.prepare('UPDATE rounds SET finished_at=?,score=? WHERE id=? AND player_id=? AND finished_at IS NULL').bind(now,score,roundId,p.id)]);
  const updated=await bestFor(env,p.id,court);return json({saved:true,court,best:updated.best});
 }
 return json({error:'Not found.'},404);
 }catch(error){if(error.status)return json({error:error.message},error.status);console.error('Leaderboard request failed',error?.message);return json({error:'Could not connect to the leaderboard. Try again.'},503);}
}
export default {async fetch(req,env){const path=new URL(req.url).pathname;if(path.startsWith('/api/'))return api(req,env);const asset=ASSETS[path==='/'?'/index.html':path];if(!asset)return new Response('Not found',{status:404});const framed=new URL(req.url).searchParams.has('arcframe')||req.headers.get('Sec-Fetch-Dest')==='iframe';const body=asset.type.startsWith('text/html')&&path!=='/party.html'&&!framed&&ASSETS['/player-shell.html']?ASSETS['/player-shell.html'].body:asset.body;return new Response(body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}});}};

import {codeFeedback} from './brain-advanced.mjs';
import {brainModes,brainDay,brainPuzzle,brainJudge,dailyBrainPack,brainCatalog,practiceBrainPack} from './brain-content.mjs';
const brainReply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const brainError=(message,status=400)=>Object.assign(Error(message),{status});
function brainView(run,now){
 const s=JSON.parse(run.state),q=s.question;let question=null;
 if(q&&s.phase==='active'){const {answer,explanation,pattern,schedule,...safe}=q;question={...safe,...(schedule?{stimulus:schedule[q.cursor]||null}:{}),...(pattern&&now<s.answerAt?{pattern}:{})};if(q.kind==='code')question.guesses=q.guesses.map(g=>({...g,...codeFeedback(answer,g.guess)}));}
 return {id:run.id,day:run.day,mode:run.mode,ranked:!!run.ranked,revision:run.revision,total:run.total,rounds:brainModes[run.mode].rounds||5,index:s.index,phase:s.phase,question,answerAt:s.answerAt||null,deadline:s.deadline||null,serverNow:now,results:s.results};
}
export async function brainApi(req,env,p,now=Date.now()){
 const url=new URL(req.url),path=url.pathname,today=brainDay(now),db=env.DB;
 if(!p?.id)return brainReply({error:'Choose a guest nickname or sign in to play.'},401);
 try{
 let body={};if(req.method==='POST'){const raw=await req.text();if(raw.length>4096)throw brainError('Request too large.',413);try{body=JSON.parse(raw);}catch{throw brainError('Invalid request.');}if(!body||typeof body!=='object'||Array.isArray(body))throw brainError('Invalid request.');}
 if(path==='/api/brain'&&req.method==='GET'){
 const runs=(await db.prepare('SELECT * FROM brain_runs WHERE player_id=? AND day=? AND ranked=1').bind(p.id,today).all()).results;
 return brainReply({day:today,modes:Object.entries(brainModes).map(([id,m])=>({id,...m,run:runs.find(r=>r.mode===id)?brainView(runs.find(r=>r.mode===id),now):null}))});}
 if(path==='/api/brain/leaderboard'&&req.method==='GET'){
 const mode=url.searchParams.get('mode'),day=url.searchParams.get('day')||today;if(!Object.hasOwn(brainModes,mode)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>today)throw brainError('Choose a valid game and date.');
 const offset=Math.min(1000000,Math.max(0,Math.floor(Number(url.searchParams.get('offset'))||0)));
 const rows=(await db.prepare('SELECT r.player_id,p.name,r.total FROM brain_runs r JOIN players p ON p.id=r.player_id WHERE r.day=? AND r.mode=? AND r.ranked=1 AND r.completed_at IS NOT NULL ORDER BY r.total DESC,r.player_id').bind(day,mode).all()).results;
 let rank=0;const entries=rows.map((r,i)=>{if(!i||r.total!==rows[i-1].total)rank=i+1;return {rank,name:r.name,score:r.total,isMe:r.player_id===p.id};});
 return brainReply({day,mode,entries:entries.slice(offset,offset+20),hasMore:entries.length>offset+20,me:entries.find(r=>r.isMe)||null});}
 if(path==='/api/brain/start'&&req.method==='POST'){
 if(!Object.hasOwn(brainModes,body.mode)||typeof body.practice!=='boolean')throw brainError('Choose a challenge.');
 const ranked=!body.practice,seed=ranked?today:today+'/'+crypto.randomUUID();let run;
 if(!ranked)run=await db.prepare('SELECT * FROM brain_runs WHERE player_id=? AND mode=? AND ranked=0 AND completed_at IS NULL AND started_at>? ORDER BY started_at DESC LIMIT 1').bind(p.id,body.mode,now-3600000).first();
 if(!run){const pack=ranked?await dailyBrainPack(db,today,body.mode):practiceBrainPack(seed,body.mode);const id=crypto.randomUUID();await db.prepare('INSERT INTO brain_runs(id,player_id,day,mode,ranked,seed,state,started_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING').bind(id,p.id,today,body.mode,ranked?1:0,seed,JSON.stringify({index:0,phase:'ready',results:[],pack}),now).run();run=ranked?await db.prepare('SELECT * FROM brain_runs WHERE player_id=? AND day=? AND mode=? AND ranked=1').bind(p.id,today,body.mode).first():await db.prepare('SELECT * FROM brain_runs WHERE id=?').bind(id).first();}
 return brainReply(brainView(run,now));}
 if(path==='/api/brain/run'&&req.method==='GET'){const run=await db.prepare('SELECT * FROM brain_runs WHERE id=? AND player_id=?').bind(url.searchParams.get('id'),p.id).first();if(!run)throw brainError('Round not found.',404);return brainReply(brainView(run,now));}
 if(['/api/brain/next','/api/brain/answer'].includes(path)&&req.method==='POST'){
 if(typeof body.id!=='string'||!Number.isSafeInteger(body.revision)||typeof body.event!=='string'||body.event.length<8||body.event.length>64)throw brainError('Invalid round update.');
 const run=await db.prepare('SELECT * FROM brain_runs WHERE id=? AND player_id=?').bind(body.id,p.id).first();if(!run)throw brainError('Round not found.',404);
 if(run.last_event===body.event)return brainReply(brainView(run,now));
 if(run.revision!==body.revision)return brainReply({error:'Round updated elsewhere. Your saved round has been restored.',run:brainView(run,now)},409);
 const s=JSON.parse(run.state);if(run.completed_at)throw brainError('This round is already complete.',409);
 if(path.endsWith('/next')){
 if(!['ready','review'].includes(s.phase))throw brainError('Finish this question first.',409);
 if(s.phase==='review')s.index++;if(s.index>=(brainModes[run.mode].rounds||5))throw brainError('Round complete.',409);
 s.question=s.pack?.[s.index]||brainPuzzle(run.seed,run.mode,s.index);s.phase='active';s.answerAt=now+(s.question.previewMs||0);s.deadline=s.answerAt+s.question.seconds*1000;
 }else{
 if(s.phase!=='active')throw brainError('Start the question first.',409);if(now<s.answerAt)throw brainError('Wait until the memory preview ends.',409);
 const answer=body.answer;if(Array.isArray(answer)&&answer.length>100)throw brainError('Answer is too long.');
 const q=s.question,elapsed=Math.max(0,now-s.answerAt);let result=null;
 if(q.kind==='code'){
 if(elapsed>=q.seconds*1000||answer===null)result={points:0,correct:false,expired:elapsed>=q.seconds*1000,explanation:q.explanation};
 else{if(!Array.isArray(answer)||answer.length!==4||answer.some(n=>!Number.isInteger(n)||n<0||n>5))throw brainError('Choose four symbols.');const feedback=codeFeedback(q.answer,answer);q.guesses.push({guess:answer,...feedback});if(feedback.exact===4||q.guesses.length>=6)result={points:feedback.exact===4?5000-(q.guesses.length-1)*800:0,correct:feedback.exact===4,expired:false,explanation:q.explanation};}
 }else if(q.kind==='clash'){
 if(elapsed>=q.seconds*1000||answer===null||q.cursor>=250)result={points:Math.min(5000,Math.max(0,q.bank)),correct:q.correct>0,expired:elapsed>=q.seconds*1000,explanation:`${q.correct} correct · ${q.mistakes} mistakes · ${q.cursor} signals. Each correct answer earns 100 + 20 per streak step (up to +100); mistakes cost 100.`};
 else{if(!Number.isInteger(answer)||answer<0||answer>3)throw brainError('Choose an ink color.');if(answer===q.schedule[q.cursor].ink){q.correct++;q.streak++;q.bank+=100+Math.min(100,(q.streak-1)*20);}else{q.mistakes++;q.streak=0;q.bank=Math.max(0,q.bank-100);}q.cursor++;}
 }else if(q.kind==='twentyfour'&&answer!==null&&elapsed<q.seconds*1000){
 if(typeof answer!=='string'||answer.length>100)throw brainError('Enter an expression with the four numbers.');
 const judged=brainJudge(q,answer,elapsed);if(judged.correct)result=judged;
 else {q.attempt=answer;q.feedback='Not 24 yet. Adjust your expression and try again.';}
 }else result=brainJudge(q,answer,elapsed);
 if(result){s.results.push(result);run.total+=result.points;s.phase=s.index===(brainModes[run.mode].rounds||5)-1?'complete':'review';s.question=null;}

 }
 await db.prepare('UPDATE brain_runs SET state=?,revision=revision+1,total=?,completed_at=?,last_event=? WHERE id=? AND player_id=? AND revision=?').bind(JSON.stringify(s),run.total,s.phase==='complete'?now:null,body.event,run.id,p.id,run.revision).run();
 const saved=await db.prepare('SELECT * FROM brain_runs WHERE id=? AND player_id=?').bind(run.id,p.id).first();if(saved.last_event!==body.event)return brainReply({error:'Another update won. Your saved round has been restored.',run:brainView(saved,now)},409);
 return brainReply(brainView(saved,now));}
 return brainReply({error:'Not found.'},404);
 }catch(e){if(e.status)return brainReply({error:e.message},e.status);throw e;}
}

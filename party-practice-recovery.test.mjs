// Replay a held brush through the browser's real send, retry, and poll paths.
// The simulated room can end practice early, reject stale writes (v171),
// or go offline temporarily. No wall-clock sleeps or external connections.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './worker/party-api.mjs';
import './public/party-traffic.js';
import './public/party-motion.js';
const src=readFileSync('public/party.js','utf8');
function part(from,to){
 const a=src.indexOf(from),b=src.indexOf(to,a);
 assert(a>=0&&b>a);
 return src.slice(a,b)
}
const phone=Function('C','state','remote','Date','setTimeout','clearTimeout','log',`
 const code='ABCD',now=Date.now,solo=null,trial=null,document={hidden:false};
 let epoch=0,command=false,seq=0,attempt=0,timer,driveTimer;
 let axis=[0,.31],sentAxis=[0,0],lastAxis='0,0',lastSent=0,pending=['skill'];
 let traffic=C.traffic.create();
 const localMoves={brush:[[now(),.31]]},feedback=null,padOnly=()=>true;
 const screenLink={offline:()=>log('offline')};
 ${part('function schedule(delay)','async function send(action')}
 function sync(r,roundTrip){
  if(!r.warmup){
   log('briefing');epoch++;state=null;traffic=C.traffic.create();
   clearTimeout(timer);clearTimeout(driveTimer);return
  }
  state=r;
  ${part(' const left=Math.min(r.until,','function actionMove(')}
 sync(state,0);
 return v=>{if(state){axis=[0,v];queueDrive()}}
`);
async function replay(partyMode,kind,rtt){
 const tasks=new Set(),events=[];
 let clock=10000;
 const later=(fn,ms=0)=>{const job={fn,at:clock+ms};tasks.add(job);return job};
 const log=what=>events.push({what,at:clock});
 const end=kind==='early'?clock+5:clock+850;
 const initial={phase:'action',game:44,turn:3,me:0,partyMode,people:[{},{}],
  world:{g:44},warmup:{id:'1-2',ends:kind==='early'?end+4000:end},until:end+9000};
 const remote=async action=>{
  log(action);
  await new Promise(done=>later(done,rtt/2));
  const ended=clock>=end,down=kind==='outage'&&clock<end+1200;
  await new Promise(done=>later(done,rtt/2));
  if(down)throw new TypeError('Failed to fetch');
  if(ended&&action==='drive'){
   log('conflict');throw Object.assign(Error('That round has changed.'),{status:409})
  }
  return ended?{phase:'intro',turn:4}:initial
 };
 const move=phone(globalThis.PartyCore,initial,remote,{now:()=>clock},later,k=>tasks.delete(k),log);
 for(let t=0;t<3000;t+=16)later(()=>move(.31+.15*Math.cos(t/117)),t);
 while(tasks.size){
  const job=[...tasks].sort((a,b)=>a.at-b.at)[0];
  if(job.at>end+5000)break;
  clock=job.at;tasks.delete(job);job.fn();
  await new Promise(done=>setImmediate(done))
 }
 const where=partyMode+' '+kind+' '+rtt+'ms';
 const count=k=>events.filter(e=>e.what===k).length;
 assert.equal(count('briefing'),1,where);
 assert.equal(count('offline'),kind==='outage'?1:0,where);
 assert(count('poll')>0,where);
 const cutoff=kind==='early'?events.find(e=>e.what==='conflict')?.at:end;
 assert(cutoff&&!events.some(e=>e.what==='drive'&&e.at>=cutoff),where);
 if(kind!=='outage')assert(events.at(-1).at-end<=2*rtt+150,where)
}
for(const mode of ['couch','hybrid','remote'])
 for(const kind of ['normal','early','outage'])
  for(const ms of [40,120,240,400])await replay(mode,kind,ms);
console.log('36 phone practice handoffs with a held brush, stale writes and genuine outages passed.');

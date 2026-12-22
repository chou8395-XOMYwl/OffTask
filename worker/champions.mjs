// Relative ratings: equal games, equal golf difficulties, equal world categories.
const championHoops=['classic','moving','firewall','bank','deep','five'];
const championArcade=['cups','net','disc','skee','cornhole'];
const championDiffs=['normal','pro','tour'];
const championBrain=['scramble','ladder','grid','sequence','logic','trivia','rule','code','clash','rotate','twentyfour','path'];
const championNine=['heritage','tidal','orbital','redstone'];
const championRegular=['golf-drive','golf-approach','golf-wedge','golf-putt-v2','risk'];
const championDaily=['links','night','par3','mini','pin','updown'];
export function championWindow(now=Date.now()){
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return {today,since:new Date(Date.parse(today+'T12:00:00Z')-6*86400000).toISOString().slice(0,10)};
}
export function calculateChampions(scores,daily,{today,since},brain=[],controls='all',nine=[]){
 const people=new Map(),buckets=new Map();
 const put=(row,key,value)=>{if(!Number.isFinite(value)||value<0)return;let p=people.get(row.player_id);if(!p){p={id:row.player_id,name:row.name,values:new Map()};people.set(p.id,p);}p.values.set(key,Math.max(value,p.values.get(key)??-1));buckets.set(key,Math.max(value,buckets.get(key)||0));};
 const golfBoards=new Map();for(const d of championDiffs)for(const base of championRegular)for(const controls of ['touch','motion'])golfBoards.set(base+(d==='normal'?'':'-'+d)+(controls==='motion'?'-motion':''),'golf/'+d+'/'+base+(controls==='motion'?'/motion':''));
 for(const r of scores){const key=r.court_id==='bloom'?'defense':championHoops.includes(r.court_id)?'hoops/'+r.court_id:championArcade.includes(r.court_id)?'arcade/'+r.court_id:golfBoards.get(r.court_id);if(key&&(!key.startsWith('golf/')||controls==='all'||key.endsWith('/motion')===(controls==='motion')))put(r,key,Number(r.best));}
 // As with daily stroke play, the low score sets the benchmark for its board.
 for(const r of nine){
  if(!championNine.includes(r.course_id)||!championDiffs.includes(r.difficulty)||!(r.total>0))continue;
  if(controls!=='all'&&controls!==r.controls)continue;
  put(r,'golf/'+r.difficulty+'/'+r.course_id+(r.controls==='motion'?'/motion':''),1/r.total);
 }
 const dates=new Map();for(const r of daily){if(controls!=='all'&&(r.controls==='motion'?'motion':'touch')!==controls)continue;if(!championDaily.includes(r.mode)||!championDiffs.includes(r.difficulty)||r.day<since||r.day>today||!r.completed_at)continue;const total=Number(r.total);if(!Number.isFinite(total)||total<0||(r.mode!=='pin'&&total===0))continue;const slot='golf/'+r.difficulty+'/'+r.mode;const ds=dates.get(slot)||new Set();ds.add(r.day);dates.set(slot,ds);put(r,slot+'/'+r.day+(r.controls==='motion'?'/motion':''),r.mode==='pin'?Math.max(0,600-total/500):1/total);}
 const brainDates=new Map();for(const r of brain){if(!championBrain.includes(r.mode)||r.day<since||r.day>today||!r.completed_at||!r.ranked||!Number.isFinite(Number(r.total))||r.total<0)continue;const slot='brain/'+r.mode,ds=brainDates.get(slot)||new Set();ds.add(r.day);brainDates.set(slot,ds);put(r,slot+'/'+r.day,Number(r.total));}
 const keys={hoops:championHoops.map(x=>'hoops/'+x),arcade:championArcade.map(x=>'arcade/'+x)};
 const oneRating=(p,key)=>buckets.get(key)>0?1000*(p.values.get(key)||0)/buckets.get(key):0;
 const rating=(p,key)=>key.startsWith('golf/')?Math.max(oneRating(p,key),oneRating(p,key+'/motion')):oneRating(p,key);
 const playedKey=(p,key)=>p.values.has(key)||p.values.has(key+'/motion');
 const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
 return [...people.values()].map(p=>{const categories={},played={};for(const c of ['hoops','arcade']){categories[c]=avg(keys[c].map(k=>rating(p,k)));played[c]=keys[c].filter(k=>p.values.has(k)).length;}
 for(const d of championDiffs){const regular=[...championRegular,...championNine].map(x=>'golf/'+d+'/'+x);let n=regular.filter(k=>playedKey(p,k)).length;const dailyRatings=championDaily.map(m=>{const slot='golf/'+d+'/'+m,ds=[...(dates.get(slot)||[])];if(ds.some(day=>playedKey(p,slot+'/'+day)))n++;return ds.length?avg(ds.map(day=>rating(p,slot+'/'+day))):0;});categories[d]=avg([...regular.map(k=>rating(p,k)),...dailyRatings]);played[d]=n;}
 let brainPlayed=0;categories.brain=avg(championBrain.map(m=>{const slot='brain/'+m,ds=[...(brainDates.get(slot)||[])];if(ds.some(d=>p.values.has(slot+'/'+d)))brainPlayed++;return ds.length?avg(ds.map(d=>rating(p,slot+'/'+d))):0;}));played.brain=brainPlayed;
 categories.golf=avg(championDiffs.map(d=>categories[d]));played.golf=championDiffs.reduce((n,d)=>n+played[d],0);categories.defense=rating(p,'defense');played.defense=Number(p.values.has('defense'));
 categories.world=avg([categories.hoops,categories.arcade,categories.golf,categories.brain,categories.defense]);played.world=played.defense+played.hoops+played.arcade+played.golf+played.brain;return {id:p.id,name:p.name,categories,played};});
}
export async function championsResponse(req,env,me){
 const url=new URL(req.url),category=url.searchParams.get('category')||'world',difficulty=url.searchParams.get('difficulty')||'all',controls=url.searchParams.get('controls')||'all';
 if(!['all','touch','motion'].includes(controls)||(category!=='golf'&&controls!=='all')||!['world','hoops','arcade','golf','brain'].includes(category)||!['all',...championDiffs].includes(difficulty))return new Response(JSON.stringify({error:'Unknown ranking.'}),{status:400,headers:{'Content-Type':'application/json'}});
 const window=championWindow(),[nine,regular,risk,daily,brain]=await Promise.all([
 env.DB.prepare('SELECT r.player_id,p.name,r.course_id,r.controls,r.difficulty,MIN(r.total) total FROM championship_runs r JOIN players p ON p.id=r.player_id WHERE r.edition=1 AND r.completed_at IS NOT NULL AND r.total>0 GROUP BY r.player_id,r.course_id,r.controls,r.difficulty').all(),
 env.DB.prepare('SELECT s.player_id,p.name,s.court_id,s.best FROM all_court_scores s JOIN players p ON p.id=s.player_id').all(),
 env.DB.prepare("SELECT r.player_id,p.name,CASE WHEN r.difficulty='normal' THEN 'risk' ELSE 'risk-'||r.difficulty END AS court_id,MAX(r.total) AS best FROM risk_runs r JOIN players p ON p.id=r.player_id WHERE r.completed_at IS NOT NULL GROUP BY r.player_id,r.difficulty UNION ALL SELECT r.player_id,p.name,CASE WHEN r.difficulty='normal' THEN 'risk-motion' ELSE 'risk-'||r.difficulty||'-motion' END AS court_id,MAX(r.total) AS best FROM motion_risk_runs r JOIN players p ON p.id=r.player_id WHERE r.completed_at IS NOT NULL GROUP BY r.player_id,r.difficulty").all(),
 env.DB.prepare('SELECT r.player_id,p.name,r.day,r.mode,r.difficulty,r.total,r.completed_at,\'touch\' AS controls FROM daily_runs r JOIN players p ON p.id=r.player_id WHERE r.completed_at IS NOT NULL AND r.day BETWEEN ? AND ? UNION ALL SELECT r.player_id,p.name,r.day,r.mode,r.difficulty,r.total,r.completed_at,\'motion\' AS controls FROM motion_daily_runs r JOIN players p ON p.id=r.player_id WHERE r.completed_at IS NOT NULL AND r.day BETWEEN ? AND ?').bind(window.since,window.today,window.since,window.today).all(),
 env.DB.prepare('SELECT r.player_id,p.name,r.day,r.mode,r.ranked,r.total,r.completed_at FROM brain_runs r JOIN players p ON p.id=r.player_id WHERE r.ranked=1 AND r.completed_at IS NOT NULL AND r.day BETWEEN ? AND ?').bind(window.since,window.today).all()]);
 const perDifficulty=championRegular.length+championNine.length+championDaily.length;
 const golfCount=championDiffs.length*perDifficulty;
 const worldCount=1+golfCount+championHoops.length+championArcade.length+championBrain.length;
 const key=category==='golf'&&difficulty!=='all'?difficulty:category,total=key==='world'?worldCount:key==='golf'?golfCount:championDiffs.includes(key)?perDifficulty:key==='brain'?championBrain.length:key==='hoops'?championHoops.length:championArcade.length;
 const rows=calculateChampions([...regular.results,...risk.results],daily.results,window,brain.results,controls,nine.results).filter(p=>p.played[key]>0).map(p=>({...p,rating:Math.round(p.categories[key]*10)/10})).sort((a,b)=>b.rating-a.rating||a.id.localeCompare(b.id));
 let rank=0;const entries=rows.map((p,i)=>{if(!i||p.rating!==rows[i-1].rating)rank=i+1;return {rank,name:p.name,rating:p.rating,played:p.played[key],total,isMe:p.id===me?.id,breakdown:Object.fromEntries(Object.entries(p.categories).map(([k,v])=>[k,Math.round(v*10)/10]))};});
 const offset=Math.min(1000000,Math.max(0,Math.floor(Number(url.searchParams.get('offset'))||0)));
 return new Response(JSON.stringify({category,difficulty,controls,window,entries:entries.slice(offset,offset+10),hasMore:entries.length>offset+10,me:entries.find(p=>p.isMe)||null,totalPlayers:entries.length}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
}

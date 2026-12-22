import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
const db=new DatabaseSync(':memory:');for(const file of ['0000_arcade.sql','0001_court_rankings.sql','0002_google_accounts.sql'])db.exec(readFileSync('drizzle/'+file,'utf8'));
class Statement{constructor(q){this.q=q;this.v=[];}bind(...v){this.v=v;return this;}async first(){return db.prepare(this.q).get(...this.v)||null;}async all(){return{results:db.prepare(this.q).all(...this.v)};}async run(){return db.prepare(this.q).run(...this.v);}}
const env={DB:{prepare:q=>new Statement(q),async batch(ss){db.exec('BEGIN');try{for(const s of ss)await s.run();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}}};
const expiry=Math.floor(Date.now()/1000)+3600;
function token(uid,aud='demo-offtask'){return 'header.'+Buffer.from(JSON.stringify({sub:uid,aud,iss:'https://securetoken.google.com/demo-offtask',exp:expiry,firebase:{sign_in_provider:'google.com'}})).toString('base64url')+'.signature';}
const good=new Set([token('one'),token('two'),token('three')]);
const original=globalThis.fetch;globalThis.fetch=async(url,opts)=>{assert.ok(url.startsWith('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='));const t=JSON.parse(opts.body).idToken;return new Response(JSON.stringify(good.has(t)?{users:[{localId:JSON.parse(Buffer.from(t.split('.')[1],'base64url')).sub,emailVerified:true}]}:{error:{message:'INVALID_ID_TOKEN'}}),{status:good.has(t)?200:400});};
async function call(path,{body,cookie,bearer,origin='https://arc.example'}={}){const r=await api(new Request('https://arc.example'+path,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(bearer?{authorization:'Bearer '+bearer}:{}),...(body?{'Content-Type':'application/json',origin}: {})},body:body?JSON.stringify(body):undefined}),env);return{status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
const legacyToken='a'.repeat(64),legacyId=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(legacyToken))).toString('hex');
const guest={cookie:'arc_player='+legacyToken};db.prepare('INSERT INTO players VALUES(?,?,345,8,?)').run(legacyId,'Legacy',Date.now());
assert.equal((await call('/api/player')).status,401);
assert.equal((await call('/api/round',{cookie:guest.cookie,body:{court:'classic',name:'Legacy'}})).status,200);
db.prepare('DELETE FROM rounds WHERE player_id=?').run(legacyId);
assert.equal((await call('/api/round',{bearer:token('three'),body:{court:'classic'}})).status,409);
assert.equal((await call('/api/account')).status,401);
assert.equal((await call('/api/account',{bearer:token('forged')})).status,401);
assert.equal((await call('/api/account',{bearer:token('one','wrong-project')})).status,401);
assert.equal((await call('/api/account',{bearer:token('one')})).data.linked,false);
assert.equal((await call('/api/account',{bearer:token('one'),cookie:guest.cookie,body:{username:'Casey'},origin:'https://evil.example'})).status,403);
assert.equal((await call('/api/account',{bearer:token('one'),cookie:guest.cookie,body:{username:'Casey'}})).status,200);
const same=await call('/api/player',{bearer:token('one')});assert.equal(same.data.name,'Casey');assert.equal(same.data.best,345);assert.equal(same.data.signedIn,true);
assert.equal((await call('/api/account',{bearer:token('two'),body:{username:'casey'}})).status,409);
assert.equal((await call('/api/account',{bearer:token('two'),body:{username:'ab'}})).status,400);
const signedOut=await call('/api/player',{cookie:guest.cookie});assert.equal(signedOut.status,401);
assert.equal((await call('/api/account',{bearer:token('two'),cookie:guest.cookie,body:{username:'Other'}})).status,200);
assert.equal((await call('/api/player',{bearer:token('two')})).data.best,0);
assert.equal((await call('/api/round',{bearer:token('one'),body:{name:'Changed'}})).data.name,'Casey');
assert.equal((await call('/api/round',{cookie:guest.cookie,body:{name:'Casey'}})).status,401);
assert.equal(db.prepare('SELECT COUNT(*) n FROM google_accounts').get().n,2);
globalThis.fetch=original;
console.log('Passed Google verification failure, project isolation, CSRF, unique usernames, cross-device identity, guest score adoption, sign-out isolation, protected usernames.');
// The persistent shell must not download/open a game before the account gate clears.
const {runInNewContext}=await import('node:vm');
const listeners={},frame={src:'',getAttribute(){return this.src||null;},addEventListener(){}};
runInNewContext(readFileSync('public/player-shell.js','utf8'),{document:{getElementById:()=>frame},window:{addEventListener:(name,fn)=>listeners[name]=fn},location:{href:'https://arc.example/golf.html?mode=drive'},URL});
assert.equal(frame.src,'');listeners['arc-account-ready']();assert.equal(frame.src,'https://arc.example/golf.html?mode=drive&arcframe=1');
console.log('Passed: game frame stays unloaded until a player account or guest nickname unlocks it.');

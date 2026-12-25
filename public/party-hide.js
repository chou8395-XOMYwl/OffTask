// Penguin Bluff. A round has three room turns, each with a fresh input lock.
(()=>{
 const C=globalThis.PartyCore;
 const spots=9,rounds=5,leadIn=740;
 // Both renderers play the same dance. Leave time after the second beat
 // for the seekers to call the bird's number out loud.
 const pace=leg=>leg<=2?490:leg<=4?435:390;
 const doubleFish=leg=>leg>=rounds-1;
 const opening=leg=>leadIn+pace(leg);
 const active=(s,i)=>i>=0&&!!s.people[i]&&!s.people[i].bot&&!s.people[i].left;
 const seekers=s=>s.people.map((_,i)=>i).filter(i=>i!==s.lead&&active(s,i));
 // With a large group a bare majority makes an alert team nearly
 // unbeatable. Show a concrete number, with no mental math on the phone.
 const need=n=>Math.round(.75*n);
 const hooks=n=>n>=6?2:1;
 function start(s,now){
  s.legs=rounds;
  s.leg=(s.leg||0)+1;
  if(s.leg===1)for(const p of s.start)p.started=false;
  s.extra={stage:'hide'};
  C.phase(s,'duel',now,s.leg===1?3:2.2);
  if(!active(s,s.lead))seek(s,now)
 }
 function seek(s,now){
  const key=s.input[s.lead]??Math.floor(Math.random()*spots);
  // Build one shared performance. Early rounds have more stationary birds.
  const others=Array.from({length:spots},(_,i)=>i).filter(i=>i!==key);
  const beats=Array(spots).fill(0);
  for(let n=0;n<Math.min(8,s.leg+1);n++){
   const j=others.splice(Math.floor(Math.random()*others.length),1)[0];
   beats[j]=1
  }
  beats[key]=2;
  // In the first pair of rounds all birds start together. Later the
  // final single wiggle always starts before the answer's second beat.
  const spread=s.leg<=2?0:s.leg<=4?150:310;
  const offsets=beats.map(()=>leadIn+Math.floor(Math.random()*spread));
  // Large groups need a little longer to call out the number. Everyone
  // gets a clear first rehearsal before the decoy enters the game.
  s.extra={stage:'seek',key,beats,offsets,hiddenByPlayer:s.lead in s.input};
  C.phase(s,'duel',now,(s.leg<=2?4.25:3.65)+(seekers(s).length>=6?.35:0))
 }
 function accept(s,i,key,now){
  if(s.phase!=='duel'||s.game!==21||!Number.isFinite(now)||!active(s,i)||i in s.input||now<s.since||now>=s.until||
    !Number.isInteger(key)||key<0||key>=spots)return false;
  if(i===s.lead&&s.extra.stage==='seek'){
   // A fish hops vertically, never adding a wiggle, and cannot
   // land directly on top of the answer.
   if(s.leg<2||key===s.extra.key||s.extra.bait||now>s.until-620)return false;
   s.extra.bait={key,at:now};
   if(doubleFish(s.leg)){
    // The room sends both splashes together. The second target can
    // never cover the real cue or turn a single guess into two hooks.
    const choices=s.extra.beats.flatMap((v,i)=>v!==2&&i!==key?[i]:[]);
    s.extra.bait.twin=choices[Math.floor(Math.random()*choices.length)]
   }
  }else if(s.extra.stage!==(i===s.lead?'hide':'seek'))return false;
  // Do not let a stray tap on a single wiggle become a final answer.
  // This time is fixed for the round, independent of the hidden bird.
  if(i!==s.lead&&now<s.since+opening(s.leg))return false;
  // Only guesses made after the fish lands can count as a successful
  // distraction. Keep those seats private until the result.
  const bait=s.extra.bait;
  if(i!==s.lead&&bait&&now>=bait.at&&(bait.key===key||bait.twin===key))
   (s.extra.hooked??=[]).push(i);
  s.input[i]=key;s.start[i].started=true;
  return true
 }
 function update(s,now,complete){
  const x=s.extra,team=seekers(s);
  if(!team.length||!active(s,s.lead)){s.outcome={abandoned:true};complete(s,now);return true}
  if(x.stage==='hide'){
   if(active(s,s.lead)&&now<s.until&&!(s.lead in s.input))return false;
   seek(s,now)
  }else if(x.stage==='seek'){
   const danceEnd=s.since+Math.max(...x.offsets)+2*pace(s.leg);
   if(now<s.until&&(now<danceEnd||team.some(i=>!(i in s.input))))return false;
   const caught=team.filter(i=>s.input[i]===x.key).length;
   // A tie is a wash. A timeout still counts as a miss, but an automatic
   // hiding spot can only score for a trickster who actively used a decoy.
   const split=caught*2===team.length;
   const hiding=!!(x.hiddenByPlayer||x.bait);
   const found=split?null:caught>=need(team.length)?true:hiding?false:null;
   if(found!==null)for(const i of found?team:[s.lead])s.start[i].score++;
   const picks={},votes=Array(spots).fill(0);
   for(const i of team){
    if(!(i in s.input))continue;
    picks[i]=s.input[i];votes[picks[i]]++
   }
   // Reward only guesses after a real toss. One catch at a small
   // table is as valuable as two at a crowded one.
   const bonus=!!x.bait&&!split&&team.filter(i=>x.hooked?.includes(i)).length>=hooks(team.length);
   if(bonus)s.start[s.lead].score++;
   // Replay only one true single-beat decoy, after all choices lock.
   const decoy=x.beats.reduce((best,v,k)=>v===1&&(best<0||votes[k]>votes[best])?k:best,-1);
   s.extra={stage:'show',decoy,key:x.key,found,split,caught,total:team.length,picks,votes,bait:x.bait,bonus};
   C.phase(s,'duel',now,1.9)
  }else{
   if(now<s.until)return false;
   if(s.leg<rounds)start(s,now);else complete(s,now)
  }
  return true
 }
 function view(s,i){
  const x=s.extra;
  if(x.stage==='show')return {...x};
  // Until the server opens the guessing window, even a TV gets no cue data.
  if(x.stage!=='seek')return {stage:'hide'};
  return {stage:'seek',beats:x.beats,offsets:x.offsets,bait:x.bait,pick:i===s.lead?x.key:s.input[i]??null}
 }

 // Scarf colors persist between rounds so players can call out what they saw.
 const scarves=['#ff4f81','#ffae13','#9f61ee','#26ceab','#f33761','#2eafff','#fc762e','#ef61c9','#67c734'];
 function bird(i){
  return `<svg viewBox="0 0 112 108" aria-hidden="true" fill="#241344">
   <path fill="#86b9ff" d="M11 91q45 12 90 0v6q-37 21-90 0z"/>
   <ellipse cx="56" cy="92" rx="45" ry="12" fill="#d6fcff" stroke="white" stroke-width="3"/>
   <ellipse cx="56" cy="93" rx="33" ry="7" fill="#96c2f4"/>
   <g class="pbTux">
    <path d="M27 44Q-3 74 12 80Q20 83 31 70M85 44Q115 74 100 80Q92 83 81 70" fill="#1d337e"/>
    <path fill="#1f2872" d="M19 50Q19 5 56 5T93 50Q100 94 56 94T19 50Z"/>
    <path fill="#2f499c" d="M19 51C17 -7 94 -15 93 50Q92 77 56 77T19 51Z"/>
    <path fill="#7489e4" d="M27 27Q35 7 58 10Q42 12 27 27Z"/>
    <path fill="#dceaff" d="M56 30C25 6 11 68 42 68C14 94 93 97 70 68C101 69 87 6 56 30"/>
    <path fill="white" d="M56 31C33 9 10 60 46 64H66C102 60 79 9 56 31"/>
    <path fill="#ffb9cb" d="M30 53a5 3 0 1 0 10 0a5 3 0 1 0-10 0M72 53a5 3 0 1 0 10 0a5 3 0 1 0-10 0"/>
    ${[43,69].map(x=>`<ellipse cx="${x}" cy="44" rx="4.7" ry="6"/><circle cx="${x-1}" cy="42" r="1.65" fill="white"/>`).join('')}
    <path d="M47 52Q56 47 65 52Q56 66 47 52" fill="#ff831e"/>
    <ellipse cx="56" cy="51" rx="8" ry="3.5" fill="#ffcb36"/>
    <path d="M32 63Q56 71 80 63M68 68L77 82" stroke="${scarves[i]}" stroke-width="10" stroke-linecap="round"/>
    <path d="M31 62Q45 66 51 65M71 69l-4 3M75 75l-5 3" stroke="#fff9" stroke-width="3" stroke-linecap="round"/>
    <path d="M23 92C20 85 44 82 50 91S24 99 23 92M89 92C92 85 68 82 62 91S88 99 89 92" fill="#ffac19"/>
   </g>
  </svg>`
 }
 const flock=scarves.map((_,i)=>bird(i));
 function create({root,esc,face,chime,press}){
  let turn,board,call,detail,guesses,buttons,stamp='',pending=-1,resetAt=0,canPick=false,syncAt,beat;
  function tap(e){
   const b=e.target.closest('[data-penguin]');
   if(!b||!canPick||b.disabled||pending!==-1||e.button>0||e.isPrimary===false)return;
   e.preventDefault();
   globalThis.PartyMidway?.touch(b);
   pending=Number(b.dataset.penguin);
   resetAt=Date.now()+850;
   b.classList.add(board.classList.contains('pbBaiting')?'pbFishing':'pbMine');
   chime([545,790],.035);
   press(pending)
  }
  function build(s,ms){
   const d=s.duel,seek=d.stage==='seek',show=d.stage==='show';
   turn=s.turn;stamp='';pending=-1;beat=0;
   // Start late arrivals together so the flock keeps its relative timing.
   syncAt=Math.max(s.since,ms+80-leadIn);
   root.innerHTML=`<section class="pbSpace">
    <div class="pbStage">
     <div class="pbPrompt" aria-live="polite"><span>Round ${s.leg} / ${rounds}</span><h2></h2></div>
     <div class="pbFloe">${flock.map((art,i)=>{
      const answer=show&&i===d.key,beats=seek?d.beats[i]:answer?2:show&&i===d.decoy?1:0;
      const votes=show?d.votes?.[i]||0:0;
      // Sync to room time, but give a late-arriving phone the complete cue.
      const delay=seek?syncAt+d.offsets[i]-ms:show?s.since+300-ms:0;
      return `<button type="button" class="pbBird${answer?' pbHit':''}${beats?' pbDance':''}" data-penguin="${i}" data-start="${ms+delay}" aria-label="Penguin ${i+1}" style="--delay:${delay}ms;--beats:${beats};--pace:${pace(s.leg)}ms">
       ${beats?'<span aria-hidden="true" class="pbRipple"></span>':''}
       ${art}<b>${i+1}</b>${answer?'<span class="pbReveal">'+face(s.people[s.lead])+'</span>':''}
       ${seek?'<span class="pbFish" aria-hidden="true"><i></i></span>':''}
       ${show&&beats?'<span class="pbEcho">'+(beats===2?'••':'•')+'</span>':''}
       ${votes?'<span class="pbPile">×'+votes+'</span>':''}
      </button>`
     }).join('')}</div>
     <div class="pbWatch"><div class="pbCaption"></div><div class="pbRoll"></div></div>
    </div></section>`;
   board=root.querySelector('.pbFloe');
   call=root.querySelector('.pbPrompt h2');
   detail=root.querySelector('.pbCaption');
   guesses=root.querySelector('.pbRoll');
   buttons=Array.from(board.children);
   board.onpointerdown=tap;
   board.onclick=e=>{if(!e.detail||!window.PointerEvent)tap(e)};
   if(show&&d.found!==null)chime(d.found?[590,755,960]:[405,303,200],.05);
   else if(seek)chime([640,920],.035)
  }
  function frame(s,ms){
   const d=s.duel,seek=d.stage==='seek',show=d.stage==='show',tv=s.me<0,boss=s.me===s.lead;
   if(turn!==s.turn||!root.contains(board))build(s,ms);
   const leader=s.people[s.lead],me=s.people[s.me],double=doubleFish(s.leg);
   const canFish=boss&&seek&&s.leg>=2&&!d.bait&&ms<=s.until-620;
   const cue=!seek||ms<syncAt+leadIn?0:ms<syncAt+opening(s.leg)?1:2;
   if(cue!==beat){
    beat=cue;
    if(cue)chime(cue===1?[520]:[780],.036)
   }
   const watch=seek&&!boss&&cue<2;
   const allowed=!tv&&!watch&&!show&&!me?.ready&&ms<s.until&&(boss!==seek||canFish);
   if(pending!==-1&&Date.now()>=resetAt){pending=-1;stamp=''}
   canPick=allowed;
   const sig=[cue,allowed,watch,pending,d.pick,d.bait?.key,s.people.map(p=>p.left?'X':p.ready?'1':'0').join('')].join('/');
   if(sig===stamp)return;
   stamp=sig;
   const picks=show?d.picks:{};
   const mine=show?boss?d.key:picks[s.me]:d.pick??pending;
   board.classList.toggle('mwOne',seek&&cue===1);
   board.classList.toggle('mwTwo',seek&&cue===2);
   board.classList.toggle('mwCatch',show&&d.found===true);
   board.classList.toggle('pbBaiting',canFish);
   board.classList.toggle('pbPick',allowed&&!boss&&pending<0);
   if(seek&&d.bait&&ms-d.bait.at<=760){
    for(const index of [d.bait.key,d.bait.twin]){
     const target=buttons[index];
     if(target&&!target.classList.contains('pbSplash')){
      target.style.setProperty('--late',Math.min(0,d.bait.at-ms)+'ms');
      target.classList.add('pbSplash');
      if(index===d.bait.key)chime([880,530,420],.025)
     }
    }
   }
   const team=seekers(s),n=team.filter(i=>s.people[i].ready).length;
   const name=leader.left?'CPU':leader.name;
   // Count the two beats out loud on the teaching round, without
   // pointing out the correct bird. Keep the second beat on the same
   // clock as the visual and audio cues even on a late-joining phone.
   const teach=s.leg===1&&seek&&!boss&&mine<0;
   const heading=show?(d.found===null?(d.split?'Split! No points':'Auto hide · No points'):d.bonus?(d.found?'Both sides +1!':'Trickster +2!'):d.found?'Seekers +1!':'Trickster +1!'):
    seek?(boss?canFish?double?'Toss two fish!':'Toss a fish?':d.bait?'Fish tossed!':'Can they spot you?':watch?'Watch for two wiggles!':tv?'Who wiggled twice?':mine>=0?'You picked #'+(mine+1)+'!':'Tap the double wiggle!'):
    boss?'Tap a hiding spot!':name+' is hiding…';
   call.textContent=teach&&cue?(cue===1?'One…':'Two! Which bird?'):heading;
   detail.textContent=show?(boss||tv||mine==null?'':mine===d.key?'You got it! · ':'You picked #'+(mine+1)+' · ')+d.caught+' / '+d.total+' spotted #'+(d.key+1)+(d.split?' · Even split':d.bonus?' · Fish +1!':''):
    seek?canFish?((double?'Tap one · Two fish':'Tap another bird')+' · Fool '+hooks(team.length)+' for +1'):boss?'Hidden in #'+(d.pick+1)+' · '+n+' / '+team.length+' in':
    teach&&cue===2?'Pick the bird that moved twice!':
    double&&watch?'Ignore both fish · Watch for two wiggles':tv&&s.leg>=2?'Need '+need(team.length)+' right · Fish +1 for fooling '+hooks(team.length):
    watch?s.leg>=2?'Ignore fish! Count two wiggles.':'One wiggle is a decoy':mine>=0||tv?n+' / '+team.length+' guesses in · Need '+need(team.length)+' right':team.length>1?'Call it out · Need '+need(team.length)+' right':'Which penguin wiggled twice?':
    double?(boss?'Twin fish! One tap sends two decoys':'Twin fish! Ignore both splashes'):
    boss?'Your penguin will wiggle twice':
    s.leg===1?'Only one penguin wiggles twice':'Ignore the fish. Watch for two wiggles!';
   buttons.forEach((b,i)=>{
    b.disabled=!allowed||canFish&&i===d.pick;
    b.classList.toggle('pbFishing',canFish&&pending===i);
    b.classList.toggle('pbMine',mine===i);
    // On reveal, distinguish the local choice from the answer. Keep
    // all identities off the board until the last private vote is locked.
    if(show&&i===mine&&!boss)b.classList.add(i===d.key?'mwFound':'mwFooled');
    b.setAttribute('aria-pressed',String(mine===i))
   });
   guesses.innerHTML=team.map(i=>{
    const p=s.people[i],picked=picks[i],correct=picked===d.key;
    return '<span class="pbVote '+(show?(correct?'right':'wrong'):seek&&!p.ready?'waiting':'')+(i===s.me?' self':'')+'" aria-label="'+esc(p.name)+(show?(picked==null?' missed':' chose '+(picked+1)):'')+'">'+face(p)+(show?'<b>'+(picked==null?'–':picked+1)+'</b>':'')+'</span>'
   }).join('')
  }
  return {frame}
 }
 C.hide={rounds,start,accept,update,view,create,pace,need,hooks}
})();

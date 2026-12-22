/* Presentation only. All input, shot simulation and scoring stay with the game. */
(()=>{'use strict';
function init(){
 document.body.classList.add('golf-polished');
 const host=document.querySelector('#round-intro')||document.querySelector('#daily-lobby');
 if(host){
  if(window.GolfControls?.isMotion){const note=document.createElement("p");note.className="orientation-note";note.textContent="On iPhone, turn on Portrait Orientation Lock in Control Center to stop the screen turning during your swing. Motion controls still work with the screen locked upright.";host.append(note);}
  const labels=[...host.querySelectorAll('.difficulty-picker')];if(labels.length){
   const details=document.createElement('details');details.className='round-preferences';const summary=document.createElement('summary');details.append(summary);labels[0].before(details);
   for(const label of labels){const note=label.nextElementSibling;if(note?.matches('p.muted')){details.append(label,note);}else details.append(label);}
   const update=()=>{const difficulty=host.querySelector('[aria-label="Forgiveness mode"]')?.value||'normal';summary.textContent=(window.GolfControls?.label||'Touch')+' · '+(window.GolfDifficulty?.modes[difficulty]?.name||difficulty)+' · Change setup';};details.addEventListener('change',update);update();
  }
 }
 const lobby=document.querySelector('#daily-lobby'),cards=document.querySelector('#daily-cards');
 if(lobby&&cards){
  const requested=new URLSearchParams(location.search).get('challenge'),nine=requested==='nine'||window.DailyGolf?.championships.some(c=>c.id===requested);let filtered=!!requested;const kicker=lobby.querySelector('.eyebrow');if(kicker)kicker.textContent=nine?'NINE HOLES. FOUR WORLDS.':requested==='corner'?'FEATURED PRACTICE.':requested==='risk'?'PLAY ANYTIME.':['pin','updown'].includes(requested)?'A NEW CHALLENGE. EVERY DAY.':'FRESH GOLF. EVERY DAY.';
  const back=document.createElement('button');back.type='button';back.className='browse-daily';back.textContent='Browse all golf events';cards.before(back);back.hidden=!filtered;
  const filter=()=>{if(filtered&&requested==='nine'){for(const c of cards.children)c.hidden=!c.classList.contains('nine-course');lobby.querySelector('h1').textContent='Choose your nine.';return;}const target=document.getElementById('course-'+requested);if(!filtered||!target)return;for(const c of cards.children)c.hidden=c!==target;const title=target.querySelector('h2')?.textContent;if(title)lobby.querySelector('h1').textContent=requested==='corner'?'World Tour practice':title;};
  back.onclick=()=>{filtered=false;for(const c of cards.children)c.hidden=false;back.hidden=true;lobby.querySelector('h1').textContent='Find your next round';if(kicker)kicker.textContent='NINE HOLES. DAILY CHALLENGES. MORE GOLF.';if(intro)intro.textContent='Four nine-hole worlds, fresh daily courses and challenges, plus anytime play. Choose a course to see its ranked rules.';const url=new URL(location.href);url.searchParams.delete('challenge');url.searchParams.delete('leaderboard');history.replaceState(null,'',url);};
  new MutationObserver(filter).observe(cards,{childList:true});filter();
  const intro=[...lobby.children].find(n=>n.matches('p.muted'));if(!requested){lobby.querySelector('h1').textContent='Find your next round';if(kicker)kicker.textContent='NINE HOLES. DAILY CHALLENGES. MORE GOLF.';}if(intro)intro.textContent=!requested?'Four nine-hole worlds, fresh daily courses and challenges, plus anytime play. Choose a course to see its ranked rules.':nine?'Four distinct worlds. Nine holes each. Unlimited ranked rounds, separate Touch and Motion boards, and a best score for every difficulty.':requested==='corner'?'Choose a three-hole tour from eight collections. Unlimited practice; no ranked attempt used.':requested==='risk'?'Always available. Unlimited ranked rounds; your best total counts.':['pin','updown'].includes(requested)?'A new skill challenge every day. One ranked attempt, then unlimited practice.':'Four daily courses and two daily challenges. One ranked attempt per event, then practice. Risk & Reward is always available.';
  const friends=lobby.querySelector('.friends');if(friends){const d=document.createElement('details');d.className='clubhouse-disclosure';const s=document.createElement('summary');s.textContent='Friends & clubhouse';d.append(s);friends.before(d);d.append(friends);if(new URLSearchParams(location.search).has('invite'))d.open=true;}
 }
}
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',init);else init();
})();

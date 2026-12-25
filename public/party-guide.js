// Shared by the ready screen, live help and the room display.
(()=>{
 const C=globalThis.PartyCore;
 const lessons=[
 ["Scoop up apples and coins!", "Tap Boost to bump rivals. Boost through a third prize to recharge faster.", "Apples +1. Coins +3. Every third pickup automatically adds +3."],
 ["Bump other bubbles!", "Tap a rival or drag for power. Stay unpopped longest for a bonus. Back in next launch!", "Bump +1. Extra rivals and pops +2. Duck +2 from launch 3."],
 ["Give the funniest excuse", "Write an excuse or send a suggestion. Tap every funny answer, then Done.", "+1 per vote. +1 for voting at least once."],
 ["Collect the stars!", "Jump the red bar on cue. Steer in the air to land on a rival!", "Star +3. Leap +1 or +3 on cue. Bump on that landing for +1."],
 ["Take a bag to any bell", "Grab a bag on the left. Dodge the monster on your way right. Tap Ding to block!", "+3 per delivery. The monster takes your bag on contact."],
 ["Serve the gold bell!", "Match your bell number. Sprint into rivals to bump them aside!", "+3 per drink. Your next one is ready right away."],
 ["Grab stars. Whack rivals!", "Whack rivals inside your ring, then sprint for stars while they fly!", "+1 per star or swing that hits. You keep your points when hit."],
 ["Get in the picture!", "Get in the ring for the flash. Tap Pose to bump rivals out!", "+4 inside, +1 for posing and +1 for closest to center. Seven photos."],
 ["Claw vs. toys", "Toys, tap Wake up to join! Dash out of red. The claw needs just one catch per grab.", "Catch one for Claw +1. A miss gives Toys +1. Most points in 5 grabs."],
 ["Catch falling stars!", "Stand on gold. Tap Chomp as stars land to reach farther and bump rivals!", "Catch +2. A pink rock briefly stuns you. Nine showers."],
 ["Collect the most socks!", "Jump the vacuum! A hit spills up to 2 socks. Anyone can grab them.", "Sock +1. Jump the vacuum +3. Bump a rival on that landing for +1."],
 ["Grab the loot!", "Tap parcels. Three golds in a row turn the next plain box mint for +4!", "Box +1. Gold +2. Bag +3. Red bombs stun and cost 1."],
 ["Launch your rocket!", "Agree on a launch time. Tap Launch together in the gold zone before red!", "More charge earns up to 6. Launch within 0.8s of your crew for +2."],
 ["Win the four-lap race!", "Tap Boost to start. Steering is automatic. Boost on gold and draft behind rivals to recharge faster.", "First across the line wins. At time up, unfinished karts rank by distance."],
 ["Paint the most tiles!", "Tap or drag across glowing tiles to steal them. A star paints two!", "Most tiles wins +3. Tie +1. Five rounds."],
 ["Build your bridge!", "Tap Build as fast as you can! Each tap adds one plank.", "Each plank earns a point."],
 ["Sell a ridiculous idea", "Write a slogan or use a suggestion. Choose one pitch to fund per group.", "Most funding wins! Smaller groups have smaller budgets."],
 ["Finish the headline", "Write about a friend or use a suggestion. In the news? Pick one favorite. Others tap all the funny ones.", "Each vote +1. The featured friend’s pick +2."],
 ["Build a silly racer!", "Draw or stamp a part. Pick a racer. Boost on gold three times, then jump your obstacle!", "Winning art +3. Winning pick +5. Equal speed shares the win."],
 ["Send the funniest reply", "Reply in character or send a suggestion. Tap every funny reply, then Done.", "+1 per vote. +1 for voting. Guess a secret goal for +1."],
 ["Share or steal?", "Talk it over at your table. Tap your secret choice. Play three deals.", "Share +3. The only thief at your table gets +6. Two or more thieves get 0."],
 ["Spot the dancing penguin", "Tap the penguin that wiggles. A different one takes over after every hit.", "+1 per dancer in 20 seconds. A miss briefly pauses your taps."],
 ["Find the odd drawing", "Sketch your word. Use a shape to get started! Tap the drawing that looks different.", "Spot them for +3. The odd artist gets +4 for fooling most voters, +3 for a tie."],
 ["Read a friend’s mind!", "One round! The guest picks secretly. Everyone else guesses their choice.", "+3 for a match. The guest gets +3 if at least half guess right."],
  ['Pass the hot parcel','Tap Pass four times to send the parcel to the nearest rival. It pops every 6 seconds. Get caught and lose your star.','Start with 10. Gain 1 per pass and lose 5 if it pops on you.'],
  ['Route the parcel to your target','Tap Turn to reverse the arrow at your seat. When the parcel reaches you, it follows your arrow to a neighbor.','+4 each time it lands on your gold target. Your target then moves.'],
 ["Jump over the cones", "Your character runs automatically. Tap Jump when the button turns gold.", "+1 per cone cleared. Miss one and keep running. There are 12 cones."],
  ['Tap the mole!','Tap each mole. Follow the dots to catch the last moving gold mole!','Score 1 per hit and 3 extra once per gold flash.'],
  ['Hit the beat!','Tap a drum when its falling note reaches the gold ring.','Center +2. Edge +1. Last star doubles. Five faster verses!'],
  ['Cross the glass!','Cross three bridges. Remember the gold path. On GO, tap one lane per row from the bottom.','First try before a hint +2. Other steps +1. Finish +2. No falls +2. Speed up to +3.']
 ];
 const jobs={
  8:[['Claw','Each grab, nudge the stick and let go to follow a toy. Tap Grab on gold. Steer as it drops.','Catch any toy for +1. Misses grow your ring. Most points in 5 grabs.'],['Toy','Tap Wake to join. That saves your Dash. Ignore amber and Dash when the claw drops red!','All escape for Toys +1. One catch gives Claw +1. Most points in 5 grabs.']],
 };
 function groupLesson(s){
  const g=s.game,i=s.me,tv=i<0,boss=i===s.lead,blue=s.sidesBySeat[i]===1;
  const label=tv?'Berry vs Blue':blue?'Team Blue':'Team Berry';
  const role=(name,other)=>tv?s.people[s.lead].name+' is the '+name:boss?'You’re the '+name:'You’re a '+other;
  if(g===4){
   const tag=s.tagValue??s.world?.tagValue??(s.sidesBySeat.length>8?3:s.sidesBySeat.length>2?2:1);
   const alarm=s.sidesBySeat.length>=4;
   return {label:role('manager','runner'),goal:tv?'Tags vs deliveries':boss?'Tag the bag carriers!':'Get a bag to any bell!',
    how:alarm?(tv?'Carry bags left to right. Two quick steals light Team Ding. Any runner can save the crew!':
     boss?'Tap Burst to chase bags. Two quick tags let runners shield all carriers!':
     'Carry bags right. Ding blocks a tag. After two quick steals, tap Team Ding to save everyone!'):
     tv?'Take a bag to any bell on the right. The monster manager steals bags on contact!':
     boss?'You’re the bag monster! Tap Burst to chase. Touch a carrier to steal the bag!':
     'Carry a bag from left to right. Tap Ding to repel the monster before it steals your bag!',
    points:'Manager +'+tag+' per tag. Runners +1 per delivery. Higher score wins.'}
  }
  if(g===5)return {label,goal:'Deliver your drink!',
   how:s.people.length>2?'Match your bell. Sprint beside a bumped teammate to carry both drinks to your bell!':'Match your bell. Sprint to bump your rival and deliver first!',
   points:'+3 per drink. Highest team average wins.'};
  if(g===11)return {label,goal:'Snatch the most loot!',
   how:'Three golds in a row unlock a mint box (+4). Purple bags steal. Avoid red!',
   points:'Box +1. Gold +2. Bag +1 plus a steal. Bomb −1 and stun. Best team average wins.'};
  if(g===14)return {label:s.people.some(p=>p.bot)?(tv?'Player vs CPU':'You vs CPU'):label,goal:'Paint the most tiles!',
   how:tv?'Tap or drag over rival tiles. Stars splash two!':'Tap or drag on glowing tiles for '+(blue?'blue ◆':'pink ♥')+'. A star paints two!',
   points:'Most tiles wins +3. Tie +1. Five rounds.'+(s.people.filter(p=>!p.left).length%2?' Smaller crews get extra splashes.':'')};
  if(g===15)return {label,goal:'Build your bridge first!',
   how:'Tap Build fast! At halfway, pause and tap together on gold.',
   points:`Build ${C.taps.bridgeTarget} planks per player. Gold adds 6, or 9 with a teammate or on a one-person crew.`};
  if(g===21){
   const n=s.people.filter(p=>!p.bot&&!p.left).length-1;
   return {label:role('trickster','seeker'),goal:boss?'Hide in a penguin!':'Which bird wiggles twice?',
    how:boss?'Tap a bird to hide. From round 2, fool '+C.hide.hooks(n)+' with a fish for +1!':
     'Tap the bird that wiggles twice. Ignore the fish. Call out the number!',
    points:'Seekers need '+C.hide.need(n)+' of '+n+' right or Trickster wins. '+(n%2?'':'Split scores 0. ')+(tv?'Fish +1 for fooling '+C.hide.hooks(n)+'. ':'')+C.hide.rounds+' rounds. Double fish in the last two!'}
  }
  if(g===26){
   const target=s.duel?.target??C.dodge.target(s);
   return {label:role('boss','runner'),goal:boss?'Trip the runners!':'Dodge the rollers!',
    how:boss?'Tap Roll low or Roll high. Tap on gold for extra speed.':
     tv?'Tap or swipe up to jump pink. Swipe down to duck blue!':
     'Tap or swipe up to jump pink. Swipe down to duck blue!',
    points:'Boss needs '+target+' trips across 8 waves. Only player throws count.'}
  }
  if(g===28)return {label,goal:'Rock the crowd!',
   how:'Tap a drum when its falling note reaches the gold ring. The last star doubles!',
   points:'Center +2. Edge +1. Best team average wins each verse. Most wins in five verses!'}
 }
 function lesson(s){
  if(s.game===14&&s.phase==='quick')return {label:'Tap to play',goal:'Clear the board',how:'Tap 1 through 9 in order.',points:'+1 per correct tap.'};
  if(s.game===45)return {label:s.me<0?'Jump on your phones':'One button',goal:'Jump the cones!',
   how:'Jump on gold. Aim for the moving star. Clear pink to send a roller!',
   points:'Clear +1, center +2. Last 3 double. Jump to block. Dead center returns for +1. A miss pays the sender +1.'};
  if(C.festival?.games[s.game])return C.festival.lesson(s);
  if(s.sidesBySeat){
   const group=groupLesson(s);
   if(group)return group
  }
  const g=s.game,i=s.me,[goal,how,base]=lessons[g];
  const points=g===1?base+' Last longest before your first pop for +5. Ties +2.':
   C.survivalModes[g]?base+(g===3?' Avoid the bar longest':' Stay safe longest')+' for +5. Ties +2.':base;
  const tv=i<0,role=jobs[g]?.[Number(i!==s.lead)];
  let label=C.taps.games.includes(g)?'Tap to play':C.live.includes(g)?'Steer + '+C.buttons[g]:g===1?'Five launches':g===12?'Team up':[18,22].includes(g)?'Draw on your phone':[20,23].includes(g)?'Pick one':'Write & vote';
  const contest=s.people.filter(p=>!p.left).length>1;
  if(g===15)return {goal,how,label,points:`Race to ${C.taps.bridgeTarget} planks in ${C.taps.bridgeSeconds} seconds. ${base}`};
  if(g===12&&s.people.filter(p=>!p.left).length<4)return {goal,how,label:'One crew',points};
  if(g===17)return {goal,how,label,points:
   (s.editorWeight??(s.people.filter(p=>!p.left).length<5?1:2))===1?
    '+1 per vote. +1 for voting. No voting for yourself.':
    '+1 per vote. Guest pick counts twice. +1 for voting. No self-votes.'};
  if([2,16,19].includes(g))return {goal,how,label,points:base+' No voting for yourself.'};
  if(g===20&&s.people.filter(p=>!p.left).length===2)return {goal:'Outsmart your rival!',label:'Three deals',
   how:'Share earns 3. Steal beats Share. Trap catches a thief.',
   points:'A successful Steal earns 6, a Trap earns 3. A miss earns 0.'};
  if(g===20&&s.people.filter(p=>!p.left).length>=6)return {goal,how,label:'Tables change each deal',points:base};
  if(contest&&g===27)return {goal,how,points:'Hit +1. Gold +3. Fastest clean hit on the last gold earns another +2.',label:tv?'Play on your phones':'Tap to play'};
  if(contest&&g===29)return {label:tv?'Play on your phones':'Three bridges',goal,how:how+' Across? Send a light!',points:points+' A rescue saves 0.5s for the speed bonus.'};
  if(contest&&C.taps.checkpoints[g]){
   const step=C.taps.checkpoints[g],unit=({11:'parcels',14:'gates',15:'planks',21:'dancers',26:'cones'})[g];
   return {goal,how,points:base+' Race to '+step+', '+step*2+', '+step*3+' '+unit+(g===15?'.':' and beyond.')+' First there gets +2.',label:tv?'Play on your phones':'Race for stars'}
  }
  if(g===8&&!tv)return {goal:i===s.lead?'Catch any toy!':'Dodge the claw!',how:role[1],points:role[2],label:i===s.lead?'You’re the claw':'You’re a toy'};
  if(g===13)return {goal,how,points,label:tv?'Find your kart number on your phone':'You’re kart #'+(i+1)+' · Look for the aqua ring'};
  if(tv&&g===0)return {goal:'Grab apples and coins to score!',how,points,label:'Steer + Boost on your phone'};
  if(tv&&g===6)return {goal:'Grab stars and whack rivals!',how:'Tap when Whack lights up. Look for the mint glow at your feet!',points,label:'Steer + Whack on your phone'};
  if(tv)label=g===8?s.people[s.lead].name+' is the claw':'Play on your phones';
  return {goal,how,points,label}
 }
 C.lesson=lesson
})();

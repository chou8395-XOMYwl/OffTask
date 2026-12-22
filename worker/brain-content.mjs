import {advancedModes,advancedPuzzle,advancedJudge,shapeKey} from './brain-advanced.mjs';
import {extraWords,extraTrivia,ladderClues} from './brain-bank.mjs';
// Server-only puzzle bank. Solutions never ship with the browser assets.
export const brainModes={
 ...advancedModes,
 scramble:{name:'Word Scramble',tag:'UNTANGLE THE LETTERS',description:'Five scrambled words with a clue. Find each word before time runs out.',seconds:45},
 ladder:{name:'Word Ladder',tag:'ONE LETTER AT A TIME',description:'Connect two words by changing one letter per step. Five short ladders, with clues for each missing rung.',seconds:60},
 grid:{name:'Memory Grid',tag:'SEE IT. SAVE IT. REBUILD IT.',description:'Memorize the glowing tiles, then recreate the pattern. Five grids get bigger as you go.',seconds:25},
 sequence:{name:'Sequence Recall',tag:'KEEP THE SIGNAL ALIVE',description:'Watch the numbered lights, then tap them back in order. Five sequences grow from four to eight beats.',seconds:25},
 logic:{name:'Number Logic',tag:'FIND THE MISSING LINK',description:'Spot the rule in five number patterns. A fresh set of arithmetic, alternating and growing-step sequences each day.',seconds:30},
 trivia:{name:'Trivia Sprint',tag:'5 QUESTIONS · 15 SECONDS EACH',description:'Five multiple-choice questions with 15 seconds to read and answer. Accuracy and speed count.',seconds:15}
};
export function brainDay(now=Date.now()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
function rng(seed){let a=2166136261;for(const c of seed)a=Math.imul(a^c.charCodeAt(0),16777619);return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const words=[
 ['PLANET','A world orbiting a star'],['BRIDGE','A structure spanning a river'],['CANDLE','A wax light with a wick'],['FOREST','A large area of trees'],['ORANGE','A citrus fruit with the same name as its color'],['PENCIL','A writing tool with a graphite core'],['ROCKET','A vehicle propelled into space'],['WINDOW','A glass opening in a wall'],['CASTLE','A fortified royal residence'],['GUITAR','A six-string instrument you strum'],['ANCHOR','A heavy device that keeps a ship in place'],['BASKET','A woven container'],['BUTTON','A small fastener sewn onto clothing'],['CAMERA','A device that takes photographs'],['DESERT','A very dry landscape'],['ENGINE','The machine that powers a car'],['FEATHER','A bird’s lightweight covering'],['GARDEN','A place to grow flowers and vegetables'],['HAMMER','A tool for driving nails'],['ISLAND','Land surrounded by water'],['JACKET','An outer garment with sleeves'],['KITTEN','A young cat'],['LADDER','A tool with rungs for climbing'],['MAGNET','An object that attracts iron'],['NEEDLE','A thin tool used with thread'],['OYSTER','A shellfish that may produce a pearl'],['PIRATE','A robber who attacks ships at sea'],['QUARTZ','A common mineral used in watches'],['RABBIT','A long-eared hopping mammal'],['SADDLE','The seat placed on a horse'],['TUNNEL','A passage through a hill'],['UMBRELLA','A portable canopy for rain'],['VIOLIN','A four-string instrument played with a bow'],['WALNUT','An edible nut with a wrinkled kernel'],['ZIPPER','A fastener with interlocking teeth'],['BALLOON','An inflatable rubber decoration'],['COMPASS','An instrument that points north'],['DIAMOND','A gemstone made of carbon'],['ECLIPSE','When one celestial body blocks another from view'],['FOUNTAIN','A feature that sprays decorative water'],['GLACIER','A slowly moving mass of ice'],['HORIZON','Where the sky appears to meet the ground'],['JOURNEY','An act of traveling from one place to another'],['LANTERN','A portable light with a protective case'],['MIRROR','A surface that reflects your image'],['OCTOPUS','A sea animal with eight arms'],['PENGUIN','A flightless seabird associated with Antarctica'],['RAINBOW','An arc of colors after rain'],['SPARROW','A small common brown-and-gray bird'],['THUNDER','The sound following lightning'],['VOLCANO','A mountain that can erupt lava'],['WHISPER','Speaking very softly'],['LIBRARY','A place to borrow books'],['MEADOW','An open field of grass and wildflowers'],['NAPKIN','A cloth or paper used to wipe your mouth'],['PUZZLE','A problem designed to test ingenuity'],['SILVER','The precious metal with symbol Ag'],['TURTLE','A reptile with a protective shell'],['VELVET','A fabric with a soft dense pile'],['WIZARD','A magic user in fantasy stories']
];
const ladders=[
 [['COLD','CORD','CARD','WARD','WARM'],['A thin rope','A playing ___','A hospital section']],
 [['HEAD','HEAL','TEAL','TELL','TALL','TAIL'],['Recover from an injury','A blue-green color','Say or inform','Having great height']],
 [['CAT','COT','DOT','DOG'],['A small portable bed','A tiny round mark']],
 [['HATE','HAVE','HIVE','DIVE'],['Possess','A home for bees']],
 [['BOOK','COOK','COOL','POOL'],['Prepare food with heat','Slightly cold']],
 [['HAND','SAND','SANE','SAME'],['Fine grains on a beach','Of sound mind']],
 [['FIRE','TIRE','TIDE','SIDE'],['A rubber wheel covering','The rise and fall of the sea']],
 [['MOON','MOAN','MEAN','MEAT'],['A low sound of discomfort','The arithmetic average']],
 [['FALL','WALL','WALK','TALK'],['A vertical divider in a room','Travel on foot']],
 [['SING','SINK','SILK','MILK'],['A basin with a faucet','A smooth fabric from cocoons']],
 [['BALL','BELL','BELT','MELT'],['A ringing metal instrument','A strap worn around the waist']],
 [['PIG','PIN','PAN','MAN'],['A small pointed fastener','A shallow cooking vessel']],
 [['FOOD','FOOT','SOOT','BOOT'],['The body part inside a shoe','Black residue from smoke']],
 [['RICE','RACE','FACE','FACT'],['A speed contest','The front of your head']],
 [['MICE','MILE','MILD','WILD'],['A distance of 5,280 feet','Not harsh or spicy']],
 [['BEND','BAND','BOND','POND'],['A group of musicians','A connection or tie']],
 [['GOLD','TOLD','TOLL','TALL'],['Past tense of tell','A fee to use a road']],
 [['CAKE','CANE','CONE','BONE'],['A walking stick','An ice cream holder']],
 [['ROAD','TOAD','TOLD','GOLD'],['A warty amphibian','Past tense of tell']],
 [['COST','COAT','BOAT','BEAT'],['An outer garment','A small watercraft']]
];
// Each entry: prompt, correct option, three distractors. Stable, unambiguous facts.
const trivia=[
 ['Which planet is known as the Red Planet?','Mars','Venus','Jupiter','Mercury'],
 ['How many sides does a hexagon have?','6','5','7','8'],
 ['What is the chemical symbol for gold?','Au','Ag','Fe','Go'],
 ['What is the largest ocean on Earth?','Pacific','Atlantic','Indian','Arctic'],
 ['Who wrote Romeo and Juliet?','William Shakespeare','Charles Dickens','Jane Austen','Mark Twain'],
 ['What is the capital of Japan?','Tokyo','Kyoto','Seoul','Beijing'],
 ['Which gas do plants absorb during photosynthesis?','Carbon dioxide','Helium','Hydrogen','Neon'],
 ['How many minutes are in three hours?','180','120','150','240'],
 ['What instrument has black and white keys?','Piano','Trumpet','Violin','Flute'],
 ['Which animal is the tallest living land animal?','Giraffe','Elephant','Ostrich','Camel'],
 ['What is the square root of 81?','9','8','7','6'],
 ['Which continent contains the Sahara Desert?','Africa','Asia','Australia','Europe'],
 ['What is H₂O commonly called?','Water','Salt','Oxygen','Sugar'],
 ['How many players are on court for one basketball team?','5','6','7','4'],
 ['Which planet has the most prominent ring system?','Saturn','Mars','Earth','Venus'],
 ['Which organ pumps blood through the body?','Heart','Liver','Lung','Kidney'],
 ['What is the capital of France?','Paris','Lyon','Rome','Madrid'],
 ['Which shape has three sides?','Triangle','Pentagon','Hexagon','Rectangle'],
 ['Which mammal lays eggs?','Platypus','Dolphin','Koala','Otter'],
 ['In golf, one stroke under par is called what?','Birdie','Eagle','Bogey','Albatross'],
 ['What is the freezing point of pure water at standard pressure in Celsius?','0°','10°','32°','100°'],
 ['Which language is primarily spoken in Brazil?','Portuguese','Spanish','French','Italian'],
 ['What is 12 × 12?','144','124','132','156'],
 ['Who painted the Mona Lisa?','Leonardo da Vinci','Vincent van Gogh','Pablo Picasso','Claude Monet'],
 ['Which part of a plant usually absorbs water from soil?','Roots','Flowers','Fruit','Petals'],
 ['What is the smallest prime number?','2','0','1','3'],
 ['How many strings does a standard violin have?','4','5','6','8'],
 ['Which metal is liquid at typical room temperature?','Mercury','Iron','Copper','Aluminum'],
 ['What is the capital of Italy?','Rome','Venice','Milan','Naples'],
 ['Which chess piece moves in an L shape?','Knight','Bishop','Rook','King'],
 ['What is the largest planet in our solar system?','Jupiter','Saturn','Neptune','Earth'],
 ['Which ocean lies between Africa and Australia?','Indian','Arctic','Atlantic','Southern'],
 ['How many degrees are in a right angle?','90','45','180','360'],
 ['Which animal produces silk for silkworm silk fabric?','Silkworm','Honeybee','Ant','Ladybug'],
 ['Who wrote Pride and Prejudice?','Jane Austen','Emily Brontë','Mary Shelley','Virginia Woolf'],
 ['What is the chemical symbol for oxygen?','O','Ox','Og','Om'],
 ['What is the capital of Canada?','Ottawa','Toronto','Vancouver','Montreal'],
 ['How many days are in a leap year?','366','365','364','367'],
 ['What is a baby frog called?','Tadpole','Joey','Calf','Cub'],
 ['In standard chess, how many squares are on the board?','64','49','81','100'],
 ['Which planet is closest to the Sun?','Mercury','Venus','Earth','Mars'],
 ['What is 15% of 200?','30','15','20','45'],
 ['Which country is home to the pyramids at Giza?','Egypt','Greece','Mexico','India'],
 ['What do bees collect from flowers to make honey?','Nectar','Sap','Dew','Seeds'],
 ['Which musical instrument is commonly played with a bow?','Cello','Tuba','Clarinet','Drum'],
 ['How many colors are traditionally named in a rainbow?','7','5','6','8'],
 ['Which blood cells mainly carry oxygen?','Red blood cells','White blood cells','Platelets','Stem cells'],
 ['Which city is home to the Colosseum?','Rome','Athens','Paris','Istanbul'],
 ['What is the opposite compass direction to southeast?','Northwest','Northeast','Southwest','North'],
 ['How many faces does a cube have?','6','4','8','12'],
 ['Which element has the chemical symbol Fe?','Iron','Fluorine','Francium','Lead'],
 ['Which sport uses a shuttlecock?','Badminton','Squash','Tennis','Volleyball'],
 ['What is the capital of Australia?','Canberra','Sydney','Melbourne','Perth'],
 ['Which fraction is equal to 0.75?','3/4','2/3','1/4','4/5'],
 ['Which animal is known for changing skin color using chromatophores?','Octopus','Penguin','Rabbit','Dolphin'],
 ['Who wrote The Hobbit?','J. R. R. Tolkien','C. S. Lewis','J. M. Barrie','Lewis Carroll'],
 ['What is the hardest natural mineral on the Mohs scale?','Diamond','Quartz','Topaz','Talc'],
 ['Which part of the eye controls how much light enters by changing pupil size?','Iris','Retina','Lens','Cornea'],
 ['In golf, two strokes under par is called what?','Eagle','Birdie','Bogey','Par'],
 ['What is 7 × 8?','56','54','64','48'],
 ['Which continent is the Amazon rainforest primarily in?','South America','Africa','Asia','North America'],
 ['Which number is a prime?','17','21','27','33'],
 ['What is the chemical symbol for silver?','Ag','Au','Si','Sr'],
 ['What is the capital of Spain?','Madrid','Barcelona','Lisbon','Seville'],
 ['How many legs does a spider have?','8','6','10','12'],
 ['Which process turns liquid water into vapor?','Evaporation','Freezing','Condensation','Melting'],
 ['What is the perimeter of a square with sides of 4 cm?','16 cm','8 cm','12 cm','20 cm'],
 ['Which fictional detective lived at 221B Baker Street?','Sherlock Holmes','Hercule Poirot','Miss Marple','Nancy Drew'],
 ['What is the largest living species of bird?','Ostrich','Emu','Albatross','Eagle'],
 ['Which planet do we live on?','Earth','Mars','Venus','Neptune'],
 ['Which country has a maple leaf on its national flag?','Canada','Denmark','Finland','Switzerland'],
 ['Which force keeps planets in orbit around the Sun?','Gravity','Friction','Magnetism','Buoyancy'],
 ['What is 1,000 meters equal to?','1 kilometer','1 centimeter','1 millimeter','1 decimeter'],
 ['Which composer wrote the famous Fifth Symphony in C minor?','Ludwig van Beethoven','Frédéric Chopin','Antonio Vivaldi','Claude Debussy'],
 ['How many letters are in the modern English alphabet?','26','24','25','28'],
 ['Which animal is a marsupial?','Kangaroo','Tiger','Zebra','Hedgehog'],
 ['What is the capital of Greece?','Athens','Sparta','Thessaloniki','Patras'],
 ['Which number comes next: 2, 4, 8, 16?','32','18','24','30'],
 ['What is the main ingredient in traditional guacamole?','Avocado','Cucumber','Pea','Spinach'],
 ['Which part of a computer is commonly called its brain?','CPU','Keyboard','Monitor','Power supply']
];
export function brainPuzzle(seed,mode,index,selection=null){
 if(Object.hasOwn(advancedModes,mode))return advancedPuzzle(seed,mode,index);
 const r=rng(seed+'/'+mode+'/'+index),integer=(a,b)=>a+Math.floor(r()*(b-a+1));
 // Consecutive days draw disjoint packs from fixed shuffled banks before cycling.
 const dayIndex=Math.floor(Date.parse(seed.slice(0,10)+'T12:00:00Z')/86400000);
 const pick=(bank,salt)=>selection||shuffle(bank,rng(salt+(seed.length===10?'':seed)))[((Number.isFinite(dayIndex)&&seed.length===10?dayIndex*5:0)+index)%bank.length];
 const q={kind:mode,seconds:brainModes[mode].seconds};
 if(mode==='scramble'){const [answer,clue]=pick(words,'arc-words-v1');let letters=shuffle(answer.split(''),r).join('');if(letters===answer)letters=answer.slice(1)+answer[0];return {...q,clue,letters,answer,explanation:answer};}
 if(mode==='ladder'){const [path,clues]=pick(ladders,'arc-ladders-v1');return {...q,start:path[0],target:path.at(-1),clues,answer:path.slice(1,-1),explanation:path.join(' → ')};}
 if(mode==='grid'){const size=index<2?3:index<4?4:5,count=index+3,pattern=shuffle(Array.from({length:size*size},(_,i)=>i),r).slice(0,count).sort((a,b)=>a-b);return {...q,size,count,previewMs:index<3?4000:5000,pattern,answer:pattern,explanation:'The highlighted tiles are the original pattern.'};}
 if(mode==='sequence'){const pattern=Array.from({length:index+4},()=>integer(0,5));return {...q,count:pattern.length,previewMs:1000+pattern.length*800,pattern,answer:pattern,explanation:pattern.map(n=>n+1).join(' → ')};}
 if(mode==='trivia'){const [prompt,answer,...wrong]=pick(trivia,'arc-trivia-v1'),options=shuffle([answer,...wrong],r);return {...q,prompt,options,answer:options.indexOf(answer),explanation:answer};}
 const a=integer(2,12),b=integer(2,8),type=shuffle([0,1,2,3,4],rng(seed+'/logic-order'))[index%5];let nums,answer,explanation;
 if(type===0){nums=Array.from({length:5},(_,i)=>a+i*b);answer=a+5*b;explanation=`Add ${b} each time.`;}
 if(type===1){nums=Array.from({length:5},(_,i)=>a*2**i);answer=a*32;explanation='Double each number.';}
 if(type===2){const step=b===2?3:b;nums=[a,a+step,a+step+2,a+2*step+2,a+2*step+4];answer=a+3*step+4;explanation=`Alternate adding ${step} and adding 2.`;}
 if(type===3){nums=[a];for(let i=1;i<5;i++)nums.push(nums.at(-1)+b*i);answer=nums.at(-1)+b*5;explanation=`Add ${b}, then ${2*b}, then ${3*b}, and so on.`;}
 if(type===4){nums=[a,b];for(let i=2;i<5;i++)nums.push(nums.at(-1)+nums.at(-2));answer=nums.at(-1)+nums.at(-2);explanation='Each number is the sum of the two before it.';}
 return {...q,nums,answer,explanation};
}
export function brainJudge(q,answer,elapsed){
 if(Object.hasOwn(advancedModes,q.kind))return advancedJudge(q,answer,elapsed);
 const normalize=x=>typeof x==='string'?x.trim().toUpperCase():'';let fraction=0;
 if(q.kind==='scramble')fraction=normalize(answer)===q.answer?1:0;
 if(q.kind==='ladder')fraction=Array.isArray(answer)&&answer.length===q.answer.length&&answer.every((x,i)=>normalize(x)===q.answer[i])?1:0;
 if(q.kind==='trivia')fraction=Number.isInteger(answer)&&answer===q.answer?1:0;
 if(q.kind==='logic')fraction=(typeof answer==='number'||typeof answer==='string')&&String(answer).trim()!==''&&Number(answer)===q.answer?1:0;
 if(q.kind==='grid'&&Array.isArray(answer)){const chosen=[...new Set(answer.filter(n=>Number.isInteger(n)&&n>=0&&n<q.size*q.size))];fraction=Math.max(0,(chosen.filter(n=>q.answer.includes(n)).length-chosen.filter(n=>!q.answer.includes(n)).length)/q.count);}
 if(q.kind==='sequence'&&Array.isArray(answer)){let n=0;while(n<q.answer.length&&answer[n]===q.answer[n])n++;fraction=answer.length>q.answer.length?0:n/q.answer.length;}
 const expired=elapsed>=q.seconds*1000,correct=fraction===1&&!expired;const points=expired?0:Math.round(500*fraction+(correct?500*Math.max(0,1-elapsed/(q.seconds*1000)):0));
 return {points,correct,expired,partial:!correct&&!expired&&fraction>0,explanation:q.explanation,...(q.kind==='ladder'?{details:q.answer.map((word,i)=>`Step ${i+1}: ${normalize(answer?.[i])===word?'✓':'×'} ${word}`)}:q.kind==='sequence'?{details:[`Your sequence: ${Array.isArray(answer)?answer.map(n=>Number.isInteger(n)&&n>=0&&n<6?n+1:'?').join(' '):'No answer'}`,`Correct prefix: ${Math.round(fraction*q.answer.length)} / ${q.answer.length}`]}:{}),...(q.kind==='grid'?{pattern:q.pattern,size:q.size}:{})};
}

let cachedLadders;
export function brainCatalog(mode){
 if(mode==='scramble')return [...words,...extraWords];
 if(mode==='trivia'){const seen=new Set();return [...trivia,...extraTrivia].filter(q=>{const k=q[0].toLowerCase();if(seen.has(k))return false;seen.add(k);return true;});}
 if(mode!=='ladder')return null;
 if(cachedLadders)return cachedLadders;
 const clues={...ladderClues};for(const [path,hints] of ladders)path.slice(1,-1).forEach((w,i)=>clues[w]=hints[i]);
 const all=Object.keys(clues),neighbors=Object.fromEntries(all.map(a=>[a,all.filter(b=>a.length===b.length&&[...a].filter((c,i)=>c!==b[i]).length===1)])),out=[],seen=new Set();
 for(const start of all){const visit=path=>{if(path.length>=4){const id=[path.join('-'),[...path].reverse().join('-')].sort()[0];if(!seen.has(id)){seen.add(id);out.push([path,path.slice(1,-1).map(w=>clues[w])]);}}if(path.length===5)return;for(const n of neighbors[path.at(-1)])if(!path.includes(n))visit([...path,n]);};visit([start]);}
 cachedLadders=out;return out;
}
export function brainContentId(q){
 if(q.kind==='scramble')return q.answer;
 if(q.kind==='trivia')return q.prompt.toLowerCase();
 if(q.kind==='ladder')return [[q.start,...q.answer,q.target].join('-'),[q.target,...[...q.answer].reverse(),q.start].join('-')].sort()[0];
 if(q.kind==='twentyfour')return [...q.nums].sort((a,b)=>a-b).join(',');
 if(q.kind==='rotate')return shapeKey(q.cells);
 const copy={...q};delete copy.explanation;return JSON.stringify(copy);
}
export async function dailyBrainPack(db,day,mode){
 const existing=await db.prepare('SELECT puzzles FROM brain_daily_packs WHERE day=? AND mode=?').bind(day,mode).first();if(existing)return JSON.parse(existing.puzzles);
 const old=(await db.prepare('SELECT day,content_ids FROM brain_daily_packs WHERE mode=? AND day<? ORDER BY day DESC LIMIT 365').bind(mode,day).all()).results,used=new Map();
 for(const row of old)for(const id of JSON.parse(row.content_ids))if(!used.has(id))used.set(id,row.day);
 const count=brainModes[mode].rounds||5,bank=brainCatalog(mode),puzzles=[],ids=[];
 // Keep launch-day sets compatible with already completed rounds in the original six games.
 const legacy=day<='2026-12-10'&&!Object.hasOwn(advancedModes,mode);
 if(bank&&!legacy){const ordered=shuffle(bank,rng(day+'/'+mode+'/catalog')).map(entry=>({entry,id:brainContentId(brainPuzzle(day,mode,0,entry))})).sort((a,b)=>(used.get(a.id)||'').localeCompare(used.get(b.id)||''));const selected=ordered.slice(0,count);if(mode==='scramble'||mode==='ladder')selected.sort((a,b)=>a.entry[0].length-b.entry[0].length);for(let i=0;i<count;i++){const entry=selected[i];puzzles.push(brainPuzzle(day,mode,i,entry.entry));ids.push(entry.id);}}
 else for(let i=0;i<count;i++){let q,id;for(let attempt=0;attempt<128;attempt++){q=brainPuzzle(day+(attempt?'~'+attempt:''),mode,i);id=brainContentId(q);if(legacy||(!used.has(id)&&!ids.includes(id)))break;}puzzles.push(q);ids.push(id);}
 await db.prepare('INSERT INTO brain_daily_packs(day,mode,puzzles,content_ids) VALUES(?,?,?,?) ON CONFLICT DO NOTHING').bind(day,mode,JSON.stringify(puzzles),JSON.stringify(ids)).run();
 // Concurrent starters always use the winning immutable pack.
 return JSON.parse((await db.prepare('SELECT puzzles FROM brain_daily_packs WHERE day=? AND mode=?').bind(day,mode).first()).puzzles);
}

export function practiceBrainPack(seed,mode){
 const bank=brainCatalog(mode),count=brainModes[mode].rounds||5,choices=bank?shuffle(bank,rng(seed+'/practice')).slice(0,count):null;
 if(choices&&['scramble','ladder'].includes(mode))choices.sort((a,b)=>a[0].length-b[0].length);
 return Array.from({length:count},(_,i)=>brainPuzzle(seed,mode,i,choices?.[i]||null));
}

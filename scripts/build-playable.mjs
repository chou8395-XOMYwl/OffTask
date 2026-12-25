// Solo-only build of the rebuilt games: static files, no server.
// node scripts/build-playable.mjs → dist/playable/index.html
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync,rmSync} from 'node:fs';
const out='dist/playable/';rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const games=[[54,'Stampede Station','Hold the gold case. Dodge the rams.'],[56,'Tide Riders','Carve the gates. Surge on teal.'],[52,'Cloudburst','Find the gap before lightning hits.'],[53,'Rocket Orchard','Bounce on gold. First to 60 m.'],
 [55,'Magnet Mayhem','Pulse rivals into the walls.'],[57,'Fuse Garden','Pop flowers. Chain the blasts.'],[58,'Neon Tailors','Dye the floor. Zip to steal.'],[59,'Ghost Freight','Read the train. Pick a platform.'],
 [60,'Firefly Feast','Catch, steal, bank the glow.'],[61,'Boiler Buddies','Pump it full, then blast.']];
let html=readFileSync('public/party.html','utf8');
html=html.replace(',viewport-fit=cover','').replace(/<title>.*?<\/title>/,'<title>OffTask Spotlight Ten</title>\n<meta name="claude:search" content="Ten playable 3D party minigames against computer players, with on-screen stick and action button. Pick a game card and play: dodge lightning, surf waves, steal a gold case, race fruit rockets, chain flower bombs. Bright cartoon mascots, moving camera, short 30 second rounds. Similar to a console party game collection.">')
 .replace('<script src="interaction.js">','<script src="boot.js"></script><script src="interaction.js">').replace('</head>','<link rel="stylesheet" href="play.css"></head>')
 .replace('</head><body>','</head><body class="">').replace('<div id="sky"></div>',
 '<section id="launcher" aria-label="Choose a game"><div class="in"><h1><small>offtask</small>Spotlight Ten</h1><p>Ten rebuilt party games. Tap one to play a 30-second round against three CPU rivals.</p><div class="cards">'+
 games.map(([g,t,d])=>'<button type="button" data-game="'+g+'"><img src="g'+g+'.jpg" alt=""><b>'+t+'</b><i>'+d+'</i></button>').join('')+
 '</div><footer>Solo build. TV and online play need the OffTask server. On a keyboard: WASD or arrows, and space.</footer></div></section><div id="sky"></div>')
 .replace('</body>','<script defer src="play.js"></script></body>');
// Same scripts, same order, in a few files so an update only re-sends what changed.
const read=f=>{try{return readFileSync('public/'+f,'utf8')}catch{return readFileSync('playable/'+f,'utf8')}},packs={};
const pack=(tag,name)=>{html=html.replace(tag,(m,f)=>{const to=typeof name==='function'?name(f):name,first=!packs[to];(packs[to]??=[]).push('/* '+f+' */\n'+read(f));return first?m.replace(f,to):''})};
pack(/<link rel="stylesheet" href="([\w-]+\.css)">/g,'style.css');
pack(/<script defer src="([\w-]+\.js)"><\/script>/g,f=>f==='party-three.js'?'three.js':f==='play.js'?'play.js':f.startsWith('spot-')?'spotlight.js':f==='party.js'?'party.js':'party-core.js');
pack(/<script src="([\w-]+\.js)"><\/script>/g,f=>f);
for(const [f,parts] of Object.entries(packs))writeFileSync(out+f,parts.join(f.endsWith('.css')?'\n':'\n;\n'));
for(const f of readdirSync('playable'))if(f.endsWith('.jpg'))copyFileSync('playable/'+f,out+f);
writeFileSync(out+'index.html',html);console.log(readdirSync(out).join(' '))

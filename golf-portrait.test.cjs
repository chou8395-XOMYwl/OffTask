const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup({width=390,height=844,angle=0,coarse=true,safe={}}={}){
 const events={},visualEvents={},style={},frame={style,removeAttribute(){for(const k of Object.keys(style))delete style[k];}},viewport={style:{}},size={width,height,coarse,locks:0};
 const css={paddingTop:'0',paddingRight:'0',paddingBottom:'0',paddingLeft:'0',...safe};
 const screen={width:390,height:844,orientation:{angle,addEventListener:(e,f)=>events.screen=f,lock:()=>{size.locks++;return Promise.reject(new Error('Not supported'));}}};
 const visualViewport={width,height,scale:1,offsetTop:0,offsetLeft:0,addEventListener:(e,f)=>visualEvents[e]=f};
 const window={innerHeight:height,visualViewport,addEventListener:(e,f)=>events[e]=f};
 vm.runInNewContext(fs.readFileSync('public/portrait.js','utf8'),{window,screen,location:{pathname:'/daily.html'},getComputedStyle:()=>css,matchMedia:()=>({matches:size.coarse}),document:{getElementById:id=>id==='arc-page'?frame:viewport,documentElement:{get clientWidth(){return size.width;}},addEventListener:(e,f)=>events[e]=f}});
 const resize=(w,h,a)=>{size.width=w;window.innerHeight=h;visualViewport.width=w;visualViewport.height=h;if(a!==undefined&&screen.orientation)screen.orientation.angle=a;events.resize();};
 return{events,visualEvents,style,frame,viewport,size,css,screen,window,visualViewport,resize};
}
const x=setup();assert.equal(x.window.ArcadePortrait.active,true);assert.equal(x.style.transform,undefined);assert.equal(x.viewport.style.height,'844px');
for(const angle of [90,270]){x.resize(844,390,angle);assert.equal(x.style.width,'390px');assert.equal(x.style.height,'844px');assert.ok(x.style.transform.endsWith(`rotate(${-angle}deg)`));assert(!x.style.transform.includes('scale'));}
// Shorter browser chrome gets a freshly sized, unscaled portrait viewport.
x.resize(844,350,90);assert.equal(x.style.width,'350px');assert.equal(x.style.height,'844px');
// A stale/missing angle must never activate a sideways game layout.
x.resize(844,390,0);assert.equal(x.style.width,'390px');assert(x.style.transform.includes('rotate(-90deg)'));
x.resize(390,844,90);assert.equal(x.style.transform,undefined,'transient orientation reports cannot turn a portrait viewport sideways');
x.resize(390,844,180);assert(x.style.transform.includes('rotate(-180deg)'));
x.resize(390,844,0);assert.equal(x.style.transform,undefined);
for(const route of ['/','/index.html','/brain.html','/golf.html','/golf-motion.html','/golf-games.html','/daily.html']){x.window.ArcadePortrait.route(route);assert.equal(x.window.ArcadePortrait.active,true);}
x.size.coarse=false;x.resize(1200,800,90);assert.equal(x.style.transform,undefined,'desktop retains its natural layout');
x.size.coarse=true;delete x.screen.orientation;x.window.orientation=-90;x.resize(844,390);assert(x.style.transform.includes('rotate(-270deg)'));
const y=setup({width:844,height:390,angle:0,safe:{paddingLeft:'59px',paddingRight:'59px',paddingBottom:'21px'}});assert.equal(y.style.width,'369px');assert.equal(y.style.height,'726px');assert.equal(y.style.left,'422px');assert.equal(y.style.top,'184.5px');
const edge=setup({safe:{paddingTop:'59px',paddingBottom:'34px'}});edge.window.ArcadePortrait.route('/golf.html');assert.equal(edge.style.height,'785px','swing lab artwork includes the bottom inset');edge.window.ArcadePortrait.route('/daily.html');assert.equal(edge.style.height,undefined,'other pages retain their existing safe layout');
const z=setup({safe:{paddingTop:'59px',paddingBottom:'34px'}});assert.equal(z.style.transform,undefined);z.visualViewport.height=300;z.visualViewport.offsetTop=12;z.visualEvents.resize();assert.equal(z.viewport.style.height,'300px');assert.equal(z.viewport.style.top,'12px');assert.equal(z.style.transform,undefined,'keyboard is not a physical rotation');
z.visualViewport.scale=2;z.visualViewport.width=195;z.visualViewport.height=422;z.visualEvents.resize();assert.equal(z.viewport.style.width,'390px','do not fight browser pinch zoom');assert.equal(z.viewport.style.height,'844px');
assert(z.size.locks>=1,'native portrait locking is requested, rejection is harmless');
const shell=fs.readFileSync('public/player-shell.html','utf8');assert(shell.includes('id="arc-viewport"'));assert(shell.includes('env(safe-area-inset-top)'));assert(shell.includes('src="portrait.js"'));
for(const file of ['public/golf-motion-input.js','public/golf-motion.js'])assert(!fs.readFileSync(file,'utf8').includes("addEventListener('orientationchange'"));
console.log('Passed: app-wide portrait frame, both landscape directions, stale/missing angle, direct landscape launch, upside-down rotation, browser chrome, single safe-area owner, keyboard, pinch zoom, rejected native lock, unscaled pixels and desktop layout.');

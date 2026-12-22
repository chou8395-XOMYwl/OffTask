const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const events={},winEvents={};let removed=0;
const plain={closest:()=>null},field={closest:()=>({})},text={nodeType:3,parentElement:plain},fieldText={nodeType:3,parentElement:field};
const selection={isCollapsed:false,anchorNode:text,focusNode:text,removeAllRanges(){removed++;this.isCollapsed=true;}};
const env={document:{addEventListener(type,fn,opts){events[type]={fn,opts};}},window:{getSelection:()=>selection,addEventListener(type,fn){winEvents[type]=fn;}}};
vm.runInNewContext(fs.readFileSync('public/interaction.js','utf8'),env);
for(const type of ['selectstart','contextmenu','dragstart']){
 let blocked=0;events[type].fn({target:plain,preventDefault(){blocked++;}});assert.equal(blocked,1,type+' blocked on game chrome');
 events[type].fn({target:field,preventDefault(){blocked++;}});events[type].fn({target:fieldText,preventDefault(){blocked++;}});assert.equal(blocked,1,type+' preserved for input fields');
}
events.pointerdown.fn({target:plain});assert.equal(removed,1);assert.equal(events.pointerdown.opts.passive,true);
selection.isCollapsed=false;selection.anchorNode=fieldText;selection.focusNode=fieldText;events.selectionchange.fn();assert.equal(removed,1,'copy/edit selection survives');
selection.anchorNode=text;selection.focusNode=text;winEvents.pageshow();assert.equal(removed,2,'restored browser selection cleared');
assert(!events.touchmove&&!events.touchstart&&!events.click,'scrolling, taps and native controls are not cancelled');
const css=fs.readFileSync('public/ui-controls.css','utf8');assert(css.includes('-webkit-user-select:none'));assert(css.includes('-webkit-touch-callout:none'));assert(css.includes('-webkit-user-select:text'));assert(css.includes(':focus-visible'));
for(const name of fs.readdirSync('public').filter(n=>n.endsWith('.html')&&n!=='golf-standalone.html')){const html=fs.readFileSync('public/'+name,'utf8');assert(html.includes('href="ui-controls.css"'),name+' shares selection CSS');assert(html.includes('src="interaction.js"'),name+' guards selection');}
const A=require('./public/golf-gesture');assert.equal(A.pace,undefined);
// The blue recommendation and original shot feedback remain; only pace coaching is removed.
const drawn=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:t=>drawn.push(t)},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});
A.draw(ctx,new A.Swing('iron'),'ready',{degrees:80});assert(drawn.some(t=>t==='Blue mark · 80° backswing'));assert(!drawn.some(t=>/pace|gold dot/i.test(t)));
// Render enough physical pixels without changing the games' logical coordinates.
let allocations=0,backingW=0,backingH=0,transform;
const canvas={get width(){return backingW;},set width(v){backingW=v;allocations++;},get height(){return backingH;},set height(v){backingH=v;allocations++;},getBoundingClientRect:()=>({width:360,height:540})};
const renderer={setTransform(...args){transform=args;}};
env.window.devicePixelRatio=3;env.window.ArcadeCanvas.fit(canvas,renderer,720,1080);
assert.equal(canvas.width,1080);assert.equal(canvas.height,1620);assert.deepEqual(transform,[1.5,0,0,1.5,0,0]);
env.window.ArcadeCanvas.fit(canvas,renderer,720,1080);assert.equal(allocations,2,'unchanged frame does not reset canvas');
env.window.devicePixelRatio=1;env.window.ArcadeCanvas.fit(canvas,renderer,720,1080);assert.equal(canvas.width,360);assert.equal(canvas.height,540);
canvas.getBoundingClientRect=()=>({width:0,height:0});env.window.ArcadeCanvas.fit(canvas,renderer,720,1080);assert.equal(allocations,4,'hidden canvas does not allocate');
const fills=[];ctx.fillRect=(...args)=>fills.push(args);
A.draw(ctx,new A.Swing('iron'),'ready',null,{left:-65,top:0,width:490,height:430});
assert.deepEqual(fills[0],[-65,0,490,430],'motion backdrop covers extended side bands');
console.log('Passed: selection/callouts blocked across every page, text fields preserved, scrolling/native controls unchanged, pixel-density rendering without repeated allocation, full-width Motion backdrop and blue backswing guide retained.');

/* Phone input feeds the same club trace, physics and score submission as touch. */
(()=>{const C=GolfControls;if(!C.isMotion)return;
C.attach=({canvas,canStart,begin,push,cancel,club,setup})=>{
 let trace=null,last=0,enabled=false,requesting=false;const button=document.createElement('button');button.className='motion-ready';button.textContent='Enable motion';button.type='button';const hint=document.getElementById(canvas.id==='daily-swing'?'daily-hint':'hint');const row=document.createElement('div');row.className='motion-action-row';hint.before(row);row.append(button);const shotSetup=setup?C.createSetup?.({...setup,host:row,canStart,club}):null;canvas.setAttribute('aria-label','Phone motion swing. Tap Ready, swing back, then return through the starting position.');
 const notice=document.createElement('p');notice.className='motion-retry-note';notice.setAttribute('role','status');notice.hidden=true;row.append(notice);
 const say=t=>button.textContent=t;
 C.retryNoContact=(message='No contact')=>{stop('Ready to try again?');notice.textContent=message+' · no stroke or attempt used.';notice.hidden=false;button.hidden=false;row.hidden=false;};
 function stop(message){trace=null;cancel();say(message||'Ready to swing');}
 async function ready(){if(trace){stop('Ready to swing');return;}if(requesting||!canStart())return;
 requesting=true;try{if(!enabled){if(!window.isSecureContext||!window.DeviceMotionEvent)throw Error('Motion unavailable · use Touch controls');if(typeof DeviceMotionEvent.requestPermission==='function'&&await DeviceMotionEvent.requestPermission()!=='granted')throw Error('Allow motion in browser settings');enabled=true;}if(!canStart())return;
 notice.hidden=true;const id=club();last=performance.now();trace=new MotionGolf.MotionTrace(GolfSwing.clubs[id].cap,id==='putter',last);begin();say('Swing now · tap to cancel');window.ArcadeSound?.unlock();
 }catch(e){say(e.message);}finally{requesting=false;}}
 button.onclick=ready;
 function sample(e){if(!trace)return;const r=e.rotationRate;if(!r||![r.alpha,r.beta,r.gamma].every(Number.isFinite))return;last=performance.now();const points=trace.sample([r.alpha,r.beta,r.gamma],last);if(trace.expired){C.retryNoContact();return;}for(const q of points)push(q);if(trace.hit){trace=null;button.hidden=true;}}
 window.addEventListener('devicemotion',sample);
 const timer=setInterval(()=>{button.hidden=!canStart()&&!trace;row.hidden=button.hidden;shotSetup?.update();if(canvas.id==='daily-swing')hint.hidden=!button.hidden;if(trace&&performance.now()-last>1600)C.retryNoContact('No motion detected');if(!trace&&enabled&&canStart()&&button.textContent==='Swing now · tap to cancel')say('Ready to swing');},200);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&trace)stop('Paused · tap Ready');});// Screen rotation does not change device-axis sensor data or cancel a swing.
window.addEventListener('blur',()=>{if(trace)stop('Paused · tap Ready');});window.addEventListener('pagehide',()=>{clearInterval(timer);window.removeEventListener('devicemotion',sample);});
};})();

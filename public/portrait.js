/* The shell owns the visible viewport and safe areas for every game.
   If native locking is unavailable, rotate a native-size portrait frame: no zoom. */
(()=>{'use strict';
 const frame=document.getElementById('arc-page'),viewport=document.getElementById('arc-viewport');if(!frame||!viewport)return;
 const phone=()=>matchMedia('(pointer: coarse)').matches&&Math.min(screen.width,screen.height)<=600;
 let lastSide=90,routePath=location.pathname;
 const normalized=n=>((Number(n)||0)%360+360)%360;
 function sync(){
  const v=window.visualViewport,zoomed=v&&Math.abs((v.scale||1)-1)>.02;
  // Let browser pinch zoom operate normally. Keyboard and browser chrome still resize us.
  const w=Math.round(!zoomed&&v?.width||document.documentElement.clientWidth),h=Math.round(!zoomed&&v?.height||window.innerHeight);
  Object.assign(viewport.style,{left:(!zoomed&&v?.offsetLeft||0)+'px',top:(!zoomed&&v?.offsetTop||0)+'px',width:w+'px',height:h+'px',right:'auto',bottom:'auto'});
  viewport.style.overflow=['/golf.html','/qa-golf.html'].includes(routePath)?'clip':'hidden';
  const css=getComputedStyle(viewport),l=parseFloat(css.paddingLeft)||0,r=parseFloat(css.paddingRight)||0,t=parseFloat(css.paddingTop)||0,b=parseFloat(css.paddingBottom)||0;
  const width=Math.max(1,w-l-r),height=Math.max(1,h-t-b);
  const keyboard=!!v&&v.height<window.innerHeight*.75&&document.documentElement.clientWidth<=window.innerHeight;
  const side=phone()&&w>h&&!keyboard;
  const reported=normalized(screen.orientation?.angle),legacy=normalized(window.orientation);
  let a=0;
  if(side){a=[90,270].includes(reported)?reported:[90,270].includes(legacy)?legacy:lastSide;lastSide=a;}
  else if(phone()&&reported===180)a=180;
  else if(phone()&&!screen.orientation&&legacy===180)a=180;
  if(a){Object.assign(frame.style,{position:'absolute',left:(l+width/2)+'px',top:(t+height/2)+'px',width:(side?height:width)+'px',height:(side?width:height)+'px',maxWidth:'none',transformOrigin:'center',transform:`translate(-50%, -50%) rotate(${-a}deg)`});}
  else {frame.removeAttribute('style');if(['/golf.html','/qa-golf.html'].includes(routePath))Object.assign(frame.style,{position:'absolute',left:l+'px',top:t+'px',width:width+'px',height:(height+b)+'px'});}
  // Swing-lab scenery reaches the physical bottom; interactive footers retain clearance.
  try{frame.contentWindow.document.documentElement.style.setProperty('--arc-home-inset',(!a&&['/golf.html','/qa-golf.html'].includes(routePath)?b:0)+'px');}catch{}
 }
 function requestLock(){if(!phone())return;try{screen.orientation?.lock?.('portrait-primary')?.catch?.(()=>{});}catch{}}
 window.ArcadePortrait={get active(){return phone();},route(path){routePath=path;sync();},requestLock,sync};
 for(const event of ['resize','orientationchange','pageshow'])window.addEventListener(event,sync);
 screen.orientation?.addEventListener?.('change',sync);
 window.visualViewport?.addEventListener('resize',sync);window.visualViewport?.addEventListener('scroll',sync);
 document.addEventListener('pointerdown',requestLock,{passive:true});
 sync();requestLock();
})();

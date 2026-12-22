// The top-level document owns audio; only the game frame navigates.
(()=>{'use strict';const frame=document.getElementById('arc-page');
function publicURL(href){const url=new URL(href,location.href);url.searchParams.delete('arcframe');return url;}
const initial=publicURL(location.href);if(initial.pathname==='/player-shell.html')initial.pathname='/';initial.searchParams.set('arcframe','1');window.addEventListener('arc-account-ready',()=>{if(!frame.getAttribute('src'))frame.src=initial.href;});
frame.addEventListener('load',()=>{try{const child=frame.contentWindow,url=publicURL(child.location.href);if(url.origin!==location.origin)return;window.ArcadePortrait?.route(url.pathname);
 for(const side of ['top','right','bottom','left'])child.document.documentElement.style.setProperty('--arc-safe-'+side,'0px');
 const surface=child.getComputedStyle(child.document.body).backgroundColor;if(surface&&surface!=='rgba(0, 0, 0, 0)'&&surface!=='transparent'){document.documentElement.style.setProperty('--arc-surface',surface);document.querySelector('meta[name="theme-color"]').content=surface;}
child.document.addEventListener('pointerdown',()=>window.ArcadePortrait?.requestLock(),{passive:true});document.title=child.document.title;history.replaceState(null,'',url.pathname+url.search+url.hash);
 // Keep internal links inside the frame, with the raw-page flag even on hosts
 // that do not send Sec-Fetch-Dest. Hash links keep their normal game behavior.
 child.document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.target||a.download||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const dest=new URL(a.href,child.location.href);if(dest.origin!==location.origin)return;if(dest.pathname===url.pathname&&dest.search===child.location.search)return;dest.searchParams.set('arcframe','1');a.href=dest.href;},true);
 const syncRoute=()=>{const u=publicURL(child.location.href);history.replaceState(null,'',u.pathname+u.search+u.hash);};
 child.addEventListener('hashchange',syncRoute);
 child.addEventListener('arc-route-change',syncRoute);
 }catch{}});
})();

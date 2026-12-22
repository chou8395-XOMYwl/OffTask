/* Keep game gestures out of browser selection mode; preserve real text editing. */
(()=>{'use strict';
 // The outer shell reserves the notch/status bar and home-indicator area once.
 try{if(window.parent!==window&&window.parent.ArcadePortrait){for(const side of ['top','right','bottom','left'])document.documentElement.style.setProperty('--arc-safe-'+side,'0px');}}catch{}
 // Draw fixed-coordinate arcade games at the actual screen pixel density.
 window.ArcadeCanvas={fit(canvas,ctx,w,h){const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;const scale=Math.min(b.width/w,b.height/h)*Math.min(3,window.devicePixelRatio||1),cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}ctx.setTransform(cw/w,0,0,ch/h,0,0);}};

 const editable=node=>{const el=node?.nodeType===3?node.parentElement:node;return !!el?.closest?.('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]),textarea,[contenteditable="true"],[contenteditable=""],[data-allow-copy]');};
 const clearSelection=()=>{const selection=window.getSelection?.();if(selection&&!selection.isCollapsed&&!editable(selection.anchorNode)&&!editable(selection.focusNode))selection.removeAllRanges();};
 for(const type of ['selectstart','contextmenu','dragstart'])document.addEventListener(type,event=>{if(!editable(event.target))event.preventDefault();});
 // Clear a selection left behind when Safari restores a page or a shot view changes.
 document.addEventListener('pointerdown',event=>{if(!editable(event.target))clearSelection();},{capture:true,passive:true});
 document.addEventListener('selectionchange',clearSelection);
 window.addEventListener('pageshow',clearSelection);
})();

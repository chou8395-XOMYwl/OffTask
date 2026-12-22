/* Layout only: gameplay state, clocks and answers remain owned by brain.js. */
(()=>{'use strict';
 const stage=document.getElementById('brain-stage'),play=document.getElementById('brain-play');
 const help=document.createElement('dialog');help.id='brain-help';help.setAttribute('aria-labelledby','brain-help-title');
 help.innerHTML='<div class="brain-dialog-head"><h2 id="brain-help-title">How to play</h2><button type="button">Close</button></div><div class="brain-help-copy"></div><p class="brain-help-clock">The clock keeps running during a round.</p>';
 document.body.append(help);help.querySelector('button').onclick=()=>help.close();
 const trigger=document.createElement('button');trigger.type='button';trigger.id='brain-help-open';trigger.textContent='Help';trigger.onclick=()=>help.showModal();document.querySelector('.brain-play-nav').append(trigger);
 let current=null,raf=0;
 const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(fit);};
 function fit(){if(!current||play.hidden)return;const board=current.querySelector('.fit-board');if(!board)return;
  // Size the board from the real remaining height, after all labels and actions.
  const style=getComputedStyle(current),gap=parseFloat(style.rowGap)||0;
  const siblings=[...current.children].filter(n=>n!==board&&!n.hidden&&getComputedStyle(n).display!=='none');
  const occupied=siblings.reduce((sum,n)=>{const s=getComputedStyle(n);return sum+n.getBoundingClientRect().height+(n.classList.contains('brain-play-actions')?0:parseFloat(s.marginTop||0))+parseFloat(s.marginBottom||0);},0);
  const available=current.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-occupied-gap*siblings.length;
  const width=current.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
  const ratio=Number(board.dataset.ratio)||1;
  board.style.width=Math.floor(Math.max(0,Math.min(width,available*ratio)))+'px';
 }
 function prepare(){const c=stage.firstElementChild;if(!c||c===current)return;current=c;
  const mode=document.body.dataset.brainMode;
  help.querySelector('.brain-help-copy').replaceChildren();
  // Only explanatory copy moves; live instructions/status stay beside the puzzle.
  const selectors={path:'.brain-help:first-of-type,.brain-help:last-of-type',code:'.brain-help:first-of-type',rule:'.brain-help',rotate:'.brain-help',twentyfour:'.brain-help',ladder:'.brain-help',sequence:'.brain-preview-note',grid:'.brain-preview-note'};
  const active=!c.querySelector('.final-answer')&&!!c.querySelector('.extra-maze,.extra-keypad,.extra-rule,.extra-rotations,.extra-number-keys,.brain-grid,form,.brain-options,.extra-clash-options');
  if(active&&selectors[mode])c.querySelectorAll(selectors[mode]).forEach(n=>{if(n.parentElement===c)help.querySelector('.brain-help-copy').append(n.cloneNode(true));});
  if(active&&selectors[mode])c.querySelectorAll(selectors[mode]).forEach(n=>{if(n.parentElement===c)n.classList.add('fit-instructions');});
  if(!help.querySelector('.brain-help-copy').children.length){const p=document.createElement('p');p.textContent='Follow the prompt, then lock in your answer. You can pause between rounds. Active timers keep running.';help.querySelector('.brain-help-copy').append(p);}
  const actions=[...c.children].filter(n=>n.tagName==='BUTTON');if(actions.length){const row=document.createElement('div');row.className='brain-play-actions';actions.forEach(n=>row.append(n));c.append(row);}
  const board=c.querySelector('.extra-maze,.brain-grid:not(.brain-sequence),.extra-rule');if(board&&board.parentElement===c){board.classList.add('fit-board');board.dataset.ratio='1';}
  c.dataset.layout=active?'puzzle':'message';schedule();
 }
 new MutationObserver(prepare).observe(stage,{childList:true});
 new ResizeObserver(schedule).observe(play);new ResizeObserver(schedule).observe(stage);
 window.addEventListener('resize',schedule);
 function viewport(){document.documentElement.style.setProperty('--brain-height',(window.visualViewport?.height||innerHeight)+'px');document.body.classList.toggle('brain-keyboard',!!window.visualViewport&&visualViewport.height<innerHeight*.8);schedule();}
 window.visualViewport?.addEventListener('resize',viewport);viewport();
})();

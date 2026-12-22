// The shutter belongs to the room. Reconstruct its frozen cast from the saved
// positions so the photo still matches when the next camera has already moved.
(()=>{
 const crown='<svg class="snapCrown" viewBox="0 0 60 38" aria-hidden="true"><path d="M9 32 3 7 19 17 30 2 41 17 57 7 51 32Z" fill="#ffe746" stroke="#942c67" stroke-width="3" stroke-linejoin="round"/><path d="M10 28H50" stroke="#ff914a" stroke-width="6"/><circle cx="30" cy="22" r="5" fill="#f5377d" stroke="#fff1a1" stroke-width="2"/></svg>';
 const empty='<svg class="snapEmpty" viewBox="0 0 100 80" aria-hidden="true"><path d="M30 68Q14 61 16 38C17 -6 80 -9 83 40L87 70 73 64 61 73 49 64 39 72Z" fill="#fff8ed" stroke="#603074" stroke-width="4"/><path d="M29 35L40 39M63 35L53 39" stroke="#391451" stroke-width="5" stroke-linecap="round"/><ellipse cx="47" cy="52" rx="6" ry="8" fill="#55215c"/><path d="M68 38Q85 53 69 54Q60 54 68 38" fill="#4fdafa"/></svg>';
 function create({root,face,esc,chime}){
  let printed=null;
  function frame(s,w,ms){
   const wrap=w?.photo?.shot===7&&ms>=w.photo.at+1350;
   const encore=wrap&&w.highlight;
   const shot=encore?{...w.highlight,at:w.photo.at+1350}:w?.photo;
   if(!shot||ms-shot.at>1650){
    if(printed!==null){root.replaceChildren();printed=null}
    return
   }
   if(ms<shot.at||printed===shot.at)return;
   printed=shot.at;
   const index=shot.shot??w.shot;
   const cast=shot.winners.map(i=>{
    const [x,z,pose]=shot.places[i];
    const dist=Math.hypot(x-(shot.x??0),z-(shot.z??0));
    return {i,x,z,pose,dist,gain:shot.gains?.[i]??(pose?5:2)}
   });
   // Keep everyone in frame even if twelve friends crowd into the same ring.
   // The best pose gets the foreground. Farther players fill a second row.
   cast.sort((a,b)=>b.gain-a.gain||a.dist-b.dist||a.i-b.i);
   const star=cast[0],n=cast.length;
   const rows=n<=4?1:n<=8?2:3;
   const rowSize=Math.ceil(n/rows);
   const topName=star?s.people[star.i].name:'';
   const score=star?'+'+star.gain:'';
   let image='';
   cast.sort((a,b)=>a===b?0:a===star?1:b===star?-1:a.z-b.z||a.x-b.x);
   for(let r=0;r<rows;r++){
    const row=cast.slice(r*rowSize,(r+1)*rowSize);
    row.sort((a,b)=>a.x-b.x||a.z-b.z);
    for(const [j,p] of row.entries()){
     const hero=p===star;
     const x=50+(j-(row.length-1)/2)*Math.min(94/row.length,32);
     const y=rows===1?54:rows===2?32+r*39:23+r*27;
     const scale=(hero?1.17:1)*(rows===1 ? .94 : rows===2 ? .64 : .47);
     const tilt=p.pose?((j+r)%2?-13:13):Math.max(-8,Math.min(8,(50-x)*.21));
     image+='<span class="snapActor'+(p.pose?' striking':'')+(hero?' featured':'')+(p.i===s.me?' snapMe':'')+'" style="left:'+x+'%;top:'+y+'%;--span:'+Math.min(118/row.length,67)+'%;--height:'+(scale*100)+'cqh;--turn:'+tilt+'deg">'+
      face(s.people[p.i])+(hero?crown:'')+'</span>'
    }
   }
   const line=star?'<b>'+esc(star.i===s.me?'You':topName)+'</b><strong>'+score+'</strong>':'<b>Camera shy!</b>';
   const alt=star?cast.map(p=>s.people[p.i].name+' +'+p.gain).join(', '):'Nobody in the picture!';
   // On phones tuck this card opposite the next target. The joystick and
   // camera remain live throughout. Never wait for a print to fade.
   const edge=encore?' snapEncore':w.items[0]?.x<0?' snapRight':'';
   const ribbon=encore?'<div class="snapRibbon">Photo of the round</div>':'';
   root.innerHTML='<figure class="snapPrint'+edge+'" role="img" aria-label="Photo '+index+' of 7. '+esc(alt)+'">'+
    ribbon+'<div class="snapImage">'+(image||empty)+'</div><figcaption><small>'+index+'/7</small>'+line+'</figcaption></figure>';
   if(ms-shot.at<500)chime(encore?[659,784,988,1318]:star?[1450,925]:[412,291],.027)
  }
  return {frame}
 }
 window.PartyPhoto={create}
})();

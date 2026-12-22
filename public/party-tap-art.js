// The tap stage uses board pixels with +Y up. All shadows, landing spots
// and impact rings below are measured from the same centers as the toys.
// No extra canvas, lights, render loop or local timers.
(()=>{
 const {min,max,PI,sin,cos}=Math;
 const unit=n=>max(0,min(1,n));
 const milk=0xfffcea,gold=0xffd533,mint=0x9cffe5,berry=0xff3978,blue=0x2696ff;
 function create(scene,{T,mat}){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const all=[],stamp=new T.Object3D(),color=new T.Color();
  // Each shape draws in one batch, even for twelve simultaneous impacts.
  function layer(name,shape,material,capacity){
   const part=new T.InstancedMesh(shape,material,capacity);
   part.name='tap.'+name;part.frustumCulled=false;
   part.instanceMatrix.setUsage(T.DynamicDrawUsage);
   part.count=0;scene.add(part);all.push(part);
   return (x,y,z,w,h,d,c,angle=0,tilt=0)=>{
    stamp.position.set(x,y,z);stamp.rotation.set(tilt,0,angle);
    stamp.scale.set(w,h,d);stamp.updateMatrix();
    part.setMatrixAt(part.count,stamp.matrix);
    part.setColorAt(part.count++,color.set(c))
   }
  }
  const white=mat(0xffffff,-1),lit=mat(0xffffff,1);
  // A screen can rejoin an older 84-plank race during a rollout.
  const block=layer('wood',new T.BoxGeometry(1,1,1),lit,2*Math.max(84,PartyCore.taps.bridgeTarget)+56);
  const dot=layer('peg',new T.SphereGeometry(1,8,6),lit,164);
  const gem=layer('spark',new T.OctahedronGeometry(1),lit,120);
  const pulse=layer('rim',new T.RingGeometry(.83,1,32),white,48);
  const pool=layer('shade',new T.CircleGeometry(1,24),new T.MeshBasicMaterial({
   transparent:true,opacity:.36,depthWrite:false
  }),204);
  const shade=(x,y,z,w,h)=>pool(x,y,z,w,h,1,0x190f39);
  function impact(x,y,z,size,progress,c){
   if(progress<0||progress>=1)return;
   const r=reduced?1:.58+.72*progress;
   pulse(x,y,z,r*size,r*size*.4,1,c);
   if(reduced)return;
   for(let i=0;i<4;i++){
    const theta=i*PI/2+.52,radius=size*(.82+progress*.68),s=.13*size*(1-progress);
    gem(x+radius*cos(theta),y+radius*.57*sin(theta),z,s,s*2,s,i%2?milk:c,theta+progress*2)
   }
  }
  // Drop actual timber onto two trestles. The TV never extrapolates
  // points; a plank starts its descent only on a confirmed crew advance.
  const decks=[[],[]],lengths=[0,0];
  let round;
  // Build the hammer with the same instance buffers as the planks.
  // Its face hits the rivet on the shared server beat on every screen.
  function hammer(x,y,z,r,t){
   const windup=PartyCore.taps.hammerWindup;
   if(!(t>=-windup&&t<PartyCore.taps.hammerMs))return;
   const lift=reduced?0:unit(-t/240)*(.57+.43*unit((windup+t)/(windup-320)));
   const angle=.96*lift,face=t<0?0xff5b67:gold;
   const u=x+1.1*r*(1-cos(angle)),v=y+r*(.64+1.1*sin(angle));
   const part=(along,up,depth,w,h,d,c)=>block(u+r*(along*cos(angle)+up*sin(angle)),v+r*(up*cos(angle)-along*sin(angle)),z+depth*r,w*r,h*r,d*r,c,-angle);
   part(1,0,0,1.94,.32,.33,0x62336e);
   part(1.75,0,.06,.5,.39,.39,0x37ddb8);
   part(0,0,.11,.91,1.06,.64,face);
   for(const sign of [-1,1])part(0,sign*.51,.12,1.09,.23,.72,gold);
   part(-.26,.09,.45,.11,.46,.05,milk);
   impact(x,y,z+.6*r,1.55*r,t/440,gold)
  }
  // A committed swing fans out across the actual bonus boards. Stagger
  // their fall by plank, not polling time, so TV and phone stay in step.
  function cascade(bursts,j,ms){
   if(!bursts)return;
   for(const [first,end,at] of bursts){
    if(j<first||j>=end||ms-at>950)continue;
    const age=ms-at-(j-first)*27;
    return {fall:reduced?0:1-unit(age/195)**2,spark:(age-195)/365}
   }
  }
  function bridge(v,w,h){
   const {target,values}=v.build,ms=v.t*1000;
   if(!values){
    // One instanced draw for the entire phone bridge. Fractional crew
    // progress grows the leading board from its fixed left edge.
    const amount=unit(v.phase)*target,pitch=.71*w/target;
    const edge=(.145+.71*v.phase)*w,y=.413*h,side=v.build.team===1?blue:v.build.team===0?berry:gold;
    const drop=reduced?0:1-unit(v.age/138);
    for(let j=0;j<amount;j++){
     const part=min(1,amount-j),x=.145*w+(j+part*.5)*pitch;
     const swing=cascade(v.build.bursts?.[v.build.team],j,ms);
     const fall=swing?swing.fall:j===Math.ceil(amount)-1?drop*drop:0;
     block(x,y+(swing?.15:.074)*h*fall,0,pitch*.98*part,.052*h,.1*w,
      swing?0xffef59:j%7===6?side:j%2?0xf59630:0xffd66d,fall*.18,.26);
     if(swing&&j%2===0)impact(x,y,.077*w,min(w,h)*.043,swing.spark,milk)
    }
    hammer(.26*w,y+.027*h,.09*w,min(w,h)*.089,ms-v.build.hammer);
    shade(edge,y-.027*h,-.07*w,.029*w,.016*h);
    if(v.age<275)impact(edge,y,.076*w,min(w,h)*.064,(v.age-50)/225,gold);
    return
   }
   const reset=v.build.round!==round;
   round=v.build.round;
   // Zoom the two trestles toward the photo finish. The crew members
   // stay anchored in the outer thirds so their names are never clipped.
   const close=reduced?0:unit((max(...values)/target-.76)/.20);
   const len=w*(.344+.018*close),left=w*.5-len*.5,pitch=len/target,thick=h*(.114+.042*close);
   for(let k=0;k<2;k++){
    const y=h*(k?.29:.71),amount=min(target,max(0,values[k])),side=k?blue:berry;
    if(v.build.hammer)impact(.5*w,y,thick,thick*.85,(ms-v.build.hammer)/440,gold);
    const deck=decks[k],base=reset?amount:lengths[k];
    if(reset)deck.length=0;
    lengths[k]=amount;
    if(amount>base)for(let i=Math.ceil(base);i<amount;i++)deck[i]=ms+min(i-Math.ceil(base),4)*21;
    for(const sign of [-1,1]){
     const yy=y+thick*.325*sign;
     block(w*.5,yy,-.12*thick,len,.092*thick,.1*thick,0x365282);
     block(w*.5,yy+.02*thick,-.06*thick,len,.026*thick,.04*thick,0x92eefe)
    }
    // Checkpoint bulbs on the outside of both trestles fill in from
    // the same confirmed count as the boards. Keep the deck itself clear.
    for(let n=1;n<=4;n++){
     const x=left+len*n/4,lit=amount*4>=target*n;
     for(const sideOfRail of [-1,1]){
      const y0=y+sideOfRail*.55*thick,r=thick*(n===4?.115:.078);
      dot(x,y0,thick*.48,r,r,r,0x2c1958);
      dot(x,y0,thick*.54,.78*r,.78*r,.78*r,lit?n===4?gold:side:0x859cbb);
      if(lit)dot(x-r*.21,y0+r*.31,thick*.54+.71*r,.19*r,.19*r,.095*r,milk)
     }
    }
    // Starts are team colored, finishes are raised checkered docks.
    block(left-2*pitch,y,0,4*pitch,thick*1.18,.28*thick,side,0,.38);
    for(let i=0;i<6;i++){
     for(let j=0;j<2;j++)block(left+len+pitch*(1+2*j),y+thick*(i-2.5)*.19,0,
      pitch*2.03,.193*thick,.15*thick,(i+j)%2?0x321f65:milk)
    }
    for(let j=0;j<amount;j++){
     const a=deck[j]==null||reduced?1:unit((ms-deck[j])/163);
     const swing=cascade(v.build.bursts?.[k],j,ms);
     const fall=swing?swing.fall:1-a*a,x=left+(j+.5*min(1,amount-j))*pitch;
     const top=y+fall*(swing?1.04:.65)*thick;
     const width=pitch*.945*min(1,amount-j);
     shade(x,y-.38*thick,-thick,.76*pitch,thick*(.37-.18*fall));
     block(x,top,thick*.18,width,thick,thick*.18,swing?0xffef59:j%7===6?side:j%2?0xf19431:0xffc056,fall*.07,.46);
     if(swing&&j%2===0)impact(x,y,thick*.77,min(thick*.52,pitch*3.8),swing.spark,milk);
     if(j%4===0)for(const sign of [-1,1])dot(x,top+sign*.322*thick,thick*.55,pitch*.26,pitch*.26,pitch*.18,side);
     if(deck[j]!=null&&j===Math.ceil(amount)-1)impact(x,top,thick*.68,min(thick*.56,pitch*3),(ms-deck[j]-153)/242,gold)
    }
   }
   // One shared cue between the decks keeps both scoreboards readable.
   const dt=ms-v.build.hammer;
   if(dt>=-PartyCore.taps.hammerWindup&&dt<PartyCore.taps.hammerMs){
    const r=.066*h;
    shade(.5*w,.465*h,0,r*1.25,r*.21);
    block(.5*w,.47*h,0,r*1.8,r*.27,r*.3,0x20346d);
    block(.5*w,.48*h,r*.21,r*1.9,r*.14,r*.23,dt<0?milk:gold);
    hammer(.5*w,.485*h,r*.26,r,dt);
    return
   }
   // The shared mallet follows actual hits, including a rapid burst.
   const u=min(.137*w,.185*h),x=w*.5,y=h*.46;
   const age=min(...v.roster.filter(b=>!b.away).map(b=>b.age)),hit=unit(age/75)*unit((300-age)/225);
   const rise=reduced?.35:.42*(1-hit);
   const tone=age<95?gold:milk;
   shade(x,y-u*.117,0,u*(.27-.22*rise),.064*u);
   block(x,y-.073*u,0,.62*u,.122*u,.18*u,0x20346d,0,.29);
   block(x,y-.025*u,.14*u,.66*u,.047*u,.14*u,tone,0,.29);
   const tilt=reduced?0:-.72*rise;
   const joint=y+u*(.16+rise);
   block(x-.20*u,joint+u*.20*sin(-tilt),0,.58*u,.089*u,.092*u,0xc16c1c,tilt,.2);
   block(x,joint,.074*u,.37*u,.279*u,.22*u,0xee275b,tilt,.25);
   for(let i of [-1,1]){
    block(x-sin(tilt)*i*.143*u,joint+cos(tilt)*i*.143*u,.077*u,.398*u,.078*u,.27*u,tone,tilt,.25);
    dot(x+i*.067*u,joint+.012*u,.223*u,.021*u,.033*u,.02*u,0x3c2151)
   }
   if(age<330)impact(x,y,.226*u,u*.255,(age-70)/260,tone)
  }
  // Musical accents and parcel ribbons are pooled with the existing
  // pegs and sparks. Only a confirmed beat receives a note.
  function note(x,y,z,u,age,c){
   if(age<0||age>=400||reduced)return;
   const t=age/400,r=u*(1-t*t);
   x+=u*(.75+.37*t);y+=u*(.47+t*.92);
   dot(x,y,z,r*.227,r*.167,r*.091,c,.31);
   dot(x+.185*r,y+r*.31,z,r*.068,r*.39,r*.071,c);
   dot(x+.33*r,y+r*.6,z,r*.23,r*.083,r*.084,c,-.43)
  }
  function kit(v,w,h,board){
   const top=board?h-board.offsetTop:h,d=board?.offsetHeight||.45*h;
   if(v.roster){
    for(const p of v.roster){
     if(p.away)continue;
     const u=min(p.size*.261,p.width*(v.drums?.116:.071)),x=p.x-(v.drums?0:p.good&&p.pos?u*.55*(1-unit(p.age/310)):0),y=p.y-u*.94;
     shade(x,y-.12*u,-1.1*u,1.55*u,.41*u);
     if(v.drums){
      // Both crews have the same drum. Show successful bounces and
      // misses without showing which private key comes next.
      const press=unit(p.age/165);
      shade(x,y+.51*u,1.85*u,(.32-.18*press)*u,.093*u);
      impact(x,y+.53*u,2.43*u,1.03*u,(p.age-65)/305,p.good?gold:berry);
      if(p.good&&p.pos)note(x,y,2.46*u,u,p.age,gold)
     }else if(v.game===11){
      if(p.age>=430||p.last==null)continue;
      if(!p.good){
       impact(x,y+.36*u,2.22*u,u*.94,p.age/430,berry);
       continue
      }
      const destination=x+(v.cargo?(p.team?-.72:.72):(p.last-1)*.83)*u,drop=unit(p.age/300);
      shade(destination,y+.206*u,1.99*u,u*(.18+.16*drop),.085*u);
      impact(destination,y+.231*u,2.08*u,.48*u,(p.age-250)/180,mint);
      if(!reduced&&p.age>160){
       const f=(p.age-160)/270,r=u*.116*(1-f*f);
       for(const sign of [-1,1]){
        const xx=destination+sign*u*(.17+f*.63),yy=y+u*(.44+.74*sin(f*PI));
        gem(xx,yy,2.11*u,r,r*2.4,r,p.team?blue:berry,sign*(.46+f*4));
        dot(xx,yy+r*1.3,2.14*u,r*.82,r*.93,r*.89,milk)
       }
      }
     }else if(v.game===15){
      const slot=x+(p.team?-.82:.82)*u;
      shade(slot,y+.092*u,1.32*u,.51*u,.127*u);
      impact(slot,y+.12*u,1.34*u,.55*u,(p.age-63)/224,gold)
     }
    }
    return
   }
   if(v.game===11){
    const baseline=top-d+.71*d;
    if(v.last>=0&&v.age<394){
     const hit=v.miss<0,x=(v.last+.5)*w/3;
     if(hit&&v.age<270)shade(x,baseline,.698*w,(.045+.055*unit(v.age/270))*w,.059*d);
     impact(x,baseline,.72*w,.123*w,(v.age-(hit?211:12))/182,hit?mint:berry)
    }
    return
   }
   if(v.game!==28||v.hideKeys)return;
   const key=v.show?v.lit:v.last,age=v.show?v.beatAge:v.age;
   for(let i=0;i<4;i++){
    const x=(i+.5)*w/4,y=top-.157*d;
    shade(x,top-d*.89,-.09*w,w*.117,d*.087);
    if(i!==key||!(age>=0&&age<=342))continue;
    shade(x,y,w*.567,(.038+.037*unit(age/63))*w,d*.053);
    impact(x,y,w*.671,.107*w,(age-57)/280,v.show||v.miss<0?gold:berry);
    if(v.show||v.miss<0)note(x,y,w*.68,w*.071,age,gold)
   }
  }
  function whack(v,w,h,board){
   // A short projected ellipse expands directly under the mallet head.
   // The gold wind-up is outside the ring so a normal mole stays distinct
   // until the room really starts awarding gold.
   function target(x,y,z,r,hot){
    pulse(x,y,z,r*.94,r*.368,1,v.gold?gold:mint);
    if(!hot||v.gold||reduced)return;
    const spread=r*(1.35-.37*hot);
    for(let i=0;i<4;i++){
     const theta=i*PI/2+.51;
     gem(x+spread*cos(theta),y+spread*.54*sin(theta),z,r*.077,r*.145,r*.07,gold,theta)
    }
   }
   function tunnel(x,y,key,next,z,u){
    if(!(key>=0&&next>=0))return;
    const dx=x(next)-x(key),dy=y(next)-y(key);
    for(let i=0;i<5;i++){
     const f=.15+.7*((i+(reduced?0:v.t*4))%5)/5;
     const r=u*(.053+.038*f);
     dot(x(key)+dx*f,y(key)+dy*f-.21*u*sin(f*PI),z,r,r*.81,r,i%2?0x975741:milk)
    }
    const r=u*(reduced?.29:.27+.04*sin(v.t*16));
    pulse(x(next),y(next),z,r*1.25,r*.6,1,mint)
   }
   if(v.booths){
    for(const b of v.booths){
     if(b.left)continue;
     const u=b.unit;
     const x=key=>b.x+(key%3-1)*(Math.floor(key/3)===1?1.54:1.32)*u;
     const y=key=>b.y+(-.69-(Math.floor(key/3)-1)*.362)*u;
     tunnel(x,y,b.active,b.ahead,3.02*u,u);
     if(b.active>=0)target(x(b.active),y(b.active)-.146*u,3.02*u,.66*u,v.wind);
     if(b.age<1&&b.key>=0){
      shade(x(b.key),y(b.key),4.1*u,(.35+.21*sin(PI*b.age))*u,.16*u);
      impact(x(b.key),y(b.key),4.5*u,.69*u,(b.age-.25)/.65,b.hit?gold:berry);
      // Exclamation strokes flare above the struck slot, even if the
      // target has already moved to a different hole on the next tick.
      if(b.hit&&!reduced&&b.age>.25){
       const f=(b.age-.25)/.75;
       for(const side of [-1,1]){
        const xx=x(b.key)+side*u*(.33+.19*f),yy=y(b.key)+u*(.54+.61*f);
        dot(xx,yy,4.55*u,.085*u*(1-f),.32*u*(1-f),.052*u,v.gold?gold:mint,-.53*side)
       }
      }
     }
    }
   }else if(board){
    const top=h-board.offsetTop,d=board.offsetHeight,u=min(w,d)/3;
    const x=key=>(key%3+.5)*w/3,y=key=>top-(Math.floor(key/3)+.5)*d/3;
    tunnel(x,y,v.active,v.ahead,.065*u,u);
    if(v.active>=0)target(x(v.active),y(v.active)-.143*u,.071*u,.467*u,v.wind);
    if(v.last>=0&&v.age<364){
     const strike=unit(v.age/65)*unit((332-v.age)/256);
     shade(x(v.last),y(v.last)-.07*u,.21*u,(.18+.225*strike)*u,.097*u);
     impact(x(v.last),y(v.last),.66*u,.41*u,(v.age-58)/295,v.miss<0?gold:berry)
    }
   }
  }
  function glass(v,w,h){
   const tv=v.causeway;
   if(v.roster&&!tv)return;
   // Match cloudCrossing's perspective. Shadows follow individual slats,
   // including a missing tile, so there is no phantom step after a break.
   const n=tv?tv.steps:v.path.length,lanes=tv?v.roster.length:3;
   const road=tv?tv.span:w*.947,depth=tv?h*.705/(n+1):h/(n+2),bottom=tv?h*.142:0;
   const pitch=j=>road*(1-(tv?.12:.28)*j/n)/lanes;
   const x=(i,j)=>w/2+(i-(lanes-1)/2)*pitch(j),y=j=>bottom+depth*(j+.5);
   const retry=PartyCore.taps.retryMs;
   function tile(i,j){
    const sx=pitch(j);
    shade(x(i,j)+sx*.025,y(j)-depth*.26,-depth*.45,.403*sx,.262*depth)
   }
   function feet(p,i){
    const miss=tv?!p.good:p.miss>=0,fall=miss&&p.age<retry&&p.age>=174;
    const row=p.pos+(miss?1:0);
    if((!p.pos&&!miss)||v.show||p.age>=(miss?479:480)||p.age<0)return;
    const xx=x(i,row),yy=y(row),span=min(depth*.6,pitch(row)*.38);
    if(!fall){
     // The small landing shadow appears AFTER the choice and only at
     // the committed destination. The TV never receives a lane hint.
     shade(xx,yy,.264*depth,span*(.52+unit(p.age/174)*.29),span*.222);
     if(!miss){
      impact(xx,yy,.36*depth,span,(p.age-174)/281,p.done?gold:mint);
      if(p.done&&!reduced&&p.age>=174){
       const f=unit((p.age-174)/306);
       for(let j=0;j<6;j++){
        const side=j%2?-1:1,r=span*.13*(1-f*.8);
        const height=f*(3.6+.34*j-4.4*f);
        gem(xx+side*(.56+f*(.36+.13*j))*span,yy+span*height,depth*.72,
         r,2*r,r,j%3?gold:milk,f*6+j)
       }
      }
     }
     return
    }
    // A static rim keeps the hole readable with motion effects off.
    pulse(xx,yy,.024*depth,pitch(row)*.414,depth*.293,1,berry);
    if(reduced)return;
    const f=unit((p.age-174)/304),r=span*(1-f*.935);
    // All flying shards share a single draw call even if 12 panes go
    // at once. Tall shards spin while smaller ones drop behind the gap.
    for(let j=0;j<10;j++){
     const a=2*PI*j/10+i*.24,side=cos(a),lift=sin(a);
     const shardX=xx+side*pitch(row)*(.22+f*.39);
     const shardY=yy+depth*(lift*(.17+.6*f)+f*(1.33-2.34*f));
     const z=depth*(.46+.28*lift-1.26*f*f);
     const size=r*(j%3?.118:.185);
     gem(shardX,shardY,z,size,size*(1.46+.33*(j%3)),size*.51,
      j%3?0x8bfaff:milk,a+f*5.3,side*f*4.3)
    }
    // Two big facets fall beneath the gap, darker as they sink.
    for(const sign of [-1,1]){
     const a=xx+sign*span*(.42+.35*f),b=yy-depth*f*f*.96;
     block(a,b,-depth*(.37+f),r*.86,r*.72,r*.17,f>.49?0x1672b9:0x59d9fa,sign*f*2.8,.36+f*2.55)
    }
   }
   if(tv){
    for(const [i,p] of v.roster.entries()){
     if(p.away)continue;
     for(let j=0;j<=n;j++){
      if(j===p.pos+1&&!p.good&&p.age>=174&&p.age<479)continue;
      tile(i,j)
     }
     // A pair of lights stays on the last solid row through a fall.
     // The position is public, the correct next tile is never sent here.
     if(p.pos||!p.good){
      const r=min(.142*depth,.08*pitch(p.pos)),c=p.done?gold:!p.good&&p.age<retry?berry:mint;
      for(const sign of [-1,1]){
       const xx=x(i,p.pos)+sign*pitch(p.pos)*.365;
       dot(xx,y(p.pos),depth*.41,r*1.29,r*1.29,r,0x342359);
       dot(xx,y(p.pos),depth*.47,r,r,r,c)
      }
     }
     feet(p,i)
    }
   }else{
    tile(1,0);
    for(let r=0;r<n;r++)for(let i=0;i<3;i++){
     const struck=r===v.pos&&i===v.miss;
     if(struck?v.age>=174:!!(v.cracks?.[r]&(1<<i)))continue;
     tile(i,r+1)
    }
    feet(v,v.miss>=0?v.miss:v.path[v.pos-1]??1)
   }
  }
  return (v,w,h,board)=>{
   for(const batch of all)batch.count=0;
   if(v.game===15&&v.build)bridge(v,w,h);
   if(v.game===11||v.game===28||v.game===15&&v.roster)kit(v,w,h,board);
   else if(v.game===27)whack(v,w,h,board);
   else if(v.game===29)glass(v,w,h);
   for(const batch of all){
    batch.visible=batch.count>0;
    if(!batch.visible)continue;
    batch.instanceMatrix.needsUpdate=true;
    batch.instanceColor.needsUpdate=true
   }
  }
 }
 globalThis.PartyTapArt={create}
})();

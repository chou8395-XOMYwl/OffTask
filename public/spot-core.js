// Spotlight engine, part 1 of 6: maths, springs and the game registry.
// The room simulation stays authoritative. Everything in spot-*.js is
// presentation: it may delay, exaggerate or anticipate a pose on screen,
// but it never writes to the world, the score or an input packet.
(()=>{
 const TAU=Math.PI*2,{min,max,abs,sin,cos,exp,hypot,floor,PI}=Math;
 const clamp=(x,a=0,b=1)=>max(a,min(b,x));
 const lerp=(a,b,f)=>a+(b-a)*f;
 // Frame-rate independent smoothing. `rate` is roughly 1/seconds.
 const damp=(a,b,rate,dt)=>b+(a-b)*exp(-rate*dt);
 const turn=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
 const ease={
  in:u=>u*u*u,out:u=>1-(1-u)**3,inOut:u=>u<.5?4*u*u*u:1-(-2*u+2)**3/2,
  back:u=>1+2.7*(u-1)**3+1.7*(u-1)**2,
  elastic:u=>u<=0?0:u>=1?1:2**(-10*u)*sin((u*10-.75)*TAU/3)+1,
  // 0 → 1 → 0, for one-shot poses.
  arch:u=>u<=0||u>=1?0:sin(PI*u),
  // Quick attack, long tail. The usual envelope of an impact.
  hit:u=>u<=0||u>=1?0:u<.14?u/.14:(1-(u-.14)/.86)**2
 };
 // Private random stream, so effects never disturb Math.random in a room.
 let seed=90217;
 const rnd=(a=1,b)=>{seed=seed*16807%2147483647;const r=(seed-1)/2147483646;return b===undefined?r*a:a+r*(b-a)};
 const hash=n=>{const v=sin(n*127.1)*43758.5453;return v-floor(v)};
 // Smooth value noise in -1..1 for camera shake and drifting props.
 const noise=(t,k=0)=>{
  const i=floor(t),f=t-i,u=f*f*(3-2*f);
  return lerp(hash(i+k*57.3),hash(i+1+k*57.3),u)*2-1
 };
 // Damped spring. frequency in Hz, damping 1 = no overshoot.
 class Spring{
  constructor(value=0,frequency=4,damping=.55){this.x=this.goal=value;this.v=0;this.f=frequency;this.z=damping}
  set(value){this.x=this.goal=value;this.v=0;return value}
  kick(v){this.v+=v;return this}
  step(dt,goal=this.goal){
   this.goal=goal;
   const w=TAU*this.f;
   for(let left=min(dt,.1);left>1e-6;){
    const h=min(left,1/120);left-=h;
    this.v+=(w*w*(goal-this.x)-2*this.z*w*this.v)*h;this.x+=this.v*h
   }
   return this.x
  }
 }
 const views={};
 function add(id,view){
  if(views[id])throw Error('Duplicate spotlight view '+id);
  for(const k of ['build','draw'])if(typeof view[k]!=='function')throw Error('Spotlight view '+id+' needs '+k+'()');
  views[id]=view
 }
 const hex=c=>'#'+c.toString(16).padStart(6,'0');
 // Shared cast colours: reward gold, own-player mint, danger coral, ink.
 const ink={gold:0xffd23f,mint:0x5bffe4,coral:0xff4467,cream:0xfff8e2,night:0x1d1240,white:0xffffff,violet:0xa67bff,sky:0x6fd3ff};
 globalThis.Spot={TAU,clamp,lerp,damp,turn,ease,rnd,noise,hash,Spring,views,add,hex,ink,version:1}
})();

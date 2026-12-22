/* Shared difficulty contract: narrower contact tolerance, unchanged centered power. */
(function(root,factory){const D=factory();if(typeof module==='object')module.exports=D;root.GolfDifficulty=D;})(globalThis,()=>{
const modes={normal:{name:'Normal',tolerance:1},pro:{name:'Pro',tolerance:.75},tour:{name:'Tour',tolerance:.5}};
const valid=id=>Object.hasOwn(modes,id),normalize=id=>valid(id)?id:'normal';
function apply(hit,id='normal'){
 if(!hit||normalize(id)==='normal')return hit;
 const k=modes[id].tolerance,offset=Math.abs(hit.u)/(hit.contactTolerance||hit.tolerance||12),awardOffset=Math.abs(hit.u)/(hit.tolerance||12);
 let ratio=Math.exp(-.9*offset*offset*(1/(k*k)-1)),quality=Math.min(hit.quality,Math.exp(-.9*(awardOffset/k)**2)),rating;
 if(hit.strikeMode==='drive'){
  // Narrow the same contact response, rather than stacking a second penalty
  // that erases Long Drive's minimum energy transfer. Precision awards stay rare.
  quality=Math.exp(-.8*(offset/k)**2);
  const efficiency=.43+.57*quality,awardQuality=Math.exp(-.8*(awardOffset/k)**2);
  ratio=efficiency/hit.efficiency;
  rating=awardOffset/k<=.08?'Flushed':awardQuality>=.97?'Pure':efficiency>=.85?'Clean':efficiency>=.65?'Off-center':'Mishit';
 }else rating=hit.rating==='Flushed'&&awardOffset/k<.18?'Flushed':quality>.985?'Pure':quality>.9?'Clean':quality>.65?'Off-center':'Mishit';
 return{...hit,efficiency:hit.efficiency*ratio,velocity:hit.velocity*ratio,ballMph:hit.ballMph*ratio,smashFactor:hit.smashFactor*ratio,quality,face:hit.face/k,path:hit.path/k,startBias:(hit.startBias||0)/k,gearCurve:(hit.gearCurve||0)/k,deliveryCurve:(hit.deliveryCurve||0)/k,curve:(hit.curve||0)/k,...(hit.tolerance?{tolerance:hit.tolerance*k}:{}),...(hit.contactTolerance?{contactTolerance:hit.contactTolerance*k}:{}),rating,difficulty:id};
}
const suffix=id=>normalize(id)==='normal'?'':'-'+id;
function read(){try{return normalize(new URLSearchParams(location.search).get('difficulty')||localStorage.getItem('arc.golf.difficulty'));}catch{return'normal';}}
function save(id){try{localStorage.setItem('arc.golf.difficulty',normalize(id));const u=new URL(location.href);u.searchParams.set('difficulty',normalize(id));history.replaceState(null,'',u.href);}catch{}}
function options(){return Object.entries(modes).map(([id,m])=>'<option value="'+id+'">'+m.name+(id==='normal'?' · standard forgiveness':id==='pro'?' · 25% less forgiving':' · 50% less forgiving')+'</option>').join('');}
return{modes,valid,normalize,apply,suffix,read,save,options};});

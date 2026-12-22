// Distant scenery is a single vector layer per game. No frame loop or room
// data. Keep the active playfield bright and the horizon lower contrast.
(()=>{
 const skies=[
  ['#263593','#31b2ef','#fbd8c7'],['#0587d9','#70e4f4','#fbec7e'],
  ['#bd4c59','#ffb974','#634268'],['#1f154c','#92219e','#272065'],
  ['#0474bf','#7ae7f5','#1276b6'],['#218679','#a8dc69','#17605e'],
  ['#211654','#682c9e','#132966'],['#221653','#7861ab','#26244b'],
  ['#121238','#286987','#063758'],['#060e36','#302a78','#dd5172']
 ];
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 function scene(id){
  const [top,mid,low]=skies[id-52];
  const dot=(x,y,r,c,o=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity="'+o+'"/>';
  const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
  const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
  const group=(n,s,c='')=>'<g transform="'+n+'" class="'+c+'">'+s+'</g>';
  const sides=(x,y,f)=>group('translate('+x+' '+y+')',f)+group('translate('+(1600-x)+' '+(y+42)+') scale(-1 1)',f);
  const hill=(base,amp,color,seed)=>path('M-20 930V'+base+seq(16,i=>'q52 '+Math.round(-amp*(1+Math.sin(i*1.75+seed)*.49))+' 107 0')+'V930Z',color);
  const cloud=(x,y,k)=>group('translate('+x+' '+y+') scale('+k+')',
    '<path d="M-98 18Q-133 14 -122 -15T-66 -39C-62 -93 28 -120 50 -49Q82 -60 99 -24Q137 -20 128 6Q125 20 89 20Z" fill="#fff" opacity=".52"/>');
  const stars=group('',seq(79,i=>dot(i*263%1592+3,22+i*139%692,1+i%4*.45,'#fff9da',.35+i%4*.12)),'glints');
  const sun=(x,y,r,c)=>dot(x,y,r*1.55,c,.09)+dot(x,y,r*1.25,c,.14)+dot(x,y,r,c,.85);
  const cloudbank=group('',seq(10,i=>cloud(((i*223)%1550)-40,155+i*149%456,.46+i%4*.18)),'float');
  const boughs=(c,r)=>sides(-15,5,seq(7,i=>dot(43+i*43,18+Math.cos(i*.8)*80,r-i*7,c)));
  const water=(y,c)=>rect(0,y,1600,900-y,c)+seq(47,i=>rect((i*321)%1600,y+14+(i*173)%(880-y),14+i%5*19,3+i%5,'#ffffff33',4));
  const treeline=(c,n)=>sides(0,0,seq(n,j=>{
   const x=24+63*j,h=122+(j*171)%254;
   return rect(x-12,890-h,24,h,c,10)+dot(x,890-h,59+j%3*14,c)
  }));
  const bulbs=(c)=>group('',seq(30,i=>dot(8+i*56,115+50*Math.sin(i*.107),5,c,.93)),'glints');
  let back='';
  if(id===52){
   const storms=seq(18,i=>dot(i*100,826+65*Math.cos(i*3),135+i%4*21,'#6596e0'));
   back=sun(1310,223,80,'#ffec96')+cloudbank+storms+seq(12,i=>cloud(i*147,850+i*117%150,1.7))+
    sides(70,233,group('rotate(-8)',path('M0 0L-42 131H-7L-20 218L66 75H23L61 0Z','#fef0ac90')));
  }else if(id===53||id===57){
   const tree=rect(-11,316,71,455,'#8a4c43',24)+dot(62,325,136,'#087663')+dot(48,270,139,'#0a9e62')+dot(58,237,116,'#30bd59')+
    seq(7,i=>dot(11+i*97%157,167+i*45%186,15+i%2*6,i%3?'#ffc338':'#ff6055'));
   back=sun(356,235,98,'#fffaad')+cloudbank+hill(595,197,'#4fae73',3)+hill(721,151,'#238e68',6)+sides(4,8,tree)+treeline('#126153',7)+boughs('#13745b',102);
   if(id===57)back+=sides(0,0,seq(8,i=>group('translate('+(i*46)+' '+(647+i*89%186)+')',
   seq(5,j=>group('rotate('+(j*72)+')',dot(0,17,13,i%2?'#ffa9ae':'#fff1c6')))+dot(0,0,11,'#ffb423'))));
  }else if(id===54){
   back=sun(240,278,111,'#ffdf8a')+hill(494,117,'#c57262',4)+hill(620,202,'#935774',1);
   back+=seq(12,i=>rect(i*142,621+i%3*49,121,194,'#6b405d',24))+rect(0,775,1600,151,'#452e50');
   const tower=rect(-25,100,194,695,'#543356')+rect(-20,89,190,36,'#794456',6)+path('M-38 90L76 -43L188 90Z','#472b48')+dot(75,196,72,'#392341')+dot(75,196,58,'#ffcc86')+rect(72,145,7,54,'#592746')+rect(73,194,38,7,'#592746')+seq(4,i=>rect(3+42*i,364,23,118,'#ffac62',10));
   back+=sides(0,71,tower)+seq(2,i=>rect(0,691+26*i,1600,9,'#31213a'))+bulbs('#ffe48f');
  }else if(id===55||id===58){
   const tint=id===55?'#ff63c5':'#38eed2';
   back=stars+sun(1293,302,122,tint)+seq(21,i=>{
    const x=i*80,y=335+i*173%295;
    return rect(x,y,79,900-y,'#201958',8)+rect(x,y+6,77,5,tint,2)+seq(10,j=>rect(x+10+34*(j%2),y+28+33*Math.floor(j/2),20,9,j%3?'#514bae':tint,2))
   });
   back+=rect(0,678,1600,240,'#151737')+seq(17,i=>path('M800 624L'+(i*266-1330)+' 900h-5Z','#735ebd'))+
     seq(8,i=>rect(0,680+i*i*5,1600,3,'#7360bb'));
   const light=id===55?'<path d="M-72 0V125A72 72 0 0 0 72 125V0" fill="none" stroke="#fc71d9" stroke-width="34"/>'+rect(-90,-22,36,53,'#ffed95',5)+rect(54,-22,36,53,'#6aedff',5):dot(0,0,70,tint)+dot(0,0,58,'#294078')+seq(4,i=>dot(i%2?18:-18,i<2?-18:18,10,tint));
   back+=sides(114,281,group('rotate(-24)',light,'float'));
  }else if(id===56){
   const palm=path('M-12 10Q18 111 -48 245H-10Q43 125 10 0Z','#78404c')+seq(7,i=>group('rotate('+(i*37-106)+')',path('M0 0Q72 -75 158 35Q87 -5 0 20Z',i%2?'#22896a':'#116778')));
   back=sun(1346,211,81,'#ffe985')+cloudbank+hill(421,143,'#4eb4b0',6)+water(416,'#139bc3')+
     sides(67,246,dot(-12,264,141,'#f8c96e')+palm)+water(529,'#067eb2')+
     seq(5,i=>group('translate(0 '+(674+61*i)+')',path('M-12 65'+seq(8,()=> 'q54 -32 110 0t111 0')+'V400H-12Z',i%2?'#1aaebc':'#2079b3')));
  }else if(id===59){
   back=stars+sun(228,263,120,'#ffdfab')+hill(586,240,'#594386',0)+hill(702,182,'#382955',3)+
     sides(0,0,seq(3,i=>rect(i*111,421+i*72,90,531,'#251a44',33)+rect(i*111+26,464+i*72,40,62,'#ffc177',20)))+
     group('',seq(12,i=>cloud(i*162,541+i*91%235,1.45)),'float')+treeline('#221a45',6);
  }else if(id===60){
   back=stars+sun(235,204,71,'#acfff4')+hill(516,146,'#235473',0)+water(514,'#10385b')+treeline('#0a2342',6)+boughs('#191d49',176);
   back+=group('',seq(36,i=>{const x=i*297%1581,y=210+i*151%622;
    return dot(x,y,16,'#9cec8f',.1)+dot(x,y,8,'#b0fb77',.19)+dot(x,y,3.5,'#eaff80')}),'glints');
  }else{
   const planet=dot(0,0,94,'#df8380')+path('M-91 -25Q-26 6 94 -10L93 23Q-6 33 -94 8Z','#ffba94')+
     '<ellipse rx="151" ry="27" stroke="#ffcd92" stroke-width="11" fill="none"/>';
   back=stars+group('translate(182 317) rotate(-29)',planet)+group('translate(1371 169) scale(.5)',planet)+
    dot(800,2038,1334,'#5b87df')+dot(800,2112,1392,'#254ca8')+seq(17,i=>cloud(i*107,795+i*75%95,1.4));
  }
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="'+(id===61||id===53?'xMid':'xMin')+'YMid slice" aria-hidden="true"><defs><linearGradient id="venueSky" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset=".54" stop-color="'+mid+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient></defs>'+rect(0,0,1600,900,'url(#venueSky)')+back+'</svg>'
 }
 let last=-1;
 globalThis.PartyVenues={show(g,sky){
  if(!sky)return;
  const next=Number.isInteger(g)&&g>=52&&g<=61?g:-1;
  if(last===next)return;
  last=next;
  sky.classList.toggle('venue',next>=0);
  sky.innerHTML=next>=0?scene(next):''
 }}
})();

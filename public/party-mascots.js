// Tiny front-facing costumes for the Canvas arenas. Build each pose once,
// sharing the outlines and open / shut eyes between rooms and player colors.
(()=>{
 const ink='#321638',milk='#fff8df',white='#fff',pink='#ff7299',sun='#ffcf20',
  orange='#ff8024',aqua='#2cf4ef',leaf='#91ef32',shade='#40124c35',shine='#ffffff94';
 const coats=['#ffcc12','#ba59fb','#ffd290','#10e39a','#64e5ff','#183776','#ff378a','#ff9f1a','#ffef18','#f52c69',
  '#fffbf2','#88e800','#f3a5ff','#258cff','#8374fb','#f41930','#ff4055','#ff4e20','#292045','#ffeda0'];
 const shoes=['#ff7523','#6d24c4','#863619','#00b373','#e2f9ff','#ff8529','#8d3821','#d85205','#6915d1','#b7005c',
  '#2e183b','#61bf0b','#ef2371','#11398e','#4726be','#991539','#00894c','#e22312','#ffbd00','#137e65'];
 const cast=[];
 // Coordinates are in a 40-unit square. Separate subpaths let matching
 // pieces (both ears, teeth, spots, etc.) share the same fill/stroke.
 function o(x,y,w,h=w){
  return 'M'+(x-w)+' '+y+'a'+w+' '+h+' 0 1 0 '+2*w+' 0a'+w+' '+h+' 0 1 0 '+(-2*w)+' 0Z'
 }
 const pair=(x,y,w,h)=>o(-x,y,w,h)+o(x,y,w,h);
 function build(k){
  const coat=coats[k],body=[],open=[],shut=[],rim=new Path2D();
  function paint(d,fill,width=0,line=ink,parts=body){
   const path=new Path2D(d);
   parts.push({path,fill,width,line});
   return path
  }
  function shell(d,fill=coat){rim.addPath(paint(d,fill,1.55))}
  const head=(w=15,h=13,y=0)=>shell(o(0,y,w,h));
  const sprout='M0 -13Q-9 -13 -8 -18Q-1 -19 0 -14Q3 -21 9 -18Q8 -13 0 -13Z';
  let x=5.5,y=-2,cheeks=true,smile=true,sclera=false;
  switch(k){
   case 0: // Yolk
    head();sclera=true;
    shell('M-13 -12Q-15 -16 -9 -16Q-6 -21 0 -17Q7 -19 8 -14Q6 -9 -4 -10Q-11 -8 -13 -12Z',milk);
    paint(o(-3,-15,5,3),'#ff9a00');
    paint(o(0,5,7,5),orange,1.1,'#c4411c');break;
   case 1: // Mochi
    shell('M-15 -2L-14 -15Q-14 -19 -11 -17L-5 -12Q0 -13 5 -12L11 -17Q14 -19 14 -15L15 -2C18 17 -18 17 -15 -2Z');
    paint('M-12 -8L-12 -14L-7 -10ZM12 -8L12 -14L7 -10Z',pink);
    paint('M-4 -11L-2 -6L0 -11L2 -6L4 -11Z','#792fb6');
    paint(o(0,1,2.1,1.5),pink);break;
   case 2: // Biscuit
    head(14,13,1);y=-1;
    shell('M-10 -8C-14 -17 -22 -2 -18 6Q-14 10 -11 3ZM10 -8C14 -17 22 -2 18 6Q14 10 11 3Z','#9b4b32');
    shell('M-5 -10L0 -12L7 -19Q9 -20 9 -17L10 -9L13 -6Z',orange);
    paint('M3 -15L9 -13L9 -11L1 -13Z',milk);
    paint(pair(2.8,4,4.3,3.8),milk);paint(o(0,1,2.7,1.9),ink);break;
   case 3: // Gumbo
    shell('M-15 -5C-18 -16 -5 -19 0 -12C5 -19 18 -16 15 -5C25 19 -25 19 -15 -5Z');
    x=7;y=-5;sclera=true;
    shell('M-7 -19L-5 -16L-1 -15L-4 -12L-3 -9L-7 -11L-11 -9L-10 -12L-13 -15L-9 -16ZM7 -19L9 -16L13 -15L10 -12L11 -9L7 -11L3 -9L4 -12L1 -15L5 -16Z','#ff3992');break;
   case 4: // Pogo
    shell('M-10 -5C-23 -20 -10 -23 -4 -6ZM3 -6C2 -24 14 -23 9 -5Z');
    paint('M-7 -6Q-17 -23 -5 -8ZM5 -7Q8 -25 7 -7Z',milk);
    head(14,11.5,2);y=0;
    paint('M7 -10L2 -13V-7L7 -9L12 -7V-13Z','#f1287c',1);
    paint(o(7,-10,1.5),sun);paint(o(0,2,1.8,1.1),'#cb275a');break;
   case 5: // Nori
    head();paint(pair(5,-1,6.8,7.5)+o(0,4,8,6),milk);
    shell('M-10 -12Q-11 -16 -8 -17L7 -18Q12 -17 10 -12Q10 -10 -8 -10Z',milk);
    paint('M-10 -13Q-10 -18 8 -17Q11 -17 10 -14Z','#ff6a39');
    paint('M-3 -17L2 -18L3 -10H-2Z','#154450');
    paint('M-5 2Q0 -1 5 2L0 7Z',orange,1);smile=false;break;
   case 6: // Glaze
    shell(o(0,0,16,14),'#e98022');
    paint('M-15 0C-15 -18 14 -19 15 -2Q15 7 11 4Q8 3 8 7Q5 12 1 8Q-4 4 -7 8Q-10 11 -12 4Q-15 4 -15 0Z',coat);
    paint('M-10 -6L-7 -8M8 -9L10 -6M-2 -11L2 -10M-12 1L-10 2',null,2,milk);
    paint('M-5 -9L-3 -7M4 -9L6 -10M11 1L12 0',null,2,aqua);
    paint(o(0,1,4.3,4.2),ink,1.1,'#ff9abc');x=8;y=-2;smile=false;break;
   case 7: // Churro
    shell('M-14 -6Q-14 -14 -6 -13Q0 -18 6 -13Q14 -14 14 -6Q22 0 14 6Q14 14 6 12Q0 18 -6 12Q-14 14 -14 6Q-22 0 -14 -6Z','#ae3e18');
    paint(pair(9,-8,4)+o(0,0,12,11),coat);
    shell('M-8 -10L-10 -17L-5 -14L-3 -19L0 -15L4 -18L3 -11Z',sun);
    paint(pair(2.3,3,3.5,2.7),milk);paint(o(0,1,2.4,1.5),ink);break;
   case 8: // Zap
    shell('M-4 -12Q0 -24 4 -12L7 -7L15 -6Q21 -5 16 0L10 5L12 12Q13 18 7 15L0 11L-7 15Q-13 18 -12 12L-10 5L-16 0Q-21 -5 -15 -6L-7 -7Z');
    paint(pair(15,0,3.7,6),'#7720dc',1.2);
    paint(pair(16,0,1.6,4),aqua);break;
   case 9: // Squish
    shell('M-13 1C-15 -17 15 -17 13 1Q13 8 17 6Q23 9 14 13Q10 15 7 10Q0 15 -7 10Q-10 15 -14 13Q-23 9 -17 6Q-13 8 -13 1Z');
    shell('M11 -6L14 -16L18 -15L14 -2Z',aqua);
    shell(pair(5,-11,5.3,4.4),sun);
    paint(pair(5,-11,3.4,2.7),aqua);y=0;
    paint(o(0,5,2.7,2.6),ink,1.7,pink);smile=false;break;
   case 10: // Tofu
    shell(pair(11,-10,5.5),ink);head();
    shell(sprout,leaf);paint(pair(6,-2,5,5.5),ink);sclera=true;x=6;
    paint(o(0,1,2,1.2),ink);break;
   case 11: // Rex
    shell('M-13 -6L-11 -15L-5 -11L0 -19L5 -11L11 -15L13 -6Z','#2059ef');
    head();x=6.5;y=-4;sclera=true;cheeks=false;
    paint(o(0,7,10,5),'#fff3ad');paint(o(0,3,12,4.4),'#b6f630',1,'#55b329');
    paint(pair(2.5,2,1,1.4),ink);
    paint('M-8 6L-6 10L-4 6ZM4 6L6 10L8 6Z',white);break;
   case 12: // Gloop
    shell('M-9 -7Q-19 -18 -17 -10L-13 -5Q-24 -7 -18 -1L-13 0Q-23 7 -15 7L-9 4ZM9 -7Q19 -18 17 -10L13 -5Q24 -7 18 -1L13 0Q23 7 15 7L9 4Z','#ff458e');
    head(13,12);paint(o(4,6,4.5),aqua,1);paint(o(3,4,1.4),white);smile=false;break;
   case 13: // Clonk
    paint('M-8 -17L0 -9L8 -17',null,2.5);
    shell(pair(8,-16,2.6),sun);
    shell('M-11 -12H11Q17 -12 17 -6V7Q17 13 11 13H-11Q-17 13 -17 7V-6Q-17 -12 -11 -12Z');
    paint('M-9 -9H9Q14 -9 14 -5V5Q14 9 9 9H-9Q-14 9 -14 5V-5Q-14 -9 -9 -9Z','#221847');
    paint('M-4 3Q0 7 4 3',null,2,aqua);smile=false;break;
   case 14: // Toot
    shell(pair(12,-1,7,10));paint(pair(13,0,4.5,7),pink);
    head(11.7,12);y=-3;
    shell('M-9 -9L-7 -18L2 -11Z','#fa4295');paint(o(-7,-17,2.2),sun);
    paint('M-8 3L-6 8L-4 4Z',milk);
    paint('M-3 2Q-2 14 9 6L7 2Q2 6 3 2',coat,1.6);
    smile=false;cheeks=false;break;
   case 15: // Pop
    shell('M-14 -5Q-19 -12 -11 -12Q-10 -18 -5 -15Q-2 -21 4 -16Q12 -19 12 -12Q20 -10 13 -4Z',milk);
    paint(pair(9,-10,3)+o(-1,-14,3),sun);
    shell('M-16 -6Q0 -9 16 -6L12 12Q0 15 -12 12Z');
    paint('M-13 -6L-9 -6L-7 12L-11 11ZM-2 -7H2L1 13H-1ZM13 -6L9 -6L7 12L11 11Z',milk);y=0;break;
   case 16: // Mel
    shell('M-17 3L-3 -14Q0 -17 3 -14L17 3Q19 7 15 10Q0 17 -15 10Q-19 7 -17 3Z');
    paint('M-17 4Q0 12 17 4L15 9Q0 16 -15 9Z','#029462');
    paint('M-16 4Q0 12 16 4',null,2,milk);
    paint(o(0,-10,1,2)+pair(3,-7,1,1.6),ink);y=0;
    shell(sprout,leaf);break;
   case 17: // Pinchy
    shell('M-10 -3Q-21 -5 -18 -14L-14 -10L-12 -15Q-8 -10 -10 -3ZM10 -3Q21 -5 18 -14L14 -10L12 -15Q8 -10 10 -3Z',orange);
    head(15,11,2);y=0;
    shell(o(0,-11,8,5),milk);paint(o(0,-9,8,2.5),'#2851b1');paint(o(0,-9,1.6),sun);break;
   case 18: // Puff
    shell('M-15 -2L-18 -9L-10 -9L-9 -16L-4 -13L0 -18L4 -13L9 -16L10 -9L18 -9L15 -2L19 5L13 6L12 14L5 11L0 16L-5 11L-12 14L-13 6L-19 5Z',sun);
    paint(pair(15,1,4,5),'#1bcbb7',1);paint(o(0,0,14,13),coat);
    paint(o(0,5,4,3),ink,2.3,pink);smile=false;sclera=true;break;
   case 19: // Fungo
    head(13,12,2);y=1;
    shell('M-17 -5Q-14 -16 0 -16Q14 -16 17 -5Q18 0 11 -2Q0 -5 -11 -2Q-18 0 -17 -5Z','#04c983');
    paint(pair(10,-8,3)+o(0,-10,4),milk);
    shell(o(6,-15,4,3.6),sun);paint(o(6,-15,1.8),orange);break
  }
  if(cheeks)paint(pair(x+3.5,y+4,2.5,1.4),'#ff839e');
  if(smile){
   const m=y>=0?4:k===11?6:3;
   paint('M-4 '+m+'h8q-4 9 -8 0Z',ink);
   paint(o(.4,m+3,1.9,1.1),'#ff6173')
  }
  paint('M-12 5Q0 16 12 5Q0 21 -12 5Z',shade);
  paint(o(-6,-8.5,3,1.1),shine);
  if(sclera)paint(pair(x,y,4.1,4.5),white,0,ink,open);
  paint(pair(x,y,2.2,3),k===13?aqua:ink,0,ink,open);
  paint(o(-x-.55,y-1.3,.9)+o(x-.55,y-1.3,.9),white,0,ink,open);
  paint('M'+(-x-2)+' '+y+'q2 -3 4 0M'+(x-2)+' '+y+'q2 -3 4 0',null,1.9,[10,13,18].includes(k)?white:ink,shut);
  const scarf=new Path2D('M-12 9Q0 14 12 9L11 14Q0 19 -11 14Z');
  rim.addPath(scarf);
  return {rim,body,open,shut,scarf,foot:new Path2D(o(0,0,4.8,2.9)),
   twinkle:new Path2D('M-7 -12L-6 -9L-3 -8.5L-6 -8L-7 -5L-8 -8L-11 -8.5L-8 -9Z')}
 }
 function layers(c,parts){
  for(let j=0;j<parts.length;j++){
   const p=parts[j];
   if(p.fill){c.fillStyle=p.fill;c.fill(p.path)}
   if(p.width){c.strokeStyle=p.line;c.lineWidth=p.width;c.stroke(p.path)}
  }
 }
 function draw(c,index,r,color,local,time=0,player,reduced=false){
  if(!(r>0))return;
  const k=Number.isInteger(index)&&index>=0&&index<coats.length?index:0;
  const p=cast[k]??=build(k),t=time+k*.673;
  const running=Math.abs(player?.vx||0)+Math.abs(player?.vz||0)>.15;
  const step=reduced?0:Math.sin(t*(running?16:4))*(running?1.6:.52);
  c.save();
  c.scale(r/20,r/20);c.lineJoin=c.lineCap='round';
  c.strokeStyle=white;c.lineWidth=local?5:3.7;c.stroke(p.rim);
  if(r>=11){
   c.fillStyle=shoes[k];
   for(let side=-1;side<=1;side+=2){
    const fy=15.8+side*step;
    c.translate(6.5*side,fy);
    c.strokeStyle=white;c.lineWidth=local?4.5:3.6;c.stroke(p.foot);
    c.strokeStyle=ink;c.lineWidth=1.6;c.stroke(p.foot);c.fill(p.foot);
    c.translate(-6.5*side,-fy)
   }
  }
  layers(c,p.body);
  if(!reduced&&r>=15&&t>0&&t%4.1<.42){
   const alpha=c.globalAlpha;
   c.globalAlpha=alpha*Math.sin(t%4.1*Math.PI/.42);
   c.fillStyle=white;c.fill(p.twinkle);c.globalAlpha=alpha
  }
  c.strokeStyle=ink;c.lineWidth=1.3;c.fillStyle=color||coats[k];c.fill(p.scarf);c.stroke(p.scarf);
  layers(c,!reduced&&t%3.62>3.49?p.shut:p.open);
  c.restore()
 }
 globalThis.PartyMascots={draw}
})();

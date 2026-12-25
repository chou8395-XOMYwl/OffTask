// Spotlight engine, part 3 of 6: materials, lights and set building.
(()=>{
 const S=globalThis.Spot,{clamp}=S,{sin,cos,PI,max,min}=Math;
 function create(T,scene){
  const ramp=new T.DataTexture(new Uint8Array([112,112,112,255,176,176,176,255,232,232,232,255,255,255,255,255]),4,1);
  ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
  const paints=new Map();
  // 'toon' takes light and shadow in steps, 'glow' ignores light,
  // 'gloss' has a highlight, 'tint' multiplies instance/vertex colours.
  function mat(color=0xffffff,kind='toon',opts){
   const key=color+kind;
   if(!opts&&paints.has(key))return paints.get(key);
   const m=kind==='glow'?new T.MeshBasicMaterial({color,...opts}):
    kind==='gloss'?new T.MeshPhongMaterial({color,shininess:70,specular:0x8a8a8a,...opts}):
     new T.MeshToonMaterial({color,gradientMap:ramp,...opts});
   if(!opts)paints.set(key,m);
   return m
  }
  const geo={
   box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,20,14),bead:new T.SphereGeometry(1,10,7),
   can:new T.CylinderGeometry(1,1,1,24),cone:new T.ConeGeometry(1,1,18),gem:new T.OctahedronGeometry(1),
   disc:new T.CircleGeometry(1,40).rotateX(-PI/2),plane:new T.PlaneGeometry(1,1).rotateX(-PI/2),
   ring:new T.TorusGeometry(1,.08,8,40).rotateX(PI/2),capsule:new T.CapsuleGeometry(.5,1,6,14)
  };
  const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
  // Rounded slab, bevelled so the key light catches its edge.
  const slabs=new Map();
  function slab(w,h,d,r=.18){
   const key=[w,h,d,r].join();
   if(slabs.has(key))return slabs.get(key);
   const s=new T.Shape(),b=min(r*.4,h*.35),x=w/2-b,y=d/2-b,q=min(r,x,y);
   s.moveTo(-x+q,-y);s.lineTo(x-q,-y);s.quadraticCurveTo(x,-y,x,-y+q);s.lineTo(x,y-q);s.quadraticCurveTo(x,y,x-q,y);
   s.lineTo(-x+q,y);s.quadraticCurveTo(-x,y,-x,y-q);s.lineTo(-x,-y+q);s.quadraticCurveTo(-x,-y,-x+q,-y);
   const g=new T.ExtrudeGeometry(s,{depth:max(.001,h-2*b),bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:5});
   g.rotateX(-PI/2);g.translate(0,b-h/2,0);slabs.set(key,g);return g
  }
  // mesh(parent, geometry|name, colour|material, [x,y,z], [sx,sy,sz], {cast,receive,kind,rx,ry,rz})
  function mesh(parent,g,c,p=[0,0,0],s=1,o={}){
   const m=new T.Mesh(typeof g==='string'?geo[g]:g,c?.isMaterial?c:mat(c,o.kind));
   m.position.set(...p);Array.isArray(s)?m.scale.set(...s):m.scale.setScalar(s);
   m.rotation.set(o.rx||0,o.ry||0,o.rz||0);
   m.castShadow=!!o.cast;m.receiveShadow=o.receive!==false&&m.material.isMeshToonMaterial===true;
   parent.add(m);return m
  }
  // Bake every static mesh below `root` into one draw per material kind.
  // Anything flagged userData.live, transparent or textured stays separate.
  function merge(root){
   root.updateMatrixWorld(true);
   const inverse=new T.Matrix4().copy(root.matrixWorld).invert(),sets=new Map(),gone=[];
   (function walk(o){
    if(o.userData.live)return;
    for(const c of o.children)walk(c);
    if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.map||o.material.isShaderMaterial)return;
    const kind=(o.material.isMeshBasicMaterial?'glow':o.material.isMeshPhongMaterial?'gloss':'toon')+(o.castShadow?'+':'');
    if(!sets.has(kind))sets.set(kind,{pos:[],nor:[],col:[],idx:[],cast:o.castShadow});
    const s=sets.get(kind),at=s.pos.length/3,M=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld),N=new T.Matrix3().getNormalMatrix(M);
    const P=o.geometry.attributes.position,Q=o.geometry.attributes.normal,v=new T.Vector3(),c=o.material.color;
    for(let i=0;i<P.count;i++){
     v.fromBufferAttribute(P,i).applyMatrix4(M);s.pos.push(v.x,v.y,v.z);
     v.fromBufferAttribute(Q,i).applyMatrix3(N).normalize();s.nor.push(v.x,v.y,v.z);s.col.push(c.r,c.g,c.b)
    }
    const I=o.geometry.index;
    for(let i=0;i<(I?I.count:P.count);i++)s.idx.push(at+(I?I.getX(i):i));
    gone.push(o)
   })(root);
   for(const o of gone)o.removeFromParent();
   for(const [kind,s] of sets){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(s.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(s.nor,3));
    g.setAttribute('color',new T.Float32BufferAttribute(s.col,3));g.setIndex(s.idx);
    const key=kind.replace('+',''),m=new T.Mesh(g,mat(0xffffff,key,{vertexColors:true}));
    m.castShadow=s.cast;m.receiveShadow=key==='toon';root.add(m)
   }
   return root
  }
  // One draw call for many moving solids. begin(), put()…, end() per frame.
  function batch(parent,g,cap,{kind='toon',cast=false,opacity=1,add=false}={}){
   const opts=opacity<1||add?{transparent:true,opacity,depthWrite:false,...add?{blending:T.AdditiveBlending}:{}}:undefined;
   const m=new T.InstancedMesh(typeof g==='string'?geo[g]:g,mat(0xffffff,kind,opts),cap),node=new T.Object3D(),color=new T.Color();
   node.rotation.order='YXZ';m.count=0;m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=kind==='toon';
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(m);
   function put(c,x,y,z,sx,sy=sx,sz=sx,yaw=0,roll=0,pitch=0){
    if(m.count>=cap||!(sx>1e-4&&sy>1e-4&&sz>1e-4))return;
    node.position.set(x,y,z);node.scale.set(sx,sy,sz);node.rotation.set(pitch,yaw,roll);node.updateMatrix();
    m.setMatrixAt(m.count,node.matrix);m.setColorAt(m.count++,color.setHex(c))
   }
   return {mesh:m,put,begin(){m.count=0},end(){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
  }
  // Painted floor. draw(ctx) works in world units with the origin centred.
  function painted(parent,w,d,draw,{y=0,px=1024,glow=false,redraw=false}={}){
   const c=globalThis.document?.createElement('canvas');
   let tex=null,paint=()=>{};
   if(c?.getContext){
    c.width=px;c.height=Math.round(px*d/w);
    const ctx=c.getContext('2d');
    tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    paint=fn=>{ctx.setTransform(1,0,0,1,0,0);ctx.setTransform(px/w,0,0,px/w,px/2,c.height/2);fn(ctx);tex.needsUpdate=true};
    paint(draw)
   }
   const m=new T.Mesh(geo.plane,mat(0xffffff,glow?'glow':'toon',{map:tex}));
   m.scale.set(w,1,d);m.position.y=y;m.receiveShadow=!glow;parent.add(m);
   return {mesh:m,paint:fn=>paint(fn||draw)}
  }
  // Soft round falloff used for contact shadows, light pools and glows.
  const soft=(()=>{
   const n=64,a=new Uint8Array(n*n*4);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const r=Math.hypot(i-n/2+.5,j-n/2+.5)/(n/2),v=clamp(1-r),k=(j*n+i)*4;
    a[k]=a[k+1]=a[k+2]=255;a[k+3]=255*v*v*(3-2*v)
   }
   const t=new T.DataTexture(a,n,n);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
  })();
  // Backdrop with real depth. Three colours and an optional sun.
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,depthTest:false,
   uniforms:{top:{value:new T.Color()},mid:{value:new T.Color()},low:{value:new T.Color()},horizon:{value:.62},sun:{value:new T.Vector3(.7,.8,0)},glow:{value:new T.Color()},aspect:{value:1}},
   vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`varying vec2 u;uniform vec3 top,mid,low,sun,glow;uniform float horizon,aspect;
    void main(){float y=u.y;vec3 c=y>horizon?mix(mid,top,smoothstep(horizon,1.05,y)):mix(low,mid,smoothstep(0.,horizon,y));
    float d=length((u-sun.xy)*vec2(aspect,1.));c+=glow*sun.z*(smoothstep(.55,0.,d)*.45+smoothstep(.09,.075,d));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`}));
  sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
  const hemi=new T.HemisphereLight(0xffffff,0xffffff,1.5),key=new T.DirectionalLight(0xffffff,2.1),rim=new T.DirectionalLight(0xffffff,1);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=3;
  scene.add(hemi,key,key.target,rim);
  // look: {sky:[top,mid,low], horizon, sun:[x,y,strength], glow, light, fill, ground, key:[x,y,z], power, rim, shade}
  function dress(look={}){
   const u=sky.material.uniforms,[top,mid,low]=look.sky||[0x3b2a8c,0x8d6bff,0xffb3c8];
   u.top.value.setHex(top);u.mid.value.setHex(mid);u.low.value.setHex(low);u.horizon.value=look.horizon??.62;
   u.sun.value.set(...look.sun||[.75,.82,0]);u.glow.value.setHex(look.glow??0xfff0c0);
   hemi.color.setHex(look.fill??0xf3ecff);hemi.groundColor.setHex(look.ground??0xc79ad8);hemi.intensity=look.ambient??1.35;
   key.color.setHex(look.light??0xfff1d6);key.position.set(...look.key||[-5,10,6]);key.intensity=look.power??2.2;
   rim.color.setHex(look.rim??0xff9ee0);rim.position.set(3,4,-7);rim.intensity=look.rimPower??1.5;
   const b=look.bounds||[7,6],s=key.shadow.camera;
   Object.assign(s,{left:-b[0],right:b[0],top:b[1],bottom:-b[1],near:1,far:30});s.updateProjectionMatrix();key.shadow.needsUpdate=true
  }
  return {T,mat,geo,group,slab,mesh,merge,batch,painted,soft,ramp,dress,key,sky,
   aspect(a){sky.material.uniforms.aspect.value=a}}
 }
 S.stage={create}
})();

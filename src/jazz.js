import {grainPixels} from '../roam/grain.js';
// A late set above the railway. World units are metres. The axes of the room
// also define the recesses that supply its warm practical light and cool spill.
export function create(options){
  // The light bake and standalone player build the whole room in one go.
  const stage=buildLounge(options);
  let part;
  do{part=stage.next()}while(!part.done);
  return part.value
}

export function* buildLounge({THREE:T,scene,camera,externalGait=false,interior}) {
  const PI=Math.PI, tau=2*PI, V=(...a)=>new T.Vector3(...a);
  // The fitted room starts at the record spines. Resume the same sequence
  // after the old timber and plaster so the view outside stays identical.
  let seed=interior?1120162982:75242;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
  const draw=(w,h,fn)=>{
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
  };
  function grain(g,w,h,amount){
    seed=grainPixels(g,w,h,amount,seed)
  }
  const wood=interior?null:draw(1024,512,(g,w,h)=>{
    g.fillStyle='#b28760';g.fillRect(0,0,w,h);
    repeat(3100,()=>{
      let u=rand()*w,v=rand()*h;
      g.strokeStyle=pick(['#ffe6b821','#48130621','#44160d2d','#ffcc9b16']);g.lineWidth=.3+rand()*rand()*3;
      g.beginPath();
      for(let k=0;k<30;k++){
        let x=u-300+k*19,y=v+2*Math.sin(x/93+v*.012)+4*Math.sin(x/220+v*.062);
        g.lineTo(x,y)
      }g.stroke()
    });
    grain(g,w,h,27)
  });
  if(!interior)yield;
  const shell=interior?null:draw(512,512,(g,w,h)=>{g.fillStyle='#d3bba3';g.fillRect(0,0,w,h);grain(g,w,h,55)});
  const vinyls=draw(1024,256,(g,w,h)=>{
    g.fillStyle='#1d1716';g.fillRect(0,0,w,h);
    let x=0;
    while(x<w){
      const s=4+rand()*11, y=rand()*8;
      g.fillStyle=pick(['#36312c','#a99472','#502f25','#182025','#855335','#383d3b','#ae3c1f','#e6d8b3','#153634','#584a41']);
      g.fillRect(x,y,s-1,h);
      g.fillStyle=pick(['#15100899','#ffeed5aa']);
      g.fillRect(x+s*.2,15+rand()*35,s*.52,15+rand()*66);
      g.fillRect(x+1,h-15-rand()*46,s*.72,3);
      g.fillRect(x+1,h-16,s*.72,4);
      g.fillStyle='#06111733';g.fillRect(x+s*.55,0,s*.41,h);x+=s
    }
    let v=g.createLinearGradient(0,0,0,h);
    v.addColorStop(0,'#100701dd');v.addColorStop(.3,'#260d0310');v.addColorStop(.9,'#18090310');v.addColorStop(1,'#180800a8');
    g.fillStyle=v;g.fillRect(0,0,w,h);grain(g,w,h,18)
  });
  yield;
  const covers=[],titles=['After Hours','Turn of Phrase','Daybreak','In Orbit','Twelve Thirty'];
  const sleeve=(name,i)=>draw(512,512,(g,w,h)=>{
    const paper=['#f2e2bf','#191f29','#dbc394','#8d2115','#dacfb5'][i];
    g.fillStyle=paper;g.fillRect(0,0,w,h);
    const ink=i===1||i===3?'#fae4bb':'#1c1616';
    g.fillStyle=['#cf351e','#d4592a','#252a33','#f5ce80','#216563'][i];
    g.beginPath();g.arc(261,246,148,0,tau);g.fill();
    g.fillStyle=ink;
    if(i===0){
      // Hand-cut silhouette of a bass player behind the instrument.
      g.save();g.translate(252,277);g.rotate(.27);g.scale(.94,.92);
      g.fill(new Path2D('M-53 24Q-2 8-49-39Q-97-98-15-112L-6-196L5-196L12-112Q86-94 44-37Q1-3 58 16C164 54 83 153-5 150S-152 65-53 24Z'));
      g.strokeStyle=paper;g.lineWidth=3;
      repeat(4,k=>{g.beginPath();g.moveTo(k*4-7,-196);g.lineTo(k*5-8,98);g.stroke()});
      g.restore();
      g.fill(new Path2D('M177 393L143 365L178 221L130 274L146 295L105 271L144 185L190 169L161 132L180 91L210 88L243 119L225 151L238 190L321 141L337 145L233 230L194 255Z'));
    }else{
      repeat(16,k=>{g.beginPath();g.ellipse(108+i*40+k*4,248,146-k*4,105+k*3,i,0,tau);g.lineWidth=4;g.strokeStyle=ink;g.stroke()})
    }
    g.font='16px monospace';g.fillText('K.M.     STEREO',30,36);g.fillText('VOL. 0'+(i+1),420,36);
    g.font='italic 72px Georgia,serif';g.fillText(name,28,480,453);
    grain(g,w,h,32)
  });
  for(const [i,name] of titles.entries()){
    covers.push(sleeve(name,i));
    if(i===2)yield
  }
  yield;
  const label=draw(256,256,(g,w,h)=>{
    g.fillStyle='#b93119';g.fillRect(0,0,w,h);g.fillStyle='#ffdfa2';g.textAlign='center';g.font='italic 36px Georgia';
    g.fillText('After Hours',128,82);g.font='bold 13px monospace';g.fillText('SIDE A      33 ⅓',128,183);
    g.strokeStyle='#ffc482';g.lineWidth=2;g.beginPath();g.arc(128,128,116,0,tau);g.stroke()
  });
  const stationery=draw(480,360,(g,w,h)=>{
    g.fillStyle='#f6e9c9';g.fillRect(0,0,w,h);
    g.fillStyle='#4e3424';g.font='italic 49px Georgia';g.fillText('Dear you,',40,91);
    g.font='italic 25px Georgia';g.fillText('The Lived Experiment',40,145);
    g.fillStyle='#c23216';
    for(const [x,y] of [[0,0],[0,1],[0,2],[1,1],[2,0],[2,2],[2,3],[2,4],[3,3],[4,2],[4,3],[4,4]]){
      g.beginPath();g.arc(355+16*x,224+16*y,5,0,tau);g.fill()
    }
    g.strokeStyle='#cba985';g.strokeRect(12,12,w-24,h-24);grain(g,w,h,25)
  });
  // Build a single set of vertex buffers for each surface, including the
  // thousands of small parts that would otherwise be separate draw calls.
  const batches=new Map(),materials=new Map(),unit=new T.BoxGeometry(),quad=new T.PlaneGeometry();
  const thin=new T.CylinderGeometry(1,1,1,12),leaf=new T.SphereGeometry(1,7,4);
  const round=new T.CylinderGeometry(1,1,1,32), ball=new T.SphereGeometry(1,18,12);
  const pose=new T.Object3D(),v=V(),matrix=new T.Matrix3(),paint=new T.Color();
  function material(map,style){
    const key=(map?.uuid||'')+style;
    if(materials.has(key))return materials.get(key);
    const m=new T.MeshBasicMaterial({map:map||null,vertexColors:true});
    if(style==='surface'||style==='polish'){
      m.customProgramCacheKey=()=>style;
      m.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 wPos,wNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wPos=position; wNormal=normal;');
        shader.fragmentShader='varying vec3 wPos,wNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',[
          '#include <color_fragment>',
          'vec3 n=normalize(wNormal), eye=normalize(cameraPosition-wPos);',
          'vec3 lit=vec3(.09,.052,.037)+vec3(.06,.045,.026)*max(0.,n.y);',
          'vec3 shine=vec3(0.);',
          'vec3 pos[6]=vec3[6](vec3(-1.82,2.47,-.67),vec3(-2.16,2.93,-2.39),vec3(2.54,1.16,-.82),vec3(-3.41,2.35,1.48),vec3(2.05,2.28,-3.),vec3(.38,2.63,3.32));',
          'vec3 rgb[6]=vec3[6](vec3(2.65,1.44,.54),vec3(1.51,.74,.29),vec3(.85,.43,.13),vec3(1.8,.68,.22),vec3(.39,.93,1.66),vec3(1.15,.68,.27));',
          'for(int j=0;j<6;j++){vec3 delta=pos[j]-wPos;float dist2=dot(delta,delta);vec3 dir=normalize(delta);float diff=max(0.,dot(n,dir));',
          'vec3 flux=rgb[j]/(.13+dist2);lit+=flux*(.10+.9*diff);',
          'shine+=flux*diff*pow(max(0.,dot(normalize(dir+eye),n)),'+(style==='polish'?'42.':'13.')+');}',
          'float y=wPos.y;float ambient=smoothstep(0.,.28,y);float edge=1.-.49*exp(-5.*(3.4+wPos.z));',
          'diffuseColor.rgb=diffuseColor.rgb*lit*(.61+.39*ambient)*edge+shine*'+(style==='polish'?'.34;':'.026;')
        ].join('\n'));
      };
    }
    materials.set(key,m);return m
  }
  const mtx=pose.matrix;
  function part(geo,x,y,z,w,h,d,color,map=null,style='surface',rx=0,ry=0,rz=0,power=1){
    const mat=material(map,style);
    if(!batches.has(mat))batches.set(mat,{p:[],n:[],u:[],c:[],index:[]});
    const b=batches.get(mat),offset=b.p.length/3;
    pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.scale.set(w,h,d);pose.updateMatrix();matrix.getNormalMatrix(mtx);
    paint.set(color).multiplyScalar(power);
    const a=geo.attributes;
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(mtx);b.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,i).applyMatrix3(matrix).normalize();b.n.push(v.x,v.y,v.z);
      b.c.push(paint.r,paint.g,paint.b);b.u.push(a.uv.getX(i),a.uv.getY(i))
    }
    if(geo.index){for(let j=0;j<geo.index.count;j++)b.index.push(offset+geo.index.array[j])}
    else for(let j=0;j<a.position.count;j++)b.index.push(offset+j)
  }
  function batch(){
    batches.forEach((b,m)=>{
      const geo=new T.BufferGeometry();
      for(const [key,attr,size] of [['p','position',3],['n','normal',3],['u','uv',2],['c','color',3]])geo.setAttribute(attr,new T.Float32BufferAttribute(b[key],size));
      geo.setIndex(b.index);scene.add(new T.Mesh(geo,m))
    });
    batches.clear()
  }
  const box=(x,y,z,w,h,d,...args)=>part(unit,x,y,z,w,h,d,...args);
  const plane=(x,y,z,w,h,...args)=>part(quad,x,y,z,w,h,1,...args);
  const cyl=(x,y,z,r,h,...args)=>part(r<.104?thin:round,x,y,z,r,h,r,...args);
  const led=(x,y,z,w,h,d,color,power)=>part(unit,x,y,z,w,h,d,color,null,'lit',0,0,0,power);
  const white=0xffffff,iron=0x25201e,gun=0x555653,gold=0xd39e53,lacquer=0x9c7050,red=0x812f1c;
  const halo=draw(128,128,g=>{
    const c=g.createRadialGradient(64,64,0,64,64,64);
    c.addColorStop(0,'#ffffff');c.addColorStop(.16,'#ffffff99');c.addColorStop(.5,'#ffffff21');c.addColorStop(1,'#ffffff00');
    g.fillStyle=c; g.fillRect(0,0,128,128)
  });
  function glow(x,y,z,diam,color,intensity=.22){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,opacity:intensity,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    sprite.scale.set(diam,diam,1);sprite.position.set(x,y,z);scene.add(sprite)
  }
  const contact=draw(128,128,g=>{
    const v=g.createRadialGradient(64,64,0,64,64,64);
    v.addColorStop(0,'#000e');v.addColorStop(.38,'#000c');v.addColorStop(.7,'#0005');v.addColorStop(1,'#0000');
    g.fillStyle=v;g.fillRect(0,0,128,128)
  });
  const contactMat=material(contact,'shade');contactMat.transparent=true;contactMat.depthWrite=false;
  function shadow(x,z,w,d,y=.004){plane(x,y,z,w,d,white,contact,'shade',-PI/2)}
  yield;
  if(!interior){
    // Timber slabs and structural mullions.
    box(-1.98,1.83,-3.46,5.44,3.66,.16,0xa78365,shell);
    box(-4.75,1.83,.22,.15,3.66,7.42,0x805d45,wood);
    if(externalGait){
      // The lounge in Elsewhere opens onto the landing. The standalone
      // listening room still has a full wall here.
      box(-4.679,1.83,3.86,.142,3.66,.14,0xbb8765,shell);
      box(-4.014,3.04,3.86,1.188,1.24,.14,0xbb8765,shell);
      box(.665,1.83,3.86,8.17,3.66,.14,0xbb8765,shell)
    }else box(0,1.83,3.86,9.5,3.66,.14,0xbb8765,shell);
    box(4.09,1.83,2.24,.18,3.66,3.2,0x9f614e,wood);
    box(0,-.077,.17,9.6,.1,7.3,iron);
    repeat(42,i=>box(-.35,-.051,-3.35+i*.174,8.78,.1,.17,pick([0x936542,0xa57855,0xbe8a59,0x83634c]),wood,'polish'));
    box(-.35,3.76,0,8.8,.2,8,0x41271d,wood);
    repeat(18,i=>box(-.35,3.57,-3.34+i*.427,8.8,.15,.11,0x664231,wood));
    function windowWall(side){
      const len=side?4.12:3.36,a0=side?-3.4:.68;
      const frame=(a,y,w,h,d,col=iron)=>side?box(4,y,a,d,h,w,col,wood):box(a,y,-3.4,w,h,d,col,wood);
      frame(a0+len/2,.35,len,.7,.21,0x714c35);frame(a0+len/2,.74,len,.10,.41,0x955b35);
      frame(a0+len/2,3.42,len,.48,.25,0x594031);
      repeat(4,i=>frame(a0+len*i/3,1.96,i%3===0?.13:.047,2.56,.118));
      frame(a0+len/2,2.76,len,.047,.078);
      repeat(5,i=>frame(a0+len/2,3.16-i*.048,len,.023,.21,0x68432e))
    }
    windowWall(false);windowWall(true);
  }
  // The city is built in three layers so walking past the glass changes the view.
  scene.background=new T.Color(0x263959);
  yield;
  const cityMaps=Array.from({length:3},(_,v)=>draw(interior?192:384,interior?384:768,(g,w,h)=>{
    if(interior)g.scale(.5,.5);
    g.fillStyle=['#1c293e','#16273a','#202a40'][v];g.fillRect(0,0,384,768);
    repeat(19,j=>repeat(8,i=>{
      const x=3+i*48,y=7+j*40;
      g.fillStyle='#0e1a2b';g.fillRect(x-2,y-2,45,31);
      g.fillStyle=rand()<.31?pick(['#6f9eb4','#c3885e','#527a96','#a5ccd2','#f0b479']):pick(['#101627','#22324c','#192135']);
      g.fillRect(x,y,40,24);g.fillStyle='#14213688'; g.fillRect(x+19,y,2,24);
      if(rand()<.45)g.fillRect(x,y,40,rand()*19)
    }));grain(g,w,h,12)
  }));
  yield;
  repeat(22,i=>{
    const x=(i-11)*2.55,z=-22-rand()*8,h=8+rand()*10;
    box(x,-7+h/2,z,2.35,h,4,0x95acc7,pick(cityMaps),'lit')
  });
  repeat(14,i=>{
    const z=-20+i*2.52,h=6+9*rand();
    box(14+rand()*8,-7+h/2,z,4,h,2.48,0x99b0c7,pick(cityMaps),'lit')
  });
  if(!interior)repeat(13,i=>{
    let x=-14+i*3.1,h=(x>1&&x<6)?7+2*rand():11+4*rand();
    box(x,-7+h/2,-11-rand()*3,3,h,2.8,0xc5dff1,pick(cityMaps),'lit')
  });
  if(!interior)for(let i=0;i<6;i++)box(9,-.75,-10+i*3.25,3,8+rand()*3,2.8,white,pick(cityMaps),'lit');
  const towerX=4.76,towerZ=interior?-20.6:-23;
  function beam(a,b,r,col,p=1){
    const mid=a.clone().add(b).multiplyScalar(.5),axis=b.clone().sub(a);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.clone().normalize()));
    part(unit,mid.x,mid.y,mid.z,r,axis.length(),r,col,null,'lit',rot.x,rot.y,rot.z,p)
  }
  function towerPoint(i,j){
    const width=.032+Math.pow(1-i/20,2.6)*1.2;
    return V(towerX+(j%2?-1:1)*width, -.25+i*.344,towerZ+(j>1?-1:1)*width)
  }
  repeat(20,i=>{
    for(let j=0;j<4;j++){
      const col=i>14&&i%3===1?0xffeadb:0xff5220;
      beam(towerPoint(i,j),towerPoint(i+1,j),.036,col,3);
      beam(towerPoint(i,j),towerPoint(i+1,j^1),.015,0xff852b,1.5)
    }
  });
  for(const [i,w] of [[10,.95],[16,.43]]){
    const y=towerPoint(i,0).y;
    led(towerX,y,towerZ,w,.17,w,0xff721f,2);led(towerX,y+.05,towerZ,w+.01,.023,w+.01,0xffe4af,4)
  }
  glow(towerX,3,towerZ,4,0xff6433,.36);
  const signs=[['珈琲', '#ff4c38'],['楽園','#f5955c'],['酒店','#67c7ed']].map(([text,color])=>draw(156,420,(g,w,h)=>{
    g.fillStyle='#1f1427';g.fillRect(0,0,w,h);g.shadowBlur=18;g.shadowColor=color;g.strokeStyle=color;g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);
    g.font='bold 114px sans-serif';g.fillStyle=color;g.textAlign='center';
    for(let i=0;i<text.length;i++)g.fillText(text[i],w/2,165+i*145)
  }));
  if(!interior)box(4.92,1.22,-6.98,1.55,6.85,1.31,0x8b9dbb,cityMaps[0],'lit');
  for(const y of [1.66,2.89])box(4.05,y,-6.32,.66,.034,.07,0x172226,null,'lit');
  for(let k=0;k<2;k++){
    const at=i=>V(-3+10*i/8,3.16+k*.087-.52*Math.sin(i*PI/8),-5.1+i*.16);
    repeat(8,i=>beam(at(i),at(i+1),.009,0x1a1716))
  }
  plane(3.7,2.39,-6.3,.63,1.82,white,signs[0],'lit',0,-.25,0,3);
  plane(6.7,1.62,-2.8,.68,1.96,white,signs[2],'lit',0,-PI/2,0,3);
  plane(6.2,2.21,.35,.56,1.51,white,signs[1],'lit',0,-PI/2,0,3);
  glow(3.7,2.4,-6.17,2.3,0xf52514,.33);
  // Droplets static on the panes, streaks moving outside.
  if(!interior){
    const wet=draw(768,768,(g,w,h)=>{
      g.fillStyle='#17294266';g.fillRect(0,0,w,h);
      const haze=g.createLinearGradient(0,0,0,h);
      haze.addColorStop(0,'#02091bbb');haze.addColorStop(.47,'#15294700');haze.addColorStop(1,'#34333bc6');
      g.fillStyle=haze;g.fillRect(0,0,w,h);
      for(const [x,y,c] of [[143,282,'#e2882066'],[31,370,'#ff8c3044'],[513,296,'#bc365766']]){
        let v=g.createRadialGradient(x,y,0,x,y,177);
        v.addColorStop(0,c);v.addColorStop(1,'#c4930f00');g.fillStyle=v;g.fillRect(0,0,w,h)
      }
      repeat(9200,()=>{
        const x=rand()*w,y=rand()*h,r=.26+rand()**6*2.8;
        g.fillStyle='#02070d99';g.beginPath();g.ellipse(x,y,r,r*1.6,0,0,tau);g.fill();
        g.fillStyle='#b4ebffbb';g.fillRect(x-r*.65,y+r*.25,r*.84,.8*r);
        if(rand()<.037){g.fillStyle='#c6e3ec33';g.fillRect(x,y-r*18,.75,r*18)}
      });
    });
    const glass=material(wet,'glass');glass.transparent=true;glass.depthWrite=false;glass.opacity=.75;
    plane(2.34,1.98,-3.42,3.35,2.48,white,wet,'glass');
    plane(4.04,1.98,-1.33,4.2,2.48,white,wet,'glass',0,-PI/2);
  }
  const streaks=[];
  repeat(430,()=>{
    const front=rand()<.5,x=front?rand()*6:4.2+rand()*2,z=front?-3.52-rand()*2:rand()*6-5,y=rand()*5;
    streaks.push(x,y,z,x-.018,y+.14,z)
  });
  const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',new T.Float32BufferAttribute(streaks,3));
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xb0deef,transparent:true,opacity:.13,depthWrite:false}));
  scene.add(rain);


  yield;
  const arm=new T.Group();arm.position.set(-.869,1.365,-.99);scene.add(arm);
  let shower;
  if(interior){
    shower=yield* interior(T,scene,vinyls,arm,glow);
    repeat(5,i=>plane(-2.81+i*1.19,2.085,3.685,.94,.94,white,covers[(i+2)%5],'surface',0,PI));
    repeat(3,i=>plane(3.889,2.085,1.22+i*.99,.8,.8,white,covers[2+i],'surface',0,-PI/2));
  }else{
    // A pair of veneered, horn-loaded monitors and an amplifier with warm VU lamps.
    const trim=0xa27449;
    function speaker(x,z){
      shadow(x,z,1.8,1.25);
      box(x,.23,z,1.01,.45,.7,iron,wood);
      box(x,1.38,z,1.02,1.89,.65,0x9b6d41,wood);
      box(x,1.38,z+.334,.94,1.79,.032,0x302a22);
      for(const [y,r] of [[1.01,.39],[1.66,.21]]){
        for(const [size,depth,c,mat] of [[1,.39,gun,'polish'],[.939,.407,iron,'surface'],[.84,.412,0x635547,'surface'],[.78,.422,0x312c26,'surface'],[.4,.432,0x151111,'polish']]){
          cyl(x,y,z+depth,r*size,.047,c,null,mat,PI/2)
        }
        part(ball,x,y,z+.445,r*.35,r*.35,r*.21,iron,null,'polish');
        repeat(8,k=>cyl(x+Math.sin(tau*k/8)*r*.968,y+Math.cos(tau*k/8)*r*.968,z+.418,.01,.02,0xb8ab94,null,'polish',PI/2))
      }
      box(x,2.06,z+.4,.74,.252,.067,0x96734c,null,'polish');
      box(x,2.06,z+.438,.69,.195,.03,0x151111);
      repeat(9,i=> box(x-.288+i*.072,2.06,z+.468,.009,.20,.052,0x8c6c49));
      box(x+.351,.588,z+.359,.137,.046,.033,gold,null,'polish')
    }
    speaker(-3.99,-2.98);speaker(-.025,-2.98);
    function rack(x,z,w,rows,start){
      box(x,start+.235*rows,z-.12,w,.47*rows,.27,lacquer,wood);
      repeat(rows,j=>{
        const y=start+j*.47;
        box(x,y,z+.07,w,.048,.52,trim,wood);
        plane(x,y+.231,z+.235,w-.055,.41,white,vinyls);
        repeat(5,i=>box(x-w/2+i*w/4,y+.23,z+.26,.041,.46,.18,trim,wood));
        repeat(8,i=>{
          const u=x+rand()*(w-.15)-.5*w;
          box(u,y+.213,z+.248,.014+rand()*.016,.378,.064,pick([iron,gold,red,0xddd5b2]),null,'surface',0,0,.08)
        })
      });
      box(x,start+.47*rows,z+.04,w+.04,.068,.62,trim,wood)
    }
    rack(-2.03,-3,2.88,1,.054);
    function amp(x,y,z){
      box(x,y,z,1.04,.29,.46,iron);
      box(x,y,z+.235,1.01,.273,.023,0x9d9280,null,'polish');
      for(let i=0;i<2;i++){
        const X=x-.346+i*.28;
        box(X,y+.053,z+.26,.246,.101,.021,iron);
        led(X,y+.053,z+.274,.22,.076,.011,0xffa44a,1.73);
        box(X-.017,y+.048,z+.282,.005,.064,.006,iron,null,'surface',0,0,.58)
      }
      for(let i=0;i<7;i++)cyl(x-.408+.092*i,y-.068,z+.27,.023,.068,gun,null,'polish',PI/2);
      for(let i=0;i<2;i++)cyl(x+.2+.178*i,y,z+.282,.066,.086,gun,null,'polish',PI/2);
      led(x+.075,y-.07,z+.28,.014,.014,.02,0xff2d0a,4)
    }
    amp(-2.03,.701,-3.02);
    for(const x of [-2.94,-1.11]){
      box(x,.692,-2.97,.72,.255,.52,0x514534,wood);
      for(let j=0;j<5;j++){
        box(x,.584+j*.052,-2.703,.692,.036,.018,iron);led(x+.285,.584+j*.052,-2.69,.026,.014,.011,0xe55d16,.87)
      }
    }
    function sleeve(x,y,z,size,id,ry=0){
      box(x,y,z,size+.062,size+.062,.04,iron,wood,'surface',0,ry);
      plane(x+Math.sin(ry)*.023,y,z+Math.cos(ry)*.023,size,size,white,covers[id],'surface',0,ry)
    }
    // The record cabinet doubles as a low riser. Its front stops at the aisle.
    box(-2.03,.897,-2.853,2.9,.097,1.068,trim,wood);
    box(-2.03,.89,-2.31,2.86,.014,.01,gold,null,'polish');
    shadow(-2.16,-2.746,1.39,.65,.947);
    box(-2.03,3.258,-3.14,2.91,.294,.228,trim,wood);
    repeat(2,i=>box(-3.403+i*2.743,2.065,-3.158,.115,2.21,.187,trim,wood));
    // Back wall and a listening bench behind the photographer.
    rack(-.41,3.18,5.94,2,.05);
    repeat(5,i=>sleeve(-2.81+i*1.19,2.085,3.73,.94,(i+2)%5,PI));
    repeat(3,i=>sleeve(3.935,2.15,1.22+i*.99,.8,2+i,-PI/2));
    // Rear vinyl rack faces into the room.
    for(let row=0;row<2;row++){
      plane(-.41,.283+.47*row,2.911,5.91,.43,white,vinyls,'surface',0,PI);
      repeat(7,i=>box(-3.38+i*.994,.283+.47*row,2.89,.07,.477,.07,lacquer,wood));
      box(-.41,.05+.47*row,2.876,6,.049,.1,lacquer,wood)
    }
    box(-.41,1.003,2.88,6,.07,.13,lacquer,wood);
    for(let i=0;i<3;i++){
      const x=-2.77+i*2.36;
      cyl(x,3.226,3.335,.068,.28,iron);led(x,3.08,3.335,.12,.018,.11,0xffc877,2.15)
    }
    // The bar, stools, a sliver of brass, and a wall of bottles on the west side.
    box(-2.62,.49,-.89,4.11,.974,.83,0x49301c,wood);
    repeat(43,i=>box(-4.57+i*.092,.49,-.446,.069,.95,.081,0x895d3c,wood));
    box(-2.56,1.023,-.814,4.211,.104,1.096,0xc59a76,wood,'polish');
    box(-2.561,.971,-.262,4.21,.016,.01,gold,null,'polish');
    cyl(-2.56,.213,-.209,.021,3.93,gold,null,'polish',0,0,PI/2);
    for(let j=0;j<4;j++){
      let y=.74+j*.575;
      box(-4.34,y,.151,.527,.063,6.05,lacquer,wood);
      led(-4.36,y+.05,.151,.21,.019,6.05,0xf78d36,2);
      repeat(25,i=>{
        let z=-2.36+i*.213+rand()*.045, h=.15+rand()*.128, r=.062+rand()*.033;
        const glass=pick([0x884913,0x4f5934,0x371611,0x61412f,0x0f3523]);
        cyl(-4.265,y+.03+h*.5,z,r,h,glass,null,'polish');
        cyl(-4.265,y+h+.077,z,r*.38,.137,glass,null,'polish');
        cyl(-4.265,y+h+.148,z,r*.4,.038,pick([gold,white,iron,red]));
        cyl(-4.265,y+.036+h*.5,z,r*1.015,h*.55,pick([0xdaa656,0xcac0a1,0x8a3327,0x1a1716]))
      })
    }
    function stool(x,z){
      shadow(x,z,1.1,.91);
      cyl(x,.041,z,.26,.078,iron,null,'polish');
      cyl(x,.366,z,.056,.651,gun,null,'polish');
      cyl(x,.63,z,.16,.045,gold,null,'polish');
      cyl(x,.679,z,.244,.051,iron);
      cyl(x,.74,z,.243,.093,red,shell,'polish');
      cyl(x,.771,z,.239,.013,0xcb7850);
      part(ball,x,.788,z,.235,.039,.235,red,shell,'polish')
    }
    for(const x of [-3.72,-2.65,-1.49])stool(x,.21);
    repeat(4,k=>{
      const x=-4.437+k*1.21;
      cyl(x,.213,-.326,.019,.25,gold,null,'polish',PI/2);
      cyl(x,.213,-.398,.05,.02,gold,null,'polish',PI/2)
    });
    const smallGlass=(x,z)=>{
      shadow(x,z,.28,.22,1.077);
      cyl(x,1.082,z,.071,.012,0x926b41);
      cyl(x,1.131,z,.047,.091,0x182421,null,'polish');
      cyl(x,1.169,z,.0479,.004,0xc39254,null,'polish');
      cyl(x,1.177,z,.048,.003,0xe5d5a3);
      cyl(x,1.179,z,.044,.003,0x35150b,null,'polish')
    }
    smallGlass(-3.51,-.561);smallGlass(-.585,-.506);
  }
  // The arm clears the grooves before swinging over the rest.
  const deckX=-1.423,deckZ=-.76;
  if(!interior){
    shadow(-1.262,deckZ,1.81,1.08,1.078);
    box(-1.298,1.142,deckZ,1.217,.119,.818,0xa47048,wood);
    box(-1.298,1.209,deckZ,1.16,.036,.796,0x7c7b74,null,'polish');
    cyl(deckX,1.249,deckZ,.36,.062,0xc7c3a2,null,'polish');
    for(let i=0;i<4;i++)cyl(deckX,1.229+i*.015,deckZ,.362,.006,iron);
    cyl(deckX,1.285,deckZ,.346,.022,0x111216,null,'polish');
    for(let i=0;i<13;i++)cyl(deckX,1.297+i*.00016,deckZ,.333-i*.014,.0002,i%2?0x1f2020:0x0b0d10,null,'polish');
    cyl(deckX,1.312,deckZ,.008,.04,0xc7bb9a,null,'polish');
  }
  const spinning=new T.Mesh(new T.CircleGeometry(.119,56),new T.MeshBasicMaterial({map:label}));
  spinning.position.set(deckX,1.303,deckZ);spinning.rotation.x=-PI/2;scene.add(spinning);
  const silver=0xd2cfbd;
  if(!interior){
    cyl(-.869,1.28,-.990,.097,.123,iron,null,'polish');
    cyl(-.869,1.35,-.99,.068,.031,silver,null,'polish');
    function fitting(x,y,z,w,h,d,color){
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshPhongMaterial({color,shininess:56,specular:0x6a5f4b}));
      mesh.position.set(x,y,z);arm.add(mesh)
    }
    fitting(0,0,.238,.024,.024,.662,silver);
    fitting(0,0,-.083,.078,.067,.089,iron);
    fitting(0,-.018,.541,.059,.054,.099,iron);
    fitting(0,-.055,.546,.009,.021,.012,0xd78343);
  }
  let cue=externalGait?0:1,spin=cue,playing=!externalGait;
  arm.rotation.y=playing?-.641:-.029;
  if(!interior){
    cyl(-.855,1.247,-.544,.042,.05,iron);
    cyl(-1.791,1.249,-.473,.05,.043,silver,null,'polish');
    led(-1.819,1.276,-.551,.012,.005,.015,0xff1005,4);
    // Six sleeved LPs beside the turntable, clear of Ren’s serving hand.
    for(let i=0;i<6;i++)box(-2.367,1.081+i*.012,-.733,.329,.011,.329,pick([iron,0xc0956c,0x84461f]),null,'surface',0,.18*rand()-.09);
  }
  plane(-2.367,1.148,-.733,.325,.325,white,covers[1],'surface',-PI/2);
  yield;
  if(!interior){
    // Green leather along the east window, two tables for the last customers.
    box(3.576,.237,.17,.781,.46,6.72,0x352520,wood);
    box(3.86,.897,.17,.175,.957,6.72,0x19312b);
    repeat(17,i=>part(ball,3.757,.9,-3+i*.393,.156,.448,.265,0x35483c,null,'polish'));
    repeat(8,i=>box(3.54,.478,-2.777+i*.83,.808,.142,.807,0x3b4437,null,'polish'));
    function lamp(x,y,z){
      shadow(x,z,.44,.41,y+.004);
      cyl(x,y+.018,z,.105,.036,0x805434,null,'polish');
      cyl(x,y+.205,z,.014,.403,gold,null,'polish');
      part(ball,x,y+.369,z,.186,.138,.186,0xffbf6e,null,'lit',0,0,0,2.59);
      cyl(x,y+.354,z,.191,.057,0xf1b15a,null,'lit',0,0,0,1.86);
      cyl(x,y+.507,z,.028,.017,gold,null,'polish');
      glow(x,y+.39,z+.056,1.308,0xff852d,.37)
    }
    for(const z of [-.79,1.90]){
      shadow(2.506,z,1.55,1.52);
      cyl(2.506,.037,z,.375,.077,iron,null,'polish');
      cyl(2.506,.381,z,.084,.691,gun,null,'polish');
      cyl(2.506,.697,z,.695,.081,0xa3734e,wood,'polish');
      cyl(2.506,.685,z,.698,.009,gold,null,'polish');
      lamp(2.793,.739,z-.273);
      shadow(2.292,z-.19,.334,.342,.741);
      cyl(2.292,.754,z-.19,.127,.025,0xdcc39c,null,'polish');
      cyl(2.292,.815,z-.19,.083,.119,0xe6d8be,null,'polish');
      cyl(2.292,.877,z-.19,.072,.005,0x3d2016,null,'polish');
      part(new T.TorusGeometry(.047,.009,7,17),2.369,.817,z-.19,1,1,1,0xe6d8be)
    }
    shadow(2.426,-.555,.79,.53,.739);
    box(2.432,.749,-.548,.469,.012,.351,0xf6d6b4,null,'surface',0,-.27);
    plane(2.432,.757,-.548,.469,.351,white,stationery,'surface',-PI/2,0,-.27);
    const lantern=draw(360,300,(g,w,h)=>{
      let v=g.createLinearGradient(0,0,0,h);
      v.addColorStop(0,'#ac6323');v.addColorStop(.31,'#ffdb9a');v.addColorStop(.62,'#fff2de');v.addColorStop(1,'#bd702f');
      g.fillStyle=v;g.fillRect(0,0,w,h);
      repeat(27,i=>{g.fillStyle=i%9?'#45230b45':'#45230bb0';g.fillRect(0,i*h/26,w,1.8)});
      repeat(9,i=>{g.fillStyle='#45230b50';g.fillRect(i*w/9,0,1.85,h)});
      grain(g,w,h,31)
    });
    for(const [x,z,hue] of [[-3.48,-.74,0xffb249],[-2.33,-.74,0xffd594],[-3.17,1.68,0xf68332]]){
      const drop=x===-2.33?-.219:0;
      cyl(x,3.14-drop/2,z,.009,.838+drop,iron);cyl(x,2.79-drop,z,.048,.193,iron);
      part(ball,x,2.642-drop,z,.251,.264,.251,hue,lantern,'lit',0,0,0,2.36);
      cyl(x,2.372-drop,z,.049,.019,iron);
      glow(x+.073,2.59-drop,z+.323,1.91,0xff962f,.35)
    }
    lamp(-3.922,1.079,-.92);
  }
  yield;
  // Trailing leaves and their stems grow towards the street light.
  const vine=V(3.51,3.13,-3.05);
  cyl(vine.x,3.32,vine.z,.007,.48,iron);
  cyl(vine.x,3.02,vine.z,.137,.25,0x754129,wood);
  cyl(vine.x,3.095,vine.z,.153,.052,0xa96637,wood);
  for(let i=0;i<6;i++){
    const a=1.23*i+.13,r=.15+.16*rand();
    let last=vine;
    repeat(5+Math.floor(rand()*8),j=>{
      const angle=a+j*.035,dx=Math.sin(angle),dz=Math.cos(angle);
      const joint=V(vine.x+dx*r*(1-Math.exp(-j)),3.1+.12*Math.sin(Math.min(4,j))-.068*j,vine.z+.11+dz*r);
      beam(last,joint,.008,0x364526);
      const spin=j%2?-.74:.59;
      part(leaf,joint.x+Math.sin(spin)*.052,joint.y-.024,joint.z,.039,.083,.007,pick([0x5a7836,0x52612d,0x7d9545,0x324422]),null,'polish',.45,angle*.48,spin);
      last=joint
    })
  }
  // A narrow Persian runner leads from the shelves to the window.
  const runner=draw(280,840,(g,w,h)=>{
    g.fillStyle='#5c1710';g.fillRect(0,0,w,h);
    for(let i=0;i<6;i++){g.strokeStyle=['#261414','#dd9f68','#463531'][i%3];g.lineWidth=[4,1,6][i%3];g.strokeRect(i*4,i*4,w-i*8,h-i*8)}
    for(let i=0;i<3;i++){
      g.save();g.translate(140,140+280*i);
      for(let j=0;j<6;j++){
        g.save();g.rotate(PI/4);
        const s=152-j*26;
        g.fillStyle=['#2b302d','#a45737','#bd9466','#232322','#65381f','#dec28d'][j];
        g.fillRect(-s/2,-s/2,s,s);g.restore()
      }
      for(let j=0;j<12;j++){
        g.rotate(PI/6);g.fillStyle='#812b18';g.fillRect(-3,26,6,34);
        g.fillStyle='#c19057';g.fillRect(-5,71,10,10)
      }
      g.restore()
    }
    grain(g,w,h,74)
  });
  plane(.82,.003,-.062,1.34,4.05,0xaa9979,runner,'surface',-PI/2);
  batch();
  const targets=[
    {kind:'writing',name:'The turntable',pos:V(deckX,1.302,deckZ),radius:3.18},
    {kind:'gallery',name:'The rain window',pos:V(1.62,2.04,-3.34),radius:3.32},
    {kind:'letters',name:'The letter',pos:V(2.432,.78,-.548),radius:2.76}
  ];
  const home=V(.42,1.61,2.62),player=home.clone();
  const bearing=camera.aspect<.85?.42:.048;
  let yaw=bearing,pitch=-.07,pace=0,cycle=0;
  const colliders=[[-4.6,-.24,-1.56,-.048],[-4.6,.7,-3.54,-2.31],[-3.67,2.88,2.67,4]];
  if(interior)colliders.push([-3.546,-2.916,-.12,.213]);
  const circles=[[-3.72,.21,.469],[-2.65,.21,.469],[-1.49,.21,.469],[2.506,-.79,.889],[2.506,1.9,.889]];
  function reset(){player.copy(home);yaw=bearing;pitch=-.07;cycle=pace=0}
  function move(dx,dz){
    const x=player.x+dx,z=player.z+dz;
    const aisle=externalGait&&x< -3.67;
    if(x<(aisle&&z>.71?-4.045:-3.825)||x>2.965||z< -2.975||z>(aisle?2.733:3.46))return;
    if(colliders.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d))return;
    if(circles.some(([a,b,r])=>(a-x)**2+(b-z)**2<=r*r))return;
    player.set(x,home.y,z)
  }
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function update(dt,t,input){
    const speed=input.aim?.00142:.0032;
    yaw-=input.lookX*speed;pitch=T.MathUtils.clamp(pitch-input.lookY*speed,-1.365,1.16);
    const stride=dt*(input.boost?2.55:1.63)*(input.aim?.54:1)/Math.max(1,Math.hypot(input.x,input.z));
    const x=player.x,z=player.z;
    move((input.x*Math.cos(yaw)-input.z*Math.sin(yaw))*stride,0);
    move(0,(-input.x*Math.sin(yaw)-input.z*Math.cos(yaw))*stride);
    const walk=Math.hypot(x-player.x,z-player.z);
    cycle+=walk*5.58;
    pace+=((walk>0&&!input.aim&&!still&&!externalGait?1:0)-pace)*(1-Math.exp(-dt*12));
    camera.position.copy(player);camera.position.y+=Math.sin(cycle)*pace*.014;
    camera.rotation.set(pitch,yaw,.0019*pace*Math.cos(cycle*.5),'YXZ');
    if(!interior){
      cue=still?Number(playing):T.MathUtils.clamp(cue+(playing?1:-1)*dt*1.78,0,1);
      arm.rotation.x=-.085*Math.sin(cue*PI);
      arm.rotation.y=-.029-.612*T.MathUtils.smoothstep(cue,.14,.85);
      if(!still){
        spin+=((playing?1:0)-spin)*(1-Math.exp(-dt*(playing?9:3.3)));
        spinning.rotation.z-=dt*spin*3.49
      }
    }
    if(!still){
      const pos=rainGeo.getAttribute('position');
      for(let i=0;i<pos.count;i+=2){
        let y=pos.getY(i)-dt*4.5;if(y<0)y+=5;
        pos.setY(i,y);pos.setY(i+1,y+.14)
      }
      pos.needsUpdate=true;
      return shower?.(t,dt)
    }
  }
  function focus(pos){
    pace=0;
    const d=pos.clone().sub(player);
    yaw=Math.atan2(-d.x,-d.z);
    pitch=T.MathUtils.clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-1.365,1.16)
  }
  return {update,targets,home,reset,focus,arm,spinning,setRecord(on){playing=on},get player(){return player}}
}


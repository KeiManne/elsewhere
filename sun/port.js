import {mirrorFrame} from '../roam/reflectPlane.js';
import {waterfront} from '../roam/portArchitecture.js';
// Nami. The ferry always runs, even after the last train.
export function create(T,scene,camera,{promenade=false,coast=null,foley}={}){
  const {sin,cos,PI,abs}=Math, V=(...args)=>new T.Vector3(...args);
  let seed=97131;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(rand()*list.length)];
  const home=[0,12],focus=[4.6,0];
  const route=[[0,-14],[0,-59],[30,-60],[30,-20],[60,-20],[60,59],[1,60],[0,28]];
  const sites=[
    {kind:'jack',x:4.6,z:0,name:'Sunjack'},
    {kind:'race',x:0,z:-14,name:'Harbour run'},
    {kind:'relay',x:7,z:-70,name:'Radio Nami'},
    {kind:'orbit',x:34,z:-30,name:'Low Orbit'},
    {kind:'stash',x:-28,z:19,name:'Pier 8'},
    {kind:'stash',x:48,z:24,name:'Lantern Alley'}
  ]
  scene.background=new T.Color(0x443560);
  scene.fog=new T.FogExp2(0x664d80,.0062);
  const key=new T.DirectionalLight(0xffaa71,3.8);
  key.position.set(-12,18,-42);
  const neon=new T.DirectionalLight(0x69baff,2.1);
  neon.position.set(26,9,14);
  if(coast){
    scene.background.setHex(0xe4b699);scene.fog=new T.FogExp2(0xd6a98d,.0093);
    key.position.set(-16,13,-42);key.color.setHex(0xffc183);key.intensity=4.25;
    neon.color.setHex(0xffe1c1);neon.intensity=1.85;
    scene.add(key,neon,new T.HemisphereLight(0xe8edff,0xcb9686,1.74));
  }else scene.add(key,neon,new T.HemisphereLight(0xbca5ec,0x8b6484,1.23));

  const time={value:0},visitor={value:new T.Vector2()};
  const mesh=(g,m,parent=scene)=>{const o=new T.Mesh(g,m);parent.add(o);return o}
  const common=`
  uniform float time;
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float n(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),u.x),u.y);
  }
  float strata(vec2 p){return .54*n(p)+.28*n(p*2.13)+.13*n(p*5.5)+.05*n(p*14.3);}
  `;
  const sky=mesh(new T.SphereGeometry(1,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:coast?{time,clouds:{value:coast.clouds},...coast.mood}:{time},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;
      }`,
    fragmentShader:coast?common+coast.sky:common+`
    varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float h=max(0.,d.y);
      vec3 s=normalize(vec3(-.19,.184,-1.));
      vec3 c=mix(vec3(.085,.065,.2),vec3(.47,.323,.61),exp(-h*5.6));
      c+=vec3(.59,.202,.062)*exp(-h*13.);
      vec2 p=d.xz/max(.06,d.y)*vec2(.44,1.47)+vec2(time*.007,0.);
      float vapor=strata(p);
      c+=vec3(.42,.093,.17)*smoothstep(.45,.82,vapor)*exp(-h*3.);
      vec2 stars=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)))*252.;
      c+=step(.988,hash(floor(stars)))*(1.-smoothstep(0.,.39,length(fract(stars)-.5)))*smoothstep(.035,.24,h)*.96;
      vec3 right=normalize(cross(s,vec3(0.,1.,0.))),up=cross(right,s);
      vec2 q=vec2(dot(right,d),dot(up,d))/.16;
      float r=length(q);
      if(dot(d,s)>.48){
        float a=sqrt(max(.0,1.-r*r));
        vec2 uv=vec2(atan(q.x,a),asin(clamp(q.y,-1.,1.)));
        vec2 band=uv*vec2(4.1,4.2);
        float crater=strata(band+.68*strata(band*1.6))+.21*strata(band*8.)-.54;
        vec3 pearl=mix(vec3(1.,.44,.216),vec3(1.,.99,.757),smoothstep(-.85,1.1,q.y-.17*q.x));
        pearl+=crater*vec3(.32,.49,.63)+.04*(n(uv*99.)-.5);
        c+=vec3(.55,.2,.055)*exp(-2.7*abs(r-1.));
        c=mix(c,pearl,1.-smoothstep(.994,1.,r));
        float sat=length(q-vec2(-.85,.40));
        c=mix(c,vec3(.23,.10,.219)+vec3(.9,.55,.3)*exp(-abs(sat-.14)*131.),1.-smoothstep(.138,.143,sat));
      }
      vec2 cloudUV=vec2(atan(d.x,d.z)*5.3+time*.011,h*61.);
      c=mix(c,vec3(.79,.349,.46),smoothstep(.68,.92,strata(cloudUV))*(1.-smoothstep(.02,.37,h))*.62);
      c+=.034*(hash(gl_FragCoord.xy)-.5);
      gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-10;
  // One virtual camera beneath the wharf reflects both the pavement and the sea.
  const mirror=new T.WebGLRenderTarget(456,260,{depthBuffer:true});
  const eye=new T.PerspectiveCamera(),flip=new T.Matrix4().makeScale(1,-1,1);
  eye.matrixAutoUpdate=false;
  const invert=V(-1,1,1);
  const ground=mesh(new T.PlaneGeometry(580,580),new T.ShaderMaterial({
    uniforms:{time,visitor,reflections:{value:mirror.texture},shade:{value:coast?.shade},...(coast?coast.mood:{})},
    vertexShader:`
      varying vec3 wp;varying vec4 clip;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        clip=projectionMatrix*viewMatrix*vec4(wp,1.);
        gl_Position=clip;
      }`,
    fragmentShader:coast?common+coast.asphalt:common+`
    varying vec3 wp;varying vec4 clip;uniform sampler2D reflections;uniform vec2 visitor;
    float stripe(float v,float w){return 1.-smoothstep(w,w+max(.014,fwidth(v)),abs(v));}
    void main(){
      vec2 p=wp.xz,uv=clip.xy/clip.w*.5+.5;
      uv.x=1.-uv.x;
      vec3 v=normalize(cameraPosition-wp);
      float d=distance(cameraPosition,wp);
      float gr=hash(gl_FragCoord.xy);
      float pool=strata(p*vec2(.47,.8));
      bool pier=(abs(p.y-19.)<5.||abs(p.y+59.)<5.)&&p.x>-33.;
      bool land=(p.x>-8.5||pier)&&p.x<71.&&p.y<71.&&p.y> -81.;
      vec2 slice=abs(mod(p+vec2(15.,0.),vec2(30.,40.))-vec2(15.,20.));
      float curb=min(slice.x,slice.y);
      float lines=stripe(curb-4.45,.041);
      float dashes=stripe(curb,.085)*step(.4,fract((p.x+p.y)/5.7));
      vec2 smear=vec2(n(p*vec2(3.2,13.)+time*.32),n(p*vec2(1.7,9.)-time*.38))-.5;
      vec2 offset=land?(vec2(n(p*4.),n(p*14.))-.5)*vec2(.015,.087)*(.4+pool):smear*vec2(.045,.23);
      float gloss=land?.23+.55*smoothstep(.29,.73,pool):.46;
      float dust=n(p*127.);
      vec3 refl=texture2D(reflections,clamp(uv+offset,vec2(.005),vec2(.995))).rgb;
      refl+=texture2D(reflections,uv+offset*.68).rgb*.54;
      vec3 col=mix(vec3(.06,.055,.122),vec3(.178,.151,.22),dust*.62+pool*.38);
      if(land){
        if(curb<4.7 && p.x>-7.){
          col+=vec3(1.,.63,.21)*lines*.86+vec3(.69,.65,.55)*dashes*.65;
        } else {
          vec2 seam=abs(fract(p*vec2(.6,1.3))-.5);
          col+=vec3(.08,.055,.06)*step(.024,min(seam.x,seam.y));
          col*=.9+.15*hash(floor(p*vec2(.6,1.3)));
        }
        col+=vec3(.148,.047,.005)*smoothstep(2.,8.,curb);
      }else col=vec3(.029,.029,.10)+.068*pool;
      col+=pow(max(vec3(.0),refl),vec3(.60))*(gloss+.26*pow(1.-v.y,4.));
      col=mix(col,vec3(.49,.32,.59),smoothstep(61.,290.,d)*.7);
      col*=1.-.47*exp(-1.34*length(visitor-p)*length(visitor-p));
      col+=.039*(gr-.5);
      gl_FragColor=vec4(pow(max(col,vec3(.0)),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`
  }))
  ground.rotation.x=-PI/2;
  if(promenade)coast?.setup?.(key,neon,ground);
  const pavement=ground.material.uniforms.reflectionVP;
  const refresh=pavement&&mirrorFrame(T,15,1.1),refreshLow=pavement&&mirrorFrame(T,10,1.1);
  let reflecting=false,hasMirror=false,lastMirror=-1;
  scene.onBeforeRender=(renderer,s,cam)=>{
    if(reflecting||cam.position.y<.03||!cam.isPerspectiveCamera)return;
    const low=!!scene.userData.lowPower,touch=!!scene.userData.touchAuto;
    const refScale=Math.max(.25,Math.min(1,scene.userData.perf?.reflectionScale??1));
    const paced=low||touch||refScale<.99;
    // Never run the 249-call reflection pass on the same frame as the sun
    // shadow update on mobile; stagger them across consecutive frames.
    if(pavement&&paced&&hasMirror&&key.shadow.needsUpdate)return;
    const baseHz=low?10:touch?15:30;
    if(pavement&&paced&&hasMirror&&time.value>=lastMirror&&time.value-lastMirror<1/Math.max(4,baseHz*refScale))return;
    const view=pavement&&paced?(low?refreshLow:refresh)(cam,time.value):cam;
    if(!view)return;
    if(pavement)pavement.value.multiplyMatrices(view.projectionMatrix,cam.matrixWorldInverse);
    reflecting=true;
    const target=renderer.getRenderTarget(),update=scene.matrixWorldAutoUpdate,shadows=renderer.shadowMap.autoUpdate;
    try{
      ground.visible=false;
      const highMem=scene.userData.perf?.memoryPressure==='high';
      const baseH=low?192:touch?256:320;
      const h=highMem?160:Math.max(144,Math.round(baseH*(.5+.5*refScale)));
      const w=Math.max(Math.round(h*.66),Math.min(Math.round(h*1.78),Math.round(h*cam.aspect)));
      if(mirror.width!==w||mirror.height!==h)mirror.setSize(w,h);
      eye.matrix.copy(cam.matrixWorld).scale(invert).premultiply(flip);
      eye.matrixWorldNeedsUpdate=true;
      eye.projectionMatrix.copy(view.projectionMatrix);eye.projectionMatrixInverse.copy(view.projectionMatrix).invert();
      eye.near=cam.near;eye.far=cam.far;
      scene.matrixWorldAutoUpdate=false;renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(mirror);renderer.render(scene,eye);
      hasMirror=true;lastMirror=time.value
    }finally{renderer.shadowMap.autoUpdate=shadows;scene.matrixWorldAutoUpdate=update;renderer.setRenderTarget(target);ground.visible=true;reflecting=false}
  };
  function dispose(){scene.onBeforeRender=()=>{};mirror.dispose()}

  const basic=(spec={})=>new T.MeshBasicMaterial({toneMapped:false,...spec});
  const surface=coast?new T.MeshStandardMaterial({roughness:.86}):basic(),globe=new T.SphereGeometry(1,10,7),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,9);
  const batches=new Map(),dummy=new T.Object3D(),color=new T.Color();
  function add(g,x,y,z,w,h,d,col,m=surface,rx=0,ry=0,rz=0){
    const id=g.id+' '+m.id;
    if(!batches.has(id))batches.set(id,{g,m,a:[]});
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);
    dummy.updateMatrix();batches.get(id).a.push([dummy.matrix.clone(),color.set(col).clone()])
  }
  const box=(...args)=>add(cube,...args),ball=(...args)=>add(globe,...args),pole=(x,y,z,r,h,col)=>add(cylinder,x,y,z,r,h,r,col);
  function rod(x,y,z,dx,dy,dz,w,col){
    const pitch=Math.atan2(dy,Math.hypot(dx,dz)),yaw=Math.atan2(dx,dz);
    dummy.position.set(x+dx*.5,y+dy*.5,z+dz*.5);dummy.scale.set(w,w,Math.hypot(dx,dy,dz));
    dummy.rotation.set(-pitch,yaw,0,'YXZ');dummy.updateMatrix();
    const id=cube.id+' '+surface.id;
    batches.get(id).a.push([dummy.matrix.clone(),color.set(col).clone()])
  }
  function texture(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
  }
  const glowMap=texture(96,96,g=>{
    let d=g.createRadialGradient(48,48,0,48,48,47);
    for(const [p,v] of [[0,1],[.13,.54],[.29,.29],[.68,.044],[1,0]])d.addColorStop(p,'rgba(255,255,255,'+v+')')
    g.fillStyle=d;g.fillRect(0,0,96,96)
  })
  const glows=[];
  function glow(x,y,z,size,col){glows.push([x,y,z,size,col])}
  const signM=new Map(),flat=new T.PlaneGeometry();
  function sign(x,y,z,w,h,text,shade,colour,yaw=0){
    const vertical=h>w;
    const id=text+shade+colour+vertical;
    if(!signM.has(id)){
      const tex=texture(vertical?192:640,vertical?768:180,(g,W,H)=>{
        g.fillStyle=shade;g.fillRect(0,0,W,H);
        g.lineWidth=5;g.strokeStyle=colour;g.shadowColor=colour;g.shadowBlur=coast?0:11;
        g.strokeRect(11,11,W-22,H-22);
        g.fillStyle=colour;g.textAlign='center';g.textBaseline='middle';
        if(vertical){
          const unit=(H-58)/text.length;
          g.font='bold '+Math.min(132,unit*.91)+'px sans-serif';
          [...text].forEach((a,i)=>g.fillText(a,W/2,29+unit*(i+.5),W-44))
        }else{
          g.font=coast?'italic bold 108px Georgia':'bold '+(text.length>5?92:106)+'px monospace';
          g.fillText(text,W/2,H/2+5,W-60)
        }
        g.fillStyle=coast?'#ffffff0b':'#200c2944';
        for(let yy=0;yy<H;yy+=5)g.fillRect(0,yy,W,1);
      });
      signM.set(id,basic({map:tex}))
    }
    add(flat,x,y,z,w,h,1,0xffffff,signM.get(id),0,yaw);
  }
  const buildings=new T.ShaderMaterial({
    uniforms:coast?coast.mood:{},
    vertexShader:`
      varying vec2 face;varying vec3 tint;varying vec3 pos;varying float west;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        face=vec2(normal.x==0.?p.x:p.z,p.y);tint=instanceColor;
        west=normal.x*.13+normal.z*.06+normal.y+.87;
        pos=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:coast?common+coast.facade:common+`
    varying vec2 face;varying vec3 tint;varying vec3 pos;varying float west;
    void main(){
      vec3 base=pow(tint,vec3(.4545))*(west*.87);
      vec2 p=face*vec2(.68,.355);
      float h=hash(floor(p)),row=hash(vec2(floor(p.y),9.));
      vec2 f=fract(p);
      float mask=step(.17,f.y)*step(f.y,.68)*step(.09,f.x)*step(f.x,.85)*step(west,1.45);
      vec3 lit=mix(vec3(1.,.602,.25),vec3(.318,.86,1.),step(.47,row));
      lit=mix(lit,vec3(1.,.866,.687),h*.37);
      base+=mask*lit*(.056+.738*step(.70,h)*(.4+.6*row))*(.75+.25*step(.22,f.y));
      base+=vec3(.20,.08,.116)*exp(-abs(pos.y-4.)*.166);
      base=mix(base,vec3(.48,.32,.58),1.-exp(-.000042*pow(distance(pos,cameraPosition),2.)));
      gl_FragColor=vec4(pow(base,vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`
  });
  const night=coast?0x333b42:0x151325,frame=coast?0xa5826e:0x2c263c,tangerine=0xff7a2a,neonRed=0xf54836,amber=0xffc46b,ice=0x72edff;
  const paints=coast?[0xf5c19f,0xf4e3c4,0xdeb59c,0xb8d4d5,0xffd4b7,0xe9cfaf]:[0x242038,0x201f40,0x36304c,0x1d2540,0x281c38,0x35304b];
  function tower(x,z,w,d,h,base=0){
    const c=pick(paints),hot=pick([ice,neonRed,tangerine,0xce7dff]);
    box(x,base+h*.5,z,w,h,d,c,buildings);
    box(x,base+h,z,w+.13,.82,d+.13,night);
    box(x,base+h+1,z,w*.6,1.46,d*.7,c);
    if(promenade&&coast&&h>17){
      const kind=Math.floor(abs(3*x+5*z))%4,top=base+h;
      if(kind===0){
        for(let j=0;j<3;j++){
          const s=.8-.18*j;
          box(x,top+1.6+3*j,z,w*s,3.02,d*s,c,buildings);
          box(x,top+3+3*j,z,w*s+.47,.32,d*s+.47,night)
        }
      }else if(kind===1){
        for(const s of [-1,1]){
          box(x+s*w*.47,top*.51,z,.113*w,top*1.055,d*.914,frame);
          box(x+s*w*.476,top+1.93,z,.081*w,.3,d*.83,amber)
        }
      }else if(kind===2){
        for(let y=top-4;y>2;y-=6)box(x,y,z,w+.69,.528,d+.69,frame);
        box(x,top+.582,z,w+1.02,.484,d+1.02,c);
      }
      if(kind%3===0){
        const at=kind===0?top+9:top+1;
        pole(x,at+3.61,z,.135,7.34,night);
        ball(x,at+7.319,z,.21,.21,.21,neonRed)
      }
    }
    if(rand()<.35&&!coast){
      pole(x,base+h+3,z,.11,5,night);ball(x,base+h+5.58,z,.2,.2,.2,neonRed);
      box(x,base+h-.5,z,w+.09,.085,d+.09,hot);
    }
    if(rand()<.24&&!coast)box(x-w*.5-.06,base+h*.74,z+d*.45,.12,h*.46,.17,hot);
  }
  for(let j=0;j<118;j++){
    const a=(j*2.399),r=110+rand()*83;
    const x=cos(a)*r,z=sin(a)*r,h=(10+rand()**1.3*75)*(z<-70&&abs(x)<48?.193:1);
    // Leave the desert approach and the sea west of the town clear.
    if(!coast||x> -11) tower(coast&&z>67?x+104:x,coast&&z>67?z*.31:z,6+rand()*12,5+rand()*11,coast?h*.68:h)
  }
  if(!coast)for(let j=0;j<19;j++)tower(-67-rand()*13,j*9-81,11,8,6+rand()**1.5*40)
  const architecture=promenade&&coast?waterfront(T,scene,foley,ground.material.uniforms):null;
  if(coast&&architecture?.windows){
    const w=architecture.windows;
    if(w.mood){w.mood.uNight=coast.mood.uNight;w.mood.uMoodSky=coast.mood.uMoodSky}
    for(const mat of [w.room,w.clear]){
      if(mat?.uniforms){mat.uniforms.uNight=coast.mood.uNight;mat.uniforms.uMoodSky=coast.mood.uMoodSky}
    }
  }
  const boundaries=[];
  const names=coast?['MOTEL','VINYL','TACOS','WAVES','DINER','POOL','SURF','PALMS']:['音楽喫茶','ネオン','深夜食堂','レコード','ナミ港','レモン','市場','カラオケ'];
  const labels=coast?['The Palms','Sunset Inn','Lido','Westside','Sun Club','Taco Stop','Beach Motel','Surf & Skate']:['SIDE B','NIGHT SWIM','ROKU','ORBIT','NEON TAXI','COFFEE','PAPER MOON','CASSETTES'];
  const inks=coast?['#ffe5a8','#ffdeb0','#9af1da','#f6edcb']:['#ffd387','#fb825e','#97faff','#ffc3f7','#f3cb82'];
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    const mid=15+i*30,cz=-40+j*40;
    boundaries.push([mid,cz,9.62,13.6]);
    if(architecture)continue;
    for(const dx of [-1,1])for(const dz of [-1,1]){
      const x=mid+dx*4.08,z=cz+dz*6.45,h=coast?3.6+Math.floor(rand()*(i===0?3:5))*3.08:7+rand()**1.27*32;
      const bar=i===0&&j===1&&dx<0&&dz>0,arcade=i===1&&j===0&&dx<0&&dz>0;
      const side=x+dx*4.14,accent=arcade?ice:bar?tangerine:pick([ice,neonRed,tangerine,0xb382ee]);
      tower(x,z,8.16,12.9,h,3.85);
      box(x,1.88,z,7.95,3.92,12.7,frame);
      for(let f=0;f<Math.min(6,h/3-1);f++){
        if(coast){
          const y=4.09+f*3.06;
          box(side+dx*.41,y,z,1.16,.238,12.73,0xffe4b7);
          box(side+dx*.96,y+.66,z,.06,.96,12.73,0x856651);
          box(side+dx*.96,y+1.17,z,.083,.104,12.79,0xd9ba93);
          for(let j=-3;j<=3;j++)box(side+dx*.94,y+1.5,z+j*2.06,.135,3.04,.135,0xffe7bb);
          continue
        }
        const by=f*3+4.44;
        box(side+.46*dx,by,z,1.1,.227,12.71,0x201d32);
        box(side+.9*dx,by+.417,z,.052,.71,12.54,0x31253c);
        box(side+.97*dx,by+.8,z,.05,.041,12.54,f===0?accent:0x574360);
        if(f%2===0){
          box(side+.33*dx,by+1.59,z-4.98,.66,.94,1.41,0x474055);
          box(side+.65*dx,by+1.59,z-4.98,.075,.81,1.25,0x252237)
        }
      }
      for(let k=-2;k<=2;k++){
        const zz=z+2.435*k;
        box(side,1.55,zz,.115,2.95,2.31,night);
        const tone=bar?0xa5411e:arcade?0x127f9b:coast?pick([0x30505e,0xa46554,0x536f79,0x1e4047]):pick([0x472333,0x521c2a,0x222a4a,0x954336,0x603246]);
        box(side+.1*dx,1.54,zz,.042,2.23,2.16,tone);
        box(side+.17*dx,2.59,zz,.03,.107,2.19,bar?amber:accent);
        for(let p=-1;p<=1;p++)box(side+.22*dx,1.47,zz+.519*p,.089,2.25,.046,night);
        box(side+.21*dx,.78,zz,.20,1.34,2.11,frame);
        box(side+.28*dx,1.41,zz,.22,.09,2.18,0x342638);
        box(side+.29*dx,1.604,zz-.71,.073,.37,.284,accent);
      }
      box(side+.57*dx,3.13,z,1.52,.34,12.85,night);
      box(side+1.325*dx,3.09,z,.056,.076,12.78,accent);
      const hot=bar?'#ffbc60':arcade?'#adfeff':pick(inks);
      const label=bar?'SUNJACK':arcade?'LOW ORBIT':pick(labels);
      sign(side+.48*dx,3.72,z,5.29,.98,label,'#241632',hot,dx*PI/2);
      const postX=side+2.15*dx,postZ=bar?-.86:z+dz*5.27;
      const text=coast?(bar?'JAZZ':arcade?'PLAY':pick(names)):bar?'サンジャック':arcade?'ゲーム':pick(names);
      if(!coast||bar||arcade||dx===dz){
      box(postX,6.33,postZ,1.58,5.84,.29,night);
      for(const y of [4.06,8.32])box(side+1.11*dx,y,postZ,2.18,.101,.14,frame);
      const tint=coast?(bar?'#b74024':pick(['#254851','#b64532','#144c50'])):bar?'#a91e16':arcade?'#174663':'#451e3f';
      for(const face of [-1,1])sign(postX,6.33,postZ+face*.165,1.51,5.74,text,tint,hot,face>0?0:PI);
      glow(postX,6.45,postZ+dz*.27,8,accent);
      }
      box(x,2.58,z+dz*6.39,7.71,.18,.12,accent);
      for(let k=-1;k<=1;k++)box(x+k*2.45,1.29,z+dz*6.41,2.14,2.21,.17,0x171829);
      if(arcade||bar){
        for(let l=0;l<8;l++){
          const a=side+dx*.95,b=z+dz*(5.3-l*1.47);
          ball(a,2.517,b,.254,.396,.254,bar?0xff9032:ice);
          pole(a,2.76,b,.092,.665,night);
          glow(a,2.57,b,1.98,bar?tangerine:ice);
        }
      }
    }
    // One sign faces approaching traffic from each cross street.
    for(let side of [-1,1]){
      const y=6.38,z=cz+side*13.08;
      box(mid,y,z,8.63,2.58,.25,night);
      sign(mid,y,z+side*.14,8.33,2.41,pick(labels),'#251833',pick(inks),side<0?PI:0);
    }
  }

  // Counter shutters, illuminated stacked drink machines and the house dealers.
  for(const [xx,zz,lit] of [[5.94,8,amber],[35.94,-36,ice],[5.94,-47,ice],[35.94,35,amber]]){
    if(architecture)continue;
    box(xx,1.053,zz,.69,2.11,1.19,0x933635);
    box(xx-.36,1.469,zz,.04,.943,1.081,night);
    box(xx-.366,.396,zz,.04,.338,.756,night);
    for(let row=0;row<3;row++){
      box(xx-.391,1.118+row*.31,zz,.039,.046,1.03,lit);
      for(let b=0;b<6;b++)pole(xx-.414,1.243+row*.31,zz+b*.153-.399,.063,.176,pick([tangerine,ice,0xeea3a5,0x8889cb]));
    }
    box(xx-.382,.87,zz+.327,.06,.137,.229,lit);
  }
  for(const [xx,zz,lit] of [[6.46,4,amber],[36.45,-31,ice],[6.42,45,neonRed],[36.46,1,ice]]){
    if(architecture)continue;
    const chrome=0x84758c;
    box(xx,1.49,zz,.52,1.08,1.72,0x140f20);
    box(xx-.53,1.14,zz,.91,.126,2.32,0x594058);
    box(xx-.997,1.203,zz,.048,.026,2.31,lit);
    box(xx-.158,1.362,zz,.29,.32,.469,chrome);
    box(xx-.19,1.68,zz,.385,.347,.512,0xd79966);
    box(xx-.385,1.69,zz,.043,.209,.451,night);
    for(const side of [-1,1]){
      box(xx-.417,1.699,zz+.133*side,.043,.081,.046,lit);
      ball(xx-.18,1.665,zz+.263*side,.095,.128,.083,chrome);
      rod(xx-.26,1.42,zz+.236*side,-.34,-.135,side*.14,.082,chrome);
      ball(xx-.62,1.287,zz+.376*side,.059,.072,.083,lit)
    }
    for(let l=0;l<5;l++){
      const u=zz+.564+.117*l;
      pole(xx-.79,1.308,u,.045,.194,pick([0x803f2e,0x36684c,0x88b9b7]));
      pole(xx-.79,1.435,u,.023,.062,amber);
    }
  }
  // Two working ferry piers, low seawall and landing lights.
  for(const z of [-59,19]){
    for(const side of [-1,1]){
      if(promenade&&z===19&&side<0)continue;
      box(-20,.19,z+side*4.96,25,.37,.18,night);
      for(let i=0;i<6;i++){
        const x=-10-i*4.43;
        pole(x,.54,z+side*4.91,.158,1.13,night);
        pole(x,1.106,z+side*4.91,.171,.083,amber)
      }
    }
    if(coast)continue;
    box(-32.96,.22,z,.1,.41,10,frame);
    box(-32.36,2.78,z,1.47,.234,5,night);
    sign(-31.57,2.55,z,3.33,.82,z>0?'PIER 8':'FERRY','#0c2036','#ffbe73',PI/2);
    for(const side of [-1,1])pole(-32.26,1.35,z+side*2.31,.113,2.75,frame)
  }
  for(let z=-80;z<70;z+=2){
    if(promenade&&z>=-20&&z<=14||coast&&((z>=24&&z<69)||(z<=-22&&z>=-54)))continue;
    if(abs(z-19)<5||abs(z+59)<5)continue;
    for(const y of [.44,.92])box(-8.32,y,z,.065,.067,2.01,frame);
    pole(-8.32,.48,z,.061,1.01,night);
    pole(-8.32,.933,z,.069,.127,z%6===0?amber:0xb58260)
  }
  for(let k=0;k<10;k++){
    let z=5-k*15;
    if(z< -79)z+=148;
    if(abs(z-19)<5||abs(z+59)<5)continue;
    pole(-7.71,2.71,z,.084,5.43,night);
    rod(-7.71,5.39,z,1.93,.79,0,.124,night);
    box(-5.52,6.14,z,.97,.15,.413,night);
    box(-5.52,6.05,z,.86,.055,.34,amber);
    glow(-5.53,5.93,z,4.18,tangerine);
    box(-7.65,3.63,z+.19,.73,1.56,.057,night);
    sign(-7.65,3.63,z+.24,.69,1.5,coast?'P8':'波','#6c140d','#ffb86a');
  }
  for(let x=0;x<72;x+=5)for(let z of [-80.5,70]){
    if(coast&&z===70&&x===0)continue;
    pole(x,.415,z,.139,.88,night);pole(x,.813,z,.14,.108,ice);
    if(!coast)box(x,.53,z,5,.076,.057,frame);
    else if(x<70)box(x+2.5,.53,z,5,.076,.057,frame)
  }
  for(let z=-79;z<70;z+=3){
    pole(70,.422,z,.116,.85,night);
    box(70,.59,z,.05,.071,3,0x544065)
  }
  if(!coast){
  // Suspended maglev. The deck and its lights continue behind the shops.
  for(let x of [-72,-39,-8,23,58]){
    box(x,5.04,-47,1.21,10.34,1.25,frame);
    for(let s of [-1,1])rod(x,7.3,-47,s*3.3,2.78,0,.33,night);
    box(x,5.3,-46.34,.078,9.3,.02,0xd95586);
  }
  box(-8,10.23,-47,184,.544,2.37,night);
  for(let z of [-48.21,-45.79])box(-8,10.29,z,184,.065,.09,0xf07a55);
  // The lattice antenna carries Nami's weather station and pirate radio.
  for(let l=0;l<4;l++){
    const x=10+(l%2)*4,z=-76+Math.floor(l/2)*4;
    rod(x,0,z,12-x,29,-74-z,.31,0x39213f);
    if(l===0||l===3){
      for(let j=0;j<8;j++){
        const h=3*j,a=2*(1-h/29),b=2*(1-(h+3)/29),s=l===0?1:-1;
        rod(12-a*s,h,-74+2.14*a*.5,(a+b)*s,3,b-a,.103,neonRed)
      }
    }
  }
  pole(12,21,-74,.203,42,night);
  for(let j=0;j<4;j++){
    pole(12,18+j*4,-74,3.35-j*.59,.65,night);
    pole(12,18.33+j*4,-74,3.28-j*.59,.195,ice);
  }
  pole(12,38,-74,.137,9,neonRed);glow(12,42,-74,9,neonRed);
  // Rain shelters across the bay and a row of beacon lanterns.
  for(let i=0;i<38;i++){
    const z=-79+4*i;
    box(-50,1.71,z,6,3.42,4,frame);
    box(-47,2.61,z,.142,.231,3.62,i%5?amber:neonRed);
    box(-46.99,1.97,z,.14,.836,3.56,0x914447);
    for(let k=0;k<4;k++)box(-46.83,2.01,z-1.57+k,.122,1.54,.093,night)
  }
  }
  for(let i=0;i<19;i++){
    const x=5.8+i*3.08,y=8.35-2.1*sin(i*PI/18),dy=8.35-2.1*sin((i+1)*PI/18)-y;
    rod(x,y,19.32,3.08,dy,0,.039,night);
    ball(x,y-.32,19.32,.199,.303,.199,i%3===0?neonRed:amber)
  }
  // The street district has its own masonry tower and turning lens.
  if(!coast){
  pole(-27,1,-29,3.36,1.95,frame);
  pole(-27,5,-29,1.35,7,0x4d3348);
  for(let i=0;i<3;i++)pole(-27,3.4+i*2,-29,1.41,.69,0xc75544);
  pole(-27,8.2,-29,2.37,.63,night);pole(-27,9.15,-29,1.51,1.42,amber);
  pole(-27,10,-29,1.95,.41,night);pole(-27,11,-29,.085,2.25,night);glow(-27,9.25,-27.7,7.8,tangerine);
  }
  // Motor traffic at two heights.
  const trains=[];
  if(!coast)for(let k=0;k<3;k++){
    const train=new T.Group();scene.add(train);trains.push(train);
    const mats=[basic({color:0x211e39}),basic({color:k===0?0xffdeb1:k===1?0x92dcff:0xff91ce}),basic({color:0xbc4b4e})];
    const verts=[[],[],[]];
    const piece=(x,y,z,w,h,d,m)=>verts[m].push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
    if(!k){
      for(let car=0;car<5;car++){
        const x=car*9;
        piece(x,0,0,8.84,2.13,2.32,0);
        for(let z of [-1.18,1.18]){
          piece(x,-.61,z,8.78,.243,.032,2);
          for(let i=0;i<8;i++)piece(x-3.56+i*1.009,.23,z,.882,.882,.048,1)
        }
      }
    }else{
      piece(0,0,0,5.72,1.025,2.21,0);piece(.64,.611,0,3.86,.53,1.9,0);
      piece(.549,.697,0,3.69,.25,1.942,1);
      piece(-1.37,0,0,1.046,.13,5.32,0);
      for(const z of [-.653,.653]){
        piece(-3.022,.03,z,.55,.676,.57,2);
        piece(-3.63,.03,z,.81,.18,.221,1)
      }
    }
    for(let i=0;i<3;i++){
      const group=new T.InstancedMesh(cube,mats[i],verts[i].length);
      verts[i].forEach((m,j)=>group.setMatrixAt(j,m));train.add(group)
    }
  }
  const ferry=new T.Group();
  if(!coast){
  scene.add(ferry);
  const hullParts=[[0,0.59,0,4.28,1.18,14.63,0x22273e],[0,1.28,0,4.6,.13,14.88,neonRed],[0,1.94,0,3.42,1.19,10.61,0xffa24e],[0,2.58,0,3.88,.21,12.02,frame],[0,3.11,-2.92,2.79,.97,3.84,0x55354a],[0,3.12,-2.92,2.89,.27,3.92,ice],[0,3.41,2.99,.81,1.54,1.06,night]];
  for(let k=-4;k<=4;k++)hullParts.push([0,1.92,k*1.127,3.53,1.24,.109,frame]);
  const boat=new T.InstancedMesh(cube,surface,hullParts.length);
  hullParts.forEach(([x,y,z,w,h,d,c],i)=>{boat.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));boat.setColorAt(i,new T.Color(c))});
  ferry.add(boat);
  }
  // Pack all permanent objects by material. One billboard batch handles optical spill.
  for(const {g,m,a} of batches.values()){
    const object=new T.InstancedMesh(g,m,a.length);
    a.forEach(([matrix,tint],i)=>{object.setMatrixAt(i,matrix);object.setColorAt(i,tint)});
    if(promenade&&coast&&(m===buildings||m===surface)){
      object.castShadow=true;object.receiveShadow=m===surface
    }
    scene.add(object)
  }
  const spill=new T.InstancedMesh(flat,new T.ShaderMaterial({
    uniforms:{diffuse:{value:glowMap}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 st;varying vec3 col;
      void main(){
        st=uv;col=instanceColor;
        vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        p.xy+=position.xy*instanceMatrix[0].x;
        p.z+=.27;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D diffuse;varying vec2 st;varying vec3 col;
      void main(){gl_FragColor=vec4(col,.43*texture2D(diffuse,st).a);
        #include <colorspace_fragment>
      }`
  }),glows.length);
  glows.forEach(([x,y,z,r,c],i)=>{spill.setMatrixAt(i,new T.Matrix4().makeScale(r,r,r).setPosition(x,y,z));spill.setColorAt(i,new T.Color(c))});
  spill.frustumCulled=false;spill.visible=!coast;scene.add(spill);
  const sea=(x,z)=>x< -8&&(x< -32.3||(abs(z-19)>4.45&&abs(z+59)>4.45));
  function blocked(x,z){
    if(sea(x,z)||z< -79.9||z>69.4||x>69.45)return true;
    if(!coast&&abs(x-12)<2.46&&abs(z+74)<2.46)return true;
    if(!coast&&abs(z+47)<.97&&[-8,23,58].some(a=>abs(x-a)<1.05))return true;
    return boundaries.some(([a,b,w,h])=>abs(x-a)<w&&abs(z-b)<h)
  }
  function update(dt,t,player,chiefs){
    time.value=t;
    if(player)visitor.value.set(player.x,player.z);
    architecture?.update(dt,player,chiefs);
    if(coast)return;
    ferry.position.set(-39,.087*sin(t*1.53),75-((t*3.56+43)%156));
    trains[0].position.set(64-((t*12+92)%188),11.71,-47);
    for(let i=1;i<3;i++){
      const phase=(t*(i===1?18:13)+i*97)%218;
      trains[i].position.set(i===1?phase-109:109-phase,21+i*8+1.76*sin(t*.47+i),i===1?-56:33);
      trains[i].rotation.y=(i-1)*PI
    }
  }
  update(0,0);
  return {home,focus,ground:()=>0,blocked,sites,route,update,dispose,windows:architecture?.windows,office:architecture?.office}
}

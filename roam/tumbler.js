import {glossGLSL} from './roomLight.js';
import {streetPlate} from './streetPlate.js';
import shot from './surfaces/cut-glass.webp';

// A single draw through the tumbler, free surface and melting ice.
// The room around the glass comes from a full-range capture at the bar.
const crystal=glossGLSL+/* glsl */`
 varying vec3 point,roomPoint,slope;
 uniform vec3 iceCentre,probeEye,bulbAt,shadeAt,canAt,leftHand,rightHand;
 uniform mat3 iceAxes;
 uniform vec2 surface;
 uniform float clarity,pour;
 uniform sampler2D session;

 // Nearby hands cross the fixed room capture. Test the reflected ray
 // against the live palm positions, feathering the edge into the glass.
 float palm(vec3 ray,vec3 centre){
   vec3 v=centre-roomPoint;
   float t=dot(ray,v);
   vec3 d=v-ray*t;
   return (1.-smoothstep(.00049,.0041,dot(d,d)))*smoothstep(.0,.017,t)*(1.-smoothstep(.42,.93,t));
 }
 vec3 room(vec3 dir,float lod){
   vec3 ray=normalize(dir);
   #ifdef DINING
     if(clarity<.5)return mix(vec3(.14,.036,.016),vec3(.59,.484,.394),smoothstep(-.2,.9,ray.y));
   #else
     if(clarity<.5)return roomReflection(roomPoint,ray,.14+lod*.075);
   #endif
   return fromProbe(session,roomPoint-probeEye,ray,lod);
 }
 vec3 lights(vec3 ray){
   vec3 bulb=normalize(bulbAt-roomPoint);
   vec3 other=normalize(shadeAt-roomPoint);
   vec3 left=normalize(canAt-roomPoint);
   float globe=smoothstep(.975,.985,dot(bulb,ray));
   float paper=smoothstep(.987,.997,dot(other,ray))+smoothstep(.986,.998,dot(left,ray));
   vec3 fixedRoom=room(ray,.73)*1.28+vec3(1.,.744,.396)*(globe*3.6+paper*2.24);
   float reach=max(palm(ray,leftHand),palm(ray,rightHand));
   return mix(fixedRoom,vec3(.472,.163,.071)*(.62+.44*ray.y),reach);
 }
 // Distance to the back of the bowl or the upper face of its solid foot.
 float span(vec3 p,vec3 d){
   float a=max(.00001,dot(d.xz,d.xz)),b=-dot(d.xz,p.xz);
   float t=(b+sqrt(max(0.,b*b+a*(.00497-dot(p.xz,p.xz)))))/a;
   return max(0.,min(t,(p.y-.018)/max(.0001,-d.y)));
 }
 vec3 hash(vec2 cell){
   vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
   h+=dot(h,h.yxz+33.33);
   return fract((h.xxy+h.yxx)*h.zyx);
 }
 // One capillary bead per occupied cell. Scale the cap by the actual
 // footprint of a pixel to keep the cold film quiet at walking distance.
 vec3 dew(vec2 wall,float count,float density){
   vec2 grid=wall*count;
   vec3 jitter=hash(floor(grid));
   vec2 uv=fract(grid)-.5+.41*(jitter.xy-.5);
   float size=.046+.192*jitter.z*jitter.z;
   uv.y*=.82+.29*jitter.x;
   float d=length(uv);
   float px=max(.001,fwidth(d));
   float bead=(1.-smoothstep(size-.55*px,size+.55*px,d))*step(jitter.y,density);
   float fade=1.-smoothstep(.55,2.54,px/size);
   return vec3(uv/size,1.)*(bead*fade);
 }
 // Cross both faces of the turning cube in its own coordinate system.
 vec2 cube(vec3 p,vec3 d,out vec3 normal,out vec3 hit){
   vec3 o=(p-iceCentre)*iceAxes,r=d*iceAxes;
   vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),r))/max(abs(r),vec3(.000001));
   vec3 u=-o*inv,v=abs(inv)*vec3(.040,.043,.040);
   vec3 face=u-v,back=u+v;
   float a=max(max(face.x,face.y),face.z),b=min(min(back.x,back.y),back.z);
   if(a>=b||b<=0.)return vec2(1.,-1.);
   vec3 s;
   for(int i=0;i<5;i++){
     hit=o+r*a;
     s=hit-clamp(hit,vec3(-.029,-.032,-.029),vec3(.029,.032,.029));
     a+=max(0.,length(s)-.011);
   }
   if(dot(s,s)>.000126||a>=b)return vec2(1.,-1.);
   vec3 melt=sin(hit.yzx*196.+1.7*sin(104.*hit.zxy+65.*hit.xyz));
   melt+=.37*sin(hit.xyz*422.+2.*sin(hit.zxy*291.));
   normal=iceAxes*normalize(s+.00055*melt);
   return vec2(a,b);
 }

 vec3 ice(vec3 eye,vec3 dir,vec3 normal,vec3 q,float path,bool dry){
   vec3 reflected=reflect(dir,normal);
   float rim=pow(1.-min(1.,abs(dot(dir,normal))),3.);
   vec3 bevel=max(abs(q)-vec3(.024,.027,.024),0.);
   float corner=clamp((bevel.x+bevel.y+bevel.z-.016)*102.,0.,1.);
   // Fractures lie on two crossing planes, so the marks turn with the ice.
   float y=dot(q,vec3(.821,.74,-.202))-.0014*sin(86.*q.z+73.*q.x);
   float x=dot(q,vec3(-.23,.28,1.))+.0006*sin(416.*q.x);
   float fault=exp(-abs(y-.006)*2870.)*smoothstep(-.018,.026,q.y);
   fault+=exp(-abs(x-.009)*1920.)*smoothstep(.009,.035,q.x);
   float plane=sin(86.*q.y+12.*q.z)+sin(73.*q.z+19.*q.x)+sin(117.*q.x+29.*q.y);
   float mist=.5+.4*sin(plane*1.75+107.*q.z);
   float light=smoothstep(-.031,.034,q.y);
   vec3 back=normalize(dir+normal*(.462+.062*plane));
   vec3 water=room(back,1.54)*vec3(1.38,1.44,1.51);
   vec3 glint=lights(reflected);
   // Tiny trapped air bubbles inside the milky central vein.
   vec2 uv=vec2(q.x+.623*q.y,q.z-.416*q.y)*459.;
   vec3 seed=hash(floor(uv));
   vec2 bubble=fract(uv)-.5+.4*(seed.xy-.5);
   float air=exp(-dot(bubble,bubble)*134.)*step(.66,seed.z)*mist;
   float bits=fault+.53*air+.132*mist;
   vec3 cloudy=vec3(.84,.967,1.08)*(.066+.134*mist+.27*bits+.17*corner);
   vec3 tint=vec3(.377,.161,.048)*(.59+.51*plane*.34);
   vec3 core=mix(tint,water,.42+.46*light)+cloudy*mix(.24,.86,light);
   core*=exp(-path*(dry?vec3(.71,.612,.38):vec3(.48,1.28,2.54)));
   vec3 rimLight=vec3(.337,.504,.654)*smoothstep(.24,.81,dot(eye,reflected));
   return core*(.91-.32*rim)+glint*(.126+.47*rim+.31*corner)+rimLight*(rim+.32*corner);
 }

 void main(){
   vec3 p=point,V=normalize(cameraPosition-roomPoint);
   float radius=length(p.xz);
   bool openTop=p.y>.170&&radius<.0717;
   float theta=atan(p.x,p.z+.000001);
   vec2 wall=vec2(theta*.15915494+.5,p.y*2.116);
   vec3 wetFilm=dew(wall,63.,.51)+dew(wall+.418,134.,.63)*.72+dew(wall+.314,223.,.54)*.44;
   float chill=smoothstep(.016,.053,p.y)*(1.-smoothstep(.118,.163,p.y));
   wetFilm*=chill*step(.068,radius);
   float bead=min(1.,wetFilm.z);
   float flute=sin(theta*20.)*(1.-smoothstep(.036,.091,p.y))*smoothstep(.004,.014,p.y);
   vec3 tangent=vec3(slope.z,0.,-slope.x);
   vec3 N=normalize(slope+tangent*(.142*flute+.003*sin(35.*theta+31.*p.y)));
   vec3 cap=normalize(N+.953*(tangent*wetFilm.x+vec3(0.,wetFilm.y,0.)));
   vec3 D=normalize(-V+vec3(-.01*wetFilm.x,-.012*wetFilm.y,.0));
   vec3 ray=openTop?D:refract(D,N,.6623);
   vec3 up=normalize(vec3(0.,1.,surface.y));
   // The thin dry wall has two interfaces. Using the glass index all the
   // way across the air gap would stretch a corner of the cube over the lip.
   if(!openTop){
     p+=ray*(.0055/max(.44,-dot(ray,N)));
     vec3 inner=normalize(vec3(p.x,-.0021,p.z));
     bool liquid=surface.x>.0225&&dot(up,p)<surface.x;
     vec3 outDir=refract(ray,inner,liquid?1.113:1.509);
     ray=dot(outDir,outDir)>.2?outDir:reflect(ray,inner);
   }
   float travel=span(p,ray);
   float air=max(0.,dot(up,p)-surface.x)/max(.0001,-dot(up,ray));
   bool wet=air<travel&&surface.x>.0225;
   vec3 normal,hit;
   vec2 nearCube=cube(p,ray,normal,hit);
   bool frozen=iceCentre.y<.25&&nearCube.y>max(nearCube.x,0.)&&nearCube.x<min(air,travel);
   bool overIce=frozen;
   float gleam=0.;
   if(wet&&!frozen){
     p+=ray*air;
     if(air>0.){
       vec2 dir=p.xz/(length(p.xz)+.002);
       float crest=exp(-abs(length(p.xz)-.068)*283.);
       float phase=length(p.xz)*337.-surface.x*333.;
       up=normalize(up+vec3(dir.x,0.,dir.y)*(.122*crest+.034*pour*sin(phase)));
       gleam=pow(1.-clamp(-dot(ray,up),0.,1.),4.);
       ray=refract(ray,up,.739);
     }
     travel=span(p,ray);
     nearCube=cube(p,ray,normal,hit);
     frozen=iceCentre.y<.25&&nearCube.y>max(nearCube.x,0.)&&nearCube.x<travel;
   }
   vec3 back=p+travel*ray;
   float heel=1.-smoothstep(.018,.022,back.y);
   float side=atan(back.x,back.z+.00001);
   float flutes=cos(20.*side+.074*sin(p.y*79.));
   float band=smoothstep(.43,.98,abs(flutes))*(1.-smoothstep(.026,.087,back.y))*smoothstep(.021,.054,length(back.xz));
   float caustic=exp(-abs(length(back.xz)-.064)*281.)*heel;
   vec3 wallNormal=normalize(vec3(back.x,-.002,back.z));
   vec3 bent=refract(ray,-wallNormal,wet?1.354:1.01);
   if(dot(bent,bent)<.39)bent=reflect(ray,wallNormal);
   bent=mix(bent,vec3(ray.x,abs(ray.y),ray.z),heel);
   vec3 bounce=lights(normalize(bent+.062*band*vec3(flutes,0.,sin(20.*side))));
   // The thick heel sees the dark ring on the coaster. Only the facets
   // facing a lamp should throw an amber caustic back into the bowl.
   float gather=smoothstep(-.52,.89,dot(bent,vec3(-.77,.52,-.37)));
   float heelLight=mix(1.,.09+.34*band+.27*gather,heel);
   vec3 amber=(vec3(.283,.087,.009)*(.55+.47*band)+bounce*(.55+.49*band))*heelLight;
   amber+=vec3(1.21,.464,.079)*(.06*heel+.48*caustic+.197*band)*(.19+.81*gather);
   if(frozen){
     vec3 block=ice(V,ray,normal,hit,nearCube.y-nearCube.x,overIce);
     float through=clamp((nearCube.y-nearCube.x)*31.,0.,1.);
     amber=mix(amber,block,.42+.56*through);
     travel=overIce?0.:max(0.,nearCube.x);
   }
   vec3 colour=amber;
   if(wet&&!overIce){
     colour*=exp(-travel*vec3(9.21,24.9,49.4));
     colour+=vec3(.032,.006,.002);
     colour+=lights(reflect(-V,up))*(.011+.42*gleam);
   }
   float rim=pow(1.-clamp(dot(N,V),0.,1.),4.);
   float opacity=1.;
   if(!wet&&!frozen){
     // The ray has crossed the air above the drink and reaches the dry
     // back wall. Use the filtered refraction here too. Letting the sharp
     // background show through would put the shelf on the focal plane.
     vec3 through=normalize(bent-.055*wallNormal);
     float hand=max(palm(through,leftHand),palm(through,rightHand));
     vec3 passing=mix(room(through,2.64),vec3(.382,.144,.066),hand);
     float ridge=exp(-abs(back.y-.173)*946.);
     vec3 glint=lights(reflect(through,wallNormal));
     colour=mix(passing+.029*glint,amber,.083+.46*heel);
     colour+=ridge*(vec3(.348,.212,.113)+.42*glint);
     // Keep the actual falling stream visible through the near wall.
     opacity=.151+.749*smoothstep(.111,.132,surface.x);
   }
   if(!openTop){
     float base=1.-smoothstep(.011,.023,point.y);
     float lip=smoothstep(.17,.1745,point.y);
     float foot=exp(-abs(point.y-.0165)*758.)+.54*exp(-abs(point.y-.005)*616.);
     float meniscus=exp(-abs(dot(up,point)-surface.x)*845.);
     float edge=max(lip,max(meniscus,.7*foot));
     vec3 image=lights(reflect(-V,cap));
     vec3 glints=image*(.108+.78*rim+.459*edge+.132*abs(flute)+.61*bead);
     float beadLight=pow(max(0.,dot(cap,normalize(V+vec3(-.72,.984,-.386)))),49.);
     float prism=pow(max(0.,dot(cap,normalize(V+vec3(.61,-.67,.13)))),22.);
     colour*=1.-.54*bead;
     colour+=bead*(vec3(2.24,1.86,1.38)*beadLight+vec3(.91,.526,.271)*prism);
     colour+=chill*vec3(.014,.019,.024);
     colour=colour*(1.-.75*rim)*(1.-.42*edge)+glints;
     colour+=vec3(1.,.79,.44)*(.104*edge+.083*rim+.072*base*band);
     colour=mix(colour,glints*.89+.278*bounce*(.094+band)+vec3(.053,.024,.011)*(.73+foot),base);
     colour*=1.-.468*(1.-smoothstep(.012,.044,point.y))*(1.-.88*abs(flute));
     colour*=.16+.84*smoothstep(.001,.007,point.y);
     opacity=clamp(opacity+.73*rim+.48*edge+glints.r+bead*.51,0.,1.);
   }
   // The counter blocks the ceiling pendants on the way down.
   colour*=.026+.974*smoothstep(.74,1.075,roomPoint.y);
   gl_FragColor=vec4(colour,opacity);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export function tumblers(T,hands,...places){
 return glasses(T,places,shot,hands,[-3.119,1.181,-.693],[-3.922,1.473,-.92],[-2.33,2.861,-.74],[-3.48,2.642,-.74])
}

export function icedTea(T,counter,uniforms,hand){
 const parent=new T.Group();parent.name='Agua fresca';
 parent.position.set(-.618,1.0702,-5.166);
 parent.scale.setScalar(.702);counter.add(parent);
 const [fill]=glasses(T,[parent],{session:uniforms.barMap.value,clarity:uniforms.barReady},[hand,new T.Vector3()],[-.618,1.137,-5.166],
   [-.628,1.881,-5.248],[-1.82,1.881,-5.248],[-1.17,1.979,-7.56],true);
 fill(.99,-.087,false);
 return time=>{
   if(time<2.1)fill(.99,.53*Math.sin(15.98*time)*Math.exp(-2.5*time)*Math.min(1,Math.max(0,2-time)*4)-.087,false)
 }
}
function glasses(T,places,source,hands,origin,bulb,shade,can,dining=false){
 const profile=[[0,.001],[.067,.001],[.072,.002],[.073,.004],[.073,.011],
   [.072,.018],[.077,.169],[.077,.173],[.076,.175],[.074,.175],[.072,.174],
   [.0715,.172],[.0705,.172],[0,.172]];
 const shape=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96);
 const clarity=dining?source.clarity:{value:0};
 const session=dining?source.session:streetPlate(T,source,new T.Texture(),()=>{clarity.value=1});
 session.wrapS=T.RepeatWrapping;
 const position=v=>({value:new T.Vector3(...v)});
 const uniforms={session:{value:session},clarity,probeEye:position(origin),bulbAt:position(bulb),
   shadeAt:position(shade),canAt:position(can),leftHand:{value:hands[0]},rightHand:{value:hands[1]}};
 return places.map(parent=>glassAt(T,parent,shape,uniforms,dining))
}

// The glasses share the same cut and reflection, but the drink left on
// the bar can have melted ice while the next one is still being poured.
function glassAt(T,parent,shape,uniforms,dining){
 const surface=new T.Vector2(),iceCentre=new T.Vector3(),iceAxes=new T.Matrix3();
 const turn=new T.Euler(),matrix=new T.Matrix4(),pour={value:0};
 const vessel=new T.ShaderMaterial({
   defines:dining?{DINING:1}:{},
   uniforms:{...uniforms,pour,surface:{value:surface},iceCentre:{value:iceCentre},iceAxes:{value:iceAxes}},
   // The reflection, ice and liquid have already been resolved inside
   // the vessel. Focus on the glass itself, not the wall behind it.
   transparent:true,depthWrite:true,
   vertexShader:`
     varying vec3 point,roomPoint,slope;
     void main(){
       point=position;slope=normal;
       roomPoint=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(roomPoint,1.);
     }`,
   fragmentShader:crystal
 });
 vessel.userData.finish='tumbler';
 const glass=new T.Mesh(shape,vessel);glass.renderOrder=2;parent.add(glass);
 return (amount,rock,melted)=>{
   pour.value=Math.sin(amount*Math.PI);
   surface.set(.022+.109*amount,.081*rock+.016*pour.value*Math.sin(amount*22.4));
   iceCentre.set(.004,melted?1:.061+.043*amount+.006*rock,-.02*rock-.007*pour.value);
   turn.set(.197-.303*rock-.073*pour.value,.391+.224*amount,.129+.105*rock+.029*pour.value*Math.sin(amount*15.7));
   iceAxes.setFromMatrix4(matrix.makeRotationFromEuler(turn))
 }
}

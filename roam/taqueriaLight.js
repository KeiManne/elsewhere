import {pendant} from './pendant.js';
import {votives} from './turntable.js';
import kitchen from './surfaces/comal.webp';
import clay from './surfaces/fired.webp';
import pass from './surfaces/ice-tea.webp';
import {reliefMap} from './relief.js';
import timber from './surfaces/joinery.jpg';
import plaster from './surfaces/clay.jpg';
import steel from './surfaces/inox.webp';
import {probeGLSL} from './roomLight.js';
import {wallVertex,volume} from './officeChart.js';
import {streetPlate} from './streetPlate.js';

// Bake the pools of light and colour bleeding once. A moving hand,
// a bottle and the cook still sample the room at their own position.
const vertexShader=volume+wallVertex().replace('wall=n;',`
 wall=n;
 roomIrradiance=studioReady>.5?sampleLoft(point,n):vec3(.62,.44,.318);
`);
export const reflections=probeGLSL+`
 uniform sampler2D barMap;
 uniform float barReady;
 const vec3 passEye=vec3(-.618,1.137,-5.166);
 float grain(vec2 v){
   vec3 a=fract(v.xyx*vec3(.1099,.11369,.13787));
   a+=dot(a,a.yzx+19.19);
   return fract((a.x+a.y)*a.z);
 }
 float edge(float x,float w,float b){return 1.-smoothstep(w,w+b,abs(x));}
 // The plates and the beaten steel reflect the pass, pendant lamps
 // and the cook as she moves. Keep directions in restaurant space.
 vec3 kitchenReflection(vec3 p,vec3 r,float blur){
   vec3 c=mix(vec3(.073,.047,.033),vec3(.302,.212,.168),smoothstep(-.16,.71,r.y));
   vec3 hood=p+r*((-7.53-p.z)/min(-.028,r.z));
   vec3 front=p+r*((-5.248-p.z)/max(.028,r.z));
   float light=smoothstep(.77,1.38,p.y)*edge(hood.y-1.993,.033,.08+blur)*edge(hood.x-.32,2.35,.34)*smoothstep(0.,.2,-r.z);
   c+=vec3(5.9,4.616,3.361)*light;
   float behind=smoothstep(.12,.44,r.z)*smoothstep(-1.36,.2,-5.248-p.z);
   c+=vec3(.77,.479,.276)*behind*edge(front.y-1.08,.076,.11+blur);
   float post=mod(front.x+3.608,1.192)-.596;
   float pendant=edge(post,.118,.069+blur)*edge(front.y-1.986,.137,.113+blur);
   float cord=edge(post,0.,.02+blur*.23)*smoothstep(2.05,2.3,front.y);
   c*=1.-behind*.83*max(max(cord,pendant),edge(front.x-.225,.149,.096+blur));
   c+=vec3(2.36,1.504,.879)*behind*edge(front.y-1.893,.016,.032+blur*.58)*edge(post,.107,.044+blur*.42)/(1.+blur*12.);
   // The dark beams break up the light in the wavy return of the hood.
   vec3 rear=p+r*((-4.49-p.z)/max(.028,r.z));
   float stool=mod(rear.x+3.283,.703)-.351;
   float face=1.-smoothstep(1.563,1.85,rear.y+.74*abs(stool));
   c*=1.-.82*behind*max(edge(rear.y-2.532,.11,.13),face*edge(stool,.114,.205));
   c+=vec3(.086,.128,.224)*behind*edge(rear.x+3.51,.16,.228);
   vec3 q=p+r*((-6.357-p.z)/max(.028,r.z));
   c*=1.-.76*behind*edge(q.x-cook,.17,.21+blur)*(1.-smoothstep(1.59,1.94,q.y+.41*abs(q.x-cook)));
   return c;
 }
`;

const fragmentShader=`
 varying vec3 point,wall,albedo,cushion,roomIrradiance;
 varying vec2 patchUV;
 uniform sampler2D atlas,wood,plaster,steel,fired;
 uniform float firedReady;
 uniform float kind,ready,clock,cook,sizzle;
 uniform vec3 loaded,served;
 ${reflections}
 ${pendant}
 void main(){
   vec3 p=point,n=normalize(wall),eye=normalize(cameraPosition-point);
   if(dot(n,eye)<0.)n=-n;
   vec3 a=abs(n);
   vec2 uv=a.y>.704?p.xz:a.x>.695?p.zy:p.xy;
   vec3 c=albedo;
   vec3 light=roomIrradiance;
   if(ready>.5&&(patchUV.x>0.||cushion.r>=0.)){
     vec3 q=cushion.r>=0.?cushion:texture2D(atlas,patchUV).rgb;
     light=q*q*5.;
   }
   float g=0.,shine=.0,wear=0.;
   vec3 v=vec3(0.);
   if(kind==1.){
     vec2 st=p.y>1.16?uv.yx:uv;
     vec3 t=texture2D(wood,st*vec2(.46,1.91)).rgb;
     c*=mix(vec3(1.),.219+1.39*t,loaded.x);
     shine=.051;
   }else if(kind==2.){
     vec2 q=uv/vec2(1.063,.874);
     vec4 t=texture2D(steel,q)-.5;
     vec4 wipe=texture2D(steel,uv*vec2(.363,1.69)-.23);
     wear=loaded.z*clamp(.39+1.69*t.a+.89*t.r+.27*wipe.r,0.,1.);
     c*=1.+loaded.z*(.781*t.r+.32*(wipe.r-.5));
     v.xz=.008*sin(p.zx*9.6+p.xz*6.42)+.021*loaded.z*t.gb;
     v.x+=.007*sin(p.x*36.+.41*cos(12.*p.y))+.014*sin(p.x*14.);
     v.y=.013*sin(p.y*13.+p.x*1.9)+.016*loaded.z*t.b+.002*sin(p.y*198.)+.009*cos(p.x*25.+p.y*4.);
     v.y+=.037*sin(p.x*6.+2.8*cos(p.y*3.81))*sin(7.*p.y);
     shine=.61;
   }else if(kind==3.||kind==4.||kind==5.){
     vec3 t=texture2D(plaster,uv*.567).rgb;
     vec3 m=texture2D(plaster,uv*2.772).rgb;
     g=grain(floor(uv*613.))-.5;
     float detail=.573*t.r+.427*m.r;
     c*=1.+loaded.y*((detail-.504)*2.3+g*.124);
     if(kind==3.){
       // The plaster scan packs height in red and tangent normals in GB.
       // Raking light picks up the trowel ridges on both walls.
       vec3 rake=texture2D(plaster,uv*vec2(1.22,1.52)+.048*t.gb).rgb;
       vec2 ridges=t.gb*1.36+m.gb*.87+rake.gb*1.24-1.735;
       float stain=smoothstep(.606,.921,albedo.r+.23*rake.r);
       float chip=1.-smoothstep(.281,.312,albedo.r+.124*detail+.035*g);
       float fleck=grain(floor(uv*193.));
       c*=1.+loaded.y*((rake.r-.521)*1.91+.22*g-.23*chip*fleck-.078*stain);
       light*=1.+loaded.y*clamp(dot(ridges,vec2(.49,.918)), -.4,.44);
       light*=.49+.51*smoothstep(.041,.817,p.y);
     }else{
       vec2 st=(uv+vec2(.275,.34))/(kind==4.?vec2(.61,.617):vec2(.901,.468));
       float width=max(.003,max(fwidth(st.x),fwidth(st.y)));
       float dist=min(.5-abs(fract(st.x)-.5),.5-abs(fract(st.y)-.5));
       float crack=smoothstep(.0001,.002+width,dist);
       c*=.862+.309*grain(floor(st))+.58*g;
       if(kind==5.)c*=.38+.62*crack+.435*g;
       else{
         c+=.047*(1.-crack);
         shine=.037;
       }
     }
   }else if(kind==6.){
     // Quarry tiles with pale joints and a shallow bevel to each glaze.
     vec2 unit=uv/.114;
     vec4 glaze=texture2D(fired,vec2(unit.x,-unit.y)*.2)-.5;
     vec2 tile=fract(unit)-.5;
     vec2 dist=.5-abs(tile);
     vec2 feather=max(fwidth(unit),vec2(.006));
     vec2 cut=smoothstep(vec2(.006),.01+feather,dist);
     float joint=1.-min(cut.x,cut.y);
     float fired=grain(floor(unit));
     c*=.556+.35*fired+.095*grain(floor(unit*88.));
     c=mix(c,vec3(.214,.128,.094),.58*joint);
     vec2 face=sign(tile)*(.77-.77*smoothstep(.0,.048,dist));
     vec2 curve=.022*tile+.104*face+.006*sin(unit*7.+13.*fired);
     // The scan provides the broken edges, pores and joints. Let it
     // replace the fallback grid as a unit, including the specular lobe.
     vec3 kiln=vec3(.27,.068,.038)*max(.134,.711+glaze.r*1.73);
     kiln*=vec3(1.+.084*sin(unit.x*2.11+glaze.r),.87+glaze.r,.78+glaze.r);
     float grout=clamp((glaze.a-.103)*3.,0.,1.);
     kiln=mix(kiln,vec3(.195,.126,.079)*(.871+.685*glaze.r),grout*.76);
     c=mix(c,kiln,firedReady);
     curve=mix(curve,glaze.gb*vec2(.369,-.369),firedReady);
     v=a.y>.704?vec3(curve.x,0.,curve.y):a.x>.695?vec3(0.,curve.y,curve.x):vec3(curve,0.);
     wear=clamp(.255+glaze.a*2.-glaze.r*.62,0.,1.)*firedReady;
     shine=mix(.164-.116*joint,.203-.158*wear,firedReady);
   }else if(kind==7.)shine=.224;
   else if(kind==8.)c*=.618+.78*grain(floor(uv*532.));
   float contact=.59+.41*smoothstep(0.,.32,p.y);
   if(kind==6.&&n.y>.9&&abs(p.y-1.067)<.01){
     // Contact follows the plate from the pass. A plate in the air casts
     // a broader, lighter shadow and catches the pendant on the near rim.
     float h=served.y-1.067;
     vec2 delta=p.xz-served.xz+vec2(.121,-.16)*h;
     float tray=1.-smoothstep(.115,.155+.76*max(h,0.),length(delta));
     float tumbler=1.-smoothstep(.033,.071,length((p.xz-vec2(-.615,-5.16))*vec2(1.,.806)));
     float rack=length(max(vec2(0.),abs(p.xz-vec2(-.827,-5.534))-vec2(.151,.089)));
     if(abs(p.x+.827)<.866)contact*=1.-.394*cover(p,n);
     contact*=1.-max(.82*tray/(1.+14.*max(h,0.)),max(.681*tumbler,.774*edge(rack,0.,.041)));
   }
   if(kind==7.||kind==8.||kind==0.){
     vec2 d=p.xz-served.xz;
     if(dot(d,d)<.0191&&abs(p.y-served.y)<.09){
       float under=1.-smoothstep(.026,.067,length(d*vec2(.617,1.)));
       contact*=.676+.324*smoothstep(.008,.046,p.y-served.y);
       contact*=1.-.64*under*(1.-smoothstep(.005,.037,p.y-served.y));
     }
   }
   // Subtle warm under-counter toe-kick floor bounce lifts bar stools and
   // lower floor out of crushed black while keeping the upper room untouched.
   float toeHeight=1.-smoothstep(.16,.96,p.y);
   float toeBand=smoothstep(-5.65,-4.92,p.z)*(1.-smoothstep(-4.35,-2.45,p.z))*smoothstep(-3.85,-3.1,p.x)*(1.-smoothstep(2.45,3.55,p.x));
   float toeKick=toeHeight*(.38+.62*toeBand);
   vec3 col=c*(vec3(.024,.018,.021)+light+vec3(.06,.038,.021)*toeKick)*contact;
   vec3 norm=normalize(n+v);
   vec3 r=reflect(-eye,norm);
   float rim=1.-clamp(dot(norm,eye),0.,1.);
   if(shine>0.){
     vec3 sky=kitchenReflection(p,r,kind==2.?.448:.03);
     if(kind==2.){
       float brushed=grain(floor(uv*vec2(13.,1746.)))-.5;
       float sheen=1.51+wear*1.93;
       vec3 image=fromProbe(barMap,p-passEye,r,sheen);
       // The folds along the steel scatter vertical streaks of the pendants.
       vec3 band=normalize(vec3(r.x,r.y+.026,r.z));
       image+=fromProbe(barMap,p-passEye,band,sheen+1.17)*.718;
       vec3 polish=mix(sky,image*.59+.428*sky,barReady);
       // The continuous strip below the hood reflects as a streak,
       // widening toward the top of each slightly bowed panel.
       float hot=exp(-pow(abs(r.y-.266-.118*sin(3.7*p.y))*(13.4-4.1*wear),2.));
       float stripe=.72+.28*sin(8.446*p.x+2.08*r.y);
       float gloss=mix(.236,.654,stripe)*(.66+.34*smoothstep(-.22,.87,r.y));
       float coal=exp(-abs(p.x+1.931)*2.1-abs(p.y-1.576)*2.27);
       float backWall=smoothstep(6.93,7.46,-p.z);
       polish*=mix(.83,gloss,backWall);
       polish+=backWall*(vec3(2.19,1.95,1.67)*hot*stripe*max(.0,r.z)+vec3(.637,.109,.017)*coal);
       col=col*(.075+.093*wear)+c*(polish*(.78-.307*wear)+.021+.031*brushed);
     }
     else if(kind==6.){
       vec3 toLight=normalize(vec3(-.628,1.891,-5.248)-p);
       vec3 toLeft=normalize(vec3(-1.82,1.891,-5.248)-p);
       float hotspot=smoothstep(.972,.991,max(dot(r,toLight),dot(r,toLeft)));
       vec3 span=p-passEye;
       vec3 back=fromProbe(barMap,span,r,1.34+wear*3.87);
       float fade=barReady*(1.-smoothstep(.75,2.1,length(span)));
       sky=mix(sky,back,fade);
       sky+=vec3(5.,3.616,2.236)*hotspot;
       col+=sky*shine*(.344+rim*rim*1.48)*contact;
     }else col+=sky*shine*(.19+rim*rim*1.94);
   }
   if(kind==7.&&toeKick>.001)col+=vec3(.018,.011,.006)*toeKick*(.28+rim*rim*1.1)*contact;
   if(kind==4.)col+=vec3(.0064,.0041,.00235);
   if(sizzle>.001&&(kind==6.||kind==7.)&&p.z>-5.76&&p.z<-4.86&&abs(p.x+.827)<.86&&p.y>1.&&p.y<1.38){
     float nearCounter=(1.-smoothstep(.16,.84,abs(p.x+.827)))*(1.-smoothstep(.14,.48,abs(p.z+5.34)));
     col+=c*vec3(.15,.072,.024)*sizzle*nearCounter;
   }
   if(kind==9.){
     float flicker=.978+.028*sin(clock*8.17+point.x)+.022*sin(clock*14.28+point.z);
     col=c*(c.r>.96?6.:1.3)*flicker;
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`;

// A few crossed wisps above the two pots and the griddle, and the amber
// scattering around individual candles. Sample the air along the sightline
// on each billboard. There is no exposure pulse on the rest of the room.
function vapour(T,root,clock,tables,served,heat,sizzle){
 const vertexShader=`
 uniform vec3 served;
 varying vec2 pos;
 varying float candle,seed;
 void main(){
   vec4 origin=instanceMatrix[3];
   if(instanceMatrix[2].z<0.)origin.xyz+=served;
   vec4 at=modelViewMatrix*origin;
   seed=instanceMatrix[3].x*2.72+instanceMatrix[3].z;
   pos=2.*position.xy;
   candle=step(.2,instanceMatrix[2].z)-step(instanceMatrix[2].z,0.);
   at.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   gl_Position=projectionMatrix*at;
 }`;
 const fragmentShader=`
 uniform float clock,heat,sizzle;
 varying vec2 pos;
 varying float candle,seed;
 void main(){
   float t=clock+seed;
   float y=(1.+pos.y)*.5;
   float fall=dot(pos,pos);
   float a;
   if(candle>.5){
     a=(.932+.081*sin(8.41*t)+.044*sin(11.957*t))*exp(-6.*fall)/(.117+fall);
   }else{
     float boost=candle<0.?1.:1.+.62*sizzle;
     float h=y*7.1-t*(2.626+.48*sizzle*(1.-abs(candle))),shape=pos.x*5.+sin(h*.608+seed+y*1.7)*y;
     float curl=sin(h+.834*sin(1.7*h+shape));
     float x=shape+curl*(.47+.916*y)+.414*sin(3.*h+shape);
     a=exp(-x*x/(.68+3.309*y))*sin(y*3.14159)*(1.-y)*(.25+.116*cos(h+shape))*boost;
   }
   if(candle<0.)a*=.224*heat;
   vec3 steam=mix(vec3(.716,.628,.52),vec3(.92,.66,.44),smoothstep(.65,0.,y)*(.35+.55*sizzle)*(1.-abs(candle)));
   vec3 c=candle>.5?vec3(.133,.049,.008):steam;
   gl_FragColor=vec4(c,a*(1.-smoothstep(.83,1.,abs(pos.x))));
   #include <colorspace_fragment>
 }`;
 const fog=new T.ShaderMaterial({uniforms:{clock,served,heat,sizzle},vertexShader,fragmentShader,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),fog,21+votives.length);
 const matrix=new T.Matrix4();
 let i=0;
 const add=(x,y,z,w,h,glow)=>mesh.setMatrixAt(i++,matrix.makeScale(w,h,glow?1:.1).setPosition(x,y,z));
 for(const x of [-1.982,-1.23,.709,1.138])for(const s of [-1,1])add(x+.069*s,x<0?1.635:1.53,x<0?-8.067:-7.818,.638,.703+s*.082,false);
 for(const x of [1.66,2.14])for(const s of [-1,1])add(x+.055*s,1.46,-7.94+.04*s,.52,.62+s*.07,false);
 for(const s of [-1,1])mesh.setMatrixAt(i++,matrix.makeScale(.118,.167+s*.014,-.1).setPosition(.026*s,.119,.005*s));
 for(const z of tables)add(4.459,.79,z,.431,.493,true);
 for(let k=0;k<4;k++)add(-4.214,1.188,-2.083-k*.759,.447,.548,true);
 for(const [x,h] of votives)add(x,1.079+h,-5.273,.213,.263,true);
 root.add(mesh)
}

function laundry(T){
 const canvas=document.createElement('canvas');
 canvas.width=448;canvas.height=448;
 const p=canvas.getContext('2d');
 p.textAlign='center';p.fillStyle='#fff';
 p.font='900 65px Georgia,serif';
 p.fillText('Taquería',224,119);
 p.font='900 66px Georgia,serif';
 p.fillText('Sin Nombre',224,178);
 p.font='bold 33px Helvetica,Arial,sans-serif';
 p.fillText('MELBOURNE',224,396);
 for(let j=-1;j<=1;j+=2){
   p.beginPath();p.moveTo(224+j*18,57);
   p.bezierCurveTo(224+j*46,32,224+j*86,77,224+j*133,61);
   p.quadraticCurveTo(224+j*115,81,224+j*24,68);p.fill()
 }
 const print=new T.CanvasTexture(canvas);
 print.anisotropy=4;
 return print
}

export function kitchenLight(T){
 const heat={value:0},sizzle={value:0},served={value:new T.Vector3(0,0,0)},loaded={value:new T.Vector3()},clock={value:0},cook={value:-.683};
 function grain(url,key){
   const map=streetPlate(T,url,new T.Texture(),()=>loaded.value[key]=1);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return {value:map}
 }
 const wood=grain(timber,'x'),stone=grain(plaster,'y'),metal=grain(steel,'z');
 const ready={value:0},atlas={value:streetPlate(T,kitchen,new T.Texture(),()=>ready.value=1)};
 atlas.value.userData.exact=true;atlas.value.generateMipmaps=false;atlas.value.minFilter=T.LinearFilter;
 const fired=reliefMap(T,atlas,clay),environment=reliefMap(T,atlas,pass);
 const paints=[];
 function paint(kind){
   if(paints[kind])return paints[kind];
   const material=new T.ShaderMaterial({
     userData:{studio:kind!==9},vertexColors:true,side:T.DoubleSide,vertexShader,fragmentShader,
     lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),wood,plaster:stone,steel:metal,fired:{value:fired.plate},firedReady:fired.loaded,
       barMap:{value:environment.plate},barReady:environment.loaded,loaded,served,ready,atlas,clock,cook,sizzle,kind:{value:kind},studioVolume:atlas,studioReady:ready}
   });
   material.defaultAttributeValues.patchPoint=[0,0];
   for(const attr of ['chart0','chart1','chart2'])material.defaultAttributeValues[attr]=[0,0,0,0];
   return paints[kind]=material
 }
 const seen=new WeakSet();
 const props=new T.MeshStandardMaterial({roughness:.69});
 function cast(root,tables){
   const imprint=laundry(T);
   root.traverse(o=>{
     if(o.isInstancedMesh&&o.material.isMeshBasicMaterial&&!o.material.map){
       o.material.dispose();o.material=props
     }
     const m=o.material;
     if(!m?.isMeshStandardMaterial||seen.has(m))return;
     seen.add(m);
     const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
     m.defines={...m.defines,INTERIOR_PORTRAIT:1};
     m.imprint=imprint;
     // The tips follow the shoulders. Undo the head turn gradually
     // below the nape, on the same mesh and program as the other diners.
     const nape=o.geometry.attributes.muscle&&!m.defines.CHIEFS_PORTRAIT;
     m.customProgramCacheKey=()=>key+(nape?'-diner':'-kitchen');
     m.onBeforeCompile=(s,renderer)=>{
       prior.call(m,s,renderer);
       s.uniforms.studioVolume=atlas;s.uniforms.studioReady=ready;
       s.uniforms.imprint={value:imprint};
       s.uniforms.tableTime=clock;
       s.uniforms.candleZ={value:new T.Vector3(...tables)};
       s.uniforms.shirtPattern={value:m.userData.fabric||0};
       if(nape){
         const rest=new T.Matrix3(),turn=new T.Matrix4();
         s.uniforms.nape={value:rest};
         m.onBeforeRender=()=>rest.setFromMatrix4(turn.makeRotationFromQuaternion(o.parent.quaternion)).transpose();
         s.vertexShader='uniform mat3 nape;\n'+s.vertexShader.replace('#include <defaultnormal_vertex>',`
           float fall=smoothstep(.085,.121,position.z)*(1.-smoothstep(-.099,.102,position.y));
           objectNormal=mix(objectNormal,nape*objectNormal,fall);
           #include <defaultnormal_vertex>
         `).replace('#include <project_vertex>',`
           transformed=mix(transformed,nape*transformed,fall);
           #include <project_vertex>
         `)
       }
       s.vertexShader='varying vec3 diningPoint,clothPoint;\n'+volume+s.vertexShader.replace('#include <project_vertex>',`
         #include <project_vertex>
         vec4 here=vec4(transformed,1.);
         #ifdef USE_INSTANCING
           here=instanceMatrix*here;
         #endif
         vec3 n=inverseTransformDirection(transformedNormal,viewMatrix);
         clothPoint=position;diningPoint=(modelMatrix*here).xyz;
         roomIrradiance=studioReady>.5?sampleLoft(diningPoint,n):vec3(.65,.487,.373);
       `);
       s.fragmentShader='uniform float tableTime;uniform vec3 candleZ;uniform sampler2D imprint;uniform float shirtPattern;varying vec3 diningPoint,roomIrradiance,clothPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
         {
         float velvet=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
         vec3 bounce=roomIrradiance/(.9+.16*roomIrradiance);
         vec3 shade=vec3(1.,.806,.636);
         // The lamps graze shoulders, leaving knees and the backs of
         // shirts in the shadow below the counter.
         float audience=smoothstep(-5.39,-4.918,diningPoint.z);
         float knee=smoothstep(.36,1.193,diningPoint.y+.388*step(3.58,diningPoint.x));
         float fill=1.-audience*(.636-.373*knee);
         vec3 behind=inverseTransformDirection(normal,viewMatrix);
         float edge=pow(max(dot(behind,vec3(0.,.496,-.867)),0.),2.);
         float weave=1.+.013*sin(clothPoint.y*646.)+.011*cos(clothPoint.x*523.);
         vec3 dye=diffuseColor.rgb;
         if(shirtPattern>0.&&clothPoint.y>.047&&clothPoint.y<.577&&clothPoint.z>.055){
           vec2 uv=clothPoint.xy+vec2(.007*sin(47.*clothPoint.y),.009*cos(27.*clothPoint.x));
           if(shirtPattern==1.){
             dye=mix(dye,vec3(.32,.491,.611),smoothstep(.289,.37,clothPoint.y)*smoothstep(.025,.111,dye.r-dye.b));
             float rumple=sin(61.*uv.y+9.*uv.x+3.31*sin(15.*uv.x))+.47*cos(133.*uv.y-34.*uv.x);
             dye*=.989+.146*rumple;
             vec2 back=uv/vec2(.314,.395)+vec2(.5,-.368);
             float ink=texture2D(imprint,clamp(back,.001,.999)).a;
             dye*=1.-.826*ink;
           }else if(shirtPattern==4.){
             // Screen-printed sun sinking behind the sea.
             vec2 q=uv-vec2(0.,.342);
             float r=length(q);
             float disk=1.-smoothstep(.095,.099,r);
             float ink=step(0.,q.y)*step(.285,fract(6.366*atan(q.y,q.x)))*smoothstep(.088,.11,r)*(1.-smoothstep(.115,.128,r));
             dye=mix(dye,vec3(.093,.073,.061),ink);
             dye=mix(dye,q.y>0.?vec3(.453,.089,.016):vec3(.036,.143,.126),disk*(q.y>0.?1.:step(.47,fract((q.y+q.x*.07)*61.))));
           }else{
             vec2 grid=abs(fract(uv*(shirtPattern==8.?26.:38.))-.5);
             vec2 band=1.-smoothstep(vec2(.063),vec2(.136)+fwidth(uv)*19.,grid);
             dye*=.801+.218*(band.y+band.x);
             if(shirtPattern==8.)dye+=vec3(.071,.043,.028)*max(band.x,band.y);
           }
         }
         vec3 room=dye*weave*(bounce*.68+vec3(.066,.047,.037));
         // The left pendant is in the static bake. Replace a share of
         // its diffuse light where the arm and face cast moving shadows.
         float key=1.-smoothstep(.52,1.1,length(diningPoint-vec3(-.83,1.48,-5.85)));
         vec3 fromHood=normalize(vec3(.03,2.13,-7.52)-diningPoint);
         float rimLight=smoothstep(-.27,.62,dot(behind,fromHood));
         vec3 cooling=vec3(.63,.766,.93)*rimLight;
         vec3 fringe=velvet*(.172*cooling+.019*shade);
         outgoingLight=fill*(room*(1.-.34*key)+(.117+.57*key)*outgoingLight
           +key*(dye*.384*cooling+fringe)+.017*velvet*shade);
         outgoingLight+=audience*knee*(.288*edge*diffuseColor.rgb+.086*velvet)*shade;
         // Subtle warm under-counter toe-kick floor bounce lifts diners'
         // lower legs, knees and shoes out of crushed black below y ~ 0.94.
         float toeHeight=1.-smoothstep(.14,.94,diningPoint.y);
         float toeBand=smoothstep(-5.65,-4.92,diningPoint.z)*(1.-smoothstep(-4.35,-2.45,diningPoint.z))*smoothstep(-3.85,-3.1,diningPoint.x)*(1.-smoothstep(2.45,3.55,diningPoint.x));
         float toeKick=audience*toeHeight*(.42+.58*toeBand);
         float lowLift=.55+.45*max(0.,-behind.y);
         outgoingLight+=(dye*vec3(.06,.038,.021)+vec3(.0042,.0026,.0014)*(.35+velvet))*toeKick*lowLift;
         if(diningPoint.x>3.4){
           // The nearest votive lights faces and palms from below.
           vec3 dz=candleZ-diningPoint.z;
           float z=abs(dz.x)<abs(dz.y)?dz.x:dz.y;
           if(abs(dz.z)<abs(z))z=dz.z;
           vec3 flame=vec3(4.459-diningPoint.x,.79-diningPoint.y,z);
           float incident=.21+.79*max(0.,dot(normalize(flame),behind));
           float falloff=incident/(.061+dot(flame,flame));
           float flicker=.977+.041*sin(8.17*tableTime+z)+.024*cos(14.28*tableTime);
           outgoingLight+=dye*vec3(.118,.049,.016)*falloff*flicker*smoothstep(.659,.753,diningPoint.y);
         }
         }
         #include <opaque_fragment>
       `)
     }
   })
 }
 return {paint,cast,air:(root,tables)=>vapour(T,root,clock,tables,served,heat,sizzle),heat,sizzle,served:served.value,track(t,x){clock.value=t;cook.value=x}}
}

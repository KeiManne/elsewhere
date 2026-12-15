import kitchen from './surfaces/comal.webp';
import timber from './surfaces/joinery.jpg';
import plaster from './surfaces/lime.jpg';
import steel from './surfaces/steel.jpg';
import {wallVertex,volume} from './officeChart.js';
import {streetPlate} from './streetPlate.js';

// Bake the pools of light and colour bleeding once. A moving hand,
// a bottle and the cook still sample the room at their own position.
const vertexShader=volume+wallVertex().replace('wall=n;',`
 wall=n;
 roomIrradiance=studioReady>.5?sampleLoft(point,n):vec3(.62,.44,.318);
`);
const fragmentShader=`
 varying vec3 point,wall,albedo,cushion,roomIrradiance;
 varying vec2 patchUV;
 uniform sampler2D atlas,wood,plaster,steel;
 uniform float kind,ready,clock,cook;
 uniform vec3 loaded,served;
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
   float g=0.,shine=.0;
   vec3 v=vec3(0.);
   if(kind==1.){
     vec2 st=p.y>1.16?uv.yx:uv;
     vec3 t=texture2D(wood,st*vec2(.46,1.91)).rgb;
     c*=mix(vec3(1.),.219+1.39*t,loaded.x);
     shine=.051;
   }else if(kind==2.){
     vec2 q=uv/vec2(1.08,.69);
     vec3 t=texture2D(steel,q).rgb;
     c*=mix(vec3(1.),.407+t,loaded.z);
     v.xz=.017*sin(p.zx*9.6+p.xz*6.42)+.018*loaded.z*(t.rg-.58);
     v.x+=.013*sin(p.x*36.+.41*cos(12.*p.y))+.023*sin(p.x*14.);
     v.y=.01*sin(p.y*13.+p.x*1.9)+.014*loaded.z*(t.g-.49)+.011*cos(p.x*25.+p.y*4.);
     shine=.61;
   }else if(kind==3.||kind==4.||kind==5.){
     vec3 t=texture2D(plaster,uv*.567).rgb;
     vec3 m=texture2D(plaster,uv*2.772).rgb;
     g=grain(floor(uv*613.))-.5;
     vec3 detail=.551*t+.449*m;
     c*=mix(vec3(1.),.126+1.5*detail+g*.146,loaded.y);
     if(kind==3.){
       float e=texture2D(plaster,uv*.937+detail.xx*.024).r;
       light*=1.-.519*loaded.y*(1.-smoothstep(.22,.443,e));
       c*=.7+.591*t.r+g*.33;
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
     v=a.y>.704?vec3(curve.x,0.,curve.y):a.x>.695?vec3(0.,curve.y,curve.x):vec3(curve,0.);
     shine=.164-.116*joint;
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
   vec3 col=c*(vec3(.024,.018,.021)+light)*contact;
   vec3 norm=normalize(n+v);
   vec3 r=reflect(-eye,norm);
   float rim=1.-clamp(dot(norm,eye),0.,1.);
   if(shine>0.){
     vec3 sky=kitchenReflection(p,r,kind==2.?.448:.03);
     if(kind==2.){
       float brushed=grain(floor(uv*vec2(13.,1746.)))-.5;
       col=mix(col*.242,sky*c*1.169,.503)+c*(.112+.07*brushed);
     }
     else col+=sky*shine*(.19+rim*rim*1.94);
   }
   if(kind==4.)col+=vec3(.0064,.0041,.00235);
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
function vapour(T,root,clock,tables){
 const vertexShader=`
 varying vec2 pos;
 varying float candle,seed;
 void main(){
   vec4 at=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   seed=instanceMatrix[3].x*2.72+instanceMatrix[3].z;
   pos=2.*position.xy;
   candle=step(.2,instanceMatrix[2].z);
   at.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   gl_Position=projectionMatrix*at;
 }`;
 const fragmentShader=`
 uniform float clock;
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
     float h=y*7.1-t*2.626,shape=pos.x*5.+sin(h*.608+seed+y*1.7)*y;
     float curl=sin(h+.834*sin(1.7*h+shape));
     float x=shape+curl*(.47+.916*y)+.414*sin(3.*h+shape);
     a=exp(-x*x/(.68+3.309*y))*sin(y*3.14159)*(1.-y)*(.25+.116*cos(h+shape));
   }
   vec3 c=candle>.5?vec3(.133,.049,.008):vec3(.716,.628,.52);
   gl_FragColor=vec4(c,a*(1.-smoothstep(.83,1.,abs(pos.x))));
   #include <colorspace_fragment>
 }`;
 const fog=new T.ShaderMaterial({uniforms:{clock},vertexShader,fragmentShader,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),fog,15);
 const matrix=new T.Matrix4();
 let i=0;
 const add=(x,y,z,w,h,glow)=>mesh.setMatrixAt(i++,matrix.makeScale(w,h,glow?1:.1).setPosition(x,y,z));
 for(const x of [-1.982,-1.591,.709,1.138])for(const s of [-1,1])add(x+.069*s,x<0?1.635:1.53,x<0?-8.067:-7.818,.638,.703+s*.082,false);
 for(const z of tables)add(4.459,.79,z,.431,.493,true);
 for(let k=0;k<4;k++)add(-4.214,1.188,-2.083-k*.759,.447,.548,true);
 root.add(mesh)
}

export function kitchenLight(T){
 const served={value:new T.Vector3(0,0,0)},loaded={value:new T.Vector3()},clock={value:0},cook={value:-.683};
 function grain(url,key){
   const map=streetPlate(T,url,new T.Texture(),()=>loaded.value[key]=1);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return {value:map}
 }
 const wood=grain(timber,'x'),stone=grain(plaster,'y'),metal=grain(steel,'z');
 const ready={value:0},atlas={value:streetPlate(T,kitchen,new T.Texture(),()=>ready.value=1)};
 atlas.value.generateMipmaps=false;atlas.value.minFilter=T.LinearFilter;
 const paints=[];
 function paint(kind){
   if(paints[kind])return paints[kind];
   const material=new T.ShaderMaterial({
     userData:{studio:kind!==9},vertexColors:true,side:T.DoubleSide,vertexShader,fragmentShader,
     uniforms:{wood,plaster:stone,steel:metal,loaded,served,ready,atlas,clock,cook,kind:{value:kind},studioVolume:atlas,studioReady:ready}
   });
   material.defaultAttributeValues.patchPoint=[0,0];
   for(const attr of ['chart0','chart1','chart2'])material.defaultAttributeValues[attr]=[0,0,0,0];
   return paints[kind]=material
 }
 const seen=new WeakSet();
 const props=new T.MeshStandardMaterial({roughness:.69});
 function cast(root){
   root.traverse(o=>{
     if(o.isInstancedMesh&&o.material.isMeshBasicMaterial&&!o.material.map){
       o.material.dispose();o.material=props
     }
     const m=o.material;
     if(!m?.isMeshStandardMaterial||seen.has(m))return;
     seen.add(m);
     const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
     m.defines={...m.defines,INTERIOR_PORTRAIT:1};
     m.customProgramCacheKey=()=>key+'-kitchen';
     m.onBeforeCompile=(s,renderer)=>{
       prior.call(m,s,renderer);
       s.uniforms.studioVolume=atlas;s.uniforms.studioReady=ready;
       s.uniforms.fabric={value:m.userData.fabric||0};
       s.vertexShader='varying vec3 diningPoint,seam;\n'+volume+s.vertexShader.replace('#include <project_vertex>',`
         #include <project_vertex>
         vec4 here=vec4(transformed,1.);
         #ifdef USE_INSTANCING
           here=instanceMatrix*here;
         #endif
         vec3 n=inverseTransformDirection(transformedNormal,viewMatrix);
         seam=position;diningPoint=(modelMatrix*here).xyz;
         roomIrradiance=studioReady>.5?sampleLoft(diningPoint,n):vec3(.65,.487,.373);
       `);
       s.fragmentShader='uniform float fabric;varying vec3 diningPoint,roomIrradiance,seam;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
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
         float weave=1.+.038*sin(diningPoint.y*676.)+.034*cos(diningPoint.x*518.);
         vec3 dye=diffuseColor.rgb;
         if(fabric>0.&&seam.y>.047&&seam.y<.577&&seam.z>.055){
           vec2 uv=seam.xy+vec2(.007*sin(47.*seam.y),.009*cos(27.*seam.x));
           if(fabric==4.){
             // Screen-printed sun sinking behind the sea.
             vec2 q=uv-vec2(0.,.342);
             float r=length(q);
             float disk=1.-smoothstep(.095,.099,r);
             float ink=step(0.,q.y)*step(.285,fract(6.366*atan(q.y,q.x)))*smoothstep(.088,.11,r)*(1.-smoothstep(.115,.128,r));
             dye=mix(dye,vec3(.093,.073,.061),ink);
             dye=mix(dye,q.y>0.?vec3(.453,.089,.016):vec3(.036,.143,.126),disk*(q.y>0.?1.:step(.47,fract((q.y+q.x*.07)*61.))));
           }else{
             vec2 grid=abs(fract(uv*(fabric==8.?26.:38.))-.5);
             vec2 band=1.-smoothstep(vec2(.063),vec2(.136)+fwidth(uv)*19.,grid);
             dye*=.801+.218*(band.y+band.x);
             if(fabric==8.)dye+=vec3(.071,.043,.028)*max(band.x,band.y);
           }
         }
         vec3 room=dye*weave*(bounce*.724+vec3(.066,.047,.037));
         outgoingLight=fill*(room+.119*outgoingLight+.017*velvet*shade);
         outgoingLight+=audience*knee*(.288*edge*diffuseColor.rgb+.086*velvet)*shade;
         #include <opaque_fragment>
       `)
     }
   })
 }
 return {paint,cast,air:(root,tables)=>vapour(T,root,clock,tables),served:served.value,track(t,x){clock.value=t;cook.value=x}}
}

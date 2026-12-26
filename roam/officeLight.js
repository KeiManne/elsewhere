import {portraitShadow,shadowVertex,shadowFragment} from './portraitShadow.js';
import {fibres,weave} from './fibres.js';
import diffuse from './surfaces/loft.webp';
import {wallVertex,loftVolume} from './officeChart.js';
import timber from './surfaces/joinery.jpg';
import plaster from './surfaces/lime.jpg';
import {streetPlate} from './streetPlate.js';
import {fastlaneDoor,storey,frontage,backWall} from './palms.js';
import {pit} from './pitBay.js';

const base=`
 vec3 loft(vec3 p){return vec3(p.z-${fastlaneDoor.z},p.y-${storey},${frontage}-p.x);}
 float slat(float v,float w,float s){return 1.-smoothstep(w,w+s,abs(v));}
 vec3 lamp(vec3 p,vec3 n,vec3 l,vec3 tint,float edge){
   vec3 delta=l-p;
   return tint*(.16+.84*max(0.,dot(n,normalize(delta))))/(1.+dot(delta,delta)/edge);
 }
 // Trace the mullions and the masonry arches from the surface.
 float arcade(vec2 q,float blur){
   float x=mod(q.x+1.29,2.58)-1.29;
   float awning=slat(length(vec2(x,max(0.,q.y-3.434))),1.066,blur);
   awning*=slat(q.x,6.22,blur)*smoothstep(.37,.37+blur,q.y);
   float frame=max(slat(x,.023,blur),max(slat(q.y-1.678,.02,blur),slat(q.y-3.386,.02,blur)));
   return awning*(1.-.96*frame);
 }
 vec3 upstairs(vec3 p,vec3 n){
   vec3 light=vec3(.091,.086,.082);
   float d=max(.0,-p.z-1.);
   float t=mod(p.x+1.29,2.58)-1.29;
   float facing=.06+.94*clamp(dot(n,normalize(vec3(-t*.39,2.6-p.y,d+.29))),.0,1.);
   float skylight=1./(1.+d*d*.139);
   light+=vec3(.89,.894,1.08)*skylight*(.36+facing+max(0.,n.y*.29));
   light+=vec3(.53,.317,.162)*(1.-smoothstep(.1,8.,d))*max(0.,.32+.19*n.z-.45*n.y);
   float window=arcade(p.xy+vec2(-.374,.56)*d,.027+.016*d);
   light+=vec3(2.92,2.03,1.14)*window*max(0.,dot(n,normalize(vec3(-.374,.56,1.))));
   vec2 north=p.zy+vec2(.21,.205)*(p.x+6.24);
   float glass=slat(north.x+5.104,4.003,.073)*slat(north.y-3.31,1.45,.09);
   glass*=1.-.84*slat(mod(north.x+1.316,.505)-.2525,.02,.048);
   glass*=1.-.85*slat(mod(north.y-1.433,.757)-.3785,.022,.041);
   light+=vec3(2.36,1.48,.836)*glass*max(0.,dot(n,normalize(vec3(-1.,.205,.21))));
   light+=vec3(.23,.275,.343)*(.3+max(.0,-n.x))/(1.+pow(abs(p.x+6.28)*.56,2.));
   for(int j=0;j<2;j++){
     vec3 l=vec3(clamp(p.x,-5.32,-1.45),2.481,-4.18-4.21*float(j));
     light+=lamp(p,n,l,vec3(1.44,.88,.51),1.634);
     light+=lamp(p,n,vec3(clamp(p.x,-3.3,3.3),3.86,-8.81-2.73*float(j)),vec3(.817,.758,.681),3.5);
   }
   return light;
 }
 vec3 stairLights(vec3 p,vec3 n){
   float d=abs(p.z);
   vec3 key=vec3(.081,.061,.051);
   key+=lamp(p,n,vec3(.07,-2.215,.17),vec3(.862,.91,1.06),3.62);
   key+=lamp(p,n,vec3(.26,-1.326,-2.734),vec3(1.81,.996,.481),2.08);
   key+=lamp(p,n,vec3(-.48,-.621,-6.536),vec3(2.5,.927,.33),2.55);
   key+=lamp(p,n,vec3(2.91,1.513,-5.717),vec3(.95,.837,.686),5.);
   float wall=min(abs(abs(p.x)-.746),abs(abs(p.z+6.22)-.746));
   vec2 q=p.x>.786?vec2(p.x-.78,p.y+2.068):vec2(d-2.47,p.y+4.136);
   float light=slat(mod(q.x,.81)-.132,.042,.21)*slat(q.y-.243-q.x*.696,.06,.245);
   key+=light*slat(wall,.038,.236)*vec3(1.92,1.07,.401);
   // The sign sits proud of the fluted wall at the turn.
   vec2 rim=abs(p.xy-vec2(.034,-.532))-vec2(.655,.257);
   float halo=length(max(rim,vec2(0.)));
   key+=vec3(1.68,.704,.178)*exp(-halo*12.)*smoothstep(6.774,6.916,d);
   if(d>6.89){
     float slat=abs(fract((p.x+.726)/.072+.5)-.5);
     key*=.39+.61*(1.-smoothstep(.248,.484,slat));
   }
   // Darken the stair string and the riser just under each projecting lip.
   float riser=abs(fract((p.y+4.136)/.188+.5)-.5);
   float edge=p.x>.786?abs(p.z+6.22):abs(p.x);
   if(d>2.44&&edge<.82){
     key*=1.-.42*smoothstep(.56,.789,edge);
     if(abs(n.y)<.4)key*=.64+.36*smoothstep(.0,.32,riser);
   }
   return key;
 }
`;

const vertexShader=wallVertex('vec3(n.z,n.y,-n.x)');
const fragmentShader=base+`
 varying vec3 point,wall,albedo;
 varying vec2 patchUV;
 varying vec3 cushion;
 uniform sampler2D wood,stone,atlas;
 uniform float ready;
 uniform vec2 loaded;
 uniform float kind;
 uniform vec3 wash;
 float hash(vec2 p){
   vec3 a=fract(vec3(p.xyx)*vec3(.443,.1031,.317));
   a+=dot(a,a.yzx+19.19);
   return fract(a.x*a.y+a.z);
 }
 void main(){
   vec3 p=loft(point),eye=loft(cameraPosition),n=normalize(wall);
   if(dot(n,eye-p)<0.)n=-n;
   vec3 c=albedo;
   vec2 plane=abs(n.y)>.62?p.xz:vec2(abs(n.x)>.6?p.z:p.x,p.y);
   float timberCoat=0.;
   vec3 grit=loaded.y*(texture2D(stone,plane/3.1).rgb-.5);
   c*=1.+.13*grit.r;
   if(kind==4.||kind==1.){
     vec2 q=plane.yx;
     if(kind==4.){
       // End joints never line up across neighbouring boards.
       float course=floor(p.x/.206);
       q=vec2(p.z/2.904+.329*course+.43*hash(vec2(course)),p.x/.206);
       float grade=hash(floor(q));
       vec2 edge=abs(fract(q)-.5),aa=max(fwidth(q)*.58,vec2(.00012));
       vec2 seam=smoothstep(vec2(.49964,.495)-aa,vec2(.49964,.495)+aa,edge);
       c*=(.834+grade*.321)*(1.-.59*max(seam.x,seam.y));
       q=vec2(p.x*1.55,p.z*.59+13.*grade);
     }
     bool stepWood=p.y<-.01;
     if(stepWood){
       bool second=p.x>.783&&p.z< -5.4;
       float across=second?p.z:p.x;
       if(abs(n.y)>.65||abs(n.z)>.65&&p.z> -6.86)
         q=vec2(across*.647,plane.y*1.71+.53*floor((p.y+4.165)/.188));
       else q=vec2(p.y*.63,plane.x*1.42);
       q.y+=hash(floor(plane*4.13))*.004;
     }
     vec3 grain=(texture2D(wood,q).rgb-.5)*loaded.x;
     c*=clamp(1.+1.37*grain.r+.13*grain.b,.38,1.58);
     vec3 slope=abs(n.y)>.62?vec3(grain.g,0.,grain.b):vec3(grain.g,grain.b,grain.g);
     n=normalize(n+(slope-n*dot(n,slope))*.32);
     timberCoat=clamp(.82+.97*grain.r+.47*grain.b,.23,1.24);
   }
   if(kind==3.){
     vec2 brick=plane/vec2(.259,.087);brick.x+=floor(brick.y)*.5;
     float fired=hash(floor(brick));
     vec2 rim=fract(brick)-.5;
     vec2 edge=abs(rim)+.048*grit.rg;
     vec2 w=clamp(fwidth(brick)*.656,vec2(.005),vec2(.25));
     vec2 joint=smoothstep(vec2(.48,.437)-w,vec2(.48,.437)+w,edge);
     c=mix(c*(.504+fired*.769)*(1.+.29*grit.r),vec3(.486,.446,.358),max(joint.x,joint.y));
     c*=1.-.29*joint.y*sign(rim.y);
   }
   if(kind==5.){
     c*=.976+.174*(texture2D(wood,plane*3.04).r-.5)*loaded.x;
     float thread=1.-smoothstep(.001,.003,max(fwidth(plane.x),fwidth(plane.y)));
     c*=1.+thread*.193*cos(1314.*plane.x)*sin(1531.*plane.y);
   }
   if(kind==6.){
     float v=plane.x+plane.y*.692+.941*grit.r+.105*texture2D(stone,plane*1.17).g;
     c+=vec3(.091,.089,.077)*pow(abs(cos(13.*v)),147.);
   }
   vec3 light;
   bool mapped=ready>.5&&(patchUV.x>0.||cushion.r>=0.);
   if(mapped){
     vec3 lit=cushion.r>=0.?cushion:texture2D(atlas,patchUV).rgb;
     light=lit*lit*5.+.019;
   }else if(p.y>-.01)light=upstairs(p,n);
   else light=stairLights(p,n);
   if(kind==1.&&abs(p.y-.774)<.018&&n.y>.8){
     // Contact on the oak beneath the aluminium base and the adapter.
     vec2 q=abs(p.xz+vec2(2.841,3.541))-vec2(.121,.182);
     float body=length(max(vec2(0.),q));
     q=abs(p.xz+vec2(2.905,3.28))-vec2(.014,.033);
     light*=.47+.53*smoothstep(0.,.041,body);
     light*=.49+.51*smoothstep(0.,.014,length(max(vec2(0.),q)));
   }
   vec3 reflectRay=reflect(normalize(p-eye),n);
   float side=abs(dot(n,normalize(p-eye)));
   float gloss=.011;
   if(p.y<-.01){
     // Diffuse wood and polished stair nosings catch the same brass sconce.
     vec3 key=vec3(-.48,-.621,-6.536)-p;
     vec3 transom=vec3(2.94,1.19,-5.952)-p;
     float lobe=pow(max(0.,dot(reflectRay,normalize(key))),kind==2.?53.:21.);
     float fill=pow(max(0.,dot(reflectRay,normalize(transom))),12.);
     gloss=(kind==2.?.42:.067*timberCoat)+.131*pow(1.-side,4.);
     light+=vec3(1.58,.86,.371)*lobe/(.19+dot(key,key));
     c+=gloss*(vec3(.223,.247,.306)*fill+.043+vec3(.44,.214,.073)*lobe);
   }else if(kind==2.||kind==4.){
     vec3 window=p+reflectRay*((-1.05-p.z)/max(.011,reflectRay.z));
     float picture=arcade(window.xy,.134)*smoothstep(0.,.14,reflectRay.z);
     gloss=(kind==2.?.46:.074)*(.15+pow(max(0.,1.-side),3.3));
     light+=picture*(kind==2.?3.61:.46)*vec3(.74,.901,1.);
     c=mix(c,vec3(.89,.877,.826),gloss*picture);
   }
   float wallDist=min(6.326-abs(p.x),p.z+${-backWall});
   float ao=.56+.44*smoothstep(.0,.282,abs(n.y)>.72?wallDist:abs(p.y));
   if(kind>=5.)ao*=.76+.24*smoothstep(0.,.22,p.y);
   vec3 screen=vec3(6.21,2.31,-3.9)-p;
   light+=wash*(.331+max(0.,dot(n,normalize(screen))))/(.52+.26*dot(screen,screen));
   vec3 pit=vec3(0.,2.689,${backWall+.227})-p;
   light+=wash*(.412+max(0.,dot(n,normalize(pit))))/(.46+.14*dot(pit,pit));
   vec3 colour=(mapped?1.:ao)*c*light;
   if(kind==4.&&p.z< -7.6){
     vec2 q=mat2(${Math.cos(pit.yaw)},${Math.sin(pit.yaw)},${-Math.sin(pit.yaw)},${Math.cos(pit.yaw)})*(p.xz-vec2(${pit.x},${pit.z}));
     vec2 gap=abs(q)-vec2(2.905,1.208);
     float edge=min(max(gap.x,gap.y),0.)+length(max(gap,0.))-.122;
     float aa=max(fwidth(edge),.002);
     // The old oak is still visible under the black stain and keylines.
     vec3 pad=mix(vec3(.073,.091,.123),vec3(.76,.45,.188),slat(edge+.061,.005,aa));
     float axle=min(abs(q.x+1.876),abs(q.x-1.57));
     float track=abs(abs(q.y)-.79);
     float mark=slat(abs(axle-.288),.011,aa)*slat(track,.246,aa);
     pad=mix(pad,vec3(.846,.924,1.),mark);
     float contact=smoothstep(.008,.124,length(vec2(max(.0,axle-.062),max(.0,track-.141))));
     pad*=.18+.82*contact;
     pad*=.49+.51*smoothstep(.2,1.31,length(vec2(max(.0,abs(q.x)-1.17),q.y)));
     colour=mix(colour,colour*pad,1.-smoothstep(-aa,aa,edge));
   }
   if(kind==1.&&p.y>=-.01){
     // Track the actual window divisions across the oiled desk as the eye moves.
     vec3 q=p+reflectRay*((-1.04-p.z)/max(.01,reflectRay.z));
     float reflection=arcade(q.xy,.083)*smoothstep(.01,.17,reflectRay.z);
     float coat=.031+.153*pow(1.-side,3.);
     colour+=vec3(.86,.892,.99)*coat*timberCoat*(.36+.91*reflection)*min(1.,light.r*2.3);
   }
   if((kind==2.&&p.y>=-.01)||kind>=6.){
     vec3 q=p+reflectRay*((-1.04-p.z)/max(.01,reflectRay.z));
     float picture=arcade(q.xy,.032)*smoothstep(.01,.096,reflectRay.z);
     vec3 chrome=mix(vec3(.142,.107,.092),vec3(.518,.439,.389),smoothstep(-.5,.6,reflectRay.y));
     chrome+=picture*vec3(2.,2.116,2.24);
     vec3 mirror=normalize(vec3(-.372,.56,1.));
     chrome+=vec3(4.6,3.21,1.39)*pow(max(0.,dot(reflectRay,mirror)),95.);
     if(kind==6.)colour+=chrome*(.018+.116*pow(1.-side,3.6));
     else colour=mix(colour,chrome*(kind==7.?vec3(.916,.401,.218):c),.73);
   }
   gl_FragColor=vec4(colour,1.);
   #include <colorspace_fragment>
 }`;

export function studioLight(T){
 const loaded={value:new T.Vector2()};
 function grain(url,onReady){
   const map=streetPlate(T,url,new T.Texture(),onReady);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return {value:map}
 }
 const wood=grain(timber,()=>loaded.value.x=1),stone=grain(plaster,()=>loaded.value.y=1);
 const ready={value:0},atlas={value:streetPlate(T,diffuse,new T.Texture(),()=>ready.value=1)};
 atlas.value.userData.exact=true;atlas.value.generateMipmaps=false;atlas.value.minFilter=T.LinearFilter;
 const wash={value:new T.Vector3()};
 const paints=[];
 function paint(kind){
   if(paints[kind])return paints[kind];
   const material=new T.ShaderMaterial({
     userData:{studio:true,slab:kind===4?1:kind===0?-1:0},
     uniforms:{wood,stone,loaded,atlas,ready,wash,kind:{value:kind}},vertexColors:true,side:T.DoubleSide,vertexShader,fragmentShader
   });
   material.defaultAttributeValues.patchPoint=[0,0];
   for(const attr of ['chart0','chart1','chart2'])material.defaultAttributeValues[attr]=[0,0,0,0];
   return paints[kind]=material
 }
 const shadow=portraitShadow(T);
 const seen=new WeakSet();
 const props=new T.MeshStandardMaterial({roughness:.79});
 function cast(root){
   let textile;
   root.traverse(o=>{
     if(o.isInstancedMesh&&o.material.isMeshBasicMaterial&&!o.material.map){
       o.material.dispose();o.material=props
     }
     const m=o.material;
     if(!m?.isMeshStandardMaterial||seen.has(m))return;
     seen.add(m);
     const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
     if(m.defines?.STUDIO_CAST){
       textile??=fibres(T,root);
       m.weaveMap=textile.weaveMap.value
     }
     m.defines={...m.defines,INTERIOR_PORTRAIT:1};
     m.customProgramCacheKey=()=>key+'-studio';
     m.onBeforeCompile=(s,renderer)=>{
       prior.call(m,s,renderer);
       Object.assign(s.uniforms,shadow.uniforms);
       s.uniforms.studioReady=ready;s.uniforms.studioVolume=atlas;s.uniforms.lampLight=wash;
       if(m.defines.STUDIO_CAST){
         Object.assign(s.uniforms,textile);
         // Use local coordinates. A sleeve carries its grain with the
         // wrist as it turns, even under the live key shadow.
         s.fragmentShader=weave+s.fragmentShader.replace('#include <normal_fragment_maps>',`
           #include <normal_fragment_maps>
           vec2 st=cutPoint.xy+cutPoint.z*vec2(.603,.398);
           float fabric=weftUV.z*(1.-flesh);
           float weaveDetail=mix(linen(st),denim(st),smoothstep(.26,.71,vColor.r));
           float pores=leatherGrain(cutPoint);
           float fibre=weaveDetail*fabric;
           float grain=fibre*.83+pores*flesh*.39;
           float closeUp=1.-smoothstep(.0013,.0048,length(fwidth(st)));
           vec2 slope=vec2(dFdx(grain),dFdy(grain));
           normal=normalize(normal-vec3(slope,0.)*closeUp*1.32);
           diffuseColor.rgb*=1.+(.46+.52*closeUp)*grain;
         `)
       }
       if(m.defines.STUDIO_EYES){
         // The same short clipped hair covers both the ear line on
         // the fitted head and the bottom rows of the swept crown.
         s.fragmentShader='uniform vec4 stubble;uniform vec3 temple;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
           if(stubble.w>0.&&portraitPoint.z>-.091){
             vec3 p=portraitPoint;
             float depth=p.z+.0016*sin(115.*p.y+19.*p.x);
             float scalp=smoothstep(-.087,-.037,depth)*smoothstep(.057,.088,abs(p.x)+.7*max(0.,p.z));
             float crop=.101+.011*exp(-2285.*depth*depth)
               +.048*smoothstep(.033,.089,-depth)-.069*smoothstep(.009,.102,depth);
             float sideburn=exp(-7400.*(depth+.019)*(depth+.019))*.016;
             float grain=2136.*(depth-.33*p.y+.002*sin(55.*p.y+178.*depth));
             float hair=sin(grain)*sin(915.*p.y+2.*sin(grain*.416));
             float salt=(1.-smoothstep(.0007,.0036,length(fwidth(p))))*hair;
             float height=p.y-crop+sideburn+.002*salt;
             float amount=smoothstep(-.019,.032,height);
             vec3 tone=mix(temple*vec3(.70,.61,.58),stubble.rgb*.897,1.-pow(1.-amount,3.));
             vec3 cut=tone*(1.+salt*(.39-.37*abs(amount-.5)));
             float blend=smoothstep(-.048,-.006,height)*(1.-smoothstep(.044,.092,height));
             diffuseColor.rgb=mix(diffuseColor.rgb,cut,blend*scalp*stubble.w);
           }
           #include <roughnessmap_fragment>`)
         // Long hair follows the skull at the roots but stays on the
         // shoulders at the ends. Undo the turn in the fitted head frame.
         const head=o.parent,rest=new T.Matrix3(),q=new T.Matrix4(),size=new T.Matrix3();
         const {x,y,z}=head.scale;
         size.set(x,0,0,0,y,0,0,0,z);
         const inverse=size.clone().invert();
         s.uniforms.nape={value:rest};
         m.onBeforeRender=()=>rest.setFromMatrix4(q.makeRotationFromQuaternion(head.quaternion)).transpose().multiply(size).premultiply(inverse);
         s.vertexShader='uniform mat3 nape;\n'+s.vertexShader.replace('#include <defaultnormal_vertex>',`
           float drape=surface.z<-1.5?1.-smoothstep(-.142,.096,position.y):0.;
           objectNormal=mix(objectNormal,nape*objectNormal,drape);
           #include <defaultnormal_vertex>
         `).replace('#include <project_vertex>',`
           transformed=mix(transformed,nape*transformed,drape);
           #include <project_vertex>
         `)
       }
       s.vertexShader=shadowVertex+'varying vec3 cutPoint;\n'+loftVolume+s.vertexShader.replace('#include <project_vertex>',`
         #include <project_vertex>
         cutPoint=transformed;
         vec4 qStudio=vec4(transformed,1.);
         #ifdef USE_INSTANCING
           qStudio=instanceMatrix*qStudio;
         #endif
         vec3 v=(modelMatrix*qStudio).xyz;
         vec3 n=inverseTransformDirection(transformedNormal,viewMatrix);
         vec3 p=vec3(v.z-${fastlaneDoor.z},v.y-${storey},${frontage}-v.x);
         underWindow=(paneProjection*vec4(v+n*.0027,1.)).xyz;
         vec3 normalRoom=vec3(n.z,n.y,-n.x);
         roomIrradiance=studioReady>.5?sampleLoft(p,normalRoom):vec3(.65,.59,.526)+max(normalRoom.z,0.)*.37;
       `);
       s.fragmentShader=shadowFragment+'varying vec3 cutPoint,roomIrradiance;uniform vec3 lampLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
         vec3 nStudio=inverseTransformDirection(normal,viewMatrix);
         float velvet=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
         vec3 wrap=mix(vec3(.493,.428,.393),vec3(.82,.88,1.),.5-.5*nStudio.x);
         vec3 bounce=roomIrradiance/(.95+.156*roomIrradiance);
         vec3 room=diffuseColor.rgb*(bounce*.781+.168*wrap+lampLight*max(0.,-nStudio.z));
         #ifdef STUDIO_EYES
           vec3 v=normalize(vViewPosition);
           vec3 strip=normalize(mat3(viewMatrix)*vec3(-.82,.61,.344));
           vec3 key=normalize(v+strip);
           float spec=pow(max(0.,dot(key,normal)),29.);
           float transmission=pow(max(0.,dot(-v,strip)),2.)*velvet;
           vec3 soft=vec3(.115,.053,.032)*transmission;
           // Broad daylight from the arched window, with cooler bounce
           // on the far cheek. Keep the white of the eye under the lid.
           float cheek=.53+.573*smoothstep(-.36,1.,dot(normal,strip));
           float hair=layer.z<0.?1.+min(0.,layer.y):0.;
           vec3 keyLight=mix(mix(vec3(.48,.47,.506),vec3(1.154,1.037,.95),cheek*1.56-.722),vec3(1.),hair);
           outgoingLight=room*keyLight+.068*outgoingLight+diffuseColor.rgb*(.146-.135*hair)+soft+spec*vec3(.045,.033,.022)*(1.-hair);
           if(layer.z<0.){
             // A broad highlight runs across the hair below the crown.
             float band=dot(key,normal);
             float streak=.31*thread+.29*sin(31.*glint.x+29.*glint.y);
             float silkBand=max(0.,1.-7.*abs(band-.893));
             outgoingLight+=vec3(.042,.04,.039)*hair*silkBand*silkBand*silk*(.778+.516*streak);
           }else if(layer.z>0.){
             vec2 q=glint*vec2(.93,1.24);
             float reflection=exp(-276.*dot(q,q));
             outgoingLight+=vec3(.386,.449,.522)*reflection*cornea;
           }
         #elif defined(STUDIO_CAST)
           // Give skin and fabric the same window direction as the face.
           float windowSide=dot(nStudio,normalize(vec3(-.82,.61,.344)));
           float edge=max(0.,dot(nStudio,normalize(vec3(.34,.45,-.91))));
           float facing=max(0.,windowSide);
           vec3 key=normalize(normalize(vViewPosition)+mat3(viewMatrix)*normalize(vec3(-.82,.61,.344)));
           float glancing=pow(max(0.,dot(normal,key)),22.);
           float crease=sin(85.*st.y+2.4*sin(21.*st.x)+2.1*sin(18.*st.y-23.*st.x));
           float cloth=1.+.042*crease-.122*pow(.5-.5*crease,5.)+.124*fibre;
           outgoingLight=room*(.707+.395*windowSide+.10*nStudio.y)*mix(1.,cloth,fabric)+.094*outgoingLight
             +velvet*wrap*(.015+.086*edge)+fabric*vec3(.009,.012,.016)*facing*facing*cloth
             +glancing*mix(vec3(.009,.011,.016),vec3(.048,.034,.025),flesh);
           outgoingLight+=flesh*vec3(.056,.018,.008)*max(0.,-windowSide)*velvet;
         #else
           outgoingLight=room+.108*outgoingLight+.046*velvet*wrap;
         #endif
         float cover=contact();
         outgoingLight*=vec3(1.)-vec3(.47,.51,.506)*cover;
         #include <opaque_fragment>
       `)
     }
   })
 }
 return {paint,wash,cast,atlas,ready,prepare:shadow.prepare,shadow:shadow.shadow,dispose:shadow.dispose}
}

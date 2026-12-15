import diffuse from './surfaces/loft.webp';
import {extent,volumeStart,levels,depth,across} from './officeChart.js';
import timber from './surfaces/joinery.jpg';
import plaster from './surfaces/lime.jpg';
import {streetPlate} from './streetPlate.js';
import {fastlaneDoor,storey,frontage} from './palms.js';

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
   return key;
 }
`;

const vertexShader=`
 attribute vec2 patchPoint;
 varying vec3 cushion;
 uniform sampler2D atlas;
 uniform float ready;
 attribute vec4 chart0,chart1,chart2;
 varying vec2 patchUV;
 varying vec3 point,wall,albedo;
 void main(){
   vec4 q=vec4(position,1.);
   vec3 n=normal;
   albedo=vec3(1.);patchUV=vec2(0.);cushion=vec3(-1.);
   if(patchPoint.x>0.&&ready>.5)cushion=texture2D(atlas,patchPoint).rgb;
   #ifdef USE_INSTANCING
     vec4 tile=abs(n.x)>.5?chart0:abs(n.y)>.5?chart1:chart2;
     if(tile.z>.5){
       vec2 face=abs(n.x)>.5?position.zy:abs(n.y)>.5?position.xz:position.xy;
       patchUV=tile.xy+tile.zw*(face+.5);
       if(n.x+n.y+n.z>0.)patchUV.x+=tile.z+2.;
       patchUV/=${extent}.;
       patchUV.y=1.-patchUV.y;
     }
     mat3 transform=mat3(instanceMatrix);
     n=transform*(n/vec3(dot(transform[0],transform[0]),dot(transform[1],transform[1]),dot(transform[2],transform[2])));
     q=instanceMatrix*q;
   #endif
   #ifdef USE_INSTANCING_COLOR
     albedo=instanceColor;
   #endif
   #ifdef USE_COLOR
     albedo*=color;
   #endif
   q=modelMatrix*q;
   point=q.xyz;
   n=normalize(mat3(modelMatrix)*n);
   wall=vec3(n.z,n.y,-n.x);
   gl_Position=projectionMatrix*viewMatrix*q;
 }`;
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
     vec3 grain=(texture2D(wood,q).rgb-.5)*loaded.x;
     c*=1.+.81*grain.r+.18*grain.b;
     n=normalize(n+grain*.074);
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
   vec3 reflectRay=reflect(normalize(p-eye),n);
   float side=abs(dot(n,normalize(p-eye)));
   float gloss=.011;
   if(kind==2.||kind==4.){
     vec3 window=p+reflectRay*((-1.05-p.z)/max(.011,reflectRay.z));
     float picture=arcade(window.xy,.134)*smoothstep(0.,.14,reflectRay.z);
     gloss=(kind==2.?.46:.074)*(.15+pow(max(0.,1.-side),3.3));
     light+=picture*(kind==2.?3.61:.46)*vec3(.74,.901,1.);
     c=mix(c,vec3(.89,.877,.826),gloss*picture);
   }
   float wallDist=min(6.326-abs(p.x),p.z+9.16);
   float ao=.56+.44*smoothstep(.0,.282,abs(n.y)>.72?wallDist:abs(p.y));
   if(kind>=5.)ao*=.76+.24*smoothstep(0.,.22,p.y);
   vec3 screen=vec3(6.21,2.31,-3.9)-p;
   light+=wash*(.331+max(0.,dot(n,normalize(screen))))/(.52+.26*dot(screen,screen));
   vec3 colour=(mapped?1.:ao)*c*light;
   if(kind==2.||kind>=6.){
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

// Each probe stores six hemispheres. Interpolate in X and height with
// the texture filter, then in depth between adjacent strips.
const volume=`
 uniform sampler2D studioVolume;
 uniform float studioReady;
 varying vec3 roomIrradiance;
 vec3 receive(vec3 at,float face){
   vec2 v=vec2(.5+at.x+floor(at.z)*${across}.,${volumeStart}.5+face*${levels}.+at.y);
   v=vec2(v.x,${extent}.-v.y)/${extent}.;
   vec3 a=texture2D(studioVolume,v).rgb,b=texture2D(studioVolume,v+vec2(${across}./${extent}.,0.)).rgb;
   return mix(a*a,b*b,fract(at.z))*5.;
 }
 vec3 sampleLoft(vec3 p,vec3 n){
   vec3 q=clamp((p-vec3(-5.75,.21,-8.75))*2.,vec3(0.),vec3(${across-1}.,${levels-1}.,${depth-1}.-.00001));
   vec3 sun=step(vec3(0.),n)+vec3(0.,2.,4.);
   vec3 w=n*n;
   return w.x*receive(q,sun.x)+w.y*receive(q,sun.y)+w.z*receive(q,sun.z);
 }
`;
export function studioLight(T){
 const loaded={value:new T.Vector2()};
 function grain(url,onReady){
   const map=streetPlate(T,url,new T.Texture(),onReady);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return {value:map}
 }
 const wood=grain(timber,()=>loaded.value.x=1),stone=grain(plaster,()=>loaded.value.y=1);
 const ready={value:0},atlas={value:streetPlate(T,diffuse,new T.Texture(),()=>ready.value=1)};
 atlas.value.generateMipmaps=false;atlas.value.minFilter=T.LinearFilter;
 const wash={value:new T.Vector3()};
 const paints=[];
 function paint(kind){
   if(paints[kind])return paints[kind];
   const material=new T.ShaderMaterial({
     userData:{studio:true},
     uniforms:{wood,stone,loaded,atlas,ready,wash,kind:{value:kind}},vertexColors:true,side:T.DoubleSide,vertexShader,fragmentShader
   });
   material.defaultAttributeValues.patchPoint=[0,0];
   for(const attr of ['chart0','chart1','chart2'])material.defaultAttributeValues[attr]=[0,0,0,0];
   return paints[kind]=material
 }
 const seen=new WeakSet();
 const props=new T.MeshStandardMaterial({roughness:.79});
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
     m.customProgramCacheKey=()=>key+'-studio';
     m.onBeforeCompile=(s,renderer)=>{
       prior.call(m,s,renderer);
       s.uniforms.studioReady=ready;s.uniforms.studioVolume=atlas;s.uniforms.lampLight=wash;
       s.vertexShader=volume+s.vertexShader.replace('#include <project_vertex>',`
         #include <project_vertex>
         vec4 qStudio=vec4(transformed,1.);
         #ifdef USE_INSTANCING
           qStudio=instanceMatrix*qStudio;
         #endif
         vec3 v=(modelMatrix*qStudio).xyz;
         vec3 n=inverseTransformDirection(transformedNormal,viewMatrix);
         vec3 p=vec3(v.z-${fastlaneDoor.z},v.y-${storey},${frontage}-v.x);
         vec3 normalRoom=vec3(n.z,n.y,-n.x);
         roomIrradiance=studioReady>.5?sampleLoft(p,normalRoom):vec3(.65,.59,.526)+max(normalRoom.z,0.)*.37;
       `);
       s.fragmentShader='varying vec3 roomIrradiance;uniform vec3 lampLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
         vec3 nStudio=inverseTransformDirection(normal,viewMatrix);
         float velvet=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
         vec3 wrap=mix(vec3(.493,.428,.393),vec3(.82,.88,1.),.5-.5*nStudio.x);
         vec3 bounce=roomIrradiance/(.95+.156*roomIrradiance);
         vec3 room=diffuseColor.rgb*(bounce*.781+.168*wrap+lampLight*max(0.,-nStudio.z));
         outgoingLight=room+.108*outgoingLight+.046*velvet*wrap;
         #include <opaque_fragment>
       `)
     }
   })
 }
 return {paint,wash,cast}
}

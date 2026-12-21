import {origin} from './martFront.js';
import {shopDoor} from './footpath.js';
import {floor} from './packingFloor.js';

// Light in shop coordinates. The stair lamps sit under the handrail. High
// pavement windows cast late strips of light across the work benches.
const lighting=`
 varying vec3 cellar;
 uniform float shutter;
 uniform vec3 pendant,shoes[6];
 vec3 local(vec3 p){return vec3(p.z+${-shopDoor.z},p.y+${-floor},${origin}-p.x);}
 vec3 poolOfLight(vec3 p,vec3 n,vec3 lamp,vec3 colour,float width){
   vec3 l=lamp-p;
   float fall=1./(1.+dot(l,l)/width);
   return colour*fall*(.11+.89*max(0.,dot(n,normalize(l))));
 }
 float bar(float x,float w,float softness){return 1.-smoothstep(w,w+softness,abs(x));}
 float grate(vec3 p){
   // Project onto the actual three clerestories at the west wall.
   vec2 q=p.zy+vec2(-.164,.405)*(p.x+6.41);
   float soft=.01+.008*(p.x+6.5);
   float z=mod(q.x+1.61,3.22)-1.61;
   float band=bar(z,1.16,soft)*bar(q.y-2.72,.394,soft);
   band*=1.-.82*bar(abs(z)-.51,.036,soft);
   band*=1.-.79*bar(q.y-2.68,.029,soft);
   return band*bar(q.x,4.49,.03);
 }
 // Work in the plane of the pavement windows. Intersect the eye ray
 // with the sloping band from sill to lintel. Sample the bars within
 // that interval only, so a person standing inside it breaks the shaft.
 vec3 dustLight(vec3 p){
   vec3 e=local(cameraPosition);
   vec3 v=p-e;
   float d=length(v);
   vec2 q=e.zy+vec2(-.164,.405)*(e.x+6.41);
   vec2 s=v.zy+vec2(-.164,.405)*v.x;
   float rise=abs(s.y)<.0001?.0001:s.y;
   vec2 ends=(vec2(2.31,3.129)-q.y)/rise;
   float a=max(0.,min(ends.x,ends.y)),b=min(1.,max(ends.x,ends.y));
   if(b<=a||p.z< -5.04)return vec3(0.);
   float lit=0.;
   for(int i=0;i<4;i++){
     float f=mix(a,b,(float(i)+.5)*.25);
     float z=q.x+s.x*f;
     float t=abs(mod(z+1.61,3.22)-1.61);
     float l=bar(t,1.03,.223)*(1.-.55*bar(t-.51,.027,.123))*bar(z,4.22,.345);
     lit+=l*(1.-.77*smoothstep(-6.24,.77,e.x+v.x*f));
   }
   float forward=max(0.,dot(v/max(d,.01),normalize(vec3(-1.,.405,-.164))));
   return vec3(1.,.615,.284)*lit*(b-a)*d*(.0052+.012*forward*forward);
 }
 // Project the moving body and worktops back along the afternoon light.
 float bench(vec3 p, vec2 centre, vec2 size){
   vec2 atHeight=p.xz+vec2(-1.,-.164)*((.92-p.y)/.405);
   vec2 q=abs(atHeight-centre)-size;
   return (1.-smoothstep(-.021,.06,max(q.x,q.y)))*(1.-smoothstep(.78,.904,p.y));
 }
 float shadeGlass(vec3 p){
   float covered=bench(p,vec2(-2.38,-2.44),vec2(2.43,.666));
   covered+=bench(p,vec2(-1.96,2.13),vec2(2.17,.72));
   for(int i=0;i<6;i++){
     vec2 d=p.xz-shoes[i].xz;
     float height=p.y+.405*d.x;
     float width=.154+.124*bar(height-1.08,.34,.41);
     float side=d.y-.164*d.x;
     float live=smoothstep(.035,.29,d.x)*bar(height-.84,.74,.19);
     covered+=live*bar(side,width,.06+.026*abs(d.x));
   }
   return 1.-.933*min(1.,covered);
 }
 vec3 packingLamp(vec3 p,vec3 n){
   float warm=bar(p.x+3.8,1.,4.);
   vec3 light=vec3(.057,.067,.092)+vec3(.113,.057,.024)*warm;
   light*=.87+.28*n.y;
   vec3 beam=p-pendant;
   vec3 axis=normalize(pendant-vec3(-4.77,3.294,.05));
   float cone=smoothstep(.26,.91,dot(normalize(beam),axis));
   light+=poolOfLight(p,n,pendant,vec3(2.88,1.46,.72)*(.297+.89*cone),1.24);
   light+=poolOfLight(p,n,vec3(-1.94,2.56,2.13),vec3(.67,1.08,1.31),2.84);
   light+=poolOfLight(p,n,vec3(-2.4,2.52,-2.47),vec3(.74,1.18,1.38),2.96);
   light+=poolOfLight(p,n,vec3(4.14,2.38,2.85),vec3(1.53,.43,.24),2.61);
   light+=poolOfLight(p,n,vec3(5.1,2.8,-2.3),vec3(.23,.48,.87),3.33);
   light+=poolOfLight(p,n,vec3(4.29,2.694,-.44),vec3(1.86,1.32,.826),3.84);
   light+=poolOfLight(p,n,vec3(.39,1.84,-4.428),vec3(.32,.74,.91),2.8);
   light+=poolOfLight(p,n,vec3(6.268,2.29,-4.91),vec3(1.8,.28,.09),1.78);
   float sun=grate(p)*max(0.,dot(n,normalize(vec3(-1.,.405,-.164))));
   if(sun>.001)light+=vec3(8.6,5.21,2.11)*sun*shadeGlass(p);
   float pavement=bar(abs(mod(p.z+1.61,3.22)-1.61),.64,.69);
   light+=vec3(.72,.41,.2)*pavement*max(0.,-n.x)/(1.+pow(max(.01,p.x+6.4)*.31,2.));
   float stair=1.-smoothstep(-5.08,-4.59,p.z);
   if(stair>0.){
     vec3 landing=vec3(.07,.066,.074);
     landing+=poolOfLight(p,n,vec3(-.3,6.758,-5.97),vec3(.59,1.51,1.71),1.56);
     landing+=poolOfLight(p,n,vec3(2.81,4.641,-6.84),vec3(3.61,1.48,.42),1.26);
     landing+=poolOfLight(p,n,vec3(6.76,2.47,-6.52),vec3(2.82,.58,.19),1.81);
     // The rising shutter uncovers the fluorescent spill on the brick.
     float through=bar(p.x+.28,.84,.43)*(1.-smoothstep(-.16,.17,p.y-3.69-3.2*shutter));
     landing+=vec3(.16,.45,.81)*through*shutter;
     light=mix(light,landing,stair);
   }
   return light;
 }
`;
const world=`
 #include <project_vertex>
 vec4 cellarPoint=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 cellarPoint=instanceMatrix*cellarPoint;
 #endif
 cellar=(modelMatrix*cellarPoint).xyz;
`;

// Sample the same lights on moving faces, cloth and hands. Keep the
// street's material until an actor actually descends through the opening.
export function actorsBelow(root,lights){
 const seen=new Set();
 root.traverse(o=>{
   const m=o.material;
   if(!m||seen.has(m)||!(m.isMeshStandardMaterial||m.isMeshPhongMaterial))return;
   seen.add(m);
   const ink=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-packing';
   m.onBeforeCompile=shader=>{
     ink.call(m,shader);
     Object.assign(shader.uniforms,lights);
     shader.vertexShader='varying vec3 cellar;\n'+shader.vertexShader.replace('#include <project_vertex>',world);
     shader.fragmentShader=lighting+shader.fragmentShader.replace('#include <opaque_fragment>',`
       {
       vec3 room=local(cellar);
       vec3 faceNormal=inverseTransformDirection(normal,viewMatrix);
       vec3 fall=packingLamp(room,vec3(faceNormal.z,faceNormal.y,-faceNormal.x));
       float below=max(1.-smoothstep(2.9,3.91,room.y),1.-smoothstep(-5.73,-4.3,room.z));
       float edge=1.-abs(dot(normal,normalize(vViewPosition)));
       float rim=pow(max(0.,edge),2.5)*max(0.,-faceNormal.z+.39);
       vec3 spill=vec3(.39,.26,.15)*rim*grate(room+vec3(-.31,.1,0.));
       outgoingLight=mix(outgoingLight,fall*(.91*diffuseColor.rgb+.079*outgoingLight)+spill+dustLight(room),below);
       }
       #include <opaque_fragment>
     `)
   };
   m.needsUpdate=true
 })
}

export function packingPaint(T,lights,steel,stock){
 const mat=new T.MeshBasicMaterial({toneMapped:false});
 mat.customProgramCacheKey=()=>stock?'freight':'cellar';
 if(stock)mat.labels=stock;
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,lights,{wear:{value:steel.plate},worn:steel.loaded});
   if(stock)shader.uniforms.labels={value:stock};
   shader.vertexShader=(stock?'varying vec3 parcel,parcelN;':'')+'varying vec3 cellar,wallNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',world+`
     ${stock?'parcel=position;parcelN=normal;':''}
     vec3 side=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
     wallNormal=vec3(side.z,side.y,-side.x);
   `);
   shader.fragmentShader=lighting+`
     uniform float loaded;
     ${stock?'varying vec3 parcel,parcelN; uniform sampler2D labels;':''}
     varying vec3 wallNormal;
     uniform sampler2D wear;
     uniform float worn;
     float crate(vec2 p,vec2 middle,vec2 halfSize){
       vec2 d=max(abs(p-middle)-halfSize,0.);
       return 1.-smoothstep(0.,.78,length(d));
     }
   `+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=local(cellar),n=normalize(wallNormal),eye=local(cameraPosition);
     vec2 screen=abs(n.y)>.56?p.xz:vec2(abs(n.x)>.65?p.z:p.x,p.y);
     vec3 rough=texture2D(wear,screen/2.08).rgb-.5;
     float grain=rough.r+.48*(texture2D(wear,screen/5.8).r-.5);
     vec3 c=diffuseColor.rgb*clamp(1.+1.44*grain*worn,.37,1.48);
     ${stock?`
     vec3 panel=abs(parcelN);
     vec2 paper=panel.y>.59?parcel.xz:vec2(panel.x>.7?parcel.z:parcel.x,parcel.y);
     float pack=step(.072,diffuseColor.r-diffuseColor.g)*step(diffuseColor.g,diffuseColor.b);
     float tape=1.-smoothstep(.058,.067,abs(paper.x));
     float top=step(.56,parcelN.y);
     float edge=min(.5-abs(paper.x),.5-abs(paper.y));
     if(pack>.5){
       vec2 crease=abs(paper)*vec2(1.,.41);
       float pucker=cos(crease.x*342.+rough.b*7.)+sin(crease.y*362.+15.*rough.g);
       float roll=1.-smoothstep(.0,.083,edge);
       float band=1.-smoothstep(.026,.034,abs(paper.y-.28));
       c*=.93+.132*pucker*(.31+.69*roll)-band*.371;
       c=mix(c,vec3(.81,.413,.278),tape*.71);
       float seal=1.-smoothstep(.009,.015,abs(abs(paper.x)-.068));
       c+=vec3(.22,.117,.061)*seal;
       vec3 r=reflect(normalize(p-eye),normalize(n+rough.gbr*.21));
       c+=pow(max(0.,r.y),17.)*(.133+.05*pucker);
     }else{
       // Fluting and a compressed edge on the corrugated boxes. Rotate the
       // register marks and packing slip with the box, including the side rack.
       float ripple=sin(paper.x*304.);
       c*=.68+.32*smoothstep(.002,.086,min(edge,.5+parcel.y));
       c*=.98+.021*ripple;
       c=mix(c,vec3(.704,.442,.234)*(.86+.91*grain),tape*.58);
       c*=1.-.52*(1.-smoothstep(.001,.006,abs(paper.x)))*top;
       if(parcelN.z>.52){
         vec2 uv=(paper-vec2(.221,-.062))*vec2(2.77,2.32)+.5;
         float ticket=1.-step(.5,max(abs(uv.x-.5),abs(uv.y-.5)));
         vec3 ink=texture2D(labels,clamp(uv,.0,1.)).rgb;
         c=mix(c,ink*(.9+grain),ticket);
         vec2 up=(paper-vec2(-.21,.0))*vec2(1.,.611);
         up.x=abs(up.x)-.052;
         float line=abs(up.x);
         float arrow=max(line-.009,abs(up.y)-.066);
         arrow=min(arrow,max(abs(up.y-.079+line)-.01,line-.042));
         arrow=min(arrow,max(abs(up.y+.083)-.008,line-.054));
         c*=.29+.71*smoothstep(-.003,.003,arrow);
       }
       c*=.594+.406*smoothstep(-.48,-.16,parcel.y);
     }
     `:''}
     // Bare stretcher bond above the painted dado. Use the same metre
     // scale on either side of the landing, independent of the box UVs.
     bool wall=abs(n.y)<.03&&(
       abs(p.z+7.09)<.008||abs(p.z+5.045)<.008||abs(p.z+4.951)<.008||
       abs(p.z-4.841)<.006||abs(p.x+6.506)<.007||abs(p.x-7.856)<.006);
     if(wall){
       vec2 joints=screen*vec2(3.76,10.21);
       joints.x+=.5*mod(floor(joints.y),2.);
       vec2 id=floor(joints),rim=fract(joints);
       float fired=fract(sin(dot(id,vec2(31.487,89.17)))*31986.23);
       vec2 edge=abs(rim-.5)+.024*rough.rg;
       vec2 width=clamp(fwidth(joints)*.62,vec2(.009),vec2(.27));
       vec2 seam=smoothstep(vec2(.482,.45)-width,vec2(.482,.45)+width,edge);
       float joint=max(seam.x,seam.y);
       c=mix(c*(.69+.49*fired),vec3(.119,.095,.071)*(.9+grain),joint*.78);
       c*=1.+.35*seam.y*sign(.5-rim.y);
     }
     float bottom=abs(p.y);
     float shade=.56+.44*smoothstep(0.,.33,bottom);
     vec3 key=packingLamp(p,n);
     if(n.y>.96&&bottom<.007){
       vec2 slab=abs(fract(p.xz/2.17+.08)-.5);
       float joint=smoothstep(.496,.499,max(slab.x,slab.y));
       float nearWall=min(min(p.x+6.5,7.86-p.x),min(p.z+5.,4.84-p.z));
       float around=crate(p.xz,vec2(-2.38,-2.44),vec2(2.29,.51));
       around+=crate(p.xz,vec2(-1.96,2.13),vec2(2.01,.58));
       around+=crate(p.xz,vec2(3.924,2.93),vec2(.93,.54));
       around+=crate(p.xz,vec2(-4.77,.05),vec2(.51));
       shade=(.54+.46*smoothstep(0.,.68,nearWall))*(1.-.57*min(1.,around))*(1.-.39*joint);
       for(int i=0;i<6;i++){
         vec2 foot=p.xz-shoes[i].xz;
         float shadow=bar(length(foot*vec2(1.04,1.36)),.07,.53);
         vec2 along=foot-vec2(.6,-.13);
         shade*=1.-max(.87*shadow,.42*bar(length(along*vec2(.7,2.2)),.27,.71));
       }
       // The windows stretch across the worn floor at a grazing angle.
       vec3 reflectRay=reflect(normalize(p-eye),normalize(n+vec3(rough.g,0.,rough.b)*.19*worn));
       vec3 mirror=p+reflectRay*(2.72/max(.06,reflectRay.y));
       float source=bar(mirror.x+6.4,.24,1.37)*bar(mod(mirror.z+1.61,3.22)-1.61,.9,.24);
       float lamps=bar(mirror.x+2.,1.08,.57)*bar(abs(mirror.z+.155)-2.29,.09,.48);
       // A pair of worn lines keeps the central trolley lane readable.
       float line=bar(abs(p.z+.13)-1.276,.023,.007)*bar(p.x-.884,4.82,.056);
       c=mix(c,vec3(.83,.431,.108),.67*line*smoothstep(-.25,.13,grain));
       c*=key;
       c+=max(.01,.2+grain*.41*worn)*(.42+.58*pow(1.-clamp(reflectRay.y,0.,1.),3.))*
         (source*vec3(1.28,.74,.37)+lamps*vec3(.74,1.24,1.56));
     }else{
       float under=min(abs(p.z+7.09),abs(p.z+4.99));
       if(p.z< -5.)shade*=.54+.46*smoothstep(0.,.28,under);
       c*=key;
     }
     if(p.y>.763&&p.y<.784&&n.y>.95){
       vec2 contact=abs(p.xz-vec2(-4.392,.05))-vec2(.193,.224);
       float fade=1.-smoothstep(.0,.109,length(max(vec2(.0),contact)));
       shade*=1.-.79*fade*loaded;
     }
     if(p.y>.901&&p.y<.917&&n.y>.95){
       // Cool ceiling tubes and the moving pendant reflected in steel.
       vec3 r=reflect(normalize(p-eye),normalize(n+.146*rough.gbr));
       vec2 b=p.xz+r.xz*1.63/max(.063,r.y);
       float line=bar(b.x+2.,.84,.72)*bar(abs(b.y+.155)-2.29,.07,.24);
       c+=vec3(.34,.55,.61)*line+vec3(.34,.214,.134)*pow(max(0.,dot(r,normalize(pendant-p))),33.);
     }
     diffuseColor.rgb=c*shade+dustLight(p);
   `)
 };
 return mat
}

// The same player walks in Port Nami, the mart and the cellar. Keep the
// original materials resident so stepping back out never relinks the street.
export function changeLight(root,lights){
 const copies=new Map(),meshes=[];
 root.traverse(o=>{
   const m=o.material;
   if(!(m?.isMeshStandardMaterial||m?.isMeshPhongMaterial))return;
   if(!copies.has(m)){
     const copy=m.clone(),key=m.customProgramCacheKey();
     copy.onBeforeCompile=m.onBeforeCompile;copy.customProgramCacheKey=()=>key;
     copies.set(m,copy)
   }
   meshes.push([o,m,copies.get(m)])
 });
 function wear(inside){
   for(const [o,m,copy] of meshes)o.material=inside?copy:m
 }
 wear(true);actorsBelow(root,lights);wear(false);
 return {wear,dispose(){wear(false);for(const m of copies.values())m.dispose()}}
}

import {racingFoil,foilStamp} from './racingFoil.js';
import {racingGloves} from './racingGloves.js';
import {kartAxle,kartTrack,bikeAxle,bikeRadius,bikeHalfWidth,treadProfile,seatBike} from './kartContact.js';
import {streetPlate} from './streetPlate.js';
import harbourSky from './surfaces/harbour.webp';
// Painted open-wheel racers. The driver leans independently of the chassis.
export const riders=[
  {name:'Kit',kind:'Fennec',coat:0xdb7534,paint:0xe93416,trim:0xffe5a4},
  {name:'Mako',kind:'Penguin',coat:0x172f47,paint:0x05acba,trim:0xffca21},
  {name:'Fenn',kind:'Hare',coat:0xfff3de,paint:0xb14989,trim:0xff8f9d},
  {name:'Fig',kind:'Frog',coat:0x83b644,paint:0x345b45,trim:0xf2df44},
  {name:'Ollie',kind:'Otter',coat:0x8c5033,paint:0xffaa13,trim:0x24234a},
  {name:'Sol',kind:'Dune rider',coat:0x372939,paint:0xbc4225,trim:0xf6c374},
  {name:'Keith',kind:'Local driver',coat:0xce8659,paint:0xef1108,trim:0xfff1cc}
];
// Print the curved lettering once in unrolled tyre coordinates. The thin
// gold pinstripe and the stamping follow each rolling wheel.
function sidewall(T){
 const page=document.createElement('canvas');page.width=1024;page.height=64;
 const ink=page.getContext('2d');
 ink.fillStyle='#000';ink.fillRect(0,0,1024,64);
 ink.fillStyle='#fff';ink.textAlign='center';ink.font='900 italic 42px Arial';
 ink.fillText('NAMI',255,46,185);ink.fillText('RACING',767,46,211);
 for(const x of [0,478,512,990])for(let i=0;i<3;i++){
   ink.beginPath();ink.moveTo(x+10*i,43);ink.lineTo(x+10*i+7,43);
   ink.lineTo(x+10*i+14,21);ink.lineTo(x+10*i+7,21);ink.fill()
 }
 const plate=new T.CanvasTexture(page);
 plate.wrapS=T.RepeatWrapping;
 return plate
}
// Capture the actual stand, cliffs and tunnel at axle height. Each kart
// blends the two neighbouring views without rendering another camera.
function paintShop(T,tyre){
 const map=new T.Texture();
 map.userData.exact=true;
 map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 streetPlate(T,harbourSky,map);
 function coat(cell,lens=false){
   const paint=new T.MeshPhongMaterial({shininess:166,specular:0xa99583});
   if(lens){
     paint.transparent=true;paint.depthWrite=false;paint.side=T.BackSide;
     paint.defines={VISOR:1}
   }
   paint.harbour=map;
   paint.onBeforeCompile=s=>{
     s.uniforms.harbour={value:map};s.uniforms.cell=cell;
     s.fragmentShader=`
       uniform sampler2D harbour;
       uniform float cell;
       vec3 bay(float i,vec2 p){
         vec2 tile=vec2(mod(i,8.),floor(mod(i,64.)/8.));
         vec3 a=texture2D(harbour,(tile+(2.+p*vec2(124.,60.))/vec2(128.,64.))*.125).rgb;
         a*=a;
         return min(a/max(vec3(.036),1.-a),vec3(8.));
       }
     `+s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 viewDir=normalize(vViewPosition);
       vec3 ray=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
       vec2 p=.5+vec2(atan(ray.x,ray.z)*.15915494,asin(clamp(ray.y,-1.,1.))*.31830989);
       vec3 reflected=mix(bay(floor(cell),p),bay(floor(cell)+1.,p),fract(cell));
       float f=.048+.86*pow(1.-saturate(dot(normal,viewDir)),4.);
       float sky=max(reflected.r,max(reflected.g,reflected.b));
       reflected*=.56+smoothstep(.29,.9,sky)*1.91;
       // Clear lacquer above pigmented resin. Shaded panels keep their
       // colour. Only grazing angles and the sun catch the white of the sky.
       vec3 resin=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
       vec3 under=resin*(1.26+.23*diffuseColor.rgb);
       outgoingLight=mix(under,reflected,f)+reflectedLight.directSpecular;
       #ifndef VISOR
         float flake=fract(sin(dot(floor(vViewPosition.xy*160.+normal.xz*90.),vec2(12.9898,78.233)))*43758.5453);
         outgoingLight+=vec3(.07,.068,.062)*smoothstep(.92,.995,flake)*f*(1.-smoothstep(4.,14.,length(vViewPosition)));
       #endif
       #ifdef VISOR
         outgoingLight=vec3(.035,.097,.145)+.31*reflected+.74*reflectedLight.directSpecular;
         diffuseColor.a=.089+.19*f+.053*smoothstep(.62,1.7,sky);
       #endif
       #include <opaque_fragment>
     `)
   };
   return paint
 }
 const satin=new T.MeshPhongMaterial({shininess:30,specular:0x22232a});
 satin.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
     float bounce=max(0.,dot(worldNormal,vec3(.64,.64,-.41)));
     outgoingLight*=1.+.228*bounce;
     float stipple=fract(sin(dot(floor(vViewPosition.xy*140.+worldNormal.xz*70.),vec2(12.9898,78.233)))*43758.5453);
     outgoingLight*=.97+.06*stipple*(1.-smoothstep(3.,12.,length(vViewPosition)));
     outgoingLight+=mix(vec3(.052,.096,.174),vec3(.54,.31,.168),bounce)*rim;
     #include <opaque_fragment>
   `)
 };
 // The two grooves are part of the tyre cross-section. The shoulder
 // cuts follow the rolling mesh and fade before they can alias at speed.
 const plate=sidewall(T);
 function compound(spin){
   const rubber=new T.MeshPhongMaterial({shininess:14,specular:0x414351});
   rubber.stamp=plate;
   rubber.onBeforeCompile=s=>{
     s.uniforms.stamp={value:plate};s.uniforms.spin=spin;
     s.vertexShader='varying vec3 tread;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       tread=position;
     `);
     s.fragmentShader='uniform sampler2D stamp; uniform vec2 spin; varying vec3 tread;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       float roll=atan(tread.x,tread.z)*5.09296+abs(tread.y)*2.66;
       float footprint=fwidth(roll);
       float cut=(1.-smoothstep(.046,.094,abs(fract(roll)-.5)))*smoothstep(.28,.33,abs(tread.y));
       float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       float band=abs(tread.y);
       // The scrubbed centre stays lighter than the sidewall.
       outgoingLight*=1.34-.65*smoothstep(.41,.55,band);
       float cutLine=1.-smoothstep(.005,.017+fwidth(band),abs(band-.201));
       outgoingLight*=1.-.67*cutLine;
       vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       outgoingLight+=vec3(.105,.133,.158)*(.107+.74*edge)*smoothstep(-.24,.56,ray.y);
       outgoingLight*=1.-.58*cut*(1.-smoothstep(.32,.79,footprint))*(1.-spin.x);
       float r=length(tread.xz),w=fwidth(r);
       float a=.5+atan(tread.z*sign(tread.y),tread.x)*.15915494;
       float dye=texture2D(stamp,vec2(a,(r-.616)*3.75)).r;
       float print=mix(dye,.097*(1.-smoothstep(.05,.095,abs(r-.74))),spin.x);
       float bead=1.-smoothstep(.003,.012+w,abs(r-.87));
       float side=smoothstep(.48,.61,band)*(1.-smoothstep(.039,.14,w));
       outgoingLight+=(.054+outgoingLight)*side*(print*vec3(3.9,3.1,2.)+
         vec3(2.9,1.26,.24)*bead*.013/(.013+w));
       // A wet tread stays dark and glossy after it leaves the spray.
       float wet=spin.y*(1.-smoothstep(.42,.62,band));
       outgoingLight=mix(outgoingLight,outgoingLight*.49+
         vec3(.126,.182,.247)*smoothstep(.15,.45,ray.y)*(.34+1.3*edge),wet);
       #include <opaque_fragment>
     `)
   };
   return rubber
 }
 return root=>{
   const cell={value:0},lacquer=coat(cell),spin={value:new T.Vector2()},rubber=compound(spin);
   root.traverse(o=>{
     if(!o.isInstancedMesh)return;
     if(o.geometry===tyre)o.material=rubber;
     else if(o.material.isMeshPhongMaterial)o.material=o.material.transparent?coat(cell,true):lacquer;
     else if(o.material.isMeshLambertMaterial)o.material=satin
   });
   return {cell,spin,satin,coat}
 }
}

// Smooth, flattened fairing sections. A low wide lip rises into the
// central bonnet, with space left for the driver's ankles on each side.
function fairing(T,part,paint,trim,pip){
 const rows=[[-1.706,.345,.015,.017],[-1.69,.358,.255,.064],[-1.648,.383,.471,.118],[-1.552,.435,.585,.195],
  [-1.42,.514,.596,.255],[-1.27,.574,.544,.308],[-1.056,.638,.49,.359],[-.908,.679,.468,.365],
  [-.774,.711,.424,.349],[-.665,.718,.388,.293],[-.57,.668,.338,.212],[-.519,.612,.191,.123],[-.501,.58,.012,.012]];
 function shell(sections,start,end,n,colour,pad){
   const pos=[],idx=[];
   for(const [j,[z,y,w,r]] of sections.entries())for(let i=0;i<=n;i++){
     const a=start+(end-start)*i/n,b=Math.cos(a);
     pos.push(w*Math.sin(a)*(1-.126*b),y+(r+pad)*b,z);
     if(j&&i){
       const u=j*(n+1)+i-1,v=u+1;
       idx.push(u-n-1,u,v,v,v-n-1,u-n-1)
     }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setIndex(idx);g.computeVertexNormals();part(g,colour,0,0,0,1,1,1)
 }
 shell(rows,Math.PI,Math.PI*3,48,paint,0);
 const strip=rows.slice(2,-2);
 shell(strip,.208,.365,3,trim,.004);
 shell(strip,.415,.484,2,trim,.004);
 if(!pip)return;
 // The 12 dots on Keith's nose cone follow the curvature of the fairing.
 for(const [col,lines] of [[2,[0,2,3,4]],[4,[2,3,4]],[3,[2.5]],[0,[0,1,2]],[1,[1]]]){
   for(const line of lines){
     const x=.047-.102*col,z=-1.168-.052*line;
     const k=rows.findIndex(row=>row[0]>z),a=rows[k-1],b=rows[k];
     const mix=j=>a[j]+(b[j]-a[j])*(z-a[0])/(b[0]-a[0]);
     const c=Math.sqrt(1-(x/(mix(2)*.895))**2);
     const y=mix(1)+mix(3)*c;
     part(pip,trim,x,y,z,.026,.022,.023)
   }
 }
}

// The harbour bakes a static shadow map once. Project the moving shapes onto
// the banked road separately, with a small dark contact patch under each tyre.
function contactShadow(T,root,bike){
 const uniforms={sun:{value:new T.Vector2()},across:{value:new T.Vector3()},narrow:{value:Number(bike)},air:{value:0},light:{value:1},frontLift:{value:0}};
 const shade=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:`
     varying vec2 ground;
     uniform vec2 sun;
     uniform float air;
     void main(){
       ground=vec2(position.x,-position.y)+sun*(1.1+air);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(ground.x,-ground.y,0.,1.);
     }`,
   fragmentShader:`
     varying vec2 ground;
     uniform vec2 sun;
     uniform float narrow,air,light,frontLift;
     uniform vec3 across;
     // Distance from the caster's centre to the light ray through the
     // ground, measured in the caster's own ellipsoid.
     float projectPart(vec2 d,vec3 axes,float softness){
       vec2 p=d/axes.xz,l=sun*axes.y/axes.xz;
       float a=dot(p,l),r=sqrt(max(0.,dot(p,p)-a*a/(1.+dot(l,l))));
       return 1.-smoothstep(1.-softness,1.+softness,r);
     }
     float shadow(vec2 p,vec2 size,float blur){
       return 1.-smoothstep(1.-blur,1.+blur,length(p/size));
     }
     void main(){
       vec2 wheel=mix(vec2(1.01,.93),vec2(0.,1.13),narrow);
       vec2 tread=mix(vec2(.342,.29),vec2(.238,.31),narrow);
       vec2 width=mix(vec2(1.07,1.64),vec2(.51,1.33),narrow);
       vec2 p=ground;
       float tyre=shadow(abs(p)-wheel,tread,.52)/(p.y<0.?1.+8.*frontLift:1.);
       float base=shadow(p,width,.58);
       float ao=max(.96*tyre,.88*base)/(1.+5.*air);
       ao=max(ao,.43*shadow(p,width*1.31,.73)/(1.+3.*air));
       vec2 q=p-sun*air;
       float blur=.084+.119*air;
       vec3 chassis=vec3(width.x,.45,width.y);
       float y=.65+narrow*.32;
       float projection=projectPart(q-sun*y,chassis,blur);
       float rad=mix(.47,.56,narrow);
       for(int i=0;i<2;i++){
         vec2 w=q-sun*(rad+(i==0?0.:frontLift));w.y-=(i==0?1.:-1.)*wheel.y;
         vec3 tyreShape=vec3(tread.x,rad,rad);
         w.x=abs(w.x)-wheel.x;
         w.x*=sign(q.x-sun.x*rad);
         projection=max(projection,projectPart(w,tyreShape,blur));
       }
       projection=max(projection,projectPart(q-sun*(y+.62),vec3(.613,.59,.581),blur+.043));
       projection=max(projection,projectPart(q-sun*(y+1.47),vec3(.681,.621,.661),blur+.076));
       float alpha=max(ao,.71*projection*light/(1.+air*.35));
       float edge=abs(dot(across,vec3(p,1.)));
       vec2 clip=abs(q-sun*1.1);
       alpha*=(1.-smoothstep(7.1,7.49,edge))*(1.-smoothstep(5.35,6.,max(clip.x,clip.y)));
       gl_FragColor=vec4(.013,.012,.033,alpha);
     }`
 }));
 root.add(shade);
 shade.rotation.order='YXZ';shade.rotation.x=-Math.PI/2;
 const turn=new T.Quaternion(),normal=new T.Vector3(0,1,0),local=new T.Vector3();
 const tyres=[new T.Vector3(),new T.Vector3()],direction=new T.Vector3();
 function ground(body,lift,sun,lit,lane,frontLift,h){
   uniforms.frontLift.value=frontLift;
   const scale=body.scale.x;
   turn.setFromAxisAngle(normal,body.rotation.y).premultiply(root.quaternion);
   uniforms.across.value.set(Math.cos(body.rotation.y)*scale,Math.sin(body.rotation.y)*scale,lane);
   shade.rotation.y=body.rotation.y;shade.scale.setScalar(scale);shade.position.y=.058+Math.max(h[0],h[1],h[2],h[3]);
   shade.visible=lift<3.1;
   direction.set(0,0,1).applyQuaternion(turn);
   for(let j=0;j<2;j++)tyres[j].set((j*2-1)*(bike?0:kartTrack)*scale,.034+h[j+2],(bike?bikeAxle:kartAxle)*scale)
     .applyQuaternion(turn).add(root.position);
   local.copy(sun).applyQuaternion(turn.invert());
   uniforms.sun.value.set(local.x,local.z).multiplyScalar(-1/Math.max(.332,local.y));
   uniforms.air.value=lift/scale;uniforms.light.value=lit
 }
 return {ground,tyres,direction}
}

// One set of GPU buffers and finishes for every ride in this visit.
// Tail lights and boost colours still belong to the individual car.
export function kartParts(T){
 const ball=new T.SphereGeometry(1,20,14),round=new T.SphereGeometry(1,14,10),dot=new T.SphereGeometry(1,9,6);
 const tyre=new T.LatheGeometry(treadProfile.map(a=>new T.Vector2(...a)),32);
 const bead=new T.TorusGeometry(1,.048,5,24);
 const hubcap=new T.CylinderGeometry(1,1,1,20);
 const guard=new T.LatheGeometry([[.597,-.158],[.626,-.156],[.663,-.098],[.681,0],[.663,.098],[.626,.156],[.597,.158]]
   .map(a=>new T.Vector2(...a)),23,.892,1.573);
 const plume=new T.LatheGeometry([[.082,-.5],[.112,-.45],[.138,-.33],[.108,-.22],[.101,-.11],
  [.084,.025],[.076,.12],[.056,.21],[.042,.33],[.027,.43],[.002,.5]].map(k=>new T.Vector2(...k)),12);
 return {ball,round,dot,tyre,bead,hubcap,guard,plume,foil:foilStamp(T),finishPaint:paintShop(T,tyre)}
}

export function kart({T,scene,batch,cylinder,cream,black,brass,parts},i,bike){
 const {PI}=Math,{coat,paint,trim}=riders[i],root=new T.Group(),body=new T.Group(),head=new T.Group();
 scene.add(root);root.add(body);
 body.rotation.order='YXZ';
 const {ball,round,dot,tyre,bead,hubcap,finishPaint}=parts;
 const across=[0,0,PI/2],front=[PI/2,0,0];
 const {part,box,finish}=batch(body,paint),suspension=new T.Group(),axles=[];
 body.add(suspension);
 const oval=(...a)=>part(ball,...a),rod=(...a)=>part(cylinder,...a);
 const gloss=0xfff8ed,steel=0x969899,sole=0x241522;
 const tail=new T.MeshBasicMaterial({toneMapped:false});
 for(const end of [-1,1]){
   const hub=new T.Group(),steers=end<0&&!bike,wheels=[];
   const z=end*(bike?bikeAxle:kartAxle),r=bike?bikeRadius:end===1?.494:.441,half=bike?bikeHalfWidth:r*.61;
   hub.rotation.order='YZX';hub.position.set(0,r,z);suspension.add(hub);axles.push({hub,r,wheels});
   const fixed=batch(hub);
   fixed.part(hubcap,black,0,0,0,.074,bike?.41:2.11,.074,across);
   for(const side of bike?[0]:[-1,1]){
     // A turn pivots each front tyre about its own hub. The axle stays put.
     let wheel=fixed;
     if(steers){
       const pivot=new T.Group();pivot.rotation.order='YXZ';
       pivot.position.set(side*kartTrack,r,z);suspension.add(pivot);
       wheels.push(pivot);wheel=batch(pivot)
     }
     const x=steers?0:side*kartTrack,rod=(...a)=>wheel.part(hubcap,...a);
     wheel.part(tyre,0x1c1a22,x,0,0,r,half/.657,r,across);
     rod(0x211f27,x,0,0,.579*r,half*1.89,.579*r,across);
     for(const outward of bike?[-1,1]:[side]){
       const face=x+outward*half;
       const ring=(offset,radius,c)=>{
         const w=r*radius;wheel.part(bead,c,face+outward*offset,0,0,w,w,w,[0,PI/2,0])
       };
       ring(0,.759,0x292530);ring(-.009,.588,0xed9e31);
       rod(0x554650,face,0,0,.562*r,.038,.562*r,across);
       rod(0x1e1d29,face+outward*.02,0,0,.474*r,.017,.474*r,across);
       for(let j=0;j<5;j++){
         const a=2*PI*j/5;
         wheel.box(0xeaa843,face+outward*.039,Math.cos(a)*r*.33,Math.sin(a)*r*.33,.052,r*.454,.068,[a+.184,0,0]);
         wheel.part(dot,gloss,face+outward*.063,Math.cos(a)*r*.459,Math.sin(a)*r*.459,.014,.019,.019)
       }
       rod(0xde7d26,face+outward*.064,0,0,.173*r,.067,.173*r,across);
       rod(steel,face+outward*.104,0,0,.101*r,.019,.101*r,across)
     }
     if(steers)wheel.finish()
   }
   fixed.finish()
 }
 if(bike){
   // A short cafe racer with a tank, a pressed front guard and a finned
   // motor below the seat. Leave daylight between the fork and the tank.
   oval(black,0,.731,.023,.316,.319,.816,[.12,0,0]);
   oval(paint,0,1.065,-.284,.433,.355,.629,[.18,0,0]);
   oval(trim,0,1.021,-.279,.443,.051,.619,[.18,0,0]);
   oval(black,0,1.118,.32,.415,.153,.651);
   oval(0x5d3830,0,1.166,.346,.406,.133,.639);
   // Pinstripe follows the curvature of the pillion cover.
   oval(paint,0,1.231,.97,.416,.212,.561,[.146,0,0]);
   oval(trim,0,1.224,.98,.421,.037,.566,[.146,0,0]);
   oval(black,0,1.125,1.423,.279,.098,.114);
   oval(0xb62221,0,1.134,1.509,.218,.065,.043,null,tail);
   for(let j=-2;j<=2;j++)rod(0x362121,.073*j,1.134,1.549-.062*Math.abs(j/2),.007,.104,.007);
   for(let j=0;j<7;j++)oval(j%2?black:steel,0,.49+j*.055,-.198,.373,.049,.396,[.089,0,0]);
   for(const [z,r,d,c] of [[-1.029,.346,.261,black],[-1.161,.314,.126,steel],[-1.223,.293,.047,brass],[-1.25,.254,.042,0xffebbf]]){
     part(hubcap,c,0,1.442,z,r,d,r,front,c===0xffebbf)
   }
   oval(0x253451,0,1.639,-.957,.344,.329,.162,[.44,0,0]);
   oval(0x637688,0,1.794,-.998,.26,.041,.065,[.44,0,0]);
   part(parts.guard,paint,0,.56,-1.13,1,1,1,across);
   for(const s of [-1,1]){
     // The fork meets the front hub. A swingarm takes the rear hub.
     rod(steel,s*.239,1.03,-.985,.052,1.007,.052,[.302,0,0]);
     rod(brass,s*.239,.75,-1.07,.069,.435,.069,[.302,0,0]);
     rod(0x32292c,s*.239,.723,.696,.074,1.11,.074,[-1.18,0,0]);
     rod(steel,s*.265,.578,-1.136,.079,.062,.079,across);
     rod(0xffa221,s*.367,1.472,-1.009,.072,.132,.072,front,true);
     rod(black,s*.323,.642,.046,.174,.121,.174,across);
     rod(steel,s*.387,.642,.046,.131,.043,.131,across);
     rod(black,s*.237,.916,.868,.051,.708,.051,[-.495,0,0]);
     for(let j=-3;j<=3;j++)rod(brass,s*.237,.915+j*.06,.872-j*.032,.071,.032,.071,[-.495,0,0]);
     rod(steel,s*.335,.506,.204,.068,.319,.068,[-.916,0,0]);
     rod(steel,s*.335,.568,.684,.068,.858,.068,[1.107,0,0]);
     part(dot,steel,s*.335,.389,.306,.068,.079,.071);
     rod(brass,s*.293,1.126,1.266,.048,.093,.048,front);
     for(const k of [.845,1.125])rod(0x332e2d,s*.346,.85,k,.153,.078,.153,[PI*.528,0,0]);
     oval(black,s*.401,.895,-.315,.046,.124,.29,[.271,0,0])
   }
 }else{
   const base=i===6?0x15468b:0x242534;
   box(0x1d1c28,0,.288,.038,1.465,.16,2.375);
   fairing(T,part,paint,trim,i===6?dot:null);
   oval(base,0,.241,-1.21,.768,.126,.576);
   oval(paint,0,.355,-1.186,.762,.115,.585);
   oval(black,0,.567,.457,.652,.46,.684);
   oval(paint,0,.881,.593,.686,.51,.261);
   oval(0x292130,0,.921,.516,.603,.42,.235);
   box(0x302a35,0,.667,.934,1.167,.574,.617);
   for(let j=0;j<6;j++)box(j%2?steel:0x5b4d54,0,.56+j*.065,1.25,.74,.034,.035);
   for(const side of [-1,1]){
     const x=side*.815;
     oval(paint,x,.489,-.045,.342,.266,.481);
     oval(base,x,.338,-.045,.349,.144,.496);
     oval(trim,x,.538,-.032,.343,.042,.469);
     oval(base,side*.567,.316,-1.054,.159,.138,.52,[.064,side*.09,0]);
     oval(trim,side*.507,.411,-1.166,.129,.067,.378,[.019,-side*.089,0]);
     // Recessed round lights and their spun alloy bezels.
     for(const [k,r] of [.109,.089,.073].entries()){
       part(hubcap,[black,steel,0xffe495][k],side*.431,.514,-1.568-k*.017,r,.034,r,[1.826,-side*.42,0],k===2)
     }
     for(let j=0;j<3;j++)box(0x18141b,side*1.139,.509,.055-j*.093,.027,.124,.048,[-.41,0,0]);
     box(0x121621,side*.53,1.023,1.102,.095,.749,.138,[.406,0,0]);
     rod(steel,side*.532,1.323,1.234,.042,.451,.042,across);
     for(const j of [-1,1])rod(brass,side*.564,1.009+j*.214,1.097+j*.092,.027,.067,.027,across);
     oval(0xfff1da,side*.435,.934,1.247,.162,.069,.044,null,tail);
     oval(gloss,side*.459,.948,1.284,.054,.014,.012,null,true);
     // Exhaust shields peeking out behind the shoulders.
     rod(0x43414b,side*.558,.979,.76,.122,.62,.122,[.49,0,side*.31]);
     rod(steel,side*.637,1.224,.898,.145,.119,.145,[.49,0,side*.31]);
     rod(black,side*.654,1.274,.93,.112,.047,.112,[.49,0,side*.31])
   }
   for(let j=-3;j<=3;j++)box(0x241e28,j*.094,.413,1.187,.019,.163,.312,[-.16,0,0]);
   for(const s of [-1,1]){
     box(0x342e31,s*.329,.689,1.271,.026,.383,.032);
     for(const k of [-1,1])rod(steel,s*.329,.676+k*.133,1.29,.021,.023,.021,front)
   }
 }
 const jets=[];
 for(const side of [-1,1]){
   const x=side*(bike?.346:.48),y=bike?.86:.553,z=bike?1.47:1.565;
   rod(0x665f64,x,y,z-.24,.147,.52,.147,[PI*.528,0,0]);
   rod(brass,x,y+.012,z,.155,.074,.155,front);
   rod(black,x,y+.013,z+.043,.117,.024,.117,front);
   for(const h of [.081,.27]){
     rod(steel,x,y+.012-h*.087,z-h,.156,.034,.156,[PI*.528,0,0]);
     rod(0x3d3336,x,y+.012-h*.087,z-h-.018,.153,.009,.153,[PI*.528,0,0])
   }
   for(let k=0;k<6;k++){
     const a=k*PI/3;
     part(dot,0x71422a,x+.136*Math.sin(a),y+.012+.136*Math.cos(a),z+.038,.012,.012,.008)
   }
   const flame=new T.MeshBasicMaterial({color:0xffba40,toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
   const pulse={value:0},hot={value:0};
   flame.onBeforeCompile=program=>{
     program.uniforms.pulse=pulse;program.uniforms.hot=hot;
     const plume='uniform float pulse, hot; varying vec3 plume;\n';
     program.vertexShader=plume+program.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float z=position.y+.5;
       float wave=sin(22.*z-pulse*29.+3.*position.x);
       transformed.xz*=1.+z*(.21*wave+.19*sin(pulse*37.+17.*z))+.28*hot*(1.-z*.6);
       transformed.xz+=z*z*vec2(.027*sin(12.*z-pulse*21.),-.041-.023*wave);
       plume=vec3(position.xz,z);
     `);
     program.fragmentShader=plume+program.fragmentShader.replace('#include <opaque_fragment>',`
       float z=plume.z;
       float w=sin(21.*z-17.*pulse+42.*plume.x)*sin(24.*z-21.*pulse+41.*plume.y);
       float flicker=smoothstep(.04,.6,z)*w;
       float core=1.-smoothstep(.0,.32+.22*hot,z);
       outgoingLight=mix(1.8*outgoingLight,vec3(.64,.93,2.24)+vec3(1.1,.85,.45)*hot,core)+(.66+1.15*hot)*(1.-smoothstep(.06,.47+.24*hot,z));
       diffuseColor.a*=smoothstep(.0,.052,z)*(1.-smoothstep(.01,.86,z+.12*flicker));
       diffuseColor.a*=1.-.56*smoothstep(.035,.113,abs(plume.x));
       #include <opaque_fragment>
     `)
   };
   const jet=new T.Mesh(parts.plume,flame);
   jet.renderOrder=1;
   jet.rotation.x=PI/2;jet.position.set(x,y+.02,z+.046);jet.visible=false;body.add(jet);jets.push({jet,pulse,hot,z:z+.05});
 }
 const seat=bike?.249:0;
 const rider=new T.Group(),controls=new T.Group(),cloth=new T.Group();
 body.add(rider,controls);rider.add(head,cloth);rider.position.y=.89+seat;
 const keith=i===6,hide=0x191d2a,sleeveColour=keith?hide:paint;
 const jacket=batch(rider),rim=batch(controls),scarf=batch(cloth);
 const suit=(...a)=>jacket.part(round,...a);
 suit(black,0,.097,.129,.482,.495,.399,[bike?-.49:-.07,0,0]);
 suit(sleeveColour,0,.26,.087,.498,.395,.423);
 if(bike){
   controls.position.set(0,1.46,-.773);
   rim.part(cylinder,black,0,0,0,.052,1.35,.052,across);
   for(const s of [-1,1]){
     rim.part(cylinder,0x3b3031,s*.523,0,.037,.069,.298,.069,across);
     rim.part(cylinder,brass,s*.681,0,.037,.073,.041,.073,across);
     rim.part(cylinder,steel,s*.32,0,0,.082,.066,.082,across);
     rim.part(cylinder,steel,s*.338,-.014,-.081,.021,.182,.021,front);
     rim.part(cylinder,steel,s*.518,-.033,-.174,.022,.375,.022,[0,-s*.13,PI/2]);
     rim.part(cylinder,black,s*.18,-.02,-.012,.064,.072,.064,across)
   }
 }else{
   controls.position.set(0,1.056,-.693);
   const steer=new T.TorusGeometry(1,.146,9,34);
   rim.part(steer,0x1b1720,0,0,0,.443,.443,.443);
   rod(0x3d3441,0,.981,-.769,.082,.36,.082,[.687,0,0]);
   rod(black,0,1.056,-.693,.128,.099,.128,[.896,0,0]);
   rod(0xf2a439,0,1.027,-.743,.087,.026,.087,[.896,0,0]);
   for(const s of [-1,1]){
     rim.box(steel,s*.227,.022,0,.396,.045,.089,[0,0,s*.108]);
     rim.box(brass,s*.332,-.059,0,.127,.081,.041,[0,0,s*.09]);
     rim.box(0x262330,s*.276,.054,.066,.096,.106,.056,[0,0,s*.23])
   }
   rim.box(steel,0,-.219,0,.057,.407,.082);
   rim.box(0xffae29,0,.442,0,.083,.137,.132)
 }
 for(const side of [-1,1]){
   oval(black,side*.425,.801+seat,-.205,.191,.21,.352,[-.204,0,0]);
   if(!bike){
     oval(0x774528,side*.524,.65,-.597,.184,.236,.268,[.371,-side*.319,0]);
     oval(0xac6335,side*.534,.689,-.718,.176,.182,.217,[.214,-side*.33,0]);
     oval(sole,side*.562,.567,-.812,.178,.11,.21,[.445,-side*.267,0])
   }
 }
 if(keith){
   suit(0xfff8ed,0,.285,-.287,.159,.252,.06);
   for(const side of [-1,1]){
     suit(0x343740,side*.186,.38,-.259,.085,.223,.077,[0,0,-side*.34]);
     suit(0xb0a9a3,side*.133,.224,-.318,.013,.149,.014,[0,0,-side*.16])
   }
   suit(hide,0,.462,.12,.45,.112,.4);
   // Short cream neckerchief, with a double stitched vermilion tip.
   suit(0xf0d7aa,0,.492,.04,.445,.086,.39);
   cloth.position.set(-.224,.463,.342);
   // A pair of stitched stripes continues around the back of the jacket.
   for(const s of [-1,1]){
     suit(0xab4826,s*.334,.355,.28,.097,.045,.135,[0,s*.81,.2*s]);
     suit(0xf2d292,s*.341,.414,.257,.074,.026,.119,[0,s*.82,.2*s])
   }
   scarf.part(ball,0xf6e4be,0,0,.392,.105,.032,.506);
   scarf.part(ball,0xe34824,0,0,.747,.078,.035,.069);
   scarf.part(ball,0xedb55c,.088,-.021,.24,.074,.027,.376,[.22,.39,.06]);
   for(const s of [-1,1]){
     suit(0x484656,s*.317,.247,.302,.055,.058,.07);
     suit(0xbd492c,s*.326,.258,.34,.026,.035,.04)
   }
 }else{
   // Folded scarf and a tiny gold buckle above the seat.
   suit(trim,0,.491,.03,.505,.151,.426);
   cloth.position.set(.185,.51,.342);
   scarf.part(ball,trim,0,0,.368,.121,.058,.494);
   scarf.part(ball,trim,-.177,-.023,.26,.091,.052,.376,[0,-.33,0]);
   scarf.part(ball,paint,0,0,.65,.104,.052,.047);
   suit(brass,0,.472,-.404,.129,.116,.064);
 }
 finish();jacket.finish();rim.finish();scarf.finish();
 const h=batch(head),p=(...args)=>h.part(args[4]<.075?dot:ball,...args);
 const eyes=new T.Group(),gaze=batch(eyes),eye=(...args)=>gaze.part(args[4]<.04?dot:ball,...args);
 head.add(eyes);
 head.position.set(0,1.02,bike?-.205:-.057);
 const dark=0x21191d,eyeY=i===3?.355:.012;
 function look(s,x,z,iris){
   const y=eyeY,q=[0,-s*.31,0],cx=x-s*.012;
   eye(gloss,x,y,z,.122,.139,.061,q);
   eye(dark,cx,y-.004,z-.047,.083,.105,.036,q);
   eye(iris,cx,y-.005,z-.055,.076,.095,.037,q);
   eye(0x161523,cx-s*.004,y+.001,z-.068,.056,.076,.031,q);
   eye(0xfffdf6,cx-.019,y+.047,z-.096,.021,.024,.012,q);
   eye(0xfffdf6,cx+.022,y-.043,z-.097,.009,.01,.009,q)
 }
 // The smile curves back into the cheeks, with the corners turned up.
 function smile(x,y,z,w,r){
   const arc=ball.clone(),pos=arc.attributes.position;
   for(let k=0;k<pos.count;k++){
     const u=pos.getX(k);
     pos.setY(k,pos.getY(k)+.72*u*u);
     pos.setZ(k,pos.getZ(k)+1.28*u*u)
   }
   arc.computeVertexNormals();
   h.part(arc,0x431923,x,y,z,w,r,.042);
   h.part(arc,gloss,x,y+r*.452,z-.034,w*.753,r*.237,.017);
   h.part(arc,0xeb6b6e,x,y-r*.599,z-.022,w*.55,r*.303,.019)
 }
 if(keith){
   const rim=new T.TorusGeometry(1,.077,8,36),knit=0x18171c,gold=0xffbb35;
   const line=(a,b,r,c=dark)=>{
     const A=new T.Vector3(...a),B=new T.Vector3(...b),u=B.clone().sub(A);
     const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u.clone().normalize());
     h.part(cylinder,c,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,r,u.length()+r,r,q)
   };
   h.part(new T.SphereGeometry(1,42,30),coat,0,-.002,-.006,.644,.604,.617);
   h.part(new T.SphereGeometry(1,40,24),0x21181a,0,.12,.109,.646,.529,.563);
   const wool=new T.MeshStandardMaterial({roughness:.96});
   wool.onBeforeCompile=s=>{
     s.vertexShader='varying vec4 yarn;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       yarn=vec4(position,step(.25,instanceMatrix[1].y));
     `);
     s.fragmentShader='varying vec4 yarn;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       float a=atan(yarn.x,yarn.z),v=yarn.y;
       // Columns of interlocking V stitches follow the ribbing on the cuff.
       vec2 stitch=vec2(a*17.1887,v*mix(7.5,21.,yarn.w));
       float visible=1.-smoothstep(.31,.92,max(fwidth(stitch.x),fwidth(stitch.y)));
       float yarnLight=sin((stitch.y+.82*abs(fract(stitch.x)-.5))*6.283);
       float seam=abs(fract(a*1.27324)-.5);
       float fold=1.-smoothstep(.0,.058,seam);
       outgoingLight=outgoingLight*1.28+vec3(.005,.0055,.007);
       outgoingLight*=.94+.11*cos(a*54.)+.34*yarnLight*visible-.29*fold*yarn.w;
       float fuzz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
       outgoingLight+=vec3(.13,.096,.071)*fuzz*(1.+.56*yarnLight*visible);
       // A folded label on the brim, stitched straight into the cuff.
       vec2 tag=vec2((a-2.37)*7.7,v*2.42);
       float hem=max(abs(tag.x),abs(tag.y));
       float tab=(1.-yarn.w)*(1.-smoothstep(.88,1.,hem));
       float line=1.-smoothstep(.04,.13,abs(abs(tag.y-.36*tag.x)-.21));
       vec3 dye=mix(vec3(.64,.048,.018),vec3(.96,.84,.61),line*(1.-smoothstep(.51,.61,abs(tag.x))));
       outgoingLight+=tab*(.69+.13*yarnLight*visible-.36*smoothstep(.75,.86,hem))*dye;
       #include <opaque_fragment>
     `)
   };
   h.part(new T.SphereGeometry(1,36,22),knit,0,.383,.016,.678,.424,.656,null,wool);
   // A single ribbed cuff avoids little specular dots catching the sun on turns.
   const cuff=new T.CylinderGeometry(.992,1,1,216,6,true);
   const yarn=cuff.attributes.position;
   for(let j=0;j<yarn.count;j++){
     const y=yarn.getY(j),r=1.012+.010*Math.cos((j%217)*PI*.5)-.093*y*y;
     yarn.setXYZ(j,yarn.getX(j)*r,y,yarn.getZ(j)*r)
   }
   cuff.computeVertexNormals();
   h.part(cuff,0x292931,0,.399,.009,.687,.174,.663,[-.08,0,0],wool);
   p(knit,0,.318,.007,.683,.033,.657,[-.08,0,0]);
   smile(0,-.307,-.555,.201,.092);
   p(dark,0,-.488,-.362,.123,.054,.077);
   p(dark,0,-.532,-.251,.196,.068,.133);
   p(0xe9a074,0,-.112,-.628,.125,.098,.115);
   const lens=new T.CircleGeometry(1,36),glass=new T.MeshPhongMaterial({transparent:true});
   lens.attributes.position.setZ(0,-.18);lens.computeVertexNormals();
   for(const s of [-1,1]){
     p(coat,s*.613,-.057,-.012,.113,.166,.14);
     p(0xac5636,s*.652,-.067,-.085,.07,.102,.076);
     p(0xdd8556,s*.666,-.101,-.133,.049,.058,.043);
     look(s,s*.21,-.572,0x8a4f2d);
     p(dark,s*.16,.216,-.58,.082,.035,.027,[0,-s*.31,s*.29]);
     p(dark,s*.266,.212,-.534,.107,.036,.031,[0,-s*.462,-s*.324]);
     p(dark,s*.107,-.196,-.58,.129,.036,.038,[0,-s*.205,-s*.117]);
     p(dark,s*.215,-.207,-.546,.044,.023,.033,[0,-s*.35,-s*.69]);
     h.part(rim,dark,s*.228,.012,-.644,.196,.183,.199,[0,-s*.28,0]);
     h.part(lens,gloss,s*.228,.012,-.644,.19,.18,.25,[0,-s*.28,0],glass);
     line([.414*s,.042,-.588],[.546*s,.078,-.418],.017);
     line([.546*s,.078,-.418],[.643*s,.069,-.034],.017);
     p(0xcf9557,.428*s,.05,-.573,.019,.019,.022)
   }
   line([-.043,.057,-.696],[.043,.057,-.696],.017);
   h.part(rim,gold,.66,-.202,-.072,.078,.088,.135,[0,.8,0]);
 }else{
   p(coat,0,0,0,.656,.604,.607);
   // Each courier has a different profile and face, goggles pushed up for the starting grid.
   for(const side of [-1,1]){
     const x=side*.237;
     if(i===5){
       if(side<0)p(0x603e2e,0,-.02,-.312,.54,.48,.365);
       p(0x3a2932,.36*side,.34,-.26,.225,.214,.322);
       p(0x171c2e,x,.028,-.661,.142,.095,.044);
       p(0x65e7fe,x,.029,-.695,.066,.058,.027);
       p(0xebf8ff,x-.021,.044,-.719,.021,.021,.016);
       p(0x923825,0,-.27,-.25,.644,.263,.508,[.085,0,side*.045]);
       p(0xda7643,0,-.203,-.305,.641,.061,.456,[.03,.12,side*.084]);
       p(0x68432a,0,.364,-.021,.61,.162,.586,[0,0,side*.16]);
       if(side<0)p(0xaf6135,0,.408,.049,.57,.113,.561);
       p(0xa75b28,.59*side,-.032,.071,.092,.146,.143);
       continue
     }
     if(i===0||i===2){
       const height=i===2?.54:.392;
       const rot=[i===2?.23:0,0,-side*(i===2?.142:.43)];
       p(i===0?black:coat,side*.387,.398+height*.39,.02,.194,height,.149,rot);
       p(i===0?coat:0xffb39e,side*.387,.388+height*.39,-.041,.143,height*.827,.136,rot)
     }
     if(i===4){p(coat,side*.492,.367,0,.186,.185,.118);p(0x482730,side*.492,.374,-.042,.114,.116,.118)}
     if(i===1)p(cream,x,-.046,-.426,.308,.344,.162);
     if(i===3)p(coat,x*1.33,.346,-.221,.235,.239,.208);
     look(side,i===3?x*1.33:x,i===3?-.405:-.554,[0x6c341c,0x27558a,0x90466a,0x255039,0x88492f][i]);
     if(i!==1&&i!==3)p(cream,side*.126,-.157,-.516,.204,.112,.131);
     if(i!==3){
       p(black,x,.305,-.461,.219,.16,.125);
       p(brass,x,.306,-.472,.197,.137,.131);
       p(0x1c4059,x,.306,-.481,.172,.115,.131);
       p(0x97eafa,x+.053,.345,-.604,.061,.017,.013,[0,0,.37]);
     }
   }
   if(i===3){
     p(cream,0,-.217,-.457,.454,.237,.159);
     smile(0,-.126,-.599,.252,.12)
   }
   else if(i!==5)p(i===1?0xff9e1f:black,0,-.123,-.652,i===1?.181:.092,.065,.064);
   if(i!==5&&i!==3)smile(0,i===1?-.202:-.246,i===1?-.581:-.605,.152,.066);
   if(i===1)p(0xffbf2b,0,-.27,-.614,.13,.04,.084);
   if(i!==3){
     p(black,0,.247,.004,.669,.087,.58);
     p(trim,0,.242,.017,.679,.044,.576)
   }
 }
 h.finish();gaze.finish();
 const {cell,spin,satin,coat:enamel}=finishPaint(body);
 const wing=bike?null:racingFoil(T,body,parts.foil(paint,trim),enamel(cell));
 const grip=racingGloves(T,body,rider,controls,round,satin,bike,sleeveColour,trim);
 let steering=0;
 // Keep the close model for the player, inventory and salute. On the far
 // straight, a rival's entire head can cover less than one nearby glove.
 const rounds=[];
 body.traverse(m=>{
   if(m.isInstancedMesh&&(m.geometry===round||m.geometry===ball))rounds.push([m,m.geometry])
 });
 function detail(distanceSquared){
   for(const [m,g] of rounds)m.geometry=distanceSquared>34**2?dot:distanceSquared>16**2?round:g
 }
 function tread(speed,wet,dt){
   spin.value.x=Math.min(1,Math.abs(speed)*.074);
   spin.value.y=Math.max(wet,spin.value.y*Math.exp(-dt*.82))
 }
 const contact=contactShadow(T,root,bike);
 const chassis=new T.Quaternion(),roadYaw=new T.Quaternion(),axis=new T.Vector3(0,1,0);
 // The seat and the suspension have separate pivots. A boost pulls the
 // rider forward, while a bump throws them back against the seat.
 function pose(t,turn,run,rev,lift,shock,cheer,hit,squat,load,angle){
   const lean=turn*(bike?.185:.24),wave=Math.sin(t*12+i);
   rider.rotation.set(-squat*.25-run*.114+shock*.14+hit*.26+rev*.075+load*1.1,-turn*.125,-lean+hit*.23*wave);
   rider.position.x=turn*(bike?.079:.037);
   rider.position.y=.89+seat-squat*.11-shock*.094+cheer*.11+Math.min(.094,lift*.034);
   head.rotation.y=-turn*.31+cheer*.66;
   head.rotation.z=lean*.45+wave*.08*cheer+(bike?turn*.143:0);
   head.rotation.x=.14*squat+.052*wave*rev-shock*.19+.068*run-load*1.4;
   const blink=Math.max(0,1-Math.abs((t+i*.71)%4.23-3.36)*14,
     Math.min(.79,.76*hit+.37*shock+.16*run*Math.abs(turn)));
   eyes.scale.y=1-.94*blink;
   eyes.position.y=eyeY*(1-eyes.scale.y);
   steering=angle;grip(steering,cheer,wave);
   cloth.rotation.set(.91-run*.89+(.04+.085*run)*wave,(keith?-.17:.17)+turn*.55+.112*wave,.27*wave);
 }
 function ground(lift,sun,lit,braking,u,lane,travel,quiet,dt,rapid,shock){
   cell.value=u*64;
   wing?.(dt,rapid,braking,lift,shock,quiet);
   tail.color.setRGB(braking?3.5:.48,braking?.131:.008,.003);
   // Ground the axles in the banked road frame, independent of chassis
   // roll and suspension travel. Keep the rear contact during a wheelie.
   let frontLift=0;
   if(lift>.001){
     suspension.position.set(0,0,0);suspension.quaternion.identity()
   }else{
     chassis.copy(body.quaternion).invert();
     roadYaw.setFromAxisAngle(axis,body.rotation.y);
     suspension.quaternion.multiplyQuaternions(chassis,roadYaw);
     suspension.position.set(0,0,0);
     if(bike){
       const roll=body.rotation.z,pitch=Math.max(0,body.rotation.x-(quiet?0:travel.pitch));
       suspension.rotateZ(roll);suspension.rotateX(pitch);
       frontLift=seatBike(suspension.position,roll,pitch);
       suspension.position.applyQuaternion(roadYaw)
     }
     suspension.position.y-=body.position.y/body.scale.y;
     suspension.position.applyQuaternion(chassis)
   }
   const {h}=travel,scale=body.scale.x;
   if(bike)chassis.multiplyQuaternions(body.quaternion,suspension.quaternion);
   for(let i=0;i<2;i++){
     const {hub,r,wheels}=axles[i];
     const a=h[2*i]/scale,b=h[2*i+1]/scale;
     if(bike){
       // A hub moves along the fork. Project that travel onto the normal
       // of the road, even when the bike is banked and the front is up.
       hub.position.y=r+(a?a/(1-2*(chassis.x**2+chassis.z**2)):0)
     }else{
       hub.position.y=r+(a+b)*.5;
       hub.rotation.z=Math.asin((b-a)/(2*kartTrack));
       if(wheels.length){
         wheels[0].position.y=r+a;wheels[1].position.y=r+b
       }
     }
   }
   contact.ground(body,lift,sun,lit,lane,frontLift,h)
 }
 // Look at the lens and lift the outside glove for a beat. pose() owns
 // the reset, so skipping during the greeting never latches a hand up.
 const eyeLine=new T.Vector3();
 function salute(position,look,lift,time){
   root.worldToLocal(eyeLine.copy(position));
   head.rotation.y=look*Math.max(-.83,Math.min(.83,Math.atan2(-eyeLine.x,-eyeLine.z)));
   head.rotation.x=look*Math.atan2(eyeLine.y-2,Math.hypot(eyeLine.x,eyeLine.z));
   grip(steering,lift,Math.sin(time*42));
   head.rotation.z=.08*lift
 }
 return {root,body,head,jets,bike,i,axles,pose,detail,salute,ground,tread,tyres:contact.tyres,direction:contact.direction,s:0,x:0,slow:0}
}

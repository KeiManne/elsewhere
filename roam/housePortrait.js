import {droidKit} from './linerDroids.js';
import {enunciate} from './houseVoice.js';
const {PI}=Math;

// One subdivision for the face closest to the lens. Each shared edge is
// bowed along the two tangent planes. Retain the capture's UVs and every
// facial control, including points which coincide until the mouth opens.
function roundCheeks(T,g){
 const attrs=g.attributes,ids=g.index.array,size=attrs.position.count;
 const extra=new Map(),indices=[],fields=Object.entries(attrs).map(([name,a])=>({
   name,n:a.itemSize,values:Array.from(a.array)
 }));
 const {values:p}=fields.find(f=>f.name==='position');
 const {values:n}=fields.find(f=>f.name==='normal');
 const a=new T.Vector3(),b=new T.Vector3(),h=new T.Vector3(),m=new T.Vector3();
 const mid=(i,j)=>{
   const key=i<j?i*size+j:j*size+i,seen=extra.get(key);
   if(seen!==undefined)return seen;
   const u=p.length/3;extra.set(key,u);
   for(const {n,values:v} of fields)for(let k=0;k<n;k++)v.push((v[n*i+k]+v[n*j+k])*.5);
   a.fromArray(n,3*i);b.fromArray(n,3*j);
   h.fromArray(p,3*j).sub(m.fromArray(p,3*i));
   if(a.dot(b)>.63&&h.lengthSq()<.0025){
     // Cap the lift below the diameter of a spectacle wire.
     m.copy(a).multiplyScalar(-a.dot(h)).addScaledVector(b,b.dot(h)).multiplyScalar(.125).clampLength(0,.00155);
     p[u*3]+=m.x;p[u*3+1]+=m.y;p[u*3+2]+=m.z
   }
   m.addVectors(a,b);
   if(m.lengthSq()<.001)m.copy(a);
   m.normalize().toArray(n,3*u);
   return u
 };
 for(let k=0;k<ids.length;k+=3){
   const i=ids[k],j=ids[k+1],l=ids[k+2],u=mid(i,j),v=mid(j,l),w=mid(l,i);
   indices.push(i,u,w,u,j,v,v,l,w,u,v,w)
 }
 for(const {name,n,values} of fields)g.setAttribute(name,new T.Float32BufferAttribute(values,n));
 g.setIndex(indices)
}

// The shadow belongs just below the frame and the nose pads. Evaluate in
// head coordinates so it stays with the wire when he glances at the glass.
export function portrait(T,head,frames=false){
 const face=head.children.find(o=>o.geometry?.attributes.muscle);
 roundCheeks(T,face.geometry);
 const lips=new T.Vector4(0,0,0,0),take=enunciate();
 let open=0;
 const m=face.material,paint=m.onBeforeCompile;
 m.defines.CHIEFS_PORTRAIT=1;
 if(frames)m.defines.FRAME_SHADOW=1;
 m.onBeforeCompile=function(shader){
   paint.call(this,shader);
   const delivery='varying vec3 cheek;uniform vec4 lips;\n';
   shader.uniforms.lips={value:lips};
   shader.vertexShader=delivery+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     cheek=position;
     // Pull the muscle around the mouth forwards as the lips round.
     // Deform both lip boundaries and the interior with the same field.
     vec2 centre=position.xy-vec2(0.,.043);
     vec2 distanceToLip=centre*vec2(17.4,39.);
     float front=smoothstep(.033,.086,-position.z);
     float shape=front*exp(-dot(distanceToLip,distanceToLip));
     float corners=smoothstep(.003,.031,abs(centre.x));
     float side=clamp(.8+centre.x*6.,.43,1.);
     float raise=shape*corners*side*lips.w;
     transformed.x+=centre.x*shape*(-.354*lips.x+.098*lips.w);
     transformed.z-=.0076*shape*lips.x-.0024*raise;
     transformed.y+=.0052*raise-.17*shape*centre.y*max(0.,lips.z);
     transformed.z+=.002*shape*max(0.,lips.z);
     // A smile raises the pad of the cheek on the same side.
     vec2 cheekbone=(vec2(abs(position.x),position.y)-vec2(.057,.082))*vec2(37.,32.);
     transformed.y+=.0031*lips.w*front*side*exp(-dot(cheekbone,cheekbone));
   `);
   shader.fragmentShader=delivery+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     float span=fwidth(pupil.x);
     if(layer.y>0.){
       // Cast a shadow from the upper lip. The teeth stay fixed in the
       // skull while the jaw opens, so reveal less of them on a wide vowel.
       float x=abs(pupil.x),y=layer.y+x*x*.20;
       // The two central incisors are wider. Recess the canines and
       // soften the scallops at a distance so they don't shimmer.
       float arc=x*3.41+.742*x*x;
       float crown=4.*fract(arc)*(1.-fract(arc));
       float blur=clamp(span*(3.41+1.484*x)*1.45,.0,1.);
       crown=mix(crown,.63,blur);
       float reach=.581-.148*pose.x+.085*lips.z-.109*x+.072*crown;
       float tooth=smoothstep(.027,.128,y)*(1.-smoothstep(reach-.038,reach+.066,y));
       float under=smoothstep(.51,.84,y-.27*lips.z)*(1.-smoothstep(.86,1.1,y));
       float inside=1.-smoothstep(.29,.955,x);
       vec3 tongue=vec3(.145,.028,.032)*(.42+.39*max(0.,-lips.z))*under;
       vec3 gum=vec3(.019,.003,.002)+tongue*inside;
       vec3 ivory=vec3(.51,.452,.388)*(.74+.26*crown)*(.52+.48*smoothstep(.061,.31,y));
       diffuseColor.rgb=mix(gum,ivory,min(1.,1.32*lips.y)*inside*tooth);
       roughnessFactor=.609;
     }
     float plane=smoothstep(.017,.099,-cheek.z);
     float faceMask=plane*(1.-smoothstep(.164,.22,cheek.y))*(1.-smoothstep(.01,.36,layer.z));
     #ifdef FRAME_SHADOW
     vec2 glasses=cheek.xy+vec2(-.003,.006);
     float d=length(vec2(abs(glasses.x)-.046,1.227*(glasses.y-.133)));
     float eyeShadow=1.-smoothstep(.0,.0068,abs(d-.036));
     float pad=length(vec2(abs(cheek.x)-.015,(cheek.y-.113)*.63));
     diffuseColor.rgb*=1.-plane*(.133*eyeShadow+.24*(1.-smoothstep(.001,.009,pad)));
     #endif
     // Fine skin breakup fades to the original photograph at walking range.
     vec2 st=(cheek.xy+vec2(.573,.231)*cheek.z)*1612.;
     float fade=1.-smoothstep(.57,1.43,length(fwidth(st)));
     vec3 h=fract(vec3(floor(st).xyx)*vec3(.1031,.103,.0973));
     h+=dot(h,h.yzx+33.33);
     float pore=fract((h.x+h.y)*h.z)-.5;
     float nose=1.-smoothstep(.01,.035,abs(cheek.x));
     float under=1.-smoothstep(.012,.035,cheek.y);
     roughnessFactor-=faceMask*(.073+.071*nose+.104*fade*pore);
     diffuseColor.rgb*=1.+faceMask*(.117*fade*pore-.119*under);
   `)
 };
 return (dt,text,time,volume,lift,gaze,smile)=>{
   const [jaw,round,teeth,press]=take(text,time);
   const k=1-Math.exp(-dt*47);
   const voice=Math.min(1,volume*4.4);
   const travel=jaw*(.204+.367*voice+.429*volume);
   open+=(travel-open)*(1-Math.exp(-dt*(press===1?75:48)));
   lips.x+=(round*(.46+.54*voice)-lips.x)*k;
   lips.y+=(teeth-lips.y)*k;
   lips.z+=(press-lips.z)*k;
   lips.w+=(smile-lips.w)*(1-Math.exp(-dt*8));
   head.talk(open,lift,gaze)
 }
}

export function spectacles(T,head){
 const express=portrait(T,head,true);
 const wire=0x925832,gold=0xd6a656,tortoise=0x2d1f1a;
 const {part,peg,cap,round,mount}=droidKit(T,null,new T.MeshStandardMaterial({
   vertexColors:true,metalness:.27,roughness:.296
 }));
 const pipe=(points,c,r)=>{
   const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   part(new T.TubeGeometry(curve,22,r,8),c,0,0,0,1,1,1)
 };
 const glass=new T.MeshPhongMaterial({color:0xaeb3b7,transparent:true,opacity:.026,depthWrite:false,specular:0x444b4d,shininess:167});
 glass.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 view=normalize(cameraPosition-roomPoint);
     vec3 reflected=reflect(-view,inverseTransformDirection(normal,viewMatrix));
     vec3 pendant=normalize(vec3(-3.48,2.642,-.74)-roomPoint);
     float paper=smoothstep(.966,.997,dot(reflected,pendant));
     vec3 rain=normalize(vec3(3.768,1.83,-1.82)-roomPoint);
     float windowLight=smoothstep(.921,.992,dot(reflected,rain));
     outgoingLight=vec3(.28,.23,.171)+vec3(1.1,.58,.22)*paper+vec3(.16,.315,.48)*windowLight;
     diffuseColor.a+=.133*paper+.086*windowLight;
     #include <opaque_fragment>
   `)
 };
 // A split radial grid gives the curved lens a moving, soft reflection.
 const optic=new T.RingGeometry(0,1,56,8),a=optic.attributes.position;
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i);
   a.setXYZ(i,x*.0373,y*.0307,.006*(1.-x*x-y*y))
 }
 optic.computeVertexNormals();
 const rim=new T.TorusGeometry(1,.037,9,56);
 for(const s of [-1,1]){
   const pane=new T.Mesh(optic,glass);
   pane.position.set(s*.046,.133,-.126);
   pane.rotation.set(.037,PI-.264*s,0);head.add(pane);
   part(rim,wire,s*.046,.133,-.126,.0376,.0309,.048,.037,-.264*s);
   part(rim,gold,s*.046,.133,-.1272,.0377,.0309,.022,.037,-.264*s);
   round(wire,s*.0853,.134,-.116,.009,.0049,.004);
   peg(gold,s*.088,.134,-.115,.0037,.0055);
   pipe([[s*.088,.134,-.115],[s*.096,.135,-.083],[s*.102,.139,-.038],[s*.104,.14,.008]],wire,.0016);
   pipe([[s*.102,.139,-.035],[s*.104,.14,.008],[s*.1,.137,.021],[s*.1,.111,.038]],tortoise,.0023);
   pipe([[s*.012,.121,-.135],[s*.017,.123,-.127],[s*.016,.115,-.12]],gold,.00097);
   part(cap,0xa37656,s*.016,.114,-.121,.006,.015,.009,0,.22*s,.14*s);
   part(cap,gold,s*.014,.146,-.135,.0054,.0047,.0041)
 }
 pipe([[-.014,.146,-.135],[-.009,.146,-.139],[0,.15,-.14],[.009,.146,-.139],[.014,.146,-.135]],wire,.00157);
 mount(head);
 return express
}

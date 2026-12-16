import {streetPlate} from './streetPlate.js';
import fit from './namiHeads.json' with {type:'json'};
const {abs,min,max,exp}=Math;
const raw=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0));
const triangles=new Uint16Array(raw(fit.triangles).buffer);

// One texture per cast. Each vertex has a lower resolution
// colour too, so the actor stays visible on a slow or failed fetch.
export function castMap(T,sheet,heads=fit.heads){
 const ready={value:0};
 const map=new T.Texture();
 map.colorSpace=T.SRGBColorSpace;
 let requested=false;
 function load(url){
   if(requested)return;
   requested=true;
   // The same sheet follows the player from Ocean Drive to Ren's bar.
   // Avoid blocking either doorway on a synchronous flip during upload.
   return streetPlate(T,url,map,()=>{ready.value=1})
 }
 if(sheet)load(sheet);
 return {map,ready,heads,load}
}

// Sweep locks back from the forehead and temples. The undercut turns
// into the skull so the hairline stays closed when seen in profile.
export function hairline(T,{p,c,index},hair,style){
 const {sin,cos,pow}=Math;
 const tucked=style==='tucked',ridge=style==='ridge',field=style==='field'||ridge||tucked,parted=style==='parted',brushed=style==='brushed'||parted,n=brushed?232:field||style==='bun'?112:64,colour=new T.Color(hair);
 const highlight=new T.Color(brushed?0xc5beb7:0xbd8757),shade=new T.Color();
 for(const [row,[f,r,w,light]] of [
   [0,.86,-.002,.32],[.016,1,.001,.58],[.06,1.038,.006,.77],
   [.23,1.077,.011,1],[.44,1.04,.016,.94],[.62,.916,.023,1],
   [.79,.697,.033,.94],[.91,.47,.042,.74],[1,.003,.055,.41]
 ].entries()){
   const first=p.length/3;
   for(let i=0;i<n;i++){
     const a=i*2*Math.PI/n,front=cos(a),tuft=sin(a*7+.7)*.33+cos(a*13)*.21+sin(1.44*i)*.09;
     const arch=.119+.061*front+.014*cos(a*2-.3)+.005*cos(4*a-.1)-.012*pow(max(0,front),20);
     // Carry the part over the crown. A few lighter, shorter locks turn
     // down at each temple, following the skull behind the ears.
     const grain=brushed?sin(i*2.818+.42*sin(13*a+f))+.5*cos(i*.83):0;
     const temple=brushed?pow(Math.abs(sin(a)),4):0;
     const hairline=brushed?.004+.024*pow(max(0,sin(a*2.16)**2*front),1.32)+.002*grain:0;
     const part=parted?pow(max(0,front),3)*(.014+.013*cos(a*2-.43)-.013*sin(4*a+.42)):0;
     const low=arch+part+hairline+.005*tuft+(tucked?.017+.002*sin(i)-.006*sin(3*a):field?.018+.006*sin(i):0)+(ridge?.009*front-.012*(1-front**2):0)-.018*pow(max(0,-cos(2*a)),3);
     const sweep=a+.062*sin(a)*f+.02*tuft*f+(brushed?-.71*f*max(0,front):0);
     const k=r*(tucked?.973:1)*(1+.006*tuft+(i%2?.003:0)+.009*grain);
     const height=tucked?.254:brushed?(parted?.262:.251)+r*(.011*sin(a+.64)+.002*grain):style==='wave'?.252+.014*sin(a+.5)*r:style==='crop'?.24:.266;
     p.push(.112*sin(sweep)*k,height-(height-low)*(1-f)**1.39,w-(front>0?.122:.132)*cos(sweep)*k);
     const salt=tucked?.019+.022*sin(i*2.1)+.012*cos(a*5):field?.009:brushed?(1+.56*grain)*(.055+.277*temple*(1-f))+(i%7===0?.112:0):.016+.041*(1+sin(i*3.79))*(.86+tuft);
     shade.copy(colour).lerp(highlight,salt).multiplyScalar(light);
     c.push(shade.r,shade.g,shade.b);
     const j=first+i,next=first+(i+1)%n;
     if(row)index.push(j-n,j,next,j-n,next,next-n)
   }
 }
 // Behind the ears, the hair falls in overlapping, tapered sections.
 if(style==='bob'){
   const count=58;
   for(const [row,[width,y,back]] of [[.088,.226,.093],[.117,.174,.132],[.135,.068,.147],[.149,-.014,.149],[.145,-.058,.139],[.103,-.034,.095]].entries()){
     for(let j=0;j<=count;j++){
       const a=1.086+(Math.PI-1.086)*2*j/count+.046*sin(j*.37+row*.7);
       const k=p.length/3,h=sin(j*2.1),r=1+.026*h+.012*sin(j+row);
       p.push(width*r*sin(a),y+.006*h+row*.004*sin(.57*j),.017-back*r*cos(a));
       shade.copy(colour).multiplyScalar(.92+.14*h+.057*sin(.52*j+row));
       c.push(shade.r,shade.g,shade.b);
       const u=k-count-1;
       // A second winding on the same vertices cancels the computed
       // normals, leaving white streaks on the back of the hair.
       if(j&&row)index.push(u-1,k,k-1,u-1,u,k)
     }
   }
 }
}

function skin(T,cast,action,spice){
 const material=new T.MeshStandardMaterial({map:cast.map,vertexColors:true,roughness:.72});
 material.onBeforeCompile=s=>{
   s.uniforms.spice={value:spice?1:0};s.uniforms.pose=action;s.uniforms.ready=cast.ready;
   s.vertexShader='uniform vec4 pose;uniform float spice;attribute vec4 muscle;attribute vec2 lid;attribute vec3 surface;varying vec3 layer;varying vec2 glint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     layer=surface;
     glint=vec2(1.);
     if(spice>.5&&layer.z>0.){
       // Approximate the bright courtyard opening reflected by the cornea.
       // Work in the plane of the eye so a turn carries the glint over the iris.
       vec3 view=normalize(-(modelViewMatrix*vec4(position,1.)).xyz);
       vec3 halfRay=normalize(view+mat3(viewMatrix)*normalize(vec3(-.67,.69,.42)));
       vec2 offset=vec2(dot(halfRay,normalize(modelViewMatrix[0].xyz)),dot(halfRay,normalize(modelViewMatrix[1].xyz)));
       glint=lid-.43*offset-vec2(.124*pose.w,0.);
     }
     // The jaw opens on a hinge. The lower teeth move with it.
     transformed.y+=dot(muscle.xyz,pose.xyz);
     transformed.z-=muscle.x*pose.x*.28;
     transformed.x+=muscle.w*pose.x;
   `);
   s.fragmentShader='varying vec3 layer;varying vec2 glint;uniform float ready,spice;uniform vec4 pose;\n'+s.fragmentShader.replace('#include <map_fragment>','')
     .replace('#include <color_fragment>',`
       vec2 uv=vMapUv;
       if(layer.z>0.)uv.x+=pose.w*layer.z*.00172;
       vec3 tint=texture2D(map,uv).rgb;
       if(layer.z>0. && spice>.5){
         float value=dot(tint,vec3(.27,.65,.08));
         vec3 blue=vec3(.007,.025,.081)+vec3(.147,.63,1.24)*min(.46,value*1.23);
         tint=mix(tint,blue,smoothstep(.01,.31,layer.z)*(1.-smoothstep(.42,.81,value)));
       }
       diffuseColor.rgb=mix(vColor.rgb,tint,layer.x*ready);
       if(layer.y>0.){
         float teeth=smoothstep(.1,.21,layer.y)*(1.-smoothstep(.325,.38,layer.y));
         diffuseColor.rgb=mix(vec3(.021,.004,.003),vec3(.68,.53,.42),teeth*smoothstep(.31,.76,pose.x));
       }
     `).replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       roughnessFactor=mix(.63,.29,layer.z);
     `).replace('#include <opaque_fragment>',`
       if(spice>.5&&layer.z>0.){
         float spark=exp(-224.*dot(glint,glint));
         outgoingLight+=vec3(.94,1.02,1.09)*spark*(1.-pose.y)*smoothstep(.52,.83,layer.z);
       }
       #ifndef INTERIOR_PORTRAIT
       // Broad, warm bounce from the pavement and cool light from the sky.
       vec3 n=inverseTransformDirection(normal,viewMatrix);
       float side=max(0.,dot(n,vec3(.76,.24,.6)));
       float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       outgoingLight+=diffuseColor.rgb*(vec3(.19,.147,.108)*side+vec3(.06,.08,.124)*max(n.y,0.));
       outgoingLight+=vec3(.147,.056,.031)*pow(rim,3.)*layer.x;
       #endif
       #include <opaque_fragment>
     `)
 };
 return material
}

// Keep the front mesh, sockets and back of the skull in one draw. The
// shared triangles are fitted offline. Each actor has independent anatomy.
export function headShape(T,guest){
 const id=guest.face??guest.local;
 const bytes=raw(guest.cast.heads[id]),points=new DataView(bytes.buffer);
 const u=k=>(points.getUint16(k*4,true)&4095)/4095;
 const v=k=>(points.getUint16(k*4+1,true)>>4)/4095;
 const width=.206/(u(454)-u(234)),mid=(u(454)+u(234))*.5;
 const height=.211/(v(152)-v(10)),base=v(152);
 const p=[],c=[],uv=[],muscles=[],surface=[],lids=[],index=Array.from(triangles);
 const col=new T.Color(),dye=new T.Color(guest.skin);
 const at=(x,y,z,tint,i,jaw=0,blink=0,brow=0,purse=0,map=1,mouth=0,eye=0,lx=0,ly=0)=>{
   p.push(x,y,z);c.push(tint.r,tint.g,tint.b);
   uv.push(((id%4)+u(i))*.25,1-((id>>2)+v(i))*4/guest.cast.heads.length);
   muscles.push(jaw,blink,brow,purse);surface.push(map,mouth,eye);lids.push(lx,ly);
   return p.length/3-1
 };
 const cut=(n,a,b)=>min(1,max(0,(n-a)/(b-a)));
 const mouth=(base-v(13))*height-.012;
 for(let i=0;i<468;i++){
   const x=(mid-u(i))*width,y=(base-v(i))*height-.012,z=(bytes[i*4+3]-87)*width/460-.096;
   const pixel=points.getUint16(468*4+i*2,true);
   col.setRGB((pixel>>11)/31,((pixel>>5)&63)/63,(pixel&31)/31,T.SRGBColorSpace);
   const jaw=cut(y,mouth+.003,mouth-.009)*cut(abs(x),.083,.019);
   const brow=exp(-(((y-.148)/.017)**2+((abs(x)-.048)/.038)**2));
   const purse=-x*.093*cut(abs(x),.066,.029)*cut(abs(y-mouth),.028,0);
   // Keep the lower beard on the moving jaw. The hair at the edge of
   // the chin fills out in profile without covering the lower lip.
   const beard=guest.beard?cut(y,mouth-.005,-.013)*cut(abs(x),.082,.043):0;
   at(x,y-.021*beard,z-.011*beard,col,i,-.015*jaw,0,brow*.0048,purse)
 }

 let ring=fit.edges;
 const bare=guest.local==='phil';
 const shape=bare?[-.22,-.54,0,.194,.388,.582,.776,.97,1.164,1.358,1.558]:
   [[1.058,1.085,.009,.41],[.998,1.108,.057,0],[.8,.96,.103,0],[.49,.613,.13,0],[.013,.018,.14,0]];
 for(const section of shape){
   const next=fit.edges.map(i=>{
     const x=p[3*i],y=p[3*i+1],front=p[3*i+2],low=cut(y,.09,.015);
     if(bare){
       // Bridge the photographed outline to a section through the ears.
       // Behind it a quarter ellipse closes the crown and the nape together.
       const bridge=section<0?-section:1,angle=max(0,section);
       const jaw=cut(y,.099,.072),taper=Math.cos(angle);
       const ear=max(front+.026,.025-.059*low);
       const depth=front+bridge*(ear-front)+Math.sin(angle)*(.146-ear);
       const dome=cut(y,.117,.199)*.061*(1-(1-bridge)**3);
       const top=.133+(y+dome+.008*low*bridge-.133)*taper;
       const width=taper*(1+bridge*(.024-.086*low));
       col.copy(dye).multiplyScalar(1-.76*low*cut(.079-depth,0,.069)-.104*cut(y,.16,.21));
       return at(x*width,top,depth,col,i,muscles[4*i]*taper,0,0,0,(1-bridge)**1.45*(1-.89*jaw))
     }
     const [scale,h,z,mix]=section;
     const crown=guest.style==='bald'?Math.sin((z+.032)*18)*.041:0;
     const lift=max(0,y-.117)*(1-scale*.51)*.168+crown*cut(y,.117,.197);
     const depth=z+front*(mix?.76:.24)-low*.04;
     const top=.119+(y-.119)*h+lift+low*(.012+.03*(1-scale));
     return at(x*scale,top,depth,dye,i,muscles[4*i]*scale,0,0,0,mix)
   });
   for(let j=0;j<ring.length;j++){
     const k=(j+1)%ring.length;
     index.push(ring[j],ring[k],next[j],ring[k],next[k],next[j])
   }
   ring=next
 }
 for(let i=1;i<ring.length-1;i++)index.push(ring[0],ring[i],ring[i+1]);

 for(const [which,[upper,lower]] of fit.openings.entries()){
   const lip=which===2;
   let last;
   for(let i=0;i<upper.length;i++){
     const a=upper[i],b=lower[i],gap=p[3*a+1]-p[3*b+1];
     const centre=Math.sin(Math.PI*i/(upper.length-1));
     if(lip){muscles[4*a]=.001*centre;muscles[4*b]=-.015*centre}
     else{muscles[4*a+1]=-gap*.79;muscles[4*b+1]=gap*.21}
     const k=p.length/3;
     for(let h=0;h<=4;h++){
       const w=h/4;
       const interp=(arr,stride,n)=>arr[stride*a+n]*(1-w)+arr[stride*b+n]*w;
       col.setRGB(interp(c,3,0),interp(c,3,1),interp(c,3,2));
       // The landmarker samples the lids. Paint the open eye between
       // them as well so the interim face can still meet the player.
       if(!lip&&h>0&&h<4&&i>0&&i<upper.length-1){
         const r=abs(i-(upper.length-1)*.5);
         col.setHex(r<.6?0x152235:guest.spice?r<2?0x366da2:0x5783ae:r<2?0x583b2b:0xb3a596);
         if(h===1)col.multiplyScalar(.48)
       }
       at(interp(p,3,0),interp(p,3,1),interp(p,3,2)+(lip?.0003:-.002*centre*Math.sin(w*Math.PI)),
         col,a,interp(muscles,4,0),interp(muscles,4,1),interp(muscles,4,2),interp(muscles,4,3),1,lip?.01+w:0,lip?0:centre,
         (which===1?-1:1)*(1-2*i/(upper.length-1)),(.5-w)*.74);
       uv[uv.length-2]=interp(uv,2,0);uv[uv.length-1]=interp(uv,2,1);
       if(i&&h){
         const r=k+h,l=last+h;
         if(which===1)index.push(l-1,r-1,r,l-1,r,l);
         else index.push(l-1,r,r-1,l-1,l,r)
       }
     }
     last=k
   }
 }
 const geo=new T.BufferGeometry();
 for(const [key,values,n] of [['position',p,3],['color',c,3],['uv',uv,2],['muscle',muscles,4],['surface',surface,3],['lid',lids,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(values,n));
 geo.setIndex(index);faceNormals(geo);
 return geo
}
// Closed lips and the ends of eyelids can have zero area until a spoken
// line opens them. Never send a zero normal through the lighting shader.
export function faceNormals(geo){
 geo.computeVertexNormals();
 const n=geo.attributes.normal;
 for(let i=0;i<n.count;i++){
   if(!n.getX(i)&&!n.getY(i)&&!n.getZ(i))n.setXYZ(i,0,0,-1)
 }
}
export function streetFace(T,guest,head,eyes){
 const geo=headShape(T,guest);
 const action={value:new T.Vector4(0,0,0,0)};
 const face=new T.Mesh(geo,skin(T,guest.cast,action,guest.spice));
 face.castShadow=face.receiveShadow=true;
 head.add(face);
 head.talk=(level,lift=0,look=0)=>action.value.set(level,eyes?1-eyes.scale.y:0,lift,max(-1,min(1,look)))
}

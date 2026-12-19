import {streetPlate} from './streetPlate.js';
import fit from './namiHeads.json' with {type:'json'};
const {abs,min,max,exp}=Math;
const raw=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0));
const triangles=new Uint16Array(raw(fit.triangles).buffer);

// One texture per cast. Each vertex has a lower resolution
// colour too, so the actor stays visible on a slow or failed fetch.
export function castMap(T,sheet,heads=fit.heads,columns=4,rows=heads.length/columns){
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
 return {map,ready,heads,columns,rows,load}
}

// Sweep locks back from the forehead and temples. The undercut turns
// into the skull so the hairline stays closed when seen in profile.
export function hairline(T,{p,c,index},hair,style,fitted=false){
 const {sin,cos,pow}=Math;
 const tucked=style==='tucked',ridge=style==='ridge',field=style==='field'||ridge||tucked,parted=style==='parted',brushed=style==='brushed'||parted,n=brushed?232:field||style==='bun'?112:64,colour=new T.Color(hair);
 const highlight=new T.Color(brushed?0xc5beb7:0xbd8757),shade=new T.Color();
 if(!fitted)for(const [row,[f,r,w,light]] of [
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

// Cupped outer ear with a second ridge inside the rim.
export function helix({p,c,index},s,ear,centre=.1,size=.035){
 const {cos,sin}=Math,steps=20;
 for(const [r,x,value] of [[.01,106,.25],[.32,112,.31],[.534,118,.79],[.674,116,.48],
   [.766,116,.41],[.845,122,.79],[.93,123,1],[1,118,.78],[1.01,111,.55],[.812,98,.43]]){
   for(let j=0;j<steps;j++){
     const a=s*2*Math.PI*j/steps,h=cos(a),depth=sin(a);
     const y=centre+size*h*r,z=.001+.009*h*r+(.018+.003*h)*depth*r;
     const k=p.length/3,l=j+1===steps?k+1-steps:k+1;
     p.push(s*(x+(7.3*h+6.3*depth)*r-6.3)*.001,y,z);
     const shade=value*(.97+.05*h);
     c.push(ear.r*shade,ear.g*shade*.83,ear.b*shade*.821);
     if(r>.01)index.push(k-steps,k,l,k-steps,l,l-steps)
   }
 }
}

// The port portraits include the roots, part and temples above the
// landmark mesh. Carry those texels over the skull in the same draw.
export const hasRoots=g=>(g.cast?.heads===fit.heads&&g.face<13||g.cast&&g.swept)&&!g.crown&&g.style!=='cap'&&g.style!=='bald';
function roots(T,guest,p,at,index,uv,mid,width,height,base){
 const {sin,cos,PI}=Math,id=guest.face,style=guest.style;
 const dye=new T.Color(guest.hair),shade=dye.clone();
 const rows=guest.cast.rows??guest.cast.heads.length/4;
 const waves=style==='curl'||style==='wave'||style==='ridge',short=style==='crop'||style==='tucked',bun=style==='bun'&&!guest.spice;
 const heightScale=short?.047:waves?.084:bun?.069:.079;
 const n=84,edges=fit.edges;
 // Front to nape. Pin the lower ring exactly to the measured hairline.
 for(const [r,[lift,radius,drift]] of [
   [0,1,0],[.096,1.025,.001],[.25,1.04,.005],[.45,1.02,.009],
   [.65,.939,.014],[.81,.767,.022],[.928,.535,.029],[.98,.278,.034],[1,.002,.036]
 ].entries()){
   for(let j=0;j<=n;j++){
     const a=(2*j/n-1)*PI,s=sin(a),f=cos(a),front=max(0,f);
     const join=min(1,front*3)*max(0,1-lift*2.76);
     const t=(j-n/2)/3+edges.length,k=Math.floor(t),blend=t-k;
     const edge=i=>p[edges[k%edges.length]*3+i]*(1-blend)+p[edges[(k+1)%edges.length]*3+i]*blend;
     const wave=sin(13*a+lift*1.71)+.42*cos(23*a-4.3*lift)+.33*sin(36*a+lift);
     const tuft=(waves?.005:short?.0009:.00195)*wave*radius;
     const shaft=radius*(short?.109:waves?.123:.116)+tuft;
     const pivot=a+.119*sin(PI*lift)*(id%2?-.89:.57);
     const side=.126+.073*front*front-.076*max(0,-f);
     let x=-sin(pivot)*shaft,y=side+(.199+heightScale-side)*lift+tuft,z=drift-cos(pivot)*(.112*radius+tuft);
     if(f<=0)z+=.026*f*f*radius;
     x+=join*(edge(0)-x);y+=join*(edge(1)-y);z+=join*(edge(2)-z);
     const back=min(1,max(0,(.56-f)*2.24));
     const u=mid-x/width,v=base-(y+.012)/height-.054*sin(PI*lift)*front;
     const sampleU=u+back*(mid+.196*s+.039*sin(a*7+lift)-u);
     const sampleV=v+back*(.105-.048*lift+.023*sin(a*5+lift)-v);
     shade.copy(dye).multiplyScalar(.89+.156*wave+.079*cos(6*a));
     const m=at(x,y,z,shade,10,0,0,0,0,1-back*(.48+.32*(1-lift)),0,-1);
     const frame=.33-.18*max(0,1-sampleV*5.4);
     uv[uv.length-2]=(id%4+min(.5+frame,max(.5-frame,sampleU)))/4;
     uv[uv.length-1]=1-(Math.floor(id/4)+min(.492,max(.031,sampleV)))/rows;
     if(j&&r)index.push(m-n-2,m-n-1,m,m-n-2,m,m-1)
   }
 }
 if(!bun)return;
 // A twisted knot draws colour from the same roots. The tied end is
 // tucked behind the crown, with finer ridges around the outside.
 const count=92;
 for(let r=0;r<=14;r++)for(let j=0;j<=count;j++){
   const t=r*PI/14,a=2*PI*j/count;
   const twist=a+.42*t+.086*cos(a*3-t);
   const wave=.18*sin(5*a+t)+.38*sin(13*a+.74*t)+.36*sin(31*a);
   const radius=(.074+.008*wave+.004*sin(a*3)+.004*cos(a*7-5*t))*sin(t)**.78;
   const x=radius*sin(twist),z=radius*cos(twist);
   const y=.279-.056*cos(t)+x*.12+.28*z+.0047*wave;
   const k=at(x,y,.076-z,dye,10,0,0,0,0,.79,0,-1);
   uv[uv.length-2]=(id%4+.49+.173*sin(a+sin(t)*.47)+.018*wave)/4;
   uv[uv.length-1]=1-(Math.floor(id/4)+.031+.081*r/14+.012*wave)/rows;
   if(j&&r)index.push(k-count-2,k,k-count-1,k-count-2,k-1,k)
 }
 // Looser strands around the tie catch the sun individually.
 for(let j=0;j<34;j++){
   const a=j*2.39996;
   shade.copy(dye).multiplyScalar(.71+.33*sin(j*13));
   for(let i=0;i<=8;i++){
     const f=i/8,t=f*PI,v=a+.94*f+.118*cos(3*a+t),loose=sin(t);
     const radius=(.077+.012*cos(5*a))*loose**.66;
     const x=radius*sin(v),z=radius*cos(v);
     const y=.274-.063*cos(t)+x*.12+.28*z+.004*cos(j+4*t);
     for(const side of [-1,1]){
       const d=side*(.00018+.00093*loose);
       const k=at(x+d*cos(v),y,.076-z+d*sin(v),shade,10,0,0,0,0,0,0,-1);
       if(i&&side===1)index.push(k-3,k,k-2,k-3,k-1,k)
     }
   }
 }
}

function skin(T,cast,action,spice,iris,retouch){
 const material=new T.MeshStandardMaterial({map:cast.map,vertexColors:true,roughness:.72});
 if(iris)material.defines={...material.defines,STUDIO_EYES:1};
 material.onBeforeCompile=s=>{
   if(iris){
     const tint=new T.Color(iris);
     s.uniforms.iris={value:new T.Vector4(tint.r,tint.g,tint.b,retouch)}
   }
   s.uniforms.spice={value:spice?1:0};s.uniforms.pose=action;s.uniforms.ready=cast.ready;
   s.vertexShader='uniform vec4 pose;uniform float spice;attribute vec4 muscle;attribute vec2 lid;attribute vec3 surface;varying vec3 layer,portraitPoint;varying vec2 glint,pupil;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     layer=surface;
     portraitPoint=position;
     glint=vec2(1.);
     // The lip mesh also uses lid coordinates. Only the irises move
     // when a speaker looks away.
     pupil=layer.z>0.?lid-vec2(.218*pose.w,.037):lid;
     if(layer.z>0.){
       // Approximate the bright courtyard opening reflected by the cornea.
       // Work in the plane of the eye so a turn carries the glint over the iris.
       vec3 view=normalize(-(modelViewMatrix*vec4(position,1.)).xyz);
       #ifdef CHIEFS_PORTRAIT
         #ifdef FRAME_SHADOW
         vec3 lamp=vec3(-3.48,2.642,-.74);
         #else
         vec3 lamp=vec3(-1.82,1.823,-5.25);
         #endif
         vec3 source=lamp-(modelMatrix*vec4(position,1.)).xyz;
       #else
       vec3 source=vec3(-.67,.69,.42);
       #endif
       vec3 halfRay=normalize(view+mat3(viewMatrix)*normalize(source));
       vec2 offset=vec2(dot(halfRay,normalize(modelViewMatrix[0].xyz)),dot(halfRay,normalize(modelViewMatrix[1].xyz)));
       glint=pupil-.36*offset;
     }
     // The jaw opens on a hinge. The lower teeth move with it.
     transformed.y+=dot(muscle.xyz,pose.xyz);
     transformed.z-=muscle.x*pose.x*.28;
     transformed.x+=muscle.w*pose.x;
   `);
   s.fragmentShader='varying vec3 layer,portraitPoint;varying vec2 glint,pupil;uniform vec4 iris;uniform float ready,spice;uniform vec4 pose;\n'+s.fragmentShader.replace('#include <map_fragment>','')
     .replace('#include <color_fragment>',`
       vec2 uv=vMapUv;
       #ifdef STUDIO_EYES
       if(layer.z>0.)uv.x+=pose.w*layer.z*.00348;
       #else
       if(layer.z>0.)uv.x+=pose.w*layer.z*.00172;
       #endif
       vec3 tint=texture2D(map,uv).rgb;
       if(layer.z>0. && spice>.5){
         float value=dot(tint,vec3(.27,.65,.08));
         vec3 blue=vec3(.007,.025,.081)+vec3(.147,.63,1.24)*min(.46,value*1.23);
         tint=mix(tint,blue,smoothstep(.01,.31,layer.z)*(1.-smoothstep(.42,.81,value)));
       }
       diffuseColor.rgb=mix(vColor.rgb,tint,layer.x*ready);
       // Occlusion from the upper lash line and the wet lower lid.
       float cornea=smoothstep(.02,.5,layer.z)*(1.-pose.y);
       float wetLine=cornea*exp(-132.*abs(pupil.y+.155));
       diffuseColor.rgb*=1.-.32*cornea*smoothstep(.019,.208,pupil.y);
       #ifdef STUDIO_EYES
       if(layer.y<0.)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,pupil).rgb,-layer.y*ready);
       // A photograph can look off to one side. The lids and lashes stay
       // on the measured face, while the iris follows the player.
       if(layer.z>0.){
         float d=length(pupil*vec2(1.043,1.018));
         float seam=smoothstep(.02,.57,layer.z);
         float shade=mix(.34,.97,1.-smoothstep(-.12,.287,pupil.y));
         float fibre=1.+.061*sin(24.*atan(pupil.y,pupil.x+.0001));
         vec3 colour=iris.rgb*fibre*mix(1.,.33,smoothstep(.25,.34,d));
         colour=mix(vec3(.004,.003,.004),colour,smoothstep(.109,.167,d));
         vec3 sclera=vec3(.486,.412,.397)*mix(.26,.94,seam);
         vec3 eye=mix(colour,sclera,smoothstep(.358,.443,d))*shade;
         diffuseColor.rgb=mix(diffuseColor.rgb,eye,seam*mix(1.,iris.w,ready));
       }
       #endif
       #ifndef CHIEFS_PORTRAIT
       if(layer.y>0.){
         float edge=1.-smoothstep(.42,.95,abs(pupil.x));
         float y=layer.y+.073*pupil.x*pupil.x;
         float teeth=smoothstep(.06,.19,y)*(1.-smoothstep(.38,.45,y));
         float gap=.74+.26*smoothstep(.0,.22,abs(fract(pupil.x*3.86+.5)-.5));
         vec3 inside=vec3(.032,.005,.004)+vec3(.081,.014,.01)*smoothstep(.62,.95,y)*edge;
         diffuseColor.rgb=mix(inside,vec3(.57,.447,.335)*gap,teeth*edge*smoothstep(.16,.62,pose.x));
       }
       #endif
     `).replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       float faceFront=1.-smoothstep(-.077,-.021,portraitPoint.z);
       float ridge=1.-smoothstep(.008,.037,abs(portraitPoint.x));
       float lipFinish=1.-smoothstep(.006,.021,abs(portraitPoint.y-.046)+.27*abs(portraitPoint.x));
       float oil=faceFront*(.078*ridge+.065*smoothstep(.127,.17,portraitPoint.y)+.162*lipFinish);
       roughnessFactor=mix(.653-oil,.218,cornea);
       if(layer.z<0.)roughnessFactor=.5;
     `).replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       // Relief follows the photographed features. Suppress it beyond a
       // conversation's length and around the lips, lids and UV borders.
       float grain=dot(tint,vec3(.27,.63,.1));
       vec2 slope=clamp(vec2(dFdx(grain),dFdy(grain)),vec2(-.068),vec2(.068));
       float mask=faceFront*ready*layer.x*(1.-smoothstep(.94,2.23,length(vViewPosition)));
       if(layer.y==0.&&layer.z<=0.)normal=normalize(normal-vec3(slope,0.)*mask*(layer.z<0.?2.71:.73));
     `).replace('#include <opaque_fragment>',`
       outgoingLight+=vec3(.022,.021,.019)*wetLine;
       #if !defined(STUDIO_EYES) || defined(INTERIOR_PORTRAIT)
       if(layer.z>0.){
         #ifdef CHIEFS_PORTRAIT
         vec2 bulb=glint*vec2(1.,1.28);
         float spark=.742*exp(-329.*dot(bulb,bulb))+.092*exp(-31.*dot(glint,glint));
         #else
         float spark=exp(-224.*dot(glint,glint));
         #endif
         outgoingLight+=vec3(.94,1.02,1.09)*spark*(1.-pose.y)*smoothstep(.52,.83,layer.z)*mix(.49,1.,spice);
       }
       #endif
       #ifndef INTERIOR_PORTRAIT
       // Broad, warm bounce from the pavement and cool light from the sky.
       vec3 n=inverseTransformDirection(normal,viewMatrix);
       float side=max(0.,dot(n,vec3(.76,.24,.6)));
       float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       outgoingLight+=diffuseColor.rgb*(vec3(.19,.147,.108)*side+vec3(.06,.08,.124)*max(n.y,0.));
       outgoingLight+=vec3(.147,.056,.031)*pow(rim,3.)*layer.x;
       if(layer.z==0.)outgoingLight+=vec3(.051,.015,.007)*sqrt(max(diffuseColor.rgb,vec3(0.)))*rim*faceFront;
       #endif
       #include <opaque_fragment>
     `)
 };
 return material
}

// Keep the front mesh, sockets and back of the skull in one draw. The
// shared triangles are fitted offline. Each actor has independent anatomy.
export function headShape(T,guest){
 const id=guest.face??guest.local,columns=guest.cast.columns??4,rows=guest.cast.rows??guest.cast.heads.length/columns;
 const bytes=raw(guest.cast.heads[id]),points=new DataView(bytes.buffer);
 const u=k=>(points.getUint16(k*4,true)&4095)/4095;
 const v=k=>(points.getUint16(k*4+1,true)>>4)/4095;
 const width=.206/(u(454)-u(234)),mid=(u(454)+u(234))*.5;
 const height=.211/(v(152)-v(10)),base=v(152);
 const p=[],c=[],uv=[],muscles=[],surface=[],lids=[],index=Array.from(triangles);
 const col=new T.Color(),dye=new T.Color(guest.skin);
 const at=(x,y,z,tint,i,jaw=0,blink=0,brow=0,purse=0,map=1,mouth=0,eye=0,lx=0,ly=0)=>{
   p.push(x,y,z);c.push(tint.r,tint.g,tint.b);
   uv.push((id%columns+u(i))/columns,1-(Math.floor(id/columns)+v(i))/rows);
   muscles.push(jaw,blink,brow,purse);surface.push(map,mouth,eye);lids.push(lx,ly);
   return p.length/3-1
 };
 const cut=(n,a,b)=>min(1,max(0,(n-a)/(b-a)));
 const mouth=(base-(v(13)+v(14))*.5)*height-.012;
 // Portraits can be smiling when photographed. Close the gap in the resting
 // jaw without changing the lip UVs. The two surfaces meet at the seam.
 const [upperLip,lowerLip]=fit.openings[2];
 const smiling=(v(14)-v(13))*height>.002;
 function relax(i,y){
   if(!smiling||abs(y-mouth)>.052)return y;
   const x=u(i);
   for(let k=1;k<upperLip.length;k++){
     const a=upperLip[k-1],b=upperLip[k];
     if(x<u(a)||x>u(b))continue;
     const w=u(a)===u(b)?0:cut(x,u(a),u(b));
     const row=line=>(base-v(line[k-1])*(1-w)-v(line[k])*w)*height-.012;
     const hi=row(upperLip),lo=row(lowerLip);
     const half=max(0,(hi-lo-.00065)*.5);
     const mid=(hi+lo)*.5;
     return y-max(-half,min(half,y-mid))*cut(abs(y-mid),.042,.013)
   }
   return y
 }
 for(let i=0;i<468;i++){
   const x=(mid-u(i))*width,y=relax(i,(base-v(i))*height-.012),z=(bytes[i*4+3]-87)*width/460-.096;
   const pixel=points.getUint16(468*4+i*2,true);
   col.setRGB((pixel>>11)/31,((pixel>>5)&63)/63,(pixel&31)/31,T.SRGBColorSpace);
   const jaw=cut(y,mouth+.003,mouth-.009)*cut(abs(x),.083,.019);
   const brow=exp(-(((y-.148)/.017)**2+((abs(x)-.048)/.038)**2));
   const purse=-x*.093*cut(abs(x),.066,.029)*cut(abs(y-mouth),.028,0);
   // Keep the lower beard on the moving jaw. The hair at the edge of
   // the chin fills out in profile without covering the lower lip.
   const beard=guest.beard?cut(y,mouth-.005,-.013)*cut(abs(x),.082,.043):0;
   const cheek=guest.portrait?exp(-(((abs(x)-.046)/.017)**2+((y-mouth-.005)/.024)**2)):0;
   // Colour at the silhouette of a source photo often belongs to the
   // background. Blend into skin before carrying the cheek behind the ear.
   const cover=guest.crown||guest.portrait||guest.articulated||guest.local==='ren'?cut(z,-.023,-.078):cut(z,-.002,-.036);
   if(cover<1)col.lerp(dye,1-cover);
   const tip=guest.portrait?max(0,-.117-z)*.26:0;
   const chin=guest.portrait?.009*cut(y,.03,-.013)*cut(abs(x),.069,.012):0;
   at(x,y-.021*beard,z-.011*beard+tip-chin,col,i,-.015*jaw,0,brow*.0048+cheek*.007,purse,cover)
 }

 const hair=guest.crown||guest.portrait||guest.articulated||guest.local==='ren'?new T.Color(guest.hair):null;
 let ring=fit.edges;
 const bare=guest.local==='phil';
 const shape=bare?[-.22,-.54,0,.194,.388,.582,.776,.97,1.164,1.358,1.558]:
   hair?[[1.016,1.022,.012,.88],[1.036,1.03,.026,.702],[1.041,1.016,.041,.54],
     [1.025,.98,.062,.371],[.963,.928,.084,.24],[.857,.828,.105,.132],
     [.735,.708,.122,.061],[.465,.438,.135,0],[.181,.181,.141,0],[.012,.018,.144,0]]:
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
     // Roll below the jaw, carrying the outline gradually towards the neck.
     const depth=hair?max(front+.007,z+front*mix-low*.024*(1-mix)):
       max(front+.009,z+front*(mix?.76:.24)-low*.037);
     const under=hair?(1-mix)*.019:.012;
     const top=.119+(y-.119)*h+lift+low*(under+.03*(1-scale));
     col.copy(dye).multiplyScalar(hair?.866-low*(.504-.298*mix):(1-.53*low)*(mix?.865:.82));
     if(hair){
       // Close-cropped hair thins behind the ears and into the nape.
       const line=.157-.83*depth;
       col.lerp(hair,cut(top,line-.057,line+.009)*cut(depth,-.024,.032))
     }
     return at(x*scale,top,depth,col,i,muscles[4*i]*scale,0,0,0,hair?0:mix*surface[i*3])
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
   const start=p[3*upper[0]],end=p[3*upper[upper.length-1]];
   const span=abs(end-start),midX=(start+end)*.5;
   let last;
   for(let i=0;i<upper.length;i++){
     const a=upper[i],b=lower[i],gap=p[3*a+1]-p[3*b+1];
     const centre=Math.sin(Math.PI*i/(upper.length-1));
     if(lip&&a!==b){muscles[4*a]=.001*centre;muscles[4*b]=-.015*centre}
     else if(!lip){muscles[4*a+1]=-gap*.79;muscles[4*b+1]=gap*.21}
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
         (interp(p,3,0)-midX)*2/span,lip?0:(.48-w)*gap*2/span);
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
 // The fringe can begin at the boundary of the measured forehead.
 // The second UV in the hair shares the pupil attribute with the eyes.
 guest.crown?.(T,at,index,uv,guest.hair,p,fit.edges,(x,y)=>[
   (id%columns+mid-x/width)/columns,
   1-(Math.floor(id/columns)+base-(min(.199,y)+.012)/height)/rows
 ]);
 if(hasRoots(guest))roots(T,guest,p,at,index,uv,mid,width,height,base);
 const geo=new T.BufferGeometry();
 for(const [key,values,n] of [['position',p,3],['color',c,3],['uv',uv,2],['muscle',muscles,4],['surface',surface,3],['lid',lids,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(values,n));
 geo.setIndex(index);faceNormals(geo);
 if(guest.crown||hasRoots(guest)){
   // Avoid a lighting crease where the upper forehead meets the scalp.
   const normal=geo.attributes.normal,n=new T.Vector3(),curve=new T.Vector3();
   for(let j=0;j<normal.count;j++){
     const [x,y,z]=[p[3*j],p[3*j+1],p[3*j+2]];
     if(y<.153||z>-.026)continue;
     const w=cut(y,.153,.177)*cut(y,.246,.207)*cut(z,-.026,-.07);
     n.fromBufferAttribute(normal,j);
     curve.set(x*1.19,y-.153,z).normalize();
     n.lerp(curve,w).normalize();
     normal.setXYZ(j,n.x,n.y,n.z)
   }
 }
 return geo
}
// Closed lips and the ends of eyelids can have zero area until a spoken
// line opens them. Never send a zero normal through the lighting shader.
function faceNormals(geo){
 geo.computeVertexNormals();
 const n=geo.attributes.normal;
 for(let i=0;i<n.count;i++){
   if(!n.getX(i)&&!n.getY(i)&&!n.getZ(i))n.setXYZ(i,0,0,-1)
 }
}
export function streetFace(T,guest,head,eyes){
 const geo=headShape(T,guest);
 if(guest.portrait){
   // The scan has square texels. Restore its measured temple-to-chin
   // proportion on the hair, ears and glasses as well as the skin.
   const uv=geo.attributes.uv;
   const w=(uv.getX(454)-uv.getX(234))*guest.cast.columns;
   const h=(uv.getY(10)-uv.getY(152))*guest.cast.rows;
   head.scale.set(.926*w/h*(guest.width??1),.879,.844);
   head.position.set(0,.648,-.019)
 }
 const action={value:new T.Vector4(0,0,0,0)};
 const face=new T.Mesh(geo,skin(T,guest.cast,action,guest.spice,guest.iris,guest.retouch));
 face.castShadow=face.receiveShadow=true;
 head.add(face);
 head.talk=(level,lift=0,look=0,blink=eyes?1-eyes.scale.y:0)=>{
   const rest=guest.portrait||guest.iris?0:.106+.047*level-.049*min(1,lift);
   action.value.set(level,blink+(1-blink)*rest,lift,max(-1,min(1,look)))
 }
}

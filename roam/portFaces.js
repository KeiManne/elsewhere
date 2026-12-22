import {surfaceNormals} from './surfaceNormals.js';
import {comb} from './hair.js';
import {performance} from './houseVoice.js';
import {roundCheeks} from './contour.js';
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
 const cap=style==='cap',tucked=style==='tucked',ridge=style==='ridge',field=style==='field'||ridge||tucked,parted=style==='parted',brushed=style==='brushed'||parted,n=brushed?232:field||style==='bun'?112:64,colour=new T.Color(hair);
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
     const ear=max(0,1-24*(front+.066)**2);
     const rim=low+(cap?.037*ear+.003*grain:0);
     const size=cap?k*(.941-.156*f*f-.072*ear):k;
     const crown=cap?.219:height;
     p.push(.112*sin(sweep)*size,crown-(crown-rim)*(1-f)**1.39,(cap?.004:w)-(front>0?.122:.132)*cos(sweep)*size);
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

// A rolled rim tapers into the lobe in front of the earring. The two
// upper folds fork to either side of a shallow groove above the canal.
export function helix({p,c,index},s,ear,centre=.1,size=.035,id=0){
 const {cos,sin}=Math,steps=26;
 const across=1+.078*cos(4*id),tilt=.009+.0041*sin(2.3*id);
 const bell=x=>exp(-x*x);
 for(const [r,ring] of [[0,0],[.19,0],[.355,0],[.47,0],[.56,0],[.644,0],[.734,0],
   [.812,1.46],[.903,4.15],[.976,3.58],[1,.36],[.929,-5.7],[.72,-15.3]]){
   for(let j=0;j<steps;j++){
     const a=s*2*Math.PI*j/steps,h=cos(a)*r,back=sin(a)*r;
     const lobe=min(1,max(0,(-h-.26)*1.58));
     const y=centre+size*(h*(1+.047*sin(id))-.063*back);
     const z=.003+tilt*h+back*across*(.02+.0036*h)-.0037*back*back;
     const canal=bell((back+.153)*3.84)*bell((h+.128)*3.71);
     const tragus=bell((back+.571)*5.3)*bell((h+.164)*5.27);
     const fold=bell((back-.52+1.27*(h-.076)**2)*5.91)*bell((h-.03)*1.97);
     const fork=bell((h-.379+.23*back)*8)*bell((back-.031)*2.61);
     const ledge=bell((h+.478+.045*back)*7.4)*bell((back-.046)*3);
     const relief=5.62*fold+4.25*fork+5.39*tragus+3.03*ledge-4.04*canal;
     const flare=4+3*sin(id+.5);
     const base=112.1+(3.26+flare)*back+2.16*h+.68*r;
     const x=base+ring+relief+lobe*(113.5-base-.73*max(0,ring)-relief);
     const k=p.length/3,l=j+1===steps?k+1-steps:k+1;
     p.push(s*x*.001,y,z);
     const light=.602+.071*max(-3,ring)+.091*relief-.133*canal;
     const shade=light+(1-light)*.8*lobe;
     c.push(ear.r*shade,ear.g*shade*.833,ear.b*shade*.812);
     if(r)index.push(k-steps,k,l,k-steps,l,l-steps)
   }
 }
}

// The port portraits include the roots, part and temples above the
// landmark mesh. Carry those texels over the skull in the same draw.
export const hasRoots=g=>(g.cast?.heads===fit.heads&&g.face<13||g.cast&&g.swept)&&!g.crown&&g.style!=='cap'&&g.style!=='bald';
function roots(T,guest,p,at,index,uv,mid,width,height,base,close){
 const {sin,cos,PI}=Math,id=guest.face,style=guest.style;
 const dye=new T.Color(guest.hair),shade=dye.clone();
 const rows=guest.cast.rows??guest.cast.heads.length/4;
 const waves=style==='curl'||style==='wave'||style==='ridge',short=style==='crop'||style==='tucked',bun=style==='bun'&&!guest.spice;
 const heightScale=short?.047:waves?.084:bun?.069:.079;
 const first=p.length/3,n=108,edges=fit.edges;
 // Front to nape. Pin the lower ring exactly to the measured hairline.
 for(const [r,[lift,radius,drift]] of [
   [0,1,0],[.096,1.025,.001],[.25,1.04,.005],[.45,1.02,.009],
   [.65,.939,.014],[.81,.767,.022],[.928,.535,.029],[.98,.278,.034],[1,.002,.036]
 ].entries()){
   for(let j=0;j<=n;j++){
     const a=(2*j/n-1)*PI,s=sin(a),f=cos(a),front=max(0,f);
     const join=min(1,front*3)*max(0,1-lift*2.76);
     const t=(j-n/2)/4+edges.length,k=Math.floor(t),blend=t-k;
     const edge=i=>p[edges[k%edges.length]*3+i]*(1-blend)+p[edges[(k+1)%edges.length]*3+i]*blend;
     const wave=sin(13*a+lift*1.71)+.42*cos(23*a-4.3*lift)+.33*sin(36*a+lift);
     const tuft=(waves?.005:short?.0009:.00195)*wave*radius;
     const shaft=radius*(short?.109:waves?.123:.116)+tuft;
     const pivot=a+.119*sin(PI*lift)*(id%2?-.89:.57);
     const nape=max(0,-f);
     const side=.122+.077*front*front-.084*nape+.005*nape*wave;
     let x=-sin(pivot)*shaft,y=side+(.199+heightScale-side)*lift+tuft,z=drift-cos(pivot)*(.112*radius+tuft);
     if(f<=0){
       z+=.036*f*f*radius;
       // Turn the bottom edge back into the nape and tuck behind each
       // pinna. A cylindrical rim floats clear of the skull in profile.
       const tuck=(.36+.64*nape)*max(0,1-lift*4.21);
       z-=tuck*tuck*.067;
       x*=1.-tuck*.31
     }
     x+=join*(edge(0)-x);y+=join*(edge(1)-y);z+=join*(edge(2)-z);
     const temple=max(0,1-14*(f+.034)**2)*max(0,1-4*lift);
     x*=1-.114*temple;y+=.026*temple;
     const back=min(1,max(0,(.64-f)*2.14));
     const u=mid-x/width,v=base-(y+.012)/height-.054*sin(PI*lift)*front;
     const sampleU=u+back*(mid+.196*s+.039*sin(a*7+lift)-u);
     const sampleV=v+back*(.105-.048*lift+.023*sin(a*5+lift)-v);
     shade.copy(dye).multiplyScalar(.64+.123*wave+.054*cos(6*a));
     const m=at(x,y,z,shade,10,0,0,0,0,1-back*(.48+.32*(1-lift)),0,-1,0,0,j/n,lift);
     const frame=.33-.18*max(0,1-sampleV*5.4);
     uv[uv.length-2]=(id%4+min(.5+frame,max(.5-frame,sampleU)))/4;
     uv[uv.length-1]=1-(Math.floor(id/4)+min(.492,max(.031,sampleV)))/rows;
     if(j&&r)index.push(m-n-2,m-n-1,m,m-n-2,m,m-1)
   }
 }
 if(close)comb({p,at,uv,index},first,n,8,dye,style);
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
   const k=at(x,y,.076-z,dye,10,0,0,0,0,.79,0,-1,0,0,j/count,r/14);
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
       const k=at(x+d*cos(v),y,.076-z+d*sin(v),shade,10,0,0,0,0,0,0,-1,0,0,j/34,f);
       if(i&&side===1)index.push(k-3,k,k-2,k-3,k-1,k)
     }
   }
 }
}

function skin(T,guest,action,lips,anchor,scale){
 const {cast,spice,iris,retouch}=guest;
 const tint=new T.Color(iris??0x503523);
 const material=new T.MeshStandardMaterial({map:cast.map,vertexColors:true,roughness:.72});
 if(iris)material.defines={...material.defines,STUDIO_EYES:1};
 material.onBeforeCompile=s=>{
   if(guest.portrait){
     const root=new T.Color(guest.hair);
     s.uniforms.stubble={value:new T.Vector4(root.r,root.g,root.b,guest.crop??0)};
     s.uniforms.temple={value:new T.Color(guest.skin)}
   }
   s.uniforms.iris={value:new T.Vector4(tint.r,tint.g,tint.b,retouch??.475)};
   s.uniforms.anchor={value:anchor};s.uniforms.eyeScale={value:scale};
   s.uniforms.spice={value:spice?1:0};s.uniforms.pose=action;s.uniforms.lips=lips;s.uniforms.ready=cast.ready;
   s.vertexShader='uniform vec4 pose,lips;uniform float spice;uniform vec2 anchor,eyeScale;attribute vec4 muscle,lid;attribute vec3 surface;varying vec3 layer,portraitPoint;varying vec2 glint,pupil;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     layer=surface;
     portraitPoint=position;
     glint=vec2(1.);
     // The lip mesh also uses lid coordinates. Only the irises move
     // when a speaker looks away.
     pupil=lid.xy;
     if(layer.z<0.)glint=lid.zw;
     else transformed+=vec3(lid.z,muscle.y,lid.w)*pose.y;
     if(layer.z>0.){
       // Eyelids slide over the cornea. Keep the eyeball in the socket
       // rather than shrinking the iris along with the opening.
       vec2 shift=vec2(lid.z,muscle.y)*pose.y-vec2(.0058*pose.w,0.);
       pupil+=shift*48.-vec2(0.,.043);
       vMapUv+=shift*eyeScale*smoothstep(.03,.58,layer.z);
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
       #elif defined(STUDIO_EYES)
       vec3 source=vec3(-.82,.61,.344);
       #else
       vec3 source=vec3(-.67,.69,.42);
       #endif
       vec3 halfRay=normalize(view+mat3(viewMatrix)*normalize(source));
       vec2 offset=vec2(dot(halfRay,normalize(modelViewMatrix[0].xyz)),dot(halfRay,normalize(modelViewMatrix[1].xyz)));
       glint=pupil-.332*offset;
     }
     // Pull the muscle around the mouth forwards as the lips round.
     // Deform both lip boundaries and the interior with the same field.
     vec2 centre=transformed.xy-anchor;
     vec2 distanceToLip=centre*vec2(17.4,39.);
     float front=smoothstep(.033,.086,-transformed.z);
     float shape=front*exp(-dot(distanceToLip,distanceToLip));
     float corners=smoothstep(.003,.031,abs(centre.x));
     float side=clamp(.8+centre.x*6.,.43,1.);
     float raise=shape*corners*side*lips.w;
     transformed.x+=centre.x*shape*(-.354*lips.x+.098*lips.w);
     transformed.z-=.0076*shape*lips.x-.0024*raise;
     transformed.y+=.0052*raise-.17*shape*centre.y*max(0.,lips.z);
     transformed.z+=.002*shape*max(0.,lips.z);
     // A smile raises the pad of the cheek on the same side.
     vec2 cheekbone=(vec2(abs(transformed.x),transformed.y)-vec2(.057,.082))*vec2(37.,32.);
     transformed.y+=.0031*lips.w*front*side*exp(-dot(cheekbone,cheekbone));
     // The jaw opens on a hinge. The lower teeth move with it.
     transformed.y+=dot(muscle.xz,pose.xz);
     transformed.z-=muscle.x*pose.x*.28;
     transformed.x+=muscle.w*pose.x;
   `);
   s.fragmentShader='varying vec3 layer,portraitPoint;varying vec2 glint,pupil;uniform vec4 iris;uniform vec2 anchor;uniform float ready,spice;uniform vec4 pose,lips;\n'+s.fragmentShader.replace('#include <map_fragment>','')
     .replace('#include <color_fragment>',`
       vec2 uv=vMapUv;
       vec3 tint=texture2D(map,uv).rgb;
       diffuseColor.rgb=mix(vColor.rgb,tint,layer.x*ready);
       #ifdef STUDIO_EYES
       if(layer.z<0.&&layer.y<0.)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,pupil).rgb,-layer.y*ready);
       #endif
       // The second pair of eye coordinates describes the comb direction
       // on the scalp. Break the highlight into locks, then individual
       // fibres, filtering each frequency before it becomes a shimmer.
       float thread=0.,silk=0.;
       if(layer.z<0.){
         float u=6.2831853*glint.x,v=glint.y;
         float path=u+.038*sin(7.*u+3.*v)+.008*sin(18.*u-4.*v)+.0037*sin(31.*u+2.3*v);
         float fine=path*326.+5.*sin(16.*u-5.*v);
         float medium=path*93.+2.1*sin(4.*u+4.2*v);
         float flicker=1.-smoothstep(.42,3.3,fwidth(fine));
         float width=1.-smoothstep(.61,3.9,fwidth(medium));
         thread=sin(fine)*flicker+sin(medium)*width+.4*sin(37.*path);
         float strand=1.-smoothstep(.046,.179,dot(diffuseColor.rgb,vec3(.31,.59,.10)));
         silk=smoothstep(.025,.313,v)*(1.-smoothstep(.84,.995,v))*strand;
         thread*=strand;
         diffuseColor.rgb*=mix(1.,.884+.117*thread,silk);
       }
       // The upper lid shades the iris. The tear film catches light just
       // inside the lower lid. These stay put when the pupil moves.
       float cornea=0.,wetLine=0.;
       if(layer.z>0.){
         float band=clamp(-layer.y,0.,1.);
         float socket=smoothstep(.04,.62,layer.z);
         float lashes=mix(.18,.941,smoothstep(.04,.671,band));
         float edge=1.-.43*smoothstep(.65,1.01,band);
         float aperture=socket*(1.-smoothstep(.57,.98,pose.y));
         float d=length(pupil);
         float fiber=.89+.11*cos(31.*atan(pupil.y,pupil.x+.00001)+d*11.);
         vec3 body=mix(iris.rgb,vec3(.014,.123,.274),spice);
         vec3 ring=body*(fiber+.27*(1.-smoothstep(.14,.32,d)))*mix(1.,.21,smoothstep(.284,.394,d));
         vec3 colour=mix(vec3(.004,.002,.003),ring,smoothstep(.146,.227,d));
         vec3 sclera=mix(vec3(.226,.183,.162),vec3(.02,.095,.19),spice);
         vec3 eye=mix(colour,sclera*mix(.39,1.,socket),smoothstep(.379,.494,d));
         // The neutral lids, lashes and the iris colour are different in
         // each portrait. Keep them under a moving limbus and tear film.
         float correction=mix(1.,mix(.181+.693*iris.w,.841,spice),ready);
         vec3 bed=mix(vec3(.088,.035,.026),vec3(.012,.035,.073),spice);
         vec3 sphere=mix(bed,eye,aperture)*lashes*edge;
         vec3 captured=min(tint,vec3(.275,.248,.216))*(.69+.31*edge);
         diffuseColor.rgb=mix(captured,sphere,correction);
         cornea=aperture*smoothstep(.04,.26,band);
         wetLine=aperture*exp(-34.*abs(band-.873));
       }else if(layer.z==0.&&layer.y==0.){
         float lash=smoothstep(.53,.994,pupil.x);
         float lower=smoothstep(.76,1.,-pupil.x);
         diffuseColor.rgb*=1.-.58*lash-.18*lower;
         wetLine=.37*lower*(1.-pose.y);
       }
     `).replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       float faceFront=1.-smoothstep(-.077,-.021,portraitPoint.z);
       float ridge=1.-smoothstep(.008,.037,abs(portraitPoint.x));
       float lipFinish=1.-smoothstep(.006,.021,abs(portraitPoint.y-anchor.y)+.27*abs(portraitPoint.x-anchor.x));
       float oil=faceFront*(.078*ridge+.065*smoothstep(.127,.17,portraitPoint.y)+.162*lipFinish);
       roughnessFactor=mix(.697-oil,.355,cornea);
       if(layer.z<0.)roughnessFactor=.626-.027*silk-.034*thread;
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
       diffuseColor.rgb=mix(gum,ivory,smoothstep(.052,.243,pose.x)*min(1.,1.32*lips.y)*inside*tooth);
       roughnessFactor=.609;
     }
     float plane=smoothstep(.017,.099,-portraitPoint.z);
     float faceMask=layer.z==0.&&layer.y==0.?plane*(1.-smoothstep(.164,.22,portraitPoint.y)):0.;
     #ifdef FRAME_SHADOW
     vec2 glasses=portraitPoint.xy+vec2(-.003,.006);
     float d=length(vec2(abs(glasses.x)-.046,1.227*(glasses.y-.133)));
     float eyeShadow=1.-smoothstep(.0,.0068,abs(d-.036));
     float pad=length(vec2(abs(portraitPoint.x)-.015,(portraitPoint.y-.113)*.63));
     diffuseColor.rgb*=1.-plane*(.133*eyeShadow+.24*(1.-smoothstep(.001,.009,pad)));
     #endif
     // Fine skin breakup fades to the original photograph at walking range.
     vec2 st=(portraitPoint.xy+vec2(.573,.231)*portraitPoint.z)*1612.;
     float fade=1.-smoothstep(.57,1.43,length(fwidth(st)));
     vec3 h=fract(vec3(floor(st).xyx)*vec3(.1031,.103,.0973));
     h+=dot(h,h.yzx+33.33);
     float pore=fract((h.x+h.y)*h.z)-.5;
     float nose=1.-smoothstep(.01,.035,abs(portraitPoint.x));
     float under=1.-smoothstep(.012,.035,portraitPoint.y);
     roughnessFactor-=faceMask*(.073+.071*nose+.104*fade*pore);
     diffuseColor.rgb*=1.+faceMask*(.117*fade*pore-.119*under);

     `).replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       // Relief follows the photographed features. Suppress it beyond a
       // conversation's length and around the lips, lids and UV borders.
       float grain=dot(tint,vec3(.27,.63,.1));
       vec2 slope=clamp(vec2(dFdx(grain),dFdy(grain)),vec2(-.068),vec2(.068));
       float mask=faceFront*ready*layer.x*(1.-smoothstep(.94,2.23,length(vViewPosition)));
       if(layer.y==0.&&layer.z<=0.)normal=normalize(normal-vec3(slope,0.)*mask*(layer.z<0.?2.71:.73));
     `).replace('#include <opaque_fragment>',`
       if(layer.z<0.){
         float band=dot(normal,normalize(normalize(vViewPosition)+mat3(viewMatrix)*vec3(-.46,.82,.34)));
         float gloss=max(0.,1.-6.7*abs(band-.89));
         outgoingLight+=vec3(.041,.038,.034)*gloss*gloss*silk*(.817+.28*thread);
       }
       outgoingLight+=vec3(.029,.031,.035)*wetLine;
       #if !defined(STUDIO_EYES) || defined(INTERIOR_PORTRAIT)
       if(layer.z>0.){
         #ifdef CHIEFS_PORTRAIT
         vec2 bulb=glint*vec2(1.,1.28);
         float spark=.742*exp(-329.*dot(bulb,bulb))+.092*exp(-31.*dot(glint,glint));
         #else
         vec2 sky=glint*vec2(1.,1.14);
         float spark=.836*exp(-327.*dot(sky,sky))+.078*exp(-41.*dot(glint,glint));
         #endif
         outgoingLight+=vec3(.94,1.02,1.09)*spark*(1.-pose.y)*smoothstep(.21,.86,layer.z)*mix(.72,.96,spice);
       }
       #endif
       #ifndef INTERIOR_PORTRAIT
       // Broad, warm bounce from the pavement and cool light from the sky.
       vec3 n=inverseTransformDirection(normal,viewMatrix);
       float side=max(0.,dot(n,vec3(.76,.24,.6)));
       float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       outgoingLight+=diffuseColor.rgb*(vec3(.19,.147,.108)*side+vec3(.06,.08,.124)*max(n.y,0.));
       outgoingLight+=vec3(.147,.056,.031)*pow(rim,3.)*layer.x*(layer.z<0.?.43:1.);
       if(layer.z==0.)outgoingLight+=vec3(.051,.015,.007)*sqrt(max(diffuseColor.rgb,vec3(0.)))*rim*faceFront;
       #endif
       #include <opaque_fragment>
     `)
 };
 return material
}

// Keep the front mesh, sockets and back of the skull in one draw. The
// shared triangles are fitted offline. Each actor has independent anatomy.
export function headShape(T,guest,close=false){
 const id=guest.face??guest.local,columns=guest.cast.columns??4,rows=guest.cast.rows??guest.cast.heads.length/columns;
 const bytes=raw(guest.cast.heads[id]),points=new DataView(bytes.buffer);
 const u=k=>(points.getUint16(k*4,true)&4095)/4095;
 const v=k=>(points.getUint16(k*4+1,true)>>4)/4095;
 const width=.206/(u(454)-u(234)),mid=(u(454)+u(234))*.5;
 const height=.211/(v(152)-v(10)),base=v(152);
 const p=[],c=[],uv=[],muscles=[],surface=[],lids=[],index=Array.from(triangles);
 const col=new T.Color(),dye=new T.Color(guest.skin);
 const at=(x,y,z,tint,i,jaw=0,blink=0,brow=0,purse=0,map=1,mouth=0,eye=0,lx=0,ly=0,uHair=0,vHair=0)=>{
   p.push(x,y,z);c.push(tint.r,tint.g,tint.b);
   uv.push((id%columns+u(i))/columns,1-(Math.floor(id/columns)+v(i))/rows);
   muscles.push(jaw,blink,brow,purse);surface.push(map,mouth,eye);lids.push(lx,ly,uHair,vHair);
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
   const cover=cut(z,-.015,-.073)*cut(abs(x),.099,.078);
   if(cover<1){
     const shadow=1-.32*cut(y,.096,.023)-.16*cut(y,.134,.165);
     col.lerp(dye,1-cover).multiplyScalar(shadow)
   }
   const tip=guest.portrait?max(0,-.117-z)*.26:0;
   const chin=guest.portrait?.009*cut(y,.03,-.013)*cut(abs(x),.069,.012):0;
   at(x,y-.021*beard,z-.011*beard+tip-chin,col,i,-.015*jaw,0,brow*.0048+cheek*.007,purse,cover)
 }

 const hair=guest.style==='bald'?null:new T.Color(guest.hair);
 let ring=fit.edges;
 const bare=guest.local==='phil';
 const shape=bare?[-.22,-.54,0,.194,.388,.582,.776,.97,1.164,1.358,1.558]:
   [[1.012,1.019,.012,.88],[1.036,1.03,.026,.702],[1.041,1.016,.041,.54],
     [1.025,.98,.062,.371],[.963,.928,.084,.24],[.857,.828,.105,.132],
     [.735,.708,.122,.061],[.465,.438,.135,0],[.181,.181,.141,0],[.012,.018,.144,0]];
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
     const depth=max(front+.007,z+front*mix-low*.024*(1-mix));
     // Tuck the underside of the chin towards the hyoid before
     // curving out around the neck. The chin itself still follows speech.
     const under=.019*(1-mix)+.015*cut(depth,-.096,-.023)*cut(depth,.102,.026);
     const top=.119+(y-.119)*h+lift+low*(under+.03*(1-scale));
     const occlusion=cut(depth,-.024,.038)*cut(depth,.148,.061);
     col.copy(dye).multiplyScalar(.904-low*(.49-.19*mix)-.165*occlusion);
     if(hair){
       const line=.152-1.051*depth;
       const roots=guest.crop?cut(top,.147-depth,.188-depth)*cut(depth,-.039,.032):
         cut(top,line-.067,line-.012)*cut(depth,-.023,.028);
       col.lerp(hair,roots)
     }
     // Beyond the jaw the photograph has no pixels for the nape. Draw
     // the skin tone into a narrowing section under the hair instead.
     const width=scale*(1-.204*cut(depth,.004,.088)*cut(y,.142,.041));
     return at(x*width,top,depth,col,i,muscles[4*i]*scale,0,0,0,0)
   });
   for(let j=0;j<ring.length;j++){
     const k=(j+1)%ring.length;
     index.push(ring[j],ring[k],next[j],ring[k],next[k],next[j])
   }
   ring=next
 }
 for(let i=1;i<ring.length-1;i++)index.push(ring[0],ring[i],ring[i+1]);

 // The thin strips inside the openings are already densely sampled.
 // Keep them linear so they fold flat without peeking through a blink.
 const skinCount=p.length/3,skinIndex=index.length;
 for(const [which,[upper,lower]] of fit.openings.entries()){
   const lip=which===2;
   const start=p[3*upper[0]],end=p[3*upper[upper.length-1]];
   const span=abs(end-start),midX=(start+end)*.5,middle=upper.length>>1;
   const cy=.5*(p[3*upper[middle]+1]+p[3*lower[middle]+1]);
   let last;
   for(let i=0;i<upper.length;i++){
     const a=upper[i],b=lower[i],gap=p[3*a+1]-p[3*b+1];
     const centre=Math.sin(Math.PI*i/(upper.length-1));
     if(lip&&a!==b){muscles[4*a]=.001*centre;muscles[4*b]=-.015*centre}
     else if(!lip&&a!==b){
       // Close the two edges at the very same 3D point. Even a millimetre
       // of uncorrected depth leaves a slit when viewed from the side.
       const blinkX=p[3*b]-p[3*a],blinkZ=p[3*b+2]-p[3*a+2];
       const rise=(muscles[4*a+2]+muscles[4*b+2])*.119;
       for(const k of [a,b]){
         const weight=k===a?.78:-.22;
         muscles[4*k+1]=-gap*weight;muscles[4*k+2]=rise;
         lids[4*k]=k===a?1:-1;
         lids[4*k+2]=blinkX*weight;lids[4*k+3]=blinkZ*weight
       }
     }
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
       const dome=lip?0:.00151*centre*Math.sin(w*Math.PI);
       const point=at(interp(p,3,0),interp(p,3,1),interp(p,3,2)-dome,
         col,a,interp(muscles,4,0),interp(muscles,4,1),interp(muscles,4,2),interp(muscles,4,3),1,lip?.01+w:-w,lip?0:centre,
         (interp(p,3,0)-midX)*2/span+(lip?0:Math.sign(midX)*.035),lip?0:(interp(p,3,1)-cy)*2/span);
       lids[4*point+2]=interp(lids,4,2);
       lids[4*point+3]=interp(lids,4,3)+dome;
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
 ],dye);
 if(hasRoots(guest))roots(T,guest,p,at,index,uv,mid,width,height,base,close);
 const geo=new T.BufferGeometry();
 for(const [key,values,n] of [['position',p,3],['color',c,3],['uv',uv,2],['muscle',muscles,4],['surface',surface,3],['lid',lids,4]])
   geo.setAttribute(key,new T.Float32BufferAttribute(values,n));
 geo.setIndex(index);faceNormals(T,geo);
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
 if(close)roundCheeks(T,geo,skinIndex,skinCount);
 return geo
}
// Closed lips and the ends of eyelids can have zero area until a spoken
// line opens them. Never send a zero normal through the lighting shader.
function faceNormals(T,geo){
 surfaceNormals(T,geo);
 const n=geo.attributes.normal;
 for(let i=0;i<n.count;i++){
   if(!n.getX(i)&&!n.getY(i)&&!n.getZ(i))n.setXYZ(i,0,0,-1)
 }
}
// A full precision world position is useful for contact. Other attributes
// fit in 16 bits at this scale. Use fixed point for the atlas so a texel
// near its far edge is as precise as one at the origin.
function packFace(T,geo){
 for(const key of ['normal','uv','color']){
   const a=geo.attributes[key],signed=key==='normal',scale=signed?32767:65535;
   const v=signed?new Int16Array(a.array.length):new Uint16Array(a.array.length);
   for(let i=0;i<v.length;i++)v[i]=Math.round(min(1,max(signed?-1:0,a.array[i]))*scale);
   geo.setAttribute(key,new T.BufferAttribute(v,a.itemSize,true))
 }
 for(const key of ['muscle','surface','lid']){
   const a=geo.attributes[key];
   const v=typeof Float16Array==='function'?new Uint16Array(new Float16Array(a.array).buffer):
     Uint16Array.from(a.array,T.DataUtils.toHalfFloat);
   geo.setAttribute(key,new T.Float16BufferAttribute(v,a.itemSize))
 }
}
export function streetFace(T,guest,head,eyes){
 const geo=headShape(T,guest,true);
 if(guest.portrait){
   // The scan has square texels. Restore its measured temple-to-chin
   // proportion on the hair, ears and glasses as well as the skin.
   const uv=geo.attributes.uv;
   const w=(uv.getX(454)-uv.getX(234))*guest.cast.columns;
   const h=(uv.getY(10)-uv.getY(152))*guest.cast.rows;
   head.scale.set(.926*w/h*(guest.width??1),.879,.844);
   head.position.set(0,.648,-.019)
 }
 const action={value:new T.Vector4(0,0,0,0)},lips={value:new T.Vector4(0,0,0,0)};
 const p=geo.attributes.position;
 const anchor=new T.Vector2((p.getX(13)+p.getX(14))*.5,(p.getY(13)+p.getY(14))*.5);
 const uv=geo.attributes.uv;
 const scale=new T.Vector2((uv.getX(234)-uv.getX(454))/.206,(uv.getY(10)-uv.getY(152))/.211);
 packFace(T,geo);
 const face=new T.Mesh(geo,skin(T,guest,action,lips,anchor,scale));
 face.castShadow=face.receiveShadow=true;
 head.add(face);
 const pose=(level,lift=0,look=0,blink=eyes?1-eyes.scale.y:0)=>{
   const rest=guest.portrait||guest.iris?0:.106+.047*level-.049*min(1,lift);
   action.value.set(level,blink+(1-blink)*rest,lift,max(-1,min(1,look)))
 }
 head.express=performance(pose,lips.value);
 head.talk=(level,lift,look,blink)=>{
   lips.value.set(0,level,0,0);
   pose(level,lift,look,blink)
 }
}

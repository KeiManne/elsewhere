// A small seeded volume in the game's own render pass. See Lovis Odin's
// Cloud Lab (github.com/lovisdotio/cloud-lab) for the idea of separating
// cloud shape, fine erosion and a cache of optical depth towards the sun.
// One tile spans 352 m. Only the two air-bearing approaches draw it.
function* field(T){
 const w=80,h=32,size=w*h*w;
 let lo=h,hi=0;
 const pixels=new Uint8Array(size*2),shape=new Float32Array(size);
 let seed=2703;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
 // Build billows in clusters with a common condensation level and eroded tops.
 for(let i=0;i<25;i++){
   if(i%6===1)yield;
   const a=i*2.39996,r=i===0?0:10+29*Math.sqrt(rand());
   const x=i===0?-11:r*Math.cos(a),z=i===0?-10:r*Math.sin(a);
   const span=i===0?10:4+7*rand(),top=i===0?14:4+13*rand();
   if(i&&Math.hypot(x,z)<13)continue;
   for(let j=0;j<10;j++){
     const f=j/10,b=rand()*Math.PI*2,s=span*(.76-.32*f);
     const cx=x+w/2+Math.cos(b)*f*span,cz=z+w/2+Math.sin(b)*f*span;
     const sy=top*(.63-.45*f)*(.68+.54*rand()),cy=7+sy*.62;
     for(let k=Math.floor(cz-s);k<=cz+s;k++)for(let u=Math.floor(cx-s);u<=cx+s;u++){
       const base=((k+w)%w*h)*w+(u+w)%w;
       const rr=1-((u-cx)**2+(k-cz)**2)/(s*s);
       if(rr<=0)continue;
       for(let v=3;v<Math.min(h,cy+sy);v++){
         const d=rr-((v-cy)/sy)**2,n=base+w*v;
         if(d>shape[n])shape[n]=Math.min(d,(v-3)*.32)
       }
     }
   }
 }
 // March towards the key once on the CPU. Both the broad shadow and its
 // silver edge then move with each billow, including on a low-power GPU.
 for(let k=0;k<w;k++){
  if(k%20===0)yield;
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   const n=(k*h+v)*w+u;
   let path=0;
   if(shape[n]>0){
     lo=Math.min(lo,v);hi=Math.max(hi,v);
     for(let j=1;j<19&&v+j<h;j++){
       const z=(k+w-j)%w,x=(u+w-(j>>1))%w;
       path+=shape[(z*h+v+j)*w+x]
     }
   }
   pixels[2*n]=shape[n]*255;pixels[2*n+1]=Math.round(255*Math.exp(-path*.48))
 }
 }
 const volume=new T.Data3DTexture(pixels,w,h,w);
 volume.format=T.RGFormat;volume.minFilter=volume.magFilter=T.LinearFilter;
 volume.wrapS=volume.wrapR=T.RepeatWrapping;volume.needsUpdate=true;
 const dust=new T.Data3DTexture(Uint8Array.from({length:32**3},()=>rand()*255),32,32,32);
 dust.format=T.RedFormat;dust.minFilter=dust.magFilter=T.LinearFilter;
 dust.wrapS=dust.wrapT=dust.wrapR=T.RepeatWrapping;dust.needsUpdate=true;
 // Include the half-texel fringe sampled by trilinear filtering.
 return [volume,dust,new T.Vector2(35+(lo-.5)*74/h,35+(hi+1.5)*74/h)]
}

// The colour shader samples the same tile, with erosion at three
// smaller scales. Sample the broad lobes here for the light reaching
// the vehicle. Smooth across voxel boundaries, including the tile edge.
function density(map,x,y,z){
 const {width:w,height:h,data}=map.image;
 y=(y-35)*h/74-.5;
 if(y<0||y>=h-1)return 0;
 x=(.5+x/352)*w-.5;z=(.5+z/352)*w-.5;
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
 const f=x-i,g=y-j,t=z-k;
 const a=(i%w+w)%w,b=(a+1)%w;
 function slice(row){
   const n=(row*h+j)*w;
   return ((1-f)*data[2*(n+a)]+f*data[2*(n+b)])*(1-g)+
          ((1-f)*data[2*(n+w+a)]+f*data[2*(n+w+b)])*g
 }
 const r=(k%w+w)%w;
 const v=Math.max(0,Math.min(1,((1-t)*slice(r)+t*slice((r+1)%w)-40)/120));
 return v*v*(3-2*v)
}

export function occlusion(map,x,y,z,sun,ice){
 let path=0;
 const side=ice?-1:1;
 for(let d=0;d<108;d+=4){
   const height=y+d*sun.y;
   if((height>109&&sun.y>=0)||(height<35&&sun.y<=0))break;
   path+=density(map,(x+d*sun.x)*side,height,z+d*sun.z);
   if(path>13)return 1
 }
 return 1-Math.exp(-.39*path)
}

export function cloudDeck(T,scene,sun){
 let veil,shadow=0;
 const bank=field(T);
 function create([billows,dust,band]){
   const mat=new T.ShaderMaterial({
     depthWrite:false,transparent:true,
     uniforms:{surface:{value:null},clipPlanes:{value:new T.Vector2()},sun:{value:new T.Vector3()},band:{value:band},bank:{value:billows},curl:{value:dust},centre:{value:new T.Vector3()},
       age:{value:0},strength:{value:0},blue:{value:0},dusk:{value:0},samples:{value:28},mist:{value:0}},
     vertexShader:`
       varying vec3 sight,localRay;
       void main(){
         vec2 p=position.xy;
         localRay=vec3(p.x/projectionMatrix[0][0],p.y/projectionMatrix[1][1],-1.);
         sight=localRay*mat3(viewMatrix);
         vec4 depth=projectionMatrix*vec4(0.,0.,-23.,1.);
         gl_Position=vec4(p,depth.z/depth.w,1.);
       }`,
     fragmentShader:`
       uniform highp sampler3D bank,curl;
       uniform sampler2D surface;
       uniform vec2 clipPlanes;
       uniform float age,strength,dusk,blue,mist;
       uniform vec3 centre,sun;
       uniform vec2 band;
       uniform int samples;
       varying vec3 sight,localRay;
       // Choose the farthest surface under this 2x2 sample. The full
       // resolution pass then cuts out the near wing at its exact edge.
       float stopAt(){
         ivec2 p=ivec2(gl_FragCoord.xy)*2;
         ivec2 hi=textureSize(surface,0)-1;
         float z=max(texelFetch(surface,p,0).r,texelFetch(surface,min(p+ivec2(1,0),hi),0).r);
         z=max(z,max(texelFetch(surface,min(p+ivec2(0,1),hi),0).r,texelFetch(surface,min(p+1,hi),0).r));
         return length(sight)/mix(clipPlanes.x,clipPlanes.y,z);
       }
       void main(){
         gl_FragColor=vec4(0.);
         if(strength==0.)return;
         vec3 ro=cameraPosition-centre, d=normalize(sight);
         ro.xz+=vec2(mix(1.45,-1.45,blue),-.32)*age;
         float dy=abs(d.y)<.0001?.0001:d.y;
         float t1=(band.x-ro.y)/dy,t2=(band.y-ro.y)/dy;
         float start=max(1.8,min(t1,t2)),end=min(286.,max(t1,t2));
         if(clipPlanes.x>0.)end=min(end,stopAt());
         if(end<=start&&mist==0.)return;
         // Rays outside the populated slab see only the transition mist.
         // Re-evaluating the same density thirty times has zero optical depth.
         int steps=samples==0||end<=start||mist>.995?0:min(samples,max(6,int(ceil((end-start)*.52))));
         float facing=max(0.,dot(d,sun)),phase=pow(facing,7.);
         float corona=pow(facing,37.)+.47*pow(facing,183.);
         vec3 shade=mix(vec3(.173,.139,.159),vec3(.039,.093,.187),blue);
         vec3 rim=mix(vec3(1.65,1.037,.52),vec3(1.04,1.29,1.58),blue);
         shade=mix(shade,vec3(.045,.028,.096),dusk);
         rim=mix(rim,vec3(1.42,.53,.176),dusk);
         float stride=(end-start)/float(max(1,steps));
         float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
         float t=start+stride*(.19+.62*jitter);
         vec3 sum=vec3(0.);float trans=1.;
         for(int i=0;i<32;i++){
           if(i>=steps||trans<.018)break;
           vec3 p=ro+d*t;
           // Mirror the light cache on the shelf, where sunrise is to the east.
           vec2 body=texture(bank,vec3(.5+mix(p.x,-p.x,blue)/352.,(p.y-35.)/74.,.5+p.z/352.)).rg;
           if(body.r>.01){
             vec3 q=p*.012+vec3(.002*age,.006*age,0.);
             float edge=texture(curl,q).r*.52+texture(curl,q*3.17).r*.28+texture(curl,q*8.1).r*.14;
             float rho=smoothstep(.005,.52,body.r-.94*edge+.284);
             float a=(1.-exp(-rho*.104*stride))*(1.-smoothstep(153.,280.,t));
             float run=body.g*(1.-rho);
             float highlight=body.g*(.52+.30*phase)+.08*(1.-rho)+.61*phase*run;
             vec3 lit=shade*(.45+.89*smoothstep(41.,82.,p.y))+rim*highlight*(.59+phase*.73+corona*run*2.1);
             lit+=mix(vec3(.061,.025,.011),vec3(.081,.13,.21),blue)*(1.-body.g)*(.2+rho);
             sum+=trans*lit*a;
             trans*=1.-a;
           }
           t+=stride;
         }
         if(mist>0.){
           // Near wisps rush past the canopy. The same camera-space
           // samples survive the change from orbital to local coordinates.
           vec3 v=normalize(localRay);
           vec3 q=v*vec3(.081,.13,.205)+vec3(age*.014,-age*.022,age*.144);
           float gust=.62*texture(curl,q).r+.28*texture(curl,q*2.91).r+.10*texture(curl,q*6.2).r;
           float haze=smoothstep(0.,.98,mist+(gust-.5)*1.4*mist*(1.-mist));
           vec3 vapour=mix(vec3(.106,.179,.312),vec3(.85,1.14,1.50),gust);
           vapour+=vec3(.29,.203,.121)*smoothstep(.13,.7,v.y+.18-.36*v.x);
           sum=mix(sum,vapour,haze);trans*=1.-haze;
         }
         if(trans>.998)return;
         if(clipPlanes.x>0.){gl_FragColor=vec4(sum,1.-trans)*strength;return;}
         gl_FragColor=vec4(sum/(1.-trans),strength*(1.-trans));
         #include <colorspace_fragment>
       }`
   });
   veil=new T.Mesh(new T.PlaneGeometry(2,2),mat);
   veil.frustumCulled=false;veil.renderOrder=-85;scene.add(veil);
   scene.userData.billows=veil
 }
 return (dt,t,origin,h,craft,blue=0,dusk=0,mist=0,axis=sun.value)=>{
   const fade=T.MathUtils.smoothstep(h,8,33)*(1-T.MathUtils.smoothstep(h,115,175));
   // Shape and shadow the cloud bank during the climb. The first draw
   // links the shader at zero opacity before the camera reaches the base.
   if(!veil){
     if(h<=0&&!mist)return 0;
     let progress=bank.next();
     if(!progress.done&&!fade&&!mist)return 0;
     while(!progress.done)progress=bank.next();
     create(progress.value)
   }else if(!fade&&!mist){veil.visible=false;shadow=0;return 0}
   veil.visible=true;
   const u=veil.material.uniforms;
   u.sun.value.copy(axis);u.centre.value.copy(origin);u.age.value=t;u.blue.value=blue;u.dusk.value=dusk;
   u.samples.value=!fade?0:scene.userData.lowPower?13:scene.userData.balanced?16:30;u.mist.value=mist;u.strength.value=Math.max(fade,mist);
   // Stay in the same wind coordinates as the density pass. A banking
   // approach over the ice can be well clear of the vertical through home.
   const x=craft.x-origin.x+(blue?-1.45:1.45)*t;
   const z=craft.z-origin.z-.32*t;
   const loss=fade?occlusion(u.bank.value,x,h,z,axis,blue):0;
   shadow+=(loss-shadow)*(1-Math.exp(-dt*16));
   return Math.max(fade*shadow,mist)
 }
}

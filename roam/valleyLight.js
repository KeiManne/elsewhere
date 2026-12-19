import {sunSpill} from './valeBounce.js';
import {cutFaces} from './valeGrain.js';

// Two channels at each cell centre. Daylight enters an open column from
// above. Sky and lamplight can then travel round a corner, losing intensity
// at each step. The queue also propagates darkness when a roof goes back.
export function lightGrid(blocks,width){
 const area=width*width,length=blocks.length;
 const field=new Uint8Array(length*2),direct=new Uint8Array(length);
 const queue=new Uint32Array(length),waiting=new Uint8Array(length);
 let start=0,end=0;
 function push(i){
   if(!waiting[i]){
     waiting[i]=1;queue[end++%length]=i
   }
 }
 function column(xz,first=false){
   let sky=255;
   for(let i=length-area+xz;i>=0;i-=area){
     const b=blocks[i];
     if(b)sky=b===5||b===7?Math.max(0,sky-68):0;
     if(first){
       direct[i]=sky;
       if(!b)field[2*i]=sky;
       if(b===6||!b&&sky<255)push(i)
     }else if(direct[i]!==sky){
       direct[i]=sky;
       if(!b)push(i)
     }
   }
 }
 function spread(){
   while(start<end){
     const i=queue[start++%length],j=i*2,b=blocks[i];
     waiting[i]=0;
     const x=i%width,row=i%area;
     const a=x>0?j-2:-1,c=x<width-1?j+2:-1,d=row>=width?j-2*width:-1,
       e=row<area-width?j+2*width:-1,f=j-2*area,h=j+2*area;
     const sky=b?0:Math.max(direct[i],Math.max(field[a]||0,field[c]||0,field[d]||0,field[e]||0,
       field[f]||0,field[h]||0)-29);
     const amber=b?(b===6?255:0):Math.max(0,Math.max(a<0?0:field[a+1],c<0?0:field[c+1],
       d<0?0:field[d+1],e<0?0:field[e+1],field[f+1]||0,field[h+1]||0)-39);
     if(field[j]===sky&&field[j+1]===amber)continue;
     field[j]=sky;field[j+1]=amber;
     if(x&&!blocks[i-1])push(i-1);
     if(x<width-1&&!blocks[i+1])push(i+1);
     if(row>=width&&!blocks[i-width])push(i-width);
     if(row<area-width&&!blocks[i+width])push(i+width);
     if(i>=area&&!blocks[i-area])push(i-area);
     if(i<length-area&&!blocks[i+area])push(i+area)
   }
   start=end=0
 }
 // Fill the open sky in one sweep. Queue only the shaded pockets and lights.
 for(let xz=0;xz<area;xz++)column(xz,true);
 spread();
 return {field,change(i){column(i%area);push(i);spread()}}
}

// The surface samples the air in front of each corner. A lamp or roof can
// therefore change a neighbouring chunk's light without remeshing it.
export function daylight(T,blocks,width,height,map,flooded,waterLevel,palette){
 const grid=lightGrid(blocks,width);
 const bounce=sunSpill(blocks,width,palette);
 const colour=new T.Data3DTexture(bounce.field,width,width,height);
 colour.magFilter=colour.minFilter=T.LinearFilter;colour.needsUpdate=true;
 const light=new T.Data3DTexture(grid.field,width,width,height);
 light.format=T.RGFormat;light.magFilter=light.minFilter=T.LinearFilter;light.needsUpdate=true;
 const water=new T.DataTexture(flooded,width,width,T.RedFormat);
 water.needsUpdate=true;
 const clock={value:0};
 const paint=map.image.getContext('2d').getImageData(0,0,256,16).data;
 const grain=new T.DataTexture(cutFaces(paint),1024,64);
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
 grain.generateMipmaps=grain.needsUpdate=true;
 const surface=new T.MeshLambertMaterial({map,normalMap:grain,vertexColors:true,alphaTest:.36,toneMapped:false});
 surface.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{valeLight:{value:light},spill:{value:colour},wetMap:{value:water},tide:clock,waterline:{value:waterLevel}});
   s.vertexShader=`
     uniform highp sampler3D valeLight;
     varying vec2 vAir;
     varying vec3 vStone;
   `+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vStone=position;
     vec3 uvw=(position+normal*.51).xzy/vec3(${width}.,${width}.,${height}.)+vec3(.5,.5,0.);
     vAir=texture(valeLight,uvw).rg;`);
   s.fragmentShader=`
     varying vec3 vStone;
     varying vec2 vAir;
     uniform highp sampler3D valeLight;
     uniform highp sampler3D spill;
     uniform sampler2D wetMap;
     uniform float tide,waterline;
   `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
     vec4 fibre=texture2D(normalMap,vNormalMapUv);
     vec2 slope=(fibre.rg-vec2(128./255.))*1.73;
     normal=normalize(tbn*vec3(slope,1.));
     diffuseColor.rgb*=fibre.b*(255./128.);
   `).replace('#include <opaque_fragment>',`
     float tile=floor(vMapUv.x*16.);
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 eye=normalize(cameraPosition-vStone);
     float hue=dot(diffuseColor.rgb,vec3(.3,.57,.13));
     float ambient=mix(.24,1.07,vAir.r);
     vec3 sky=reflectedLight.indirectDiffuse*ambient;
     vec3 sun=normalize(vec3(-39.,38.,-28.));
     // Sample across the face, one texel inside the atlas border. Warm
     // bevels follow the plank seams and the pixel cuts in the stone.
     vec2 cell=fract(vMapUv*vec2(16.,1.));
     vec2 edge=min(cell,1.-cell);
     float width=max(fwidth(cell.x),fwidth(cell.y));
     if(tile==2.||tile==3.||tile==8.||tile==11.||tile==12.){
       float bevel=(1.-smoothstep(.05,.089,min(edge.x,edge.y)))*(1.-smoothstep(.034,.116,width));
       float lit=edge.x<edge.y?step(.5,cell.x):step(.5,cell.y);
       sky*=1.+bevel*(.38*lit-.31);
     }
     vec3 direct=reflectedLight.directDiffuse;
     // Sample the air just outside each block. Occlusion updates with
     // the flood fill, so new roofs and removed walls affect the same frame.
     vec3 dims=vec3(${width}.,${width}.,${height}.);
     vec3 bias=vec3(.5,.5,0.);
     vec2 access=texture(valeLight,(vStone+.48*N).xzy/dims+bias).rg;
     sky*=.59+.41*smoothstep(.07,.94,access.r+.81*access.g);
     // Bleed from the neighbouring floor or wall. Keep the reflected
     // colour off the face that sent it and under the direct light.
     vec3 indirect=texture(spill,(vStone+.52*N).xzy/dims+bias).rgb;
     float receiver=1.-smoothstep(.05,.69,dot(N,sun));
     sky+=indirect*diffuseColor.rgb*vec3(.92,.78,.65)*receiver;
     // Cool skylight and warm light that has come through timber and paper.
     float glow=vAir.g*vAir.g;
     outgoingLight=direct+sky+glow*(diffuseColor.rgb+.065)*vec3(2.1,.864,.198);
     if(tile==6.)outgoingLight+=diffuseColor.rgb*vec3(2.69,1.41,.52);
     if(tile==5.||tile==7.){
       float rim=pow(1.-max(.0,dot(eye,N)),3.);
       vec3 inner=tile==5.?vec3(.27,.11,.097):vec3(.073,.24,.022);
       float transmit=pow(max(0.,dot(-eye,sun)),4.)*vAir.r;
       outgoingLight+=inner*(.33+.67*vAir.r)*(.19+hue+.84*rim+1.13*transmit);
     }
     // A broken strip of reflected sky on the lacquered rail, planks and slate.
     if(tile==2.||tile==4.||tile==8.||tile==11.){
       float fresnel=pow(1.-max(0.,dot(N,eye)),4.);
       float shine=pow(max(0.,dot(reflect(-eye,N),sun)),mix(74.,16.,fibre.a));
       outgoingLight+=(.22+hue)*(.32*fresnel*vec3(.33,.54,.72)*ambient+
          (2.56-1.6*fibre.a)*shine*direct);
       // Trace a short reflection into the editable lamp volume. A lantern
       // behind the eye still shows up in the varnish. A solid wall ends it.
       if(vAir.g>.09&&dot(vViewPosition,vViewPosition)<144.){
         vec3 ray=reflect(-eye,N);
         vec3 stepUV=.44*ray.xzy/dims;
         vec3 p=(vStone+.09*N).xzy/dims+bias;
         float amber=0.;
         for(int i=0;i<8;i++){
           p+=stepUV;
           vec2 lamp=textureLod(valeLight,p,0.).rg;
           if(lamp.r+lamp.g<.018)break;
           amber=max(amber,smoothstep(.52,.96,lamp.g)/(1.+.17*float(i)));
         }
         float distanceFade=1.-smoothstep(6.,12.,length(vViewPosition));
         outgoingLight+=vec3(1.,.475,.158)*amber*amber*(.49+.81*fresnel)*
            (1.-fibre.a)*smoothstep(.09,.37,vAir.g)*distanceFade;
       }
     }
     // The same occupancy texture that fills a channel also tints its bed.
     if(vStone.y<waterline+1.24&&N.y<.5){
       // A vertical bank gets reflected skylight from the adjacent wet
       // cell. Diverting the water removes it on the same edit.
       float adjacent=texture2D(wetMap,(vStone.xz+.45*N.xz)/${width}.+.5).r;
       float sill=vStone.y-waterline;
       float ripple=.72+.28*sin(18.*sill+4.*sin(dot(vStone.xz,vec2(3.,2.))+tide)+2.*tide);
       float wet=step(.001,adjacent)*smoothstep(-.14,.08,sill)*(1.-smoothstep(.02,1.24,sill));
       outgoingLight+=wet*ripple*vAir.r*(diffuseColor.rgb+.036)*vec3(.073,.314,.372);
     }
     if(vStone.y<waterline+.12){
       vec2 uv=(vStone.xz+.04*N.xz)/${width}.+.5;
       if(texture2D(wetMap,uv).r>.001){
         float depth=max(0.,waterline-vStone.y);
         vec2 p=vStone.xz+.23*vStone.y;
         float a=sin(6.3*p.x+sin(4.*p.y+tide)+.74*tide);
         float b=cos(5.8*p.y+cos(4.1*p.x-.9*tide)+.62*tide);
         float lace=1.-smoothstep(.04,.32,abs(a+b+.34*sin(p.x*11.-p.y*6.+tide)));
         // Refraction limits the angle of a ray below the surface.
         float travel=depth*inversesqrt(.438+.562*eye.y*eye.y);
         vec3 clear=exp(-travel*vec3(1.24,.63,.49));
         outgoingLight=mix(vec3(.007,.086,.113),outgoingLight+direct*lace*.53,clear);
         outgoingLight*=vec3(.58,1.,1.05);
       }
     }
     // Integrate the skylight between the eye and a shaded grove. Stop
     // at the visible face, including a block that was just placed.
     float span=min(23.,distance(cameraPosition,vStone));
     if(span>2.&&vStone.y<17.){
       vec3 uv=(cameraPosition-.069*span*eye).xzy/dims+bias;
       vec3 stepUV=eye.xzy*span/(7.*dims);
       vec2 fog=vec2(0.);
       for(int i=0;i<7;i++){
         vec2 air=texture(valeLight,uv).rg;
         fog+=air*air*air;
         uv-=stepUV;
       }
       float beam=pow(max(0.,-dot(eye,sun)),5.);
       vec3 scattering=vec3(1.,.742,.557)*(.00128+.0049*beam)*fog.r+vec3(1.,.352,.092)*.0042*fog.g;
       float density=span*smoothstep(2.,6.,span)/7.;
       outgoingLight=outgoingLight*exp(-.021*density)+density*scattering;
     }
     #include <opaque_fragment>`)
 };
 // Sample the same editable volume for moving hands, faces and wool.
 // Read at the corners so the extra work scales with the little box rigs,
 // not the number of pixels in a close conversation.
 function cloth(s){
   Object.assign(s.uniforms,{valeAir:{value:light},valeSpill:{value:colour}});
   s.vertexShader=`
     uniform highp sampler3D valeAir,valeSpill;
     varying vec3 vWeave,vBounce;
     varying vec2 vLight;
   `+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec3 world=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
     vec3 N=inverseTransformDirection(transformedNormal,viewMatrix);
     vec3 uvw=(world+N*.15).xzy/vec3(${width}.,${width}.,${height}.)+vec3(.5,.5,0.);
     vLight=texture(valeAir,uvw).rg;
     vBounce=texture(valeSpill,uvw).rgb;
     vWeave=position+.5;
   `);
   s.fragmentShader=`
     varying vec2 vLight;
     varying vec3 vWeave,vBounce;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 eye=normalize(vViewPosition);
     float grazing=pow(1.-abs(dot(normal,eye)),3.);
     vec3 dye=diffuseColor.rgb;
     float grain=fract(dot(floor(vWeave*11.),vec3(.341,.271,.577)));
     vec3 sky=reflectedLight.indirectDiffuse*mix(.51,1.38,vLight.r);
     vec3 warm=(dye+.032)*vec3(1.44,.694,.264)*vLight.g*vLight.g;
     vec3 ground=(.29-.16*N.y)*vLight.r*vec3(1.,.76,.58);
     vec3 bounce=(vBounce*.84+ground)*dye*(1.-smoothstep(.09,.81,dot(N,normalize(vec3(-39.,38.,-28.)))));
     outgoingLight=(reflectedLight.directDiffuse+sky+bounce+warm)*(.94+.12*grain);
     outgoingLight+=grazing*vec3(.103,.077,.067)*vLight.r;
     #include <opaque_fragment>`)
 }
 return {surface,clock,cloth,change(i){
   grid.change(i);light.needsUpdate=true;
   bounce.change(i);colour.needsUpdate=true;
   if(Math.floor(i/(width*width))<=Math.floor(waterLevel))water.needsUpdate=true
 },dispose(){light.dispose();water.dispose();colour.dispose()}}
}

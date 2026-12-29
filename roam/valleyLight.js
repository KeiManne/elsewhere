import {sunSpill} from './valeBounce.js';
import {cutFaces} from './valeGrain.js';
import {amberPower,isWarmLight} from './valleyCraft.js';

// Two channels at each cell centre. Daylight enters an open column from
// above. Sky and lamplight can then travel round a corner, losing intensity
// at each step. The queue also propagates darkness when a roof goes back.
export function lightGrid(blocks,width,bounce){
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
     if(b)sky=b===5||b===7||b===25?Math.max(0,sky-68):0;
     if(first){
       direct[i]=sky;
       if(!b)field[2*i]=sky;
       if(isWarmLight(b)||b===22||!b&&sky<255)push(i)
     }else if(direct[i]!==sky){
       direct[i]=sky;
       if(!b)push(i)
     }
   }
 }
 function spread(){
   // The alpha channel alongside colour bleed carries blue light from
   // crystals. It uses the same blocked faces and update queue as amber.
   const coldAt=j=>j<0?0:bounce[2*j+3]||0;
   let lightDirty=false,coldDirty=false;
   while(start<end){
     const i=queue[start++%length],j=i*2,b=blocks[i];
     waiting[i]=0;
     const x=i%width,row=i%area;
     const a=x>0?j-2:-1,c=x<width-1?j+2:-1,d=row>=width?j-2*width:-1,
       e=row<area-width?j+2*width:-1,f=j-2*area,h=j+2*area;
     const sky=b?0:Math.max(direct[i],Math.max(field[a]||0,field[c]||0,field[d]||0,field[e]||0,
       field[f]||0,field[h]||0)-29);
     const amber=b?amberPower(b):Math.max(0,Math.max(a<0?0:field[a+1],c<0?0:field[c+1],
       d<0?0:field[d+1],e<0?0:field[e+1],field[f+1]||0,field[h+1]||0)-39);
     const cold=bounce?(b?b===22?221:0:Math.max(0,Math.max(coldAt(a),coldAt(c),coldAt(d),coldAt(e),coldAt(f),coldAt(h))-32)):0;
     const changedLight=field[j]!==sky||field[j+1]!==amber;
     const changedCold=!!bounce&&bounce[2*j+3]!==cold;
     if(!changedLight&&!changedCold)continue;
     if(changedLight)lightDirty=true;
     if(changedCold){bounce[2*j+3]=cold;coldDirty=true}
     field[j]=sky;field[j+1]=amber;
     if(x&&!blocks[i-1])push(i-1);
     if(x<width-1&&!blocks[i+1])push(i+1);
     if(row>=width&&!blocks[i-width])push(i-width);
     if(row<area-width&&!blocks[i+width])push(i+width);
     if(i>=area&&!blocks[i-area])push(i-area);
     if(i<length-area&&!blocks[i+area])push(i+area)
   }
   start=end=0;
   return {lightDirty,coldDirty}
 }
 // Fill the open sky in one sweep. Queue only the shaded pockets and lights.
 for(let xz=0;xz<area;xz++)column(xz,true);
 spread();
 return {
   field,
   queue(i){column(i%area);push(i)},
   flush:spread,
   change(i){column(i%area);push(i);return spread()}
 }
}

// The surface samples the air in front of each corner. A lamp or roof can
// therefore change a neighbouring chunk's light without remeshing it.
export function daylight(T,blocks,width,height,map,flooded,waterLevel,palette,depth=0){
 const bounce=sunSpill(blocks,width,palette);
 const grid=lightGrid(blocks,width,bounce.field);
 const lamp={value:new T.Vector4(0,0,0,0)};
 const colour=new T.Data3DTexture(bounce.field,width,width,height);
 colour.magFilter=colour.minFilter=T.LinearFilter;colour.needsUpdate=true;
 const light=new T.Data3DTexture(grid.field,width,width,height);
 light.format=T.RGFormat;light.magFilter=light.minFilter=T.LinearFilter;light.needsUpdate=true;
 const water=new T.DataTexture(flooded,width,width,T.RedFormat);
 water.needsUpdate=true;
 const clock={value:0},torch={value:0},day={value:1};
 const paint=map.image.getContext('2d').getImageData(0,0,map.image.width,16).data;
 const grain=new T.DataTexture(cutFaces(paint),map.image.width*4,64);
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
 grain.generateMipmaps=grain.needsUpdate=true;
 const surface=new T.MeshLambertMaterial({map,normalMap:grain,vertexColors:true,alphaTest:.36,toneMapped:false});
 surface.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{valeLight:{value:light},spill:{value:colour},wetMap:{value:water},tide:clock,torch,day,minerLight:lamp,waterline:{value:waterLevel}});
   s.vertexShader=`
     uniform highp sampler3D valeLight;
     varying vec2 vAir;
     varying vec3 vStone;
   `+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vStone=position;
     vec3 uvw=(position+normal*.51).xzy/vec3(${width}.,${width}.,${height}.)+vec3(.5,.5,${depth}./${height}.);
     vAir=texture(valeLight,uvw).rg;`);
   s.fragmentShader=`
     varying vec3 vStone;
     varying vec2 vAir;
     uniform highp sampler3D valeLight;
     uniform highp sampler3D spill;
     uniform sampler2D wetMap;
     uniform float tide,waterline,torch,day;
     uniform vec4 minerLight;
   `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
     vec4 fibre=texture2D(normalMap,vNormalMapUv);
     vec2 slope=(fibre.rg-vec2(128./255.))*1.73;
     normal=normalize(tbn*vec3(slope,1.));
     diffuseColor.rgb*=fibre.b*(255./128.);
   `).replace('#include <opaque_fragment>',`
     float tile=floor(vMapUv.x*32.);
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 eye=normalize(cameraPosition-vStone);
     float hue=dot(diffuseColor.rgb,vec3(.3,.57,.13));
     float ambient=mix(.24,1.07,vAir.r);
     vec3 sky=reflectedLight.indirectDiffuse*ambient;
     vec3 sun=normalize(vec3(-39.,38.,-28.));
     // Sample across the face, one texel inside the atlas border. Warm
     // bevels follow the plank seams and the pixel cuts in the stone.
     vec2 cell=fract(vMapUv*vec2(32.,1.));
     vec2 edge=min(cell,1.-cell);
     float width=max(fwidth(cell.x),fwidth(cell.y));
     if(tile==2.||tile==3.||tile==8.||tile==11.||tile==12.||tile==29.){
       float bevel=(1.-smoothstep(.05,.089,min(edge.x,edge.y)))*(1.-smoothstep(.034,.116,width));
       float lit=edge.x<edge.y?step(.5,cell.x):step(.5,cell.y);
       sky*=1.+bevel*(.38*lit-.31);
     }
     vec3 direct=reflectedLight.directDiffuse;
     // Sample the air just outside each block. Occlusion updates with
     // the flood fill, so new roofs and removed walls affect the same frame.
     vec3 dims=vec3(${width}.,${width}.,${height}.);
     vec3 bias=vec3(.5,.5,${depth}./${height}.);
     vec2 access=texture(valeLight,(vStone+.48*N).xzy/dims+bias).rg;
     direct*=smoothstep(.04,.57,access.r);

     sky*=.59+.41*smoothstep(.07,.94,access.r+.81*access.g);
     // Bleed from the neighbouring floor or wall. Keep the reflected
     // colour off the face that sent it and under the direct light.
     vec4 spillLight=texture(spill,(vStone+.52*N).xzy/dims+bias);
     vec3 indirect=spillLight.rgb;
     float receiver=1.-smoothstep(.05,.69,dot(N,sun));
     sky+=day*indirect*diffuseColor.rgb*vec3(.92,.78,.65)*receiver;
     // Cool skylight and warm light that has come through timber and paper.
     float glow=vAir.g*vAir.g;
     outgoingLight=direct+sky+glow*(diffuseColor.rgb+.065)*vec3(2.1,.864,.198);
     float blue=spillLight.a*spillLight.a;
     outgoingLight+=blue*(diffuseColor.rgb+.078)*vec3(.12,1.56,3.21);
     float skyRim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.5);
     outgoingLight+=diffuseColor.rgb*mix(vec3(.07,.10,.15),vec3(.14,.16,.19),day)*skyRim*vAir.r;
     if(tile==6.){
       // Face the square paper light with dark cedar rails. At arm's
       // length the weave and corners should survive the warm glow.
       float margin=min(edge.x,edge.y);
       float bars=min(abs(cell.x-.47),abs(cell.y-.47));
       float lampDetail=1.-smoothstep(.013,.068,width);
       float paper=smoothstep(.1,.143,margin)*smoothstep(.014,.042,bars);
       float ribs=1.-smoothstep(.04,.29,abs(fract(cell.y*19.)-.5));
       float shade=.76+.24*smoothstep(.13,.27,margin)-.106*ribs;
       vec3 beam=diffuseColor.rgb*vec3(2.69,1.41,.52);
       outgoingLight=mix(outgoingLight+beam,
         mix(outgoingLight*.33+vec3(.108,.041,.017),outgoingLight*.52+beam*shade,paper),lampDetail);
     }
     if(tile==28.){
       // Craftable paper lantern: warm peach washi glow with dark cedar rails and gentle candle breath.
       float margin=min(edge.x,edge.y);
       float lampDetail=1.-smoothstep(.013,.068,width);
       float paper=smoothstep(.1,.136,margin);
       float ribs=1.-smoothstep(.05,.31,abs(fract(cell.y*12.)-.5));
       float breath=.94+.06*sin(tide*2.6+vStone.x*1.7+vStone.z*1.3);
       float shade=(.79+.21*smoothstep(.12,.3,margin)-.085*ribs)*breath;
       vec3 beam=diffuseColor.rgb*vec3(2.44,1.28,.58);
       outgoingLight=mix(outgoingLight+beam,
         mix(outgoingLight*.34+vec3(.105,.043,.021),outgoingLight*.5+beam*shade,paper),lampDetail);
     }
     if(tile==21.)outgoingLight+=vec3(.86,.21,.055)*(.52+hue);
     if(tile==22.)outgoingLight+=vec3(.055,.51,1.24)*(hue+.08)*(.87+.13*sin(1.3*tide+vStone.y));
     if(tile==16.)outgoingLight+=diffuseColor.rgb*vec3(.76,.47,.17)*hue;
     if((tile==16.||tile==17.||tile==20.||tile==22.)&&width<.034){
       // Broken facets catch the lamp over the player's shoulder.
       vec3 streak=normalize(eye+vec3(.29,.46,.18));
       float glint=pow(max(0.,dot(reflect(-eye,N),streak)),36.);
       float seam=smoothstep(.069,.29,hue);
       outgoingLight+=vec3(.93,.72,.48)*seam*glint*(1.-smoothstep(.014,.034,width));
     }
     if(tile==5.||tile==7.||tile==25.){
       float rim=pow(1.-max(.0,dot(eye,N)),3.);
       vec3 inner=tile==5.?vec3(.27,.11,.097):vec3(.073,.24,.022);
       float transmit=pow(max(0.,dot(-eye,sun)),4.)*vAir.r;
       outgoingLight+=(.2+.8*day)*inner*(.33+.67*vAir.r)*(.19+hue+.84*rim+1.13*transmit);
     }
     // A broken strip of reflected sky on the lacquered rail, planks, slate and cedar chimes.
     if(tile==2.||tile==4.||tile==8.||tile==11.||tile==19.||tile==22.||tile==29.){
       float fresnel=pow(1.-max(0.,dot(N,eye)),4.);
       float shine=pow(max(0.,dot(reflect(-eye,N),sun)),mix(74.,16.,fibre.a));
       outgoingLight+=(.22+hue)*(.32*fresnel*vec3(.33,.54,.72)*ambient+
          (2.56-1.6*fibre.a)*shine*direct);
       // Trace a short reflection into the editable lamp volume. A lantern
       // behind the eye still shows up in the varnish. A solid wall ends it.
       bool icy=tile==19.||tile==22.;
       if(icy)outgoingLight+=vec3(.065,.17,.29)*fresnel*day*vAir.r;
       if((vAir.g>.09||icy)&&dot(vViewPosition,vViewPosition)<144.){
         vec3 ray=reflect(-eye,N);
         vec3 stepUV=.44*ray.xzy/dims;
         vec3 p=(vStone+.09*N).xzy/dims+bias;
         float amber=0.,cold=0.;
         for(int i=0;i<8;i++){
           p+=stepUV;
           vec2 lamp=textureLod(valeLight,p,0.).rg;
           float ice=icy?textureLod(spill,p,0.).a:0.;
           if(lamp.r+lamp.g+ice<.018)break;
           cold=max(cold,smoothstep(.21,.78,ice)/(1.+.19*float(i)));
           amber=max(amber,smoothstep(.52,.96,lamp.g)/(1.+.17*float(i)));
         }
         float distanceFade=1.-smoothstep(6.,12.,length(vViewPosition));
         if(icy)outgoingLight+=vec3(.06,.42,.87)*cold*cold*(.23+.58*fresnel)*distanceFade;
         outgoingLight+=vec3(1.,.475,.158)*amber*amber*(.49+.81*fresnel)*
            (1.-fibre.a)*smoothstep(.09,.37,vAir.g)*distanceFade;
       }
     }
     // The same occupancy texture that fills a channel also tints its bed.
     if(vStone.y>.0&&vStone.y<waterline+1.24&&N.y<.5){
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
       float bed=texture2D(wetMap,uv).r*255.;
       if(bed>.5&&vStone.y+.004>=bed-${depth}.){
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
     float shade=1.-smoothstep(.07,.84,access.r);
     if(shade>0.&&vStone.y<9.){
       float beam=1.-smoothstep(.2,6.9+7.2*torch,span);
       float lamp=beam*beam*shade*(.35+.65*max(.0,dot(N,eye)));
       outgoingLight+=(vec3(.94,.58,.37)+torch*vec3(1.14,.91,.71))*(diffuseColor.rgb+.013)*lamp;
       if(tile==19.||tile==22.||tile==17.||tile==20.){
         float edgeLight=pow(1.-max(.0,dot(N,eye)),2.);
         float gleam=pow(max(.0,dot(N,normalize(eye+vec3(.13,.24,.11)))),mix(92.,34.,fibre.a));
         vec3 tint=tile==19.?vec3(.42,.91,1.38):tile==22.?vec3(.12,.84,1.32):diffuseColor.rgb*1.47;
         outgoingLight+=tint*(.39*edgeLight+(.15+torch*.59)*beam*gleam+.08*blue);
       }
       if(abs(minerLight.w)>.001){
         vec3 delta=minerLight.xyz-vStone;
         float d2=max(dot(delta,delta),.02);
         vec3 L=delta*inversesqrt(d2);
         float energy=max(0.,dot(N,L))*(1.-smoothstep(.5,16.,d2))/(.72+d2);
         vec3 tint=minerLight.w>0.?vec3(3.9,2.11,.69):vec3(5.,2.4,.28);
         outgoingLight+=energy*(diffuseColor.rgb+.021)*tint*abs(minerLight.w);
       }
     }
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
       float deep=1.-smoothstep(-3.,4.,vStone.y);
       float ice=1.-smoothstep(2.2,11.,abs(vStone.y+52.));
       vec3 dust=mix(vec3(.0043,.0024,.0031),vec3(.003,.009,.016),max(ice,smoothstep(.0,.51,blue)));
       outgoingLight=outgoingLight*exp(-.021*density)+density*(scattering*(.13+.87*day)+deep*dust);
     }
     #include <opaque_fragment>`)
 };
 // Sample the same editable volume for moving hands, faces and wool.
 // Read at the corners so the extra work scales with the little box rigs,
 // not the number of pixels in a close conversation.
 function cloth(s){
   Object.assign(s.uniforms,{valeAir:{value:light},valeSpill:{value:colour},torch,day});
   s.vertexShader=`
     uniform highp sampler3D valeAir,valeSpill;
     varying vec3 vWeave;varying vec4 vBounce;
     varying vec2 vLight;
   `+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec3 world=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
     vec3 N=inverseTransformDirection(transformedNormal,viewMatrix);
     vec3 uvw=(world+N*.15).xzy/vec3(${width}.,${width}.,${height}.)+vec3(.5,.5,${depth}./${height}.);
     vLight=texture(valeAir,uvw).rg;
     vBounce=texture(valeSpill,uvw);
     vWeave=position+.5;
   `);
   s.fragmentShader=`
     varying vec2 vLight;
     varying vec3 vWeave;varying vec4 vBounce;
     uniform float torch,day;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 eye=normalize(vViewPosition);
     float grazing=pow(1.-abs(dot(normal,eye)),3.);
     vec3 dye=diffuseColor.rgb;
     float grain=fract(dot(floor(vWeave*11.),vec3(.341,.271,.577)));
     vec3 sky=reflectedLight.indirectDiffuse*mix(.51,1.38,vLight.r);
     vec3 warm=(dye+.032)*vec3(1.44,.694,.264)*vLight.g*vLight.g;
     vec3 ground=(.29-.16*N.y)*vLight.r*vec3(1.,.76,.58);
     warm+=vBounce.a*vBounce.a*(dye+.052)*vec3(.16,1.33,2.34);
     vec3 bounce=(vBounce.rgb*.84+ground)*dye*(1.-smoothstep(.09,.81,dot(N,normalize(vec3(-39.,38.,-28.)))));
     float dark=1.-smoothstep(.08,.72,vLight.r);
     float beam=1.-smoothstep(.2,7.8+7.*torch,length(vViewPosition));
     warm+=(dye+.035)*dark*(.56+torch)*vec3(.98,.67,.49)*beam;
     outgoingLight=(reflectedLight.directDiffuse*(1.-dark)+sky+bounce*day+warm)*(.94+.12*grain);
     outgoingLight+=grazing*vec3(.103,.077,.067)*vLight.r;
     #include <opaque_fragment>`)
 }
 const pending=[];
 function commit(lightDirty,coldDirty,spillDirty,waterDirty){
   if(lightDirty)light.needsUpdate=true;
   if(spillDirty||coldDirty)colour.needsUpdate=true;
   if(waterDirty)water.needsUpdate=true;
   return {lightDirty,colourDirty:spillDirty||coldDirty}
 }
 return {surface,clock,torch,lamp,day,cloth,
   change(i,waterDirty){
     const {lightDirty,coldDirty}=grid.change(i);
     const spillDirty=bounce.change(i);
     const wet=waterDirty===undefined?Math.floor(i/(width*width))<=depth+Math.floor(waterLevel):!!waterDirty;
     return commit(lightDirty,coldDirty,spillDirty,wet)
   },
   queue(i){grid.queue(i);pending.push(i)},
   flush(waterDirty=false){
     if(!pending.length){if(waterDirty)water.needsUpdate=true;return {lightDirty:false,colourDirty:false}}
     const {lightDirty,coldDirty}=grid.flush();
     let spillDirty=false;
     for(let k=0;k<pending.length;k++)if(bounce.change(pending[k]))spillDirty=true;
     pending.length=0;
     return commit(lightDirty,coldDirty,spillDirty,waterDirty)
   },
   dispose(){light.dispose();water.dispose();colour.dispose();grain.dispose()}}
}

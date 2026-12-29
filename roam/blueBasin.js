import {reliefMap,weather as weathered} from './relief.js';
import {mirrorFrame} from './reflectPlane.js';
import snowPlate from './surfaces/ice.jpg';
import metalPlate from './surfaces/steel.jpg';
import {weather} from './weather.js';
import {tracks,landingGear} from './landing.js';
import {noiseMap} from '../src/sand.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {PI,sin,cos,abs,hypot,min,max,floor,round}=Math;
const turn=2*PI;
function smooth(a,b,v){
 const t=max(0,min(1,(v-a)/(b-a)));
 return t*t*(3-2*t)
}

// The lake is level. Only the drifts and the ridges of compressed ice rise
// above it. Use the same warped grid for the walk and the rendered surface.
function* shelf(T,random){
 const seed=Float32Array.from({length:65536},random);
 function noise(x,z){
   const i=floor(x),j=floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);
   const l=i&255,r=(i+1)&255,u=(j&255)<<8,v=((j+1)&255)<<8;
   return (seed[u+l]*(1-a)+seed[u+r]*a)*(1-b)+(seed[v+l]*(1-a)+seed[v+r]*a)*b
 }
 function relief(x,z){
   const r=hypot(x,z),rise=smooth(12,26,r)*smooth(3,10,hypot(x,z+26));
   if(!rise)return 0;
   const a=noise(x*.037,z*.037),b=noise(x*.082,z*.082),c=noise(x*.17,z*.17);
   const lake=hypot((x-16)/54,(z+50)/65);
   const shore=smooth(.83,1.27,lake+.18*(b-.5)+.25*(a-.5));
   const swell=.52+.39*sin(x*.054-z*.12+2*a)+.08*sin(z*.49+.18*x);
   const drift=.34*b+.16*c+swell*(.36+4.3*a)*smooth(13,58,r);
   const lip=1-abs(sin(.144*x+.063*z+1.93*a));
   const ridge=lip**4*(2.1*b+.28*c)*smooth(29,73,r);
   const opening=smooth(.09,.97,abs(x+.23*z)/max(r,1));
   const rim=smooth(97,208,r)*(.102+.61*opening)*(12+39*a+24*b+10*c+32*noise(x*.013,z*.013));
   return rise*(shore*(drift+ridge)+rim)
 }
 const count=248,n=count+1,grid=new T.PlaneGeometry(2,2,count,count);
 grid.rotateX(-PI/2);
 const p=grid.attributes.position,warp=v=>v*(75+252*v**6);
 for(let i=0;i<p.count;i++){
   if(i%6144===0)yield;
   const x=warp(p.getX(i)),z=warp(p.getZ(i));p.setXYZ(i,x,relief(x,z),z)
 }
 yield;grid.computeVertexNormals();
 function index(v){
   let a=0,b=count;
   while(b-a>1){const m=(a+b)>>1;if(p.getX(m)>v)b=m;else a=m}
   return a
 }
 function ground(x,z){
   const i=index(x),j=index(z),k=i+j*n;
   const u=(x-p.getX(i))/(p.getX(i+1)-p.getX(i)),v=(z-p.getX(j))/(p.getX(j+1)-p.getX(j));
   const a=p.getY(k+1),b=p.getY(k+n);
   return u+v<1?p.getY(k)*(1-u-v)+a*u+b*v:p.getY(k+n+1)*(u+v-1)+a*(1-v)+b*(1-u)
 }
 return {grid,ground}
}

// Keep the long fractures continuous across the repeat. Side branches die
// away inside a floe. The red channel stores air trapped under the surface.
function faults(T,random){
 const canvas=document.createElement('canvas'),s=1024;canvas.width=canvas.height=s;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#000';ctx.fillRect(0,0,s,s);
 function split(x,z,dir,n,w){
   const points=[[x,z]];
   for(let i=0;i<n;i++){
     const d=dir+(random()-.5)*.63,l=4+random()*21;
     x+=cos(d)*l;z+=sin(d)*l;points.push([x,z]);
     if(w>1&&random()<.096)split(x,z,dir+(random()<.5?-1:1)*(.55+random()),4+random()*14,w*.39)
   }
   for(const u of [-s,0,s])for(const v of [-s,0,s]){
     ctx.beginPath();
     for(const [a,b] of points)ctx.lineTo(u+a,v+b);
     for(const [size,colour] of [[7,'#210000'],[2.8,'#530000'],[1,'#ff0000']]){
       ctx.strokeStyle=colour;ctx.lineWidth=size*w;ctx.stroke()
     }
   }
 }
 for(let i=0;i<19;i++)split(random()*s,random()*s,turn*random(),12+random()*46,.6+random()*1.45);
 const map=new T.CanvasTexture(canvas);
 map.format=T.RedFormat;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 return map
}

const air=`
 uniform sampler2D snow,rind;
 uniform float snowReady;
 uniform vec3 sun;
 float n(vec2 p){return texture2D(snow,p).r-.5;}
 vec3 haze(vec3 d){
   float glow=pow(max(0.,dot(d,sun)),8.);
   return mix(vec3(.64,.80,.91),vec3(1.,.74,.60),glow);
 }
 vec3 mist(vec3 c,vec3 p){
   vec3 ray=p-cameraPosition;
   float d=length(ray);
   float floorFog=exp(-max(0.,p.y)*.105)*.48*smoothstep(18.,116.,d);
   float distanceFog=smoothstep(37.,262.,d);
   return mix(c,haze(ray/d),mix(floorFog,1.,distanceFog));
 }
 void colour(vec3 c){
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   gl_FragColor=sRGBTransferEOTF(vec4(c+.009*grain,1.));
   #include <colorspace_fragment>
 }`;

function dawn(T,root,uniforms){
 const sky=new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms,
   vertexShader:`
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
    }`,
   fragmentShader:air+`
    varying vec3 ray;
    vec3 moon(vec3 c,vec3 d,vec3 centre,float radius,bool rocky){
      vec3 a=normalize(centre);
      vec3 uv=(d-dot(d,a)*a)/radius;
      float r=dot(uv,uv);
      if(dot(d,a)<0.||r>1.12)return c;
      vec3 normal=uv-a*sqrt(max(0.,1.-r));
      vec2 p=vec2(normal.x+normal.z*.3,normal.y+normal.x*.36);
      float sea=n(p*.36)+.46*n(p*1.72)+.17*n(p*6.4);
      float band=p.y+.068*sea;
      float belts=n(vec2(p.x*.034,band*.88))+.061*sin(band*92.);
      float shine=dot(normal,normalize(vec3(.99,.285,-.71)));
      vec3 day=rocky?vec3(1.,.91,.79)*(.87+.47*sea):
        mix(vec3(.84,.51,.44),vec3(1.,.90,.74),clamp(.55+1.92*belts,0.,1.));
      vec3 dark=rocky?vec3(.116,.18,.284):vec3(.2,.265,.425);
      dark+=rocky?.080*sea:.117*belts;
      vec3 body=mix(dark,day,smoothstep(-.14,.67,shine+.183*sea));
      body+=vec3(.38,.55,.66)*pow(min(1.,r),4.)*(.21+max(0.,shine));
      c+=vec3(.28,.38,.51)*exp(-abs(r-1.)*41.);
      return mix(c,body,1.-smoothstep(.99,1.012,r));
    }
    void main(){
      vec3 d=normalize(ray);
      float h=max(0.,d.y);
      vec3 c=mix(vec3(.19,.42,.66),vec3(.024,.056,.17),smoothstep(.06,.85,h));
      vec2 stars=d.xy/(.57+abs(d.z));
      c+=.53*smoothstep(.915,1.,texture2D(snow,stars*.76).b)*smoothstep(.1,.47,h);
      c=moon(c,d,vec3(-.233,.319,-1.),.169,false);
      c=moon(c,d,vec3(-.108,.269,-1.),.052,true);
      float gap=distance(d,sun);
      vec2 p=d.xz/(.19+h);
      float cloud=n(p*.215)+.42*n(p*.76);
      float wisps=smoothstep(.018,.39,cloud)*(.4+.41*exp(-gap*2.));
      c=mix(c,mix(vec3(.78,.90,.99),vec3(1.,.72,.56),exp(-gap*2.)),wisps);
      c=mix(c,haze(d),exp(-h*6.1));
      c+=vec3(.52,.145,.035)*exp(-gap*5.)+vec3(.46,.34,.21)*exp(-gap*18.);
      c=mix(c,vec3(1.,1.,.935),1.-smoothstep(.035,.038,gap));
      colour(c);
    }`
 }));
 sky.frustumCulled=false;sky.renderOrder=100;root.add(sky)
}

// Only the hardware above the clear ice needs a second view. Reuse its
// world transforms and last shadow map. The glacier and sky stay out of it.
function reflection(T,scene,models,getTime){
 const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const target=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const eye=new T.PerspectiveCamera(),flip=new T.Matrix4().makeScale(1,-1,1);
 const invert=new T.Vector3(-1,1,1),clear=new T.Color();
 // Keep margin at 1 so lake() stays 1:1 registered with the camera projection.
 const pace=mirrorFrame(T,compact?12:24,1);
 eye.matrixAutoUpdate=false;
 const image=new T.Scene(),amount={value:0},previous=scene.onBeforeRender;
 image.matrixWorldAutoUpdate=false;image.fog=scene.fog;
 image.children.push(...models);
 let rendered=false;
 function draw(renderer,current,view,...rest){
   previous.call(this,renderer,current,view,...rest);
   amount.value=scene.userData.lowPower||!renderer.extensions.has('EXT_color_buffer_float')?0:1-smooth(12,24,view.position.y);
   if(amount.value<=0)return;
   const cap=scene.userData.touchAuto||scene.userData.lowPower?256:420;
   const k=cap/max(renderer.domElement.width,renderer.domElement.height);
   const w=max(1,round(k*renderer.domElement.width)),h=max(1,round(k*renderer.domElement.height));
   const rScale=max(.25,scene.userData.perf?.reflectionScale??1);
   const resized=target.width!==w||target.height!==h;
   const wide=pace(view,getTime(),w*8192+h,rScale);
   if(rendered&&!wide&&!resized)return;
   const source=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.autoUpdate;
   renderer.getClearColor(clear);
   try{
     if(resized)target.setSize(w,h);
     eye.matrix.copy(view.matrixWorld).scale(invert).premultiply(flip);
     eye.matrixWorldNeedsUpdate=true;eye.projectionMatrix.copy(view.projectionMatrix);
     eye.projectionMatrixInverse.copy(view.projectionMatrixInverse);
     eye.near=view.near;eye.far=view.far;
     renderer.shadowMap.autoUpdate=false;
     renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.render(image,eye);
     rendered=true
   }finally{
     renderer.setRenderTarget(source);renderer.setClearColor(clear,alpha);renderer.shadowMap.autoUpdate=shadows
   }
 };
 return {iceImage:{value:target.texture},amount,
   mount(){image.fog=scene.fog;rendered=false;scene.onBeforeRender=draw},
   dispose(){if(scene.onBeforeRender===draw)scene.onBeforeRender=previous;target.dispose()}}
}

function lake(T,root,grid,uniforms){
 const mat=new T.ShaderMaterial({
  lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms},
  vertexShader:`
   #include <common>
   #include <shadowmap_pars_vertex>
   varying vec3 p,face;varying vec4 projected;
   void main(){
     vec3 transformedNormal=normalMatrix*normal;
     vec4 worldPosition=modelMatrix*vec4(position,1.);
     p=worldPosition.xyz;face=normal;
     #include <shadowmap_vertex>
     projected=projectionMatrix*viewMatrix*worldPosition;gl_Position=projected;
   }`,
  fragmentShader:`
   #include <common>
   #include <packing>
   #include <shadowmap_pars_fragment>
   uniform bool receiveShadow;
   #include <shadowmask_pars_fragment>
   `+air+`
   uniform sampler2D faults,iceImage;
   uniform float amount;
   uniform vec3 craft;
   varying vec3 p,face;varying vec4 projected;
   void main(){
     vec3 v=normalize(cameraPosition-p);
     vec2 q=p.xz;
     vec3 wide=texture2D(snow,q*.011).rgb;
     vec2 wind=vec2(q.x+.18*q.y,q.y-.18*q.x+wide.r*.9);
     vec3 drift=texture2D(snow,wind*vec2(.017,.083)).rgb;
     vec3 grit=texture2D(snow,wind*vec2(.086,.27)).rgb;
     float fleck=grit.b-.5;
     float rime=wide.r+.36*(drift.g-.5)+.25*(grit.r-.5)+.068*fleck;
     // Wind scours the tops off the snow, exposing polished ice
     // between the banks. Cracks in the lower layer slip with parallax.
     vec3 crust=texture2D(rind,wind*vec2(.153,.32)+drift.rg*.038).rgb-.5;
     vec3 flake=texture2D(rind,wind.yx*.83).rgb-.5;
     float close=snowReady*(1.-smoothstep(13.,78.,length(cameraPosition-p)));
     rime+=close*(crust.r+.4*flake.r)*.38;
     float powder=smoothstep(.51,.641,rime+p.y*1.7);
     vec2 faultUV=q*.026+vec2(drift.r,wide.g)*.009;
     float crack=texture2D(faults,faultUV).r;
     vec2 lens=v.xz*(.005+.0011*smoothstep(.1,.6,v.y));
     float deep=texture2D(faults,faultUV*1.43+.05-lens+close*crust.gb*.002).r;
     vec3 norm=normalize(face+vec3((grit.r-.5)*.059,0.,(drift.g-.5)*.14));
     vec2 bump=close*(crust.gb+.51*flake.bg);
     norm=normalize(norm+vec3(bump.x,0.,bump.y)*(.029+.47*powder));
     float light=getShadowMask();
     float direct=smoothstep(-.08,.53,dot(norm,sun)+.082*fleck)*light;
     vec3 reflected=reflect(-v,norm);
     float glint=max(0.,dot(reflected,sun));
     float fresnel=pow(1.-clamp(dot(v,norm),0.,1.),3.);
     vec3 water=mix(vec3(.035,.177,.33),vec3(.2,.59,.72),wide.r+.24*drift.r-.05);
     water+=vec3(.135,.36,.38)*deep;
     water=mix(water,haze(reflected),fresnel*.72);
     water=mix(water,vec3(.83,.978,1.),min(1.,crack*1.34));
     water+=vec3(1.,.51,.24)*(pow(glint,38.)*.35+pow(glint,580.)*1.2)*light;
     water*=.78+.22*light;
     if(amount>0.&&p.y<.03){
       vec2 uv=.5+.5*projected.xy/projected.w*vec2(-1.,1.);
       uv+=vec2(fleck*.006,(grit.g-.5)*.027+(drift.g-.5)*.018);
       vec4 ghost=texture2D(iceImage,uv,1.1);
       float shine=amount*(.28+.43*fresnel)*(1.-crack)*(1.-smoothstep(.0,.03,p.y));
       water+=(sqrt(max(ghost.rgb,vec3(0.)))*vec3(.81,.91,.98)-water*ghost.a)*shine;
     }
     water+=.037*fleck+.055*(grit.r-.5);
     float frost=clamp(.22+.53*crack+.46*deep,0.,1.);
     water+=close*frost*(crust.r*.53+flake.r*.21);
     water+=vec3(.95,.71,.49)*light*pow(glint,94.)*smoothstep(.012,.12,length(bump))*.28;
     vec3 snowcap=mix(vec3(.43,.654,.852),vec3(1.,.957,.891),sqrt(direct));
     snowcap*=.95+.175*(drift.r-.5)+.092*fleck+.082*(grit.g-.5);
     snowcap*=1.+close*clamp(.63*crust.r+.36*flake.r,-.321,.137);
     vec3 c=mix(water,snowcap,powder);
     c*=1.-.48*exp(-.59*dot(q+vec2(0.,26.),q+vec2(0.,26.)));
     vec2 sock=abs(q-craft.xz)-vec2(.684,.88);
     float anchor=.33*exp(-.86*dot(q-craft.xz,q-craft.xz))+.54*exp(-23.*dot(sock,sock));
     c*=1.-anchor*(1.-smoothstep(-.05,1.2,craft.y));
     colour(mist(c,p));
   }`
 });
 const mesh=new T.Mesh(grid,mat);mesh.receiveShadow=true;root.add(mesh)
}

// Fractured glacier fronts tilt away from the prevailing wind. Each rib has
// its own broken lip, though the whole wall shares one set of buried strata.
function seracs(T,root,ground,random,uniforms){
 const points=[],faces=[],index=[];
 function blade(x,z,w,h,bearing,sweep){
   const y=ground(x,z),start=points.length/3,tilt=.52+random()*.42;
   const needle=h>w*1.25;
   for(let j=0;j<6;j++)for(let i=0;i<9;i++){
     const a=turn*i/9,u=cos(a),v=sin(a),t=[0,.22,.53,.78,.94,1][j];
     const cut=t*t*(.19*u+.081*v+.12*(random()-.5));
     const radius=w*(1+.095*sin(a*3)+.16*(random()-.5))*(1-(needle ? .88 : .45)*t**2);
     const dx=u*radius+sweep*h*t*t*.32;
     const dz=v*radius*tilt;
     const py=y+h*(t+cut)-(j?0:2*w);
     points.push(x+dx*cos(bearing)-dz*sin(bearing),py,z+dx*sin(bearing)+dz*cos(bearing));
     faces.push(t);
     const k=start+j*9+i,b=start+j*9+(i+1)%9;
     if(j>0)index.push(k-9,k,b,b,b-9,k-9);
     if(j===5&&i>0&&i<8)index.push(start+45,b,k)
   }
 }
 for(let i=0;i<26;i++){
   const a=turn*(i+random()*.34)/26;
   if(abs(a-.26)<.27||a>6.04)continue;
   const r=152+random()*49,h=8+random()**2*32,sweep=random()-.18;
   for(let j=-5;j<=5;j++){
     const x=r*sin(a)+j*4.4*cos(a),z=-r*cos(a)+j*4.4*sin(a);
     blade(x,z,4+random()*5,h*(.96-.13*abs(j))*(.42+random()*.88),a+.34*random(),sweep)
   }
 }
 // Two calving fronts mark the mouth of the pass.
 for(const [x,z,h,side] of [[-82,-104,42,1],[97,-76,53,-1],[-120,29,37,1],[42,122,41,-1]]){
   for(let j=-8;j<=8;j++){
     const u=x+j*3.4,v=z-j*1.4+random()*7;
     const height=h*(1-abs(j)/10)*(.37+.63*random());
     blade(u,v,3.4+random()*3.9,height,.23,side*(.69+random()*.43))
   }
 }
 // Low splinters on the walkable shelf are small enough to step over.
 for(let i=0;i<165;i++){
   const a=random()*turn,r=15+random()*85,x=sin(a)*r,z=cos(a)*r;
   if(hypot(x,z+26)<5||ground(x,z)<.08&&random()<.85)continue;
   for(let j=0;j<3;j++)blade(x+random()-.5,z+random()-.5,.09+random()*.34,.05+random()*.26,random(),.75)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('height',new T.Float32BufferAttribute(faces,1));
 g.setIndex(index);g.computeVertexNormals();
 const m=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms,
   vertexShader:`
    attribute float height;
    varying float lip;
    varying vec3 face,p;
    void main(){
      p=position;face=normal;lip=height;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
   fragmentShader:air+`
    varying float lip;
    varying vec3 face,p;
    void main(){
      vec3 flatN=normalize(cross(dFdx(p),dFdy(p)));
      vec3 norm=normalize(mix(face,flatN,.69));
      vec2 uv=vec2(p.x+.51*p.z,p.y+.089*p.x-.069*p.z);
      float grain=n(uv*.035);
      float vein=n(uv*vec2(.012,.145)+.15*grain);
      float seam=smoothstep(.87,.998,cos(uv.y*2.2+grain*4.));
      vec3 chipped=(texture2D(rind,uv*vec2(.028,.081)+grain*.11).rgb-.5)*snowReady;
      norm=normalize(norm+vec3(chipped.g,chipped.b,.51*chipped.g)*1.16);
      float edge=clamp(.36+dot(norm,sun)*.65,0.,1.);
      vec3 base=mix(vec3(.012,.136,.286),vec3(.281,.759,.91),lip*(.68+grain));
      vec3 c=mix(base,vec3(.92,.975,1.),max(smoothstep(.41,.95,norm.y),smoothstep(.92,1.,lip)));
      c=mix(c*.79,vec3(1.,.843,.742),edge*edge*.79)+.22*vein+.054*seam+.36*chipped.r;
      colour(mist(c,p));
    }`
 });
 root.add(new T.Mesh(g,m))
}

function instruments(T,root,metal,ground){
 const ink=0x142039,steel=0x6585a0,pearl=0xe5edf1,red=0xf34c15;
 const parts=[],lamps=[],rotor=[];
 const up=new T.Vector3(0,1,0),V=(...a)=>new T.Vector3(...a);
 function add(g,x,y,z,c,batch=parts){
   g.translate(x,y,z);
   if(g.index)g=g.toNonIndexed();
   g.deleteAttribute('uv');
   const col=new T.Color(c),rgb=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<rgb.length;i+=3)col.toArray(rgb,i);
   g.setAttribute('color',new T.BufferAttribute(rgb,3));batch.push(g)
 }
 function box(x,y,z,w,h,d,c,tilt=0,batch){
   add(new T.BoxGeometry(w,h,d).rotateX(tilt),x,y,z,c,batch)
 }
 function bar(a,b,r,c,batch){
   const d=V(...b).sub(V(...a)),p=V(...a).addScaledVector(d,.5);
   const g=new T.CylinderGeometry(r,r,d.length(),9);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
   add(g,p.x,p.y,p.z,c,batch)
 }
 function merge(batch,bright=false){
   const g=mergeGeometries(batch),material=bright?
     new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):
     new T.MeshStandardMaterial({vertexColors:true,roughness:.65,side:T.DoubleSide});
   if(batch===parts)weathered(material,metal,1.45,1.16,.76);
   const m=new T.Mesh(g,material);
   m.castShadow=m.receiveShadow=!bright;
   root.add(m);return m
 }
 // A survey tripod, the recorder and its recessed bank of status lamps.
 const z=-26;
 for(let i=0;i<3;i++){
   const a=i*turn/3,x=sin(a)*1.27,k=z-.46+cos(a)*1.27;
   bar([x,0,k],[0,1.78,z-.46],.06,ink);
   bar([x,.14,k],[0,.69,z-.46],.029,steel);
   add(new T.CylinderGeometry(.125,.23,.12,9),x,.054,k,red)
 }
 bar([0,.23,z-.46],[0,4.91,z-.46],.077,ink);
 for(let j=0;j<8;j++)bar([0,2.14+j*.32,z-.46],[0,2.3+j*.32,z-.46],.081,j%2?pearl:red);
 box(0,1.32,z-.08,1.19,1.23,.76,ink);
 box(0,1.35,z,1.115,1.08,.698,red);
 box(0,1.92,z-.04,1.29,.095,.914,pearl);
 box(0,1.52,z+.334,.94,.39,.076,ink);
 // The sight hood stands proud of a metal bezel. A separate plate under
 // the glass guides the roll of paper out over the door.
 box(0,1.754,z+.397,1.04,.038,.215,ink);
 for(const x of [-.467,.467])box(x,1.527,z+.393,.024,.421,.104,steel);
 for(const y of [1.327,1.712])box(0,y,z+.373,.949,.019,.047,steel);
 box(-.135,1.16,z+.361,.543,.226,.035,ink);
 box(-.135,1.208,z+.389,.477,.038,.066,steel);
 box(-.135,1.178,z+.408,.428,.019,.042,0x090f17);
 for(const x of [-.398,.136]){
   box(x,1.149,z+.39,.065,.112,.073,steel);
   bar([x,1.144,z+.414],[x,1.144,z+.46],.019,ink);
   bar([x,1.144,z+.446],[x,1.144,z+.462],.029,pearl)
 }
 for(let i=0;i<24;i++)box(-.32+.016*i,1.189,z+.424,.011,.008,.009,pearl);
 for(let j=0;j<4;j++)box(-.135,.984-j*.035,z+.354,.492,.018,.051,ink);
 for(const x of [-.493,.493])for(const y of [.91,1.794]){
   add(new T.CylinderGeometry(.024,.025,.028,8).rotateX(PI/2),x,y,z+.372,pearl);
   box(x,y,z+.387,.032,.006,.006,ink)
 }
 box(.338,1.045,z+.354,.175,.221,.042,pearl);
 box(.338,1.082,z+.379,.131,.036,.019,red);
 for(let i=0;i<6;i++)box(.298+i*.016,1.116,z+.379,.005,.011,.013,ink);
 for(let i=0;i<6;i++)box(.176+i*.039,1.842,z+.341,.023,.049,.018,i===1?red:i===3?steel:ink);
 for(let i=0;i<4;i++)bar([-.511,1.387+i*.084,z+.36],[-.511,1.387+i*.084,z+.388],.021,i?ink:pearl);
 // The leeward edge of the hood still holds a lip of snow. Below it
 // the recorder door has a rubber seal, two hinges and a recessed latch.
 for(const side of [-1,1]){
   box(side*.481,1.054,z+.353,.017,.381,.017,ink);
   box(0,1.054+side*.19,z+.353,.963,.014,.017,ink);
   bar([-.462,1.054+side*.117-.046,z+.374],[-.462,1.054+side*.117+.046,z+.374],.017,steel);
   box(.502,1.051+side*.12,z+.359,.057,.073,.029,steel)
 }
 for(let i=0;i<27;i++){
   const x=(i-13)*.046;
   const rim=.012+.023*(1+sin(33*x)+.4*cos(47*x))+.041*(x+.58);
   add(new T.IcosahedronGeometry(1,1).scale(.068,.016+rim*.41,.072),x,1.965,z+.374,0xeaedff);
   if(i%3===0)add(new T.ConeGeometry(.019,rim*1.46,7).rotateX(PI),x,1.904-rim*.49,z+.425,0xc6eaff)
 }
 // Three stays share a swivel with the orange windsock.
 bar([0,2.96,z-.51],[1.6,2.96,z-.69],.031,steel);
 bar([.67,2.96,z-.61],[1.58,3.58,z-.69],.022,ink);
 bar([1.58,2.96,z-.69],[1.58,3.62,z-.69],.029,pearl);
 for(let i=0;i<3;i++)bar([1.58,3.58,z-.69],[1.92,3.58+.226*cos(i*turn/3),z-.69+.226*sin(i*turn/3)],.009,ink);
 add(new T.TorusGeometry(.226,.012,6,22).rotateY(PI/2),1.92,3.58,z-.69,steel);
 // A loose loop of lead still hangs under the recorder.
 const lead=new T.CatmullRomCurve3([V(-.5,1.27,z),V(-.76,.85,z-.19),V(-.66,.48,z-.26),V(-.18,.63,z-.37),V(-.17,.89,z-.37)]);
 add(new T.TubeGeometry(lead,18,.019,6,false),0,0,0,ink);
 for(let i=0;i<5;i++)box(.34,1.015-.009*i,z+.379,.121,.004,.017,ink);
 // The dish is pitched up to the west. Its feed rests on three fine stays.
 const tilt=-.83;
 bar([0,2.66,z-.46],[-1.04,2.66,z-.46],.054,ink);
 const shape=[];
 for(let i=0;i<=12;i++)shape.push(new T.Vector2(i*.072,.5*(i*.072)**2));
 add(new T.LatheGeometry(shape,40).rotateZ(-tilt),-1.04,2.66,z-.46,pearl);
 function dish(x,y,w){
   return [-1.04+x*cos(tilt)+y*sin(tilt),2.66-x*sin(tilt)+y*cos(tilt),z-.46+w]
 }
 const tip=dish(0,.82,0);
 for(let i=0;i<3;i++)bar(dish(.84*cos(i*turn/3),.35,.84*sin(i*turn/3)),tip,.016,steel);
 bar(tip,dish(0,.95,0),.067,red);
 bar([.33,1.93,z-.49],[.33,3.97,z-.49],.017,ink);
 bar([.33,3.84,z-.49],[.33,3.96,z-.49],.039,0xff8051,lamps);
 // Photovoltaic cells, with two bent support struts.
 bar([0,1.09,z-.41],[1.45,1.95,z-.41],.042,ink);
 bar([0,1.69,z-.41],[1.45,1.95,z-.41],.035,steel);
 const panel=.84;
 box(1.47,1.99,z-.41,1.732,1.21,.061,pearl,-panel);
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   const h=(j-1.5)*.284;
   box(.785+i*.274,1.99+h*cos(panel)+.035,z-.38-h*sin(panel),.256,.272,.028,0x213b68,-panel)
 }
 for(let i=0;i<3;i++){
   const a=i*turn/3,x=cos(a)*.65,k=sin(a)*.65;
   bar([0,0,0],[x,0,k],.026,steel,rotor);
   add(new T.SphereGeometry(.17,16,8,0,PI).rotateY(-a),x,0,k,red,rotor)
 }
 for(let i=0;i<12;i++){
   const a=turn*(i+.5)/12,x=sin(a)*12.3,k=cos(a)*12.3;
   add(new T.CylinderGeometry(.112,.22,.263,8),x,.115,k,ink);
   bar([x,.21,k],[x,.47,k],.071,red);
   bar([x,.47,k],[x,.681,k],.082,0xffbd65,lamps);
   bar([x,.682,k],[x,.715,k],.097,ink)
 }
 merge(parts);merge(lamps,true);
 const anemometer=merge(rotor);
 anemometer.position.set(0,4.87,z-.46);
 return weather(T,root,anemometer,z,ground)
}

// Wind carries a thin layer of powder over the ice. World positions wrap
// outside the visible radius, so a turn leaves the snow moving downwind.
function spindrift(T,root,random,scene){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:2700},random),3));
 const wind={value:0};
 const m=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{wind},
   vertexShader:`
     varying float opacity;
     uniform float wind;
     void main(){
       vec2 q=position.xz*42.+vec2(1.,.21)*wind*(1.2+position.y*.5);
       q=mod(q-cameraPosition.xz+21.,42.)-21.;
       float y=.05+position.y*position.y*3.75+.13*sin(position.x*51.+wind*.84);
       vec3 p=vec3(q.x,y-cameraPosition.y,q.y);
       float r=length(p);
       opacity=.51*(1.-smoothstep(11.,20.,r))*smoothstep(.52,2.,r);
       gl_PointSize=clamp(11./max(r,.1),1.,4.);
       gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
     }`,
   fragmentShader:`
     varying float opacity;
     void main(){
       float a=1.-smoothstep(.12,.51,length(gl_PointCoord-.5));
       gl_FragColor=vec4(.88,.96,1.,a*opacity);
     }`
 });
 const powder=new T.Points(g,m);powder.frustumCulled=false;root.add(powder);
 return (dt,position,reduced,air)=>{
   powder.visible=!reduced&&(position?.y??0)<17;
   if(powder.visible){
     const pScale=max(.1,min(1,scene.userData.perf?.particleScale??1));
     g.setDrawRange(0,max(90,round(900*pScale)));
     wind.value+=dt*air/12
   }
 }
}

// Prepare the map a section at a time on final approach. Until attachment
// this holds only CPU data. A pilot who changes course can drop it outright.
export function* surveyIce(T){
 let seed=15609;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const snow=noiseMap(T,random);yield;
 const cracks=faults(T,random);yield;
 const {grid,ground}=yield* shelf(T,random);
 return {snow,cracks,grid,ground,random}
}

export function blueBasin(T,scene,ship,{snow,cracks,grid,ground,random}){
 const root=new T.Group(),previousFog=scene.fog,fog=new T.FogExp2(0xa4d3e8,.0065);
 const direction=new T.Vector3(.245,.119,-1).normalize();
 const key=new T.DirectionalLight(0xffc497,3.59);
 key.position.copy(direction).multiplyScalar(57);
 key.castShadow=true;
 key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-23,right:23,top:17,bottom:-17,near:1,far:130});
 key.shadow.bias=-.00031;key.shadow.normalBias=.018;
 const skyLight=new T.HemisphereLight(0xc8e2ff,0x97bad8,1.89),equipment=new T.Group();
 root.add(key,key.target,skyLight,equipment);
 const crust=reliefMap(T,root,snowPlate),metal=reliefMap(T,root,metalPlate);
 const uniforms={snow:{value:snow},sun:{value:direction},faults:{value:cracks},rind:{value:crust.plate},snowReady:crust.loaded};
 dawn(T,root,uniforms);
 let clock=0;
 const mirror=reflection(T,scene,[ship,equipment,key,skyLight],()=>clock);
 lake(T,root,grid,{...uniforms,iceImage:mirror.iceImage,amount:mirror.amount,craft:{value:ship.position}});
 seracs(T,root,ground,random,uniforms);
 const recorder=instruments(T,equipment,metal,ground),drift=spindrift(T,root,random,scene);
 const feet=tracks(T,root,ground,random,direction,true),gear=landingGear(T,equipment,ground,feet);
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
 return {
   ground,gear,feet,sun:direction,print:recorder.print,
   prepare(renderer,eye,light){return light.interior(renderer,eye,root,ship,fog,new Set([snow,cracks]))},
   mount(){scene.add(root);scene.fog=fog;mirror.mount()},
   cloudCover(amount){key.intensity=3.59*(1-.82*amount);skyLight.intensity=1.89*(1-.18*amount)},
   update(dt,t,position){
     clock=t;
     const speed=recorder.update(dt,t,position,reduced?.matches);
     drift(dt,position,reduced?.matches,speed);feet.update(dt)
   },
   dispose(){
     mirror.dispose();root.removeFromParent();
     root.traverse(o=>{
       if(o.isInstancedMesh)o.dispose();
       o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()
     });
     key.shadow.dispose();cracks.dispose();snow.dispose();crust.plate.dispose();metal.plate.dispose();
     if(scene.fog===fog)scene.fog=previousFog
   }
 }
}

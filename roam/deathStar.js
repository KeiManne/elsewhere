import orbital from './surfaces/orbital.webp';
import {reliefMap} from './relief.js';
import {airColumn} from './sky.js';
import {surfaceNormals} from './surfaceNormals.js';
// The Death Star. Unit sphere. Local +Z faces the arrival lane.
// The bay is authored around (0, -13, 100) at a scale of 100 per unit.
// Its front is on the near limb in the shuttle shot, under the equator.
export const stationRadius=500;
export const bayOrigin={x:0,y:-.043,z:.999};
const {PI,sin,cos,abs,max,min,round,sqrt}=Math,turn=PI*2;
const navy=0x1b263e,black=0x0c1220,slate=0x383f50,steel=0x748091;
const silver=0xbbc4c5,ivory=0xf2debc,copper=0x875337,gold=0xf0a252;
const ice=0x40d4ff,amber=0xffac46;

function skin(T,{space,twilight,lightAxis},lock,surface){
 return new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,uniforms:{space,twilight,solar:lightAxis,lock,district:{value:surface.plate},surfaceReady:surface.loaded},
   vertexShader:`
    attribute float layer;uniform vec3 solar;
    varying vec3 paint,p,n,eye,key;varying float layerId,elevation;
    void main(){
      // Keep the landing bay in local deck coordinates. In the wider
      // shot it occupies less than a tenth of the station diameter.
      vec3 pos=position;
      if(layer>.5&&layer<3.9)pos=vec3(0.,${bayOrigin.y},${bayOrigin.z})+(position-vec3(0.,-.13,1.))*${100/stationRadius};
      vec4 v=modelViewMatrix*vec4(pos,1.);
      key=normalize((vec4(solar,0.)*modelMatrix).xyz);
      elevation=normalize((modelMatrix*vec4(pos,1.)).xyz-cameraPosition).y;
      eye=-v.xyz;paint=color;p=position;n=normalMatrix*(layer<.5||layer>4.5?pos:normal);layerId=layer;
      gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`
    varying vec3 paint,p,n,eye,key;varying float layerId,elevation;
    uniform float space,twilight,surfaceReady;uniform vec3 solar,lock;
    uniform sampler2D district;
    ${airColumn}
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    // Longitude and latitude stay fixed to the hull. Only resolve courses
    // wide enough for the camera, particularly when seen from the desert.
    float course(vec2 q,vec2 footprint,float seam){
      vec2 id=floor(q),uv=fract(q);
      float value=hash(id);
      float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
      float line=1.-smoothstep(.0,seam,edge);
      float small=1.-smoothstep(.36,1.16,max(footprint.x,footprint.y));
      return 1.+small*((value-.5)*.45-line*.24);
    }
    vec3 cladding(vec3 p,float face,float view,float layer){
      // Work in metres along the local parallel. Each course spans an
      // integer number of wraps, so the far meridian closes without a seam.
      vec3 radial=normalize(p),east=normalize(vec3(radial.z,.00001,-radial.x));
      vec3 north=cross(radial,east);
      vec2 uv=vec2(atan(radial.x,radial.z)*.159154943,radial.y);
      vec2 gradX=dFdx(uv),gradY=dFdy(uv);
      gradX.x-=round(gradX.x);gradY.x-=round(gradY.x);
      vec2 footprint=abs(gradX)+abs(gradY);
      float latitude=abs(uv.y),aa=max(.00002,footprint.y);
      vec2 lanes=vec2(uv.x*98.,uv.y*13.);
      lanes.x+=.317*floor(lanes.y);
      float deck=hash(floor(lanes));
      vec2 bay=vec2(uv.x*14.,uv.y*2.47+.139);
      vec2 dx=gradX*vec2(14.,2.47),dy=gradY*vec2(14.,2.47);
      float level=clamp(log2(1024.*max(length(dx),length(dy))+.0001),0.,9.);
      // The courses meet on expansion joints. Offset their district
      // maps so repeated gantries never line up in vertical stripes.
      vec2 sectorId=floor(bay*vec2(1.,4.));
      bay+=vec2(hash(vec2(sectorId.y,7.)),floor(hash(sectorId)*8.)*.125);
      vec2 light=vec2(dot(key,east),dot(key,north));
      vec3 slab=textureGrad(district,bay,dx,dy).rgb;
      slab=mix(vec3(.5,.4,0.),slab,surfaceReady);
      float size=exp2(level)/1024.;
      float reveal=surfaceReady*(1.-smoothstep(2.9,6.6,level));
      vec2 offset=size*vec2(.94,0.);
      vec2 slope=vec2(0.);
      if(level<6.6){
        slope.x=textureLod(district,bay-offset,level).g-textureLod(district,bay+offset,level).g;
        slope.y=textureLod(district,bay-offset.yx,level).g-textureLod(district,bay+offset.yx,level).g;
      }
      float inSun=smoothstep(-.045,.062,face);
      float day=max(0.,face+dot(slope,light)*reveal*.87)*inSun;
      float height=textureLod(district,bay+size*2.36*light,level).g;
      float ridge=height-slab.g-.12*day;
      // Trace towards the key, up and over the nearby service ducts.
      // At orbital distance one filtered sample is enough.
      if(level<2.65 && face>0.){
        for(int j=1;j<=6;j++){
          float off=float(j)*(1.+.4*float(j));
          float top=textureLod(district,bay+light*off/1024.,level).g;
          ridge=max(ridge,top-slab.g-.105*off*face);
        }
      }
      float relief=1.-reveal*.88*smoothstep(.021,.227,ridge);
      float density=.91+.37*(deck-.5)+1.24*(slab.r-.5);
      density*=.91+.22*smoothstep(.096,.45,slab.g);
      float lintel=1.-smoothstep(.004,.02+aa*7.,abs(fract(lanes.y)-.5));
      float seam=1.-smoothstep(.01,.041+footprint.x*24.,abs(fract(lanes.x)-.5));
      density*=1.-.148*max(lintel,seam)*(1.-smoothstep(.001,.012,aa));
      float yard=step(4.5,layer),shade=step(5.5,layer);
      float excavated=mix(1.,.076+.53*shade,yard);
      // Project the shoulders of the docking arm along the sun across
      // the hull. The antennae and towers share their coordinate system
      // with the physical aperture, including on the side seen from dock.
      if(p.z>.89&&face>.04){
        vec2 uvPort=vec2(p.x,p.y+${-bayOrigin.y})*${(stationRadius/100).toFixed(1)};
        vec2 projected=uvPort+key.xy*clamp((.039+(1.-p.z)*5.)/face,.0,.29);
        float hard=max(abs(projected.x)-.207,abs(projected.y)-.083);
        float steel=max(abs(uvPort.x)-.226,abs(uvPort.y)-.099);
        relief*=.19+.81*smoothstep(-.011,.014,hard);
        relief*=.43+.57*smoothstep(.0,.039,steel);
      }
      vec3 sunlit=vec3(.274,.313,.375)*day;
      vec3 bounce=vec3(.017,.031,.074)*pow(max(0.,-p.y),1.22);
      vec3 base=(sunlit*relief+bounce+vec3(.0028,.0047,.009))*density*excavated;
      if(level<3.7){
        vec3 bulk=textureGrad(district,bay.yx*vec2(4.,-3.)+.497,dx.yx*vec2(4.,-3.),dy.yx*vec2(4.,-3.)).rgb;
        base*=mix(1.,.19+1.69*bulk.r,surfaceReady*(1.-smoothstep(.12,3.7,level)));
      }
      // A continuous service cut with one row of windows, not a white
      // stripe. Small habitation lights disappear below a pixel.
      float belt=1.-smoothstep(.0074-aa,.0074+aa,latitude);
      float lip=1.-smoothstep(.0004,.0021+aa,abs(latitude-.0094));
      float channel=1.-smoothstep(.016,.021+aa,latitude);
      float t=uv.x*1345.,lit=hash(vec2(floor(t),sign(uv.y)));
      base*=1.-.931*belt;
      base+=sunlit*(.76*lip+.14*channel*(1.-belt));
      float gap=abs(fract(t)-.5);
      float marker=1.-smoothstep(.066,.197+min(.29,footprint.x*318.),gap);
      marker*=1.-smoothstep(.00008,.0004+aa,abs(latitude-.0037));
      marker*=.53+.47*step(.51,hash(vec2(floor(t*.16),0.)));
      float windows=smoothstep(.054,.46,slab.b)*(.17+.83*reveal);
      float inhabited=(.16+.84*step(.73,deck))*(1.-.73*day);
      vec3 lamp=mix(vec3(.491,.81,1.),vec3(1.,.636,.28),step(.894,deck));
      base+=lamp*windows*inhabited*1.63*(1.-belt);
      base+=vec3(.8,.886,.956)*marker*smoothstep(.42,.95,lit)*(.93+.47*day)*(1.-smoothstep(.002,.019,aa));
      base+=vec3(.079,.124,.234)*pow(1.-view,5.)*(.147+day)*excavated;
      return base;
    }
    void main(){
      vec3 V=normalize(eye),N=normalize(n),sun=mat3(viewMatrix)*solar;
      vec2 gate=abs(vec2(p.x,p.y+.13));
      vec3 base;
      vec3 axis=normalize(vec3(-.385,.408,.83));
      float edge=pow(max(0.,1.-abs(dot(N,V))),3.2);
      if(layerId<.5||layerId>4.5){
        if(dot(normalize(p),axis)>.9568)discard;
        vec2 opening=abs(vec2(p.x,p.y+${-bayOrigin.y}))*${(stationRadius/100).toFixed(1)};
        if(p.z>.89&&opening.x<.169&&opening.y<.068&&opening.x+opening.y<.221)discard;
        float facing=dot(N,V);
        base=cladding(p,dot(N,sun),clamp(abs(facing),0.,1.),layerId);
        if(facing<0.)base*=.065;
      }else if(layerId>3.9){
        // Project the lip along the local sun vector onto the excavated
        // bowl. Its shadow moves with the sun, never with the camera.
        float h=dot(p,axis),angle=dot(axis,key);
        vec3 q=p-axis*h;
        float span=length(q);
        vec3 ray=p+key*max(0.,.961-h)/max(.001,angle);
        float vis=(1.-smoothstep(.265,.292,length(ray-.961*axis)))*step(.0,angle);
        float light=max(.0,dot(N,sun))*vis;
        float rings=1.-smoothstep(.28,.5,abs(fract(span*86.)-.5));
        float rib=1.-smoothstep(.02,.047,abs(fract(atan(q.y,q.x)*19.1)-.5));
        float parsed=1.-smoothstep(.002,.009,fwidth(span));
        base=vec3(.003,.006,.013)+vec3(.18,.25,.37)*light;
        vec2 ribs=vec2(atan(q.y,q.x+.000001)*.63662,span*3.61);
        vec3 finish=texture2D(district,ribs).rgb;
        base*=.83+(.17*rings+.13*rib)*parsed+surfaceReady*(finish.x-.5)*.94;
        base+=surfaceReady*vec3(.019,.028,.047)*max(0.,finish.b-.12);
        base*=.25+.75*smoothstep(.024,.061,span);
        base+=vec3(.008,.018,.035)*smoothstep(.21,.29,span);
        base+=vec3(.012,.027,.048)*smoothstep(.16,.29,span)*max(0.,-dot(key,q)*4.);
        base+=vec3(.008,.012,.02)*parsed*rings;
        if(span>.283)base+=vec3(.136,.167,.235)*max(0.,dot(N,sun));
      }else{
        if(dot(N,V)<0.)N=-N;
        float day=max(dot(N,sun),0.);
        base=paint*(vec3(.022,.035,.059)+vec3(.76,.82,.97)*day);
        vec3 stock=texture2D(district,p.xy*vec2(2.33,2.96)+vec2(p.z*.75,.31)).rgb;
        base*=mix(1.,.38+stock.x*1.14,surfaceReady);
        float portal=max(max(gate.x-.161,gate.y-.065),.74*(gate.x+gate.y-.204));
        if(p.z>.56)base+=vec3(.012,.08,.155)*exp(-abs(portal)*53.)*smoothstep(.6,1.03,p.z);
        if(layerId>1.5)base=paint*(layerId-1.);
      }
      // The inside of the pressure lock is sheltered from the sun.
      // Glancing reflections stay fixed to the runway while the ship settles.
      bool bay=layerId>.5&&layerId<3.9&&p.z>.575&&p.z<1.032&&gate.x<.159&&gate.y<.061;
      if(bay&&layerId<1.5){
        float rib=abs(fract((p.z-.615)*20.+.5)-.5);
        float spill=exp(-rib*8.);
        float top=exp(-abs(p.y+.092)*46.);
        float window=exp(-abs(p.z-.604)*18.);
        float pair=exp(-abs(gate.x-.064)*122.);
        vec3 interior=vec3(.091,.136,.226)*(.6+spill*1.9)+vec3(1.,.39,.142)*(.36*top+.55*window);
        vec3 lamp=vec3(.066,.21,.36)*top+vec3(.844,.36,.087)*window;
        float metal=hash(floor(p.xz*vec2(21.,58.)));
        base=paint*(interior+vec3(.045,.058,.11))*(.81+.4*metal)+.019*lamp;
        vec2 plate=abs(N.y)>.6?p.xz:(abs(N.x)>.6?p.zy:p.xy);
        vec2 seams=plate*vec2(83.,49.);
        float alloy=course(seams,fwidth(seams),.043)*course(seams*2.9,fwidth(seams*2.9),.085);
        // Low light cuts across the tops of the mail containers from the
        // windows under the crane rail. The landing slots stay in shadow.
        float sunlit=1.-smoothstep(.118,.178,abs(fract(19.*(p.z+.42*p.x+.32*p.y))-.5));
        base*=alloy*(.43+.55*spill+.26*window);
        base+=vec3(.32,.195,.086)*paint*sunlit*smoothstep(.046,.124,gate.x);
        if(p.y<-.173){
          float lane=1.-smoothstep(.001,.0016,abs(gate.x-.057));
          float dist=length((p.xz-lock.xz)*vec2(16.,21.));
          float under=smoothstep(.3,1.16,dist);
          vec2 gear=abs(p.xz-lock.xz)-vec2(.022,.021);
          float wheel=exp(-length(gear*vec2(175.,112.)));
          float castOff=smoothstep(-.177,-.134,lock.y);
          base+=vec3(.93,.28,.026)*(.63*lane+.22*pair*(.35+spill));
          base+=vec3(.035,.103,.181)*pow(spill,2.)+.006;
          vec3 reflected=reflect(-V,N);
          float gloss=pow(max(0.,-reflected.z),13.);
          base+=gloss*(.16+.33*alloy)*vec3(.082,.154,.247);
          base*=mix(.15+.85*under,1.,castOff);
          base+=vec3(.095,.38,.69)*wheel*castOff;
          base*=1.-.78*wheel*(1.-castOff);
        }
        base+=vec3(.084,.092,.098)*edge*.19;
      }
      gl_FragColor=vec4(base,1.);
      #include <tonemapping_fragment>
      if(layerId>1.5&&layerId<3.9)gl_FragColor.rgb=mix(paint,vec3(1.),clamp((layerId-1.72)*.222,0.,.54))*mix(.19,1.,space);
      if(bay&&layerId>1.5){
        float blink=exp(-max(0.,abs(p.z-lock.z+.061)-.017)*31.);
        gl_FragColor.rgb*=.62+.58*blink;
      }
      // Blend the atmosphere in linear light before display conversion.
      float dust=exp(-max(0.,elevation)*4.8);
      vec3 air=mix(vec3(.24,.33,.41),vec3(.99,.72,.49),dust);
      air=mix(air,vec3(.17,.15,.23),twilight);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,sRGBTransferEOTF(vec4(air,1.)).rgb,airColumn(elevation,twilight,space));
      #include <colorspace_fragment>
    }`
 })
}

export function deathStar(T,sky,liveBay=false){
 const root=new T.Group();root.name='Death Star';
 let seed=41607;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pos=[],col=[],layer=[],idx=[],dye=new T.Color();
 function quad(a,b,c,d,tint,k=0){
   const i=pos.length/3;dye.setHex(tint);
   for(const q of [a,b,c,d]){
     pos.push(q[0],q[1],q[2]);col.push(dye.r,dye.g,dye.b);layer.push(k)
   }
   idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 // Boxes can be parented to the curvature of a maintenance channel or
 // the inclined arcs. Opposing faces keep their own sharp normals.
 const plain=(x,y,z)=>[x,y,z];
 function box(x,y,z,w,h,d,tint,k=1,basis=plain){
   const a=w*.5,b=h*.5,c=d*.5;
   const p=[basis(x-a,y-b,z+c),basis(x+a,y-b,z+c),basis(x+a,y+b,z+c),basis(x-a,y+b,z+c),
     basis(x-a,y-b,z-c),basis(x+a,y-b,z-c),basis(x+a,y+b,z-c),basis(x-a,y+b,z-c)];
   for(let i=0;i<4;i++){
     const j=(i+1)%4;
     quad(p[i],p[i+4],p[j+4],p[j],tint,k)
   }
   quad(p[0],p[1],p[2],p[3],tint,k);quad(p[7],p[6],p[5],p[4],tint,k)
 }
 const band=(theta,r,y)=>[sin(theta)*r,y,cos(theta)*r];
 function strip(a,b,y1,y2,r1,r2,c,k=0){
   quad(band(a,r1,y1),band(b,r1,y1),band(b,r2,y2),band(a,r2,y2),c,k)
 }
 const radius=y=>sqrt(max(0,1-y*y));
 // Three layers of construction. In the open sector, deck ends cross
 // the limb at different depths. There is no complete sphere behind it.
 const courses=96;
 for(let j=0;j<courses;j++){
   const low=sin((j/courses-.5)*PI),high=sin(((j+1)/courses-.5)*PI);
   const y=(low+high)/2,r=radius(y);
   const belt=abs(y)<.056;
   const cut=belt?PI:Math.asin(min(.95,.155+.23*sin(y*12)**2+.455*max(0,1-abs(y)*4)+.205*random()))+.08;
   const rear=belt?PI:PI-.52+random()*.32;
   // Outer plates sit flush. A second, deeper skin breaks into fingers
   // along the open edge. Build both sides of the silhouette.
   const n=max(28,round(144*r)),step=turn/n;
   for(let i=0;i<n;i++){
     const a=-PI+i*step,b=a+step;
     if(a<cut||a>=rear){
       strip(a,b,low,high,radius(low),radius(high),steel);
       continue
     }
     const excavated=min(a-cut,rear-a);
     if(excavated<.15+random()*.26){
       const inset=.04+random()*.083;
       strip(a,b,low,high,radius(low)*(1-inset),radius(high)*(1-inset),slate,5)
     }
   }
   if(belt)continue;
   for(let row=0;row<6;row++){
     const deep=random(),v=low+(row+.37)*(high-low)/6;
     const depth=radius(v)*(.73+.265*deep),h=(high-low)*(.026+.089*random());
     const end=cut+.13+random()*(y<0?.88:.81);
     if(random()>.22)strip(cut-.12,end,v,v+h,depth,depth,steel,6);
     if(random()>.48)strip(rear-.52*random(),rear+.11,v,v+h,depth,depth,slate,6);
     // Spar ends, cross beams and gaps open to space between the decks.
     const t=cut+.03+random()*.58;
     if(random()<.48)strip(t,t+.009,v-h,v+.028,depth,depth,steel,6);
     if(row===1&&random()<.67)strip(end-.006,end,v-.012,v+.018,depth,depth-.042,slate,5)
   }
 }
 // One dark equatorial trench, with the upper and lower lips proud of the shell.
 for(let j=0;j<180;j++){
   const a=turn*j/180,b=turn*(j+1)/180;
   for(const s of [-1,1]){
     const y=.0085*s;
     strip(a,b,y,y+s*.002,1.003,1.003,steel,6);
     strip(a,b,y,y,1.003,.998,slate,5)
   }
 }
 // A dished inner shell with a recessed hub. Its perimeter is below
 // the plane of the outer plates to leave a narrow occlusion seam.
 const axis=new T.Vector3(-.385,.408,.83).normalize();
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),axis).normalize();
 const up=new T.Vector3().crossVectors(axis,right);
 const shell=(a,r,h)=>axis.clone().multiplyScalar(h).addScaledVector(right,r*cos(a)).addScaledVector(up,r*sin(a)).toArray();
 const rim=[[.297,.957],[.291,.962],[.285,.963],[.282,.958],[.278,.958],[.276,.947],[.252,.925],[.21,.884],[.17,.856],[.118,.83],[.086,.818],[.055,.809],[.046,.813],[.042,.797],[0,.797]];
 for(let j=1;j<rim.length;j++)for(let i=0;i<112;i++){
   const a=turn*i/112,b=turn*(i+1)/112;
   const [r0,h0]=rim[j-1],[r1,h1]=rim[j];
   quad(shell(a,r0,h0),shell(b,r0,h0),shell(b,r1,h1),shell(a,r1,h1),slate,4)
 }
 // Eight-sided freight lock. The central opening is real, with many nested
 // arches shrinking to the service shutter and two converging landing strips.
 const shape=[[.88,1],[-.88,1],[-1,.57],[-1,-.57],[-.88,-1],[.88,-1],[1,-.57],[1,.57]];
 const throat=(i,w,h,z)=>[shape[i%8][0]*w,shape[i%8][1]*h-.13,z];
 function arch(w,h,z,W,H,Z,c,k=1){
   for(let i=0;i<8;i++)quad(throat(i,w,h,z),throat(i+1,w,h,z),throat(i+1,W,H,Z),throat(i,W,H,Z),Array.isArray(c)?c[i]:c,k)
 }
 arch(.221,.102,.933,.196,.091,1.031,slate);
 arch(.196,.091,1.031,.193,.089,1.039,silver);
 arch(.193,.089,1.039,.163,.066,1.043,[steel,ivory,copper,silver,steel,silver,copper,ivory]);
 arch(.163,.066,1.043,.16,.063,1.044,ice,3.62);
 arch(.16,.063,1.044,.155,.059,1.032,black);
 if(liveBay)arch(.155,.059,1.032,.151,.059,.964,navy);
 else{
   arch(.155,.059,1.032,.137,.052,.579,navy);
   arch(.137,.052,.579,0,0,.579,slate);
   // The abbreviated apron is in the same draw as the sphere. Two amber
   // bars and a blue one identify the incoming mail lane on both decks.
   box(0,-.181,.801,.241,.006,.434,steel);
   box(0,-.118,.591,.237,.078,.022,navy);
   box(0,-.119,.604,.242,.011,.009,copper);
   for(let i=-10;i<=10;i++){
     const x=i*.011;
     box(x,-.104,.604,.009,.012,.004,i%4?ivory:gold,i%5?2.29:1);
     box(x,-.102,.607,.001,.016,.002,black)
   }
   for(const s of [-1,1]){
     // Stacked mail bins, crane rail, ribs and the landing lights.
     for(let i=0;i<5;i++){
       const x=s*(.053+.0146*i),h=.016+.009*(i%3);
       box(x,-.178+h*.5,.624,.014,h,.023,i%2?copper:slate);
       box(x,-.175+h*.5,.636,.009,.002,.001,ivory);
       box(x,-.177+h,.636,.012,.0015,.001,black)
     }
     for(let j=0;j<8;j++){
       const z=.636+j*.045;
       // Service ladders, compression rings and recessed floor rails.
       box(s*.108,-.158,z,.008,.04,.018,navy);
       box(s*.091,-.172,z,.032,.011,.019,slate);
       for(let k=0;k<5;k++)box(s*.101,-.151+k*.005,z,.004,.0012,.011,steel);
       for(const x of [.049,.068]){
         box(s*x,-.17771,z,.0023,.00083,.044,black);
         box(s*(x+.0005),-.17734,z,.00054,.00041,.043,steel)
       }
       box(s*.099,-.107,z,.027,.003,.014,slate);
       box(s*.086,-.101,z,.003,.015,.01,steel);
       box(s*.084,-.104,z,.001,.003,.008,j%3?amber:ivory,2.6)
     }
     box(s*.092,-.094,.782,.005,.008,.35,copper);
     box(s*.092,-.099,.782,.002,.004,.35,black);
     box(s*.126,-.133,.807,.006,.005,.422,steel);
     for(let j=0;j<9;j++){
       const z=.627+.045*j;
       box(s*.115,-.133,z,.013,.087,.007,slate);
       box(s*.109,-.132,z,.004,.052,.012,navy);
       box(s*.106,-.125,z,.002,.031,.0016,ivory,2.69);
       box(s*.074,-.1774,z,.016,.001,.0014,amber,2.62);
       for(let n=0;n<3;n++)box(s*.064,-.1775,z+.006+n*.006,.0019,.0016,.003,n===2?ice:amber,2.9)
     }
     for(let j=0;j<3;j++){
       const x=s*(.031+.009*j);
       box(x,-.134,.606,.006,.017,.002,j===2?ice:amber,3.26)
     }
   }
   for(let n=-4;n<=4;n++){
     box(n*.0068,-.148,.603,.0062,.057,.002,steel);
     box(n*.0068,-.163,.6045,.0042,.002,.001,amber,2.1)
   }
   for(let i=0;i<9;i++){
     const z=1.015-.05*i,r=.153-.002*i,h=.057-.0008*i;
     arch(r,h,z,r-.004,h-.003,z,slate);
     arch(r-.004,h-.003,z,r-.006,h-.005,z-.002,i%3===0?copper:steel);
     arch(r-.006,h-.005,z-.002,r-.006,h-.005,z-.007,black)
   }
 }
 for(const s of [-1,1]){
   // Recess the approach beacons in the two service towers. Outboard
   // galleries project from the curved hull, clear of the flight path.
   box(.19*s,-.13,1.021,.042,.103,.062,navy);
   box(.19*s,-.13,1.05,.035,.098,.007,slate);
   for(let i=0;i<7;i++){
     const y=-.096-i*.01135;
     box(s*.189,y,1.054,.029,.0091,.003,black);
     box(s*.189,y-.0034,1.056,.024,.0008,.001,steel);
     for(let j=0;j<4;j++)box(s*(.181+.0054*j),y,1.056,.0035,.0017,.002,i%3?amber:ice,2.67)
   }
   for(let k=0;k<4;k++){
     const x=s*(.225+.018*k);
     box(x,-.133,1.009,.014,.098-.014*k,.032,slate);
     box(x,-.128,1.026,.004,.083-.014*k,.006,k===1?copper:steel)
   }
   for(const j of [0,1,2]){
     const x=s*(.281+.098*j),y=-.156+j*.033,z=1.021-.005*j;
     box(x,y,z,.106,.017,.037,steel);
     box(x,y,z+.019,.1,.009,.005,black);
     for(let n=0;n<8;n++){
       const u=x-.043+n*.012;
       box(u,y,z+.023,.0081,.004,.003,slate);
       if((n+j)%3!==1)box(u,y+.001,z+.025,.0049,.001,.0009,n%2?ivory:amber,2.44)
     }
     for(const k of [-1,1])box(x+k*.042,y-.012,z-.008,.006,.011,.052,navy)
   }
   box(.072*s,-.187,1.005,.004,.004,.197,amber,3.4);
   for(let j=0;j<10;j++)box(s*.104,-.185,1.084-j*.013,.011,.003,.005,ice,2.56)
 }
 box(0,-.196,1.04,.287,.014,.121,slate);
 // One gantry is still unloading on the right. Give its lattice a
 // different depth from the observation gallery behind it.
 for(const x of [.211,.24]){
   box(x,-.062,1.013,.008,.154,.031,navy);
   box(x,-.07,1.03,.0024,.128,.005,copper);
   box(x,.016,1.004,.0031,.09,.004,steel);
   box(x,.061,1.004,.0034,.0031,.004,amber,2.49)
 }
 for(let j=0;j<9;j++)box(.226,-.084+j*.011,1.021,.024,.0029,.012,steel);
 for(const y of [-.061,-.038]){
   box(.224,y,1.065,.044,.004,.138,slate);
   for(let j=0;j<6;j++)box(.217,y+.002,1.02+.018*j,.034,.003,.006,j===1?copper:steel)
 }
 for(let i=0;i<7;i++)box(.205,-.05,1.013+.019*i,.005,.028,.0036,navy);
 box(.217,-.051,1.121,.034,.014,.022,copper);box(.21,-.052,1.133,.009,.005,.001,ivory,2.35);
 for(const x of [-.153,-.145,-.137]){
   box(x,-.025,1.014,.004,.047,.007,slate);
   box(x,-.003,1.014,.002,.019,.003,steel)
 }
 for(let j=0;j<27;j++)box((j-13)*.0097,-.052,1.043,.006,.004,.004,j%4?navy:amber,j%4?1:2.41);
 const mesh=new T.BufferGeometry();
 for(const [name,values,size] of [['position',pos,3],['color',col,3],['layer',layer,1]])mesh.setAttribute(name,new T.Float32BufferAttribute(values,size));
 mesh.setIndex(idx);surfaceNormals(T,mesh);
 const lock={value:new T.Vector3(0,1,2)};
 root.userData.apron=lock.value;
 // The skiff and shuttle request the close detail at takeoff. Looking up
 // from the sand can also bring the shell into view before either flight.
 const surface=reliefMap(T,root,orbital,!liveBay);
 const shellMesh=new T.Mesh(mesh,skin(T,sky,lock,surface));
 if(!liveBay){
   root.userData.loadSurface=surface.load;
   shellMesh.onBeforeRender=surface.load
 }
 shellMesh.name='Station, exposed decks and delivery lock';
 root.add(shellMesh);
 return root
}

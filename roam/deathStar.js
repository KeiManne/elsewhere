import {airColumn} from './sky.js';
// The Death Star. Unit sphere. Local +Z faces the arrival lane.
// The bay runs from (0,-.13,1.04) down to .58 along the docking axis.
const {PI,sin,cos,abs,max,min,round,sqrt}=Math,turn=PI*2;
const navy=0x1b263e,black=0x0c1220,slate=0x3d5064,steel=0x76899a;
const silver=0xbbc4c5,ivory=0xf2debc,copper=0xcf6230,gold=0xf0a252;
const ice=0x40d4ff,amber=0xffac46;
const hull=[slate,steel,steel,0x657986,0x99a3ac,silver,0xacb1ae,0x748493,0x87939c];

function skin(T,{space,twilight,lightAxis},lock){
 return new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,uniforms:{space,twilight,solar:lightAxis,lock},
   vertexShader:`
    attribute float layer;
    varying vec3 paint,p,n,eye;varying float layerId,elevation;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      elevation=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition).y;
      eye=-v.xyz;paint=color;p=position;n=normalMatrix*normal;layerId=layer;
      gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`
    varying vec3 paint,p,n,eye;varying float layerId,elevation;
    uniform float space,twilight;uniform vec3 solar,lock;
    ${airColumn}
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
      vec2 gate=abs(vec2(p.x,p.y+.13));
      if(layerId<3.9&&dot(normalize(p),normalize(vec3(-.23,.448,.875)))>.936)discard;
      if(layerId<.5&&p.z>.49&&gate.x<.165&&gate.y<.065&&gate.x+gate.y<.211)discard;
      vec3 V=normalize(eye),N=normalize(n);
      if(dot(N,V)<0.)N=-N;
      // The station's terminator stays fixed when the pilot banks or turns.
      vec3 sun=mat3(viewMatrix)*solar;
      vec3 cold=mat3(viewMatrix)*normalize(vec3(-.27,-.71,.51));
      float day=max(dot(N,sun),0.),edge=pow(max(0.,1.-dot(N,V)),3.2);
      vec3 shine=vec3(1.,.78,.53)*pow(max(0.,dot(N,normalize(V+sun))),23.);
      vec3 shade=vec3(.013,.022,.043)+vec3(.81,.86,.95)*day+
        vec3(.15,.081,.045)*max(0.,dot(N,cold));
      vec3 base=paint*shade+shine*.205;
      if(layerId<.5){
        // Inset the small repair panels and seal the deepest channels.
        vec2 panel=vec2(atan(p.x,p.z)*17.,asin(clamp(p.y,-1.,1.))*34.);
        panel.x+=hash(vec2(floor(panel.y),0.))*13.;
        float tile=hash(floor(panel));
        float density=1.-smoothstep(.12,.63,max(fwidth(panel.x),fwidth(panel.y)));
        vec2 edgeOf=abs(fract(panel)-.5);
        float seams=smoothstep(.437,.5,max(edgeOf.x,edgeOf.y));
        base*=mix(1.,.79+.39*tile-seams*.37,density);
        base*=.51+.49*smoothstep(.953,.997,length(p));
      }
      // Light from the freight throat spills across the frame and the
      // neighbouring panels. Keep the glancing edge of each rail luminous.
      float portal=max(max(gate.x-.161,gate.y-.065),.74*(gate.x+gate.y-.204));
      if(p.z>.56)base+=vec3(.027,.47,.88)*exp(-abs(portal)*51.)*smoothstep(.6,1.03,p.z);
      float rim=exp(-abs(length(p)-1.378)*91.);
      base+=rim*vec3(.012,.17,.41);
      vec2 grainAt=(p.xy+p.zz*.371)*960.;
      float grain=hash(floor(grainAt));
      base*=1.+.08*(grain-.5)*(1.-smoothstep(.5,1.5,length(fwidth(grainAt))));
      base+=edge*(vec3(.041,.091,.178)+vec3(1.04,.59,.14)*day);
      if(layerId>1.5&&layerId<3.9)base=paint*(layerId-1.);
      if(layerId<.6){
        vec2 grid=vec2(atan(p.x,p.z)*55.,asin(clamp(p.y,-1.,1.))*135.);
        vec2 footprint=fwidth(grid);
        grid.x+=floor(grid.y)*.246;
        float cell=hash(floor(grid));
        float edgeLine=smoothstep(.467,.5,abs(fract(grid.y)-.5));
        vec3 steel=vec3(.89,.955,1.06)*dot(base,vec3(.28,.58,.14));
        float visibility=1.-smoothstep(.24,.91,max(footprint.x,footprint.y));
        base=mix(steel,base,.28)*mix(.91,.73+.37*cell-.16*edgeLine,visibility);
        if(abs(p.y)<.018)base*=.08;
        if(cell>.84){
          float gap=abs(fract(grid.y)-.17),pixel=max(.01,footprint.y*.5);
          float window=(1.-smoothstep(.058-pixel,.058+pixel,gap))*min(1.,.074/pixel);
          float ribs=mix(.58,step(.45,fract(grid.x*6.)),1.-smoothstep(.034,.15,footprint.x));
          base+=mix(vec3(.61,.8,1.),vec3(1.,.49,.16),step(.967,cell))*ribs*window;
        }
      }
      if(layerId>3.9)base=paint*shade*.84+vec3(.009,.012,.018);
      // The inside of the pressure lock is sheltered from the sun.
      // Glancing reflections stay fixed to the runway while the ship settles.
      bool bay=layerId>.5&&p.z>.575&&p.z<1.032&&gate.x<.159&&gate.y<.061;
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
        if(p.y<-.173){
          float lane=1.-smoothstep(.001,.0016,abs(gate.x-.057));
          float dist=length((p.xz-lock.xz)*vec2(16.,21.));
          float under=smoothstep(.3,1.16,dist);
          vec2 gear=abs(p.xz-lock.xz)-vec2(.022,.021);
          float wheel=exp(-length(gear*vec2(175.,112.)));
          float castOff=smoothstep(-.177,-.134,lock.y);
          base+=vec3(.93,.28,.026)*(.63*lane+.22*pair*(.35+spill));
          base+=vec3(.035,.103,.181)*pow(spill,2.)+.006;
          base*=mix(.15+.85*under,1.,castOff);
          base+=vec3(.095,.38,.69)*wheel*castOff;
          base*=1.-.78*wheel*(1.-castOff);
        }
        base+=vec3(.084,.092,.098)*edge*.42;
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

export function deathStar(T,sky){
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
 const radial=a=>{
   const sa=sin(a),ca=cos(a);
   return (x,y,z)=>[ca*x+sa*z,y,ca*z-sa*x]
 };
 function strip(a,b,y1,y2,r1,r2,c,k=0){
   quad(band(a,r1,y1),band(b,r1,y1),band(b,r2,y2),band(a,r2,y2),c,k)
 }
 const radius=y=>sqrt(max(0,1-y*y));
 // Two engineering trenches, a recessed polar cap and large, individually
 // stepped, bevel-edged castings in offset courses between them.
 const courses=[-1,-.969,-.922,-.867,-.814,-.779,-.713,-.628,-.552,-.477,-.413,-.351,-.293,-.182,-.039,-.013,.013,.081,.167,.232,.287,.364,.428,.52,.611,.697,.741,.785,.858,.909,.951,.984,1];
 for(let j=0;j<courses.length-1;j++){
   const y0=courses[j],y1=courses[j+1],y=(y0+y1)*.5;
   const trench=[4,9,15,24].includes(j),r=radius(y),cut=j===15?.041:trench?.021:.011;
   const n=max(12,round(41*r)),width=turn/n;
   const angle=j*.376,depth=y=>max(0,radius(y)-cut);
   for(let i=0;i<n;i++){
     const a=angle+i*width,b=a+width;
     for(let l=0;l<3;l++)strip(a+l*width/3,a+(l+1)*width/3,y0,y1,depth(y0),depth(y1),trench?navy:slate);
     if(trench){
       for(const v of [y0,y1])strip(a,b,v,v,depth(v),radius(v)+.004,navy);
       const m=radial(a),len=width*r;
       box(0,y,r-.023,.012,y1-y0,.052,steel,0,m);
       for(let l=0;l<5;l++){
         const t=a+(l+.5)*width/5;
         const h=.004+random()*.011,u=y+(random()-.5)*.022;
         strip(t-width*.068,t+width*.068,u,u+h,depth(u)+.014,depth(u+h)+.014,random()<.45?amber:ice,random()<.67?2.48:0);
         if(l===2)box(len*.43,y-.009,r-.025,len*.47,.008,.031,black,0,m)
       }
       continue
     }
     const top=y1===1?1:y1-.0018,low=y0===-1?-1:y0+.0018;
     const bevel=.002,off=random()*.0095;
     const panel=i%15===0&&j%3===0?copper:hull[Math.floor(random()*hull.length)];
     const q=a+.002,p=b-.002;
     for(let l=0;l<3;l++){
       const fa=q+(p-q)*l/3,fb=q+(p-q)*(l+1)/3;
       strip(fa,fb,low,low+bevel,depth(low),radius(low+bevel)+off,slate);
       strip(fa,fb,low+bevel,top-bevel,radius(low+bevel)+off,radius(top-bevel)+off,panel);
       strip(fa,fb,top-bevel,top,radius(top-bevel)+off,depth(top),steel)
     }
     for(const v of [q,p])quad(band(v,depth(low),low),band(v,radius(low+bevel)+off,low+bevel),band(v,radius(top-bevel)+off,top-bevel),band(v,depth(top),top),slate);
     if(y>-.27&&y<.013&&cos(a)>.944)continue;
     if(random()<.39){
       const u=y-.009,d=radius(u)+.012;
       strip(q+.006,p-.009,u,u+.013,d,radius(u+.013)+.012,navy);
       for(let l=0;l<4;l++){
         if(random()<.32)continue;
         const v=q+.012+l*(p-q)*.223;
         strip(v,v+.011,u+.004,u+.008,d+.001-y*.004/r,d+.001-y*.008/r,random()<.3?ice:amber,2.52)
       }
     }
     if(random()<.16&&r>.67){
       const m=radial(a+.34*width);
       box(0,y,r+.006,.043,.022,.022,slate,0,m);
       box(.008,y+.004,r+.02,.017,.007,.013,silver,0,m)
     }
   }
 }
 // Concave aperture. Each inner ring steps down along the dish's own axis.
 const axis=new T.Vector3(-.23,.448,.875).normalize();
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),axis).normalize();
 const up=new T.Vector3().crossVectors(axis,right);
 const shell=(a,r,h)=>axis.clone().multiplyScalar(h).addScaledVector(right,r*cos(a)).addScaledVector(up,r*sin(a)).toArray();
 const rim=[[.359,.937],[.355,.943],[.343,.944],[.336,.936],[.326,.938],[.316,.921],[.29,.888],[.236,.841],[.17,.814],[.118,.793],[.086,.791],[.084,.803],[.051,.805],[.043,.773],[0,.77]];
 for(let j=1;j<rim.length;j++)for(let i=0;i<120;i++){
   const a=turn*i/120,b=turn*(i+1)/120;
   const [r0,h0]=rim[j-1],[r1,h1]=rim[j];
   const c=j<4?0x768597:j===11||i%15===0?0x111929:j>12?0x111523:j<7?0x344052:0x253344;
   quad(shell(a,r0,h0),shell(b,r0,h0),shell(b,r1,h1),shell(a,r1,h1),i%6===0&&j<11?0x394352:c,4);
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
 for(const s of [-1,1]){
   box(.19*s,-.13,1.021,.042,.103,.062,navy);
   for(let i=0;i<7;i++)box(s*.189,-.099-i*.011,1.053,.019,.005,.005,i%3?amber:ice,2.67);
   box(.072*s,-.187,1.005,.004,.004,.197,amber,3.4);
   for(let j=0;j<10;j++)box(s*.104,-.185,1.084-j*.013,.011,.003,.005,ice,2.56)
 }
 box(0,-.196,1.04,.287,.014,.121,slate);
 for(let j=0;j<27;j++)box((j-13)*.0097,-.052,1.043,.006,.004,.004,j%4?navy:amber,j%4?1:2.41);
 const mesh=new T.BufferGeometry();
 for(const [name,values,size] of [['position',pos,3],['color',col,3],['layer',layer,1]])mesh.setAttribute(name,new T.Float32BufferAttribute(values,size));
 mesh.setIndex(idx);mesh.computeVertexNormals();
 const lock={value:new T.Vector3(0,1,2)};
 root.userData.apron=lock.value;
 root.add(new T.Mesh(mesh,skin(T,sky,lock)));
 const halo=new T.ShaderMaterial({
   side:T.BackSide,uniforms:{space:sky.space},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`varying float a;void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     a=dot(normalize(normalMatrix*normal),normalize(-p.xyz));
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`uniform float space;varying float a;void main(){
     gl_FragColor=vec4(.44,.71,1.,.29*(.25+.75*space)*smoothstep(.01,.34,abs(a)));
     #include <colorspace_fragment>
   }`
 });
 root.add(new T.Mesh(new T.SphereGeometry(1.017,80,48),halo));
 return root
}

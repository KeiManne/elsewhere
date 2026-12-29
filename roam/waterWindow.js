// The condenser and the tea garden share a recessed service window, facing
// opposite ways in the two settlements. All positions are in court metres.
const {PI,sin,cos,min,max,abs}=Math;
const iron=0x322625,brass=0xab7544,rubber=0x241a17;
function ease(t){t=min(1,max(0,t));return t*t*(3-2*t)}

// Fold each pair of leaves around a raised vein. A lighter torn margin
// catches the strip light on leaves that bend away from the viewer.
function mintLeaf(T,variant){
 const p=[],rgb=[],index=[];
 for(let j=0;j<=10;j++){
   const t=j*.1,q=.5-t,s=sin(PI*t),serration=j%2?1:.846;
   const width=(s**.71)*(.332+q*.14)*serration;
   const fall=t*(.64+.15*variant-.72*t);
   for(const u of [-1,-.052,.052,1]){
     const h=abs(u)===1?.32*width+.035*s*sin(j+variant):.021;
     const c=(.42+.68*t+.103*cos(j*2.6+variant))*(abs(u)<1?1.29:u<0?.8:1);
     p.push(t,h+fall,width*u+.086*(1-variant)*s);
     rgb.push(c,c,c*.91);
     if(j&&u!==-1){
       const k=p.length/3-1;
       index.push(k-5,k-4,k,k-5,k,k-1)
     }
   }
 }
 const leaf=new T.BufferGeometry();
 leaf.setAttribute('position',new T.Float32BufferAttribute(p,3));
 leaf.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 leaf.setIndex(index);
 return leaf
}

// Pale whorls on a terminal spike, visible on a later visit.
function spike(tips,x,y,z,tilt){
 const L=.116+.035*cos(tilt*8);
 tips.line(0x729d43,x,y-.038,z,x+tilt*L,y+L,z,.002);
 for(let k=0;k<8;k++){
   const v=k/8,h=y+v*L,c=x+tilt*v*L,r=.014-.007*v;
   for(let p=0;p<6;p++){
     const a=p*PI/3+k*1.43,dx=r*cos(a),dz=r*sin(a);
     const point=(u,l,w)=>[c+dx*u-dz*w,h+l*r,z+dz*u+dx*w];
     tips.sheet([point(.14,0,0),point(.88,.47,-.62),point(1.36,.95,0),point(.91,.52,.59)],
       [0xffe5fc,0xe9c3eb,0xad88c8,0xeaddff][(p+k)%4])
   }
 }
}

function sprig(plot,leaves,x,z,h,i,spikes){
 const bend=.071*cos(i*8.45);
 if([-14,-8,-2,1,4,13,15].includes(i-21))spike(spikes,x+bend,h,z,bend*2.5);
 plot.line(0x587332,x,-.01,z,x+bend,h,z,.003);
 for(let j=0;j<4;j++)for(const side of [-1,1]){
   const a=i*7.74+j*PI/2+(side<0?PI:0);
   const v=.28+j*.23,L=(j===3?.059:.106)*(.92+.25*sin(17*i-j));
   const green=[0x325925,0x528536,0x5a8c37,0x95bd53][j];
   plot.part(leaves[(i+j+side)%3],green,x+bend*v,h*v,z,L,L,L,.08*j-.15+.173*cos(a*2.3),.312*cos(a),a)
 }
}

export function waterWindow({T,root,east,batch,group,work,rock,lamps,worn,light,arc}){
 const {box,pot,part,line}=work;
 if(!east){
   box(0x172322,0,1.62,-5.298,3.1,1.58,.076);
   for(let i=-12;i<=12;i++){
     const x=i*.112;
     box(i%3?0x254342:0x2a4a48,x,1.645,-5.238,.103,1.47,.049)
   }
 }
 for(const s of [-1,1]){
   box(iron,s*1.41,1.613,-4.97,.112,1.444,.579);
   box(brass,s*1.349,1.613,-4.748,.019,1.247,.062)
 }
 for(const y of [.903,2.312]){
   box(iron,0,y,-4.96,3.04,.117,.728);
   box(0x785541,0,y,-4.61,3,.063,.066);
   box(brass,0,y+.029,-4.579,3,.014,.013);
   for(let i=-9;i<=9;i++)pot(0x422f1e,i*.15,y-.011,-4.569,.013,.013,.013,0,PI/2)
 }
 // Vapour from the wet bed collects on the lip inside the light hood.
 lamps.box(0xc6fff5,0,2.214,-4.933,2.42,.025,.082);
 box(iron,0,2.263,-4.908,2.58,.077,.176);
 for(let k=-4;k<=4;k++)box(rubber,k*.298,2.211,-4.933,.012,.034,.096);
 for(const x of [-1.22,1.22]){
   pot(0x6b4930,x,1.62,-5.087,.052,1.37,.052);
   for(let i=0;i<4;i++)pot(brass,x,1.181+.307*i,-5.087,.067,.036,.067)
 }
 const rotor=group(root,0,east?1.598:1.881,-4.799);
 const spindle=batch(rotor,worn),radius=east?.356:.159;
 for(let j=0;j<6;j++){
   const a=PI*j/3;
   spindle.line(brass,0,0,0,sin(a)*radius,cos(a)*radius,0,east?.027:.016)
 }
 spindle.part(arc,east?0x985832:0xb54124,0,0,0,radius,radius,.298);
 spindle.pot(iron,0,0,0,.051,.096,.051,0,PI/2);
 spindle.pot(brass,0,0,.049,.028,.025,.028,0,PI/2);
 spindle.pot(0x79412a,0,radius,.058,.032,.119,.032,0,PI/2);
 spindle.finish();
 if(east){
   // A glass sight tube on each side of the pump shows the draw down.
   const glass=batch(root,light);
   for(const side of [-1,1]){
     const x=.86*side;
     box(iron,x,1.61,-5.09,.351,1.27,.174);
     for(let k=0;k<=14;k++)box(brass,x+side*.187,1.092+k*.073,-4.971,k%7?.062:.104,.014,.011);
     const bright=side<0?0x67b7bd:0x467574;
     glass.pot(bright,x,.5,-4.949,.08,1,.08);
     glass.pot(0xe1ffff,x-.014,.5,-4.885,.018,1,.018);
     for(const y of [1.031,2.179])pot(brass,x,y,-4.937,.119,.127,.119)
   }
   part(arc,brass,0,1.598,-4.989,.471,.471,.447);
   pot(iron,0,1.598,-5,.454,.27,.454,0,PI/2);
   const gauge=glass.finish();
   gauge.position.y=1.087;

   // Sliding slatted shutter behind the gauges. Lifts on a second visit to reveal
   // Saltwell's subterranean night-trade cistern hall via an interior-mapped vista.
   const shutter=group(root,0,1.62,-5.21);
   const slats=batch(shutter,worn);
   slats.box(0x1b2626,0,0,0,2.74,1.34,.044);
   for(let i=-5;i<=5;i++){
     const y=i*.115;
     slats.box(i%2?0x2b3e3d:0x364d4b,0,y,.028,2.64,.094,.024);
     slats.box(brass,0,y+.048,.038,2.56,.01,.012)
   }
   slats.finish();

   // Foreground vault ledge fittings visible as the shutter clears the aperture.
   const vault=group(root,0,0,0);
   vault.visible=false;
   const vaultMetal=batch(vault,worn),vaultGlow=batch(vault,light);
   vaultMetal.box(0x7c5a44,0,1.02,-5.28,2.64,.12,.14);
   for(const s of [-1,1]){
     // Stacked blue night-trade flasks resting on the inner cistern sill.
     for(let k=0;k<2;k++){
       const fx=s*(.36+k*.18);
       vaultGlow.pot(0x4eaec4,fx,1.18,-5.27,.052,.22,.052);
       vaultMetal.pot(brass,fx,1.31,-5.27,.034,.04,.034)
     }
   }
   vaultMetal.finish();vaultGlow.finish();

   // Hanging trader lanterns suspended inside the upper cistern arch.
   const vaultLanterns=group(root,0,2.21,-5.27);
   vaultLanterns.visible=false;
   const lMetal=batch(vaultLanterns,worn),lLight=batch(vaultLanterns,light);
   for(const x of [-.52,0,.52]){
     lMetal.line(iron,x,0,0,x,-.22,0,.008);
     lMetal.pot(brass,x,-.22,0,.052,.03,.052);
     lLight.orb(x===0?0xffe49c:0xffae52,x,-.29,0,.048,.075,.048);
     lMetal.pot(iron,x,-.37,0,.04,.02,.04)
   }
   lMetal.finish();lLight.finish();

   // Interior-mapped vaulted subterranean water store vista at z = -5.35
   // (safely clear of the cliff crag at -5.403 with true view-dependent depth).
   const vistaUniforms={uTime:{value:0},uOpen:{value:0}};
   const vistaMat=new T.ShaderMaterial({
     uniforms:vistaUniforms,
     vertexShader:`
       varying vec2 vLocal;
       varying vec3 vRay;
       void main(){
         vLocal=position.xy;
         vec4 worldPos=modelMatrix*vec4(position,1.);
         vec3 wDir=worldPos.xyz-cameraPosition;
         vec3 ax=normalize(modelMatrix[0].xyz);
         vec3 ay=normalize(modelMatrix[1].xyz);
         vec3 az=normalize(modelMatrix[2].xyz);
         vRay=vec3(dot(wDir,ax),dot(wDir,ay),dot(wDir,az));
         gl_Position=projectionMatrix*viewMatrix*worldPos;
       }`,
     fragmentShader:`
       uniform float uTime,uOpen;
       varying vec2 vLocal;
       varying vec3 vRay;
       void main(){
         vec3 rd=normalize(vRay);
         float rz=min(-.14,rd.z);
         float hw=1.42,ceilY=.72,waterY=-.44,farZ=-9.4;
         float tFloor=rd.y<-.001?(waterY-vLocal.y)/rd.y:99.;
         float tCeil=rd.y>.001?(ceilY-vLocal.y)/rd.y:99.;
         float tWall=abs(rd.x)>.001?((rd.x>0.?hw:-hw)-vLocal.x)/rd.x:99.;
         float tBack=farZ/rz;
         float t=min(min(tFloor,tCeil),min(tWall,tBack));
         vec3 hit=vec3(vLocal,0.)+rd*t;
         float depth=clamp(-hit.z/9.4,0.,1.);
         // Three warm trader lanterns spaced down the underground canal.
         float lampGlow=0.;
         for(int i=0;i<3;i++){
           float lz=-2.2-float(i)*2.65;
           vec3 lp=vec3(sin(float(i)*2.1)*.28,.44,lz);
           vec3 d=hit-lp;
           lampGlow+=1./(.28+dot(d,d)*.65);
         }
         vec3 col;
         if(tFloor<=tCeil&&tFloor<=tWall&&tFloor<=tBack){
           // Shimmering subterranean cistern water reflecting the arch lanterns.
           vec2 wp=hit.xz;
           float w1=sin(wp.x*7.2+uTime*1.8+sin(wp.y*3.4-uTime*1.1));
           float w2=cos(wp.y*5.6-uTime*1.4+cos(wp.x*6.1+uTime*.9));
           float caustic=smoothstep(.15,.95,.5+.28*w1+.22*w2);
           vec3 deepWater=mix(vec3(.04,.24,.30),vec3(.13,.56,.62),caustic*(1.-.4*depth));
           float shimmer=pow(max(0.,1.-abs(hit.x)*.78),3.)*(.5+.5*w1)*lampGlow;
           col=deepWater+vec3(.98,.72,.35)*shimmer*.42;
         }else if(tBack<=tCeil&&tBack<=tWall){
           // Far night-trade landing archway and warm gathering lights.
           float arch=1.-smoothstep(.45,1.08,length(vec2(hit.x*.72,hit.y-.04)));
           float lanterns=exp(-length(hit.xy-vec2(-.42,.18))*7.5)+exp(-length(hit.xy-vec2(.46,.22))*7.5)+exp(-length(hit.xy-vec2(0.,.31))*6.2);
           col=vec3(.11,.08,.09)+vec3(.24,.15,.11)*arch+vec3(1.,.74,.36)*lanterns*1.25;
           col+=vec3(.06,.24,.28)*smoothstep(.18,-.44,hit.y);
         }else{
           // Vaulted sandstone arches with turquoise water bounce from below.
           float bay=fract(-hit.z*.38);
           float rib=smoothstep(.42,.5,abs(bay-.5));
           float courses=.9+.1*sin(hit.y*26.+hit.z*4.);
           vec3 stone=mix(vec3(.31,.21,.16),vec3(.17,.12,.11),rib)*courses;
           float waterBounce=smoothstep(.35,-.44,hit.y)*(.55+.45*sin(hit.z*4.8-uTime*2.1));
           col=stone*(.28+.62*lampGlow)+vec3(.09,.44,.48)*waterBounce*.55+vec3(.95,.64,.31)*lampGlow*.16;
         }
         // Cool underground mist and vignette toward the window frame.
         col=mix(col,vec3(.06,.17,.21),depth*.52);
         float frameFade=smoothstep(1.33,1.16,abs(vLocal.x))*smoothstep(.66,.54,abs(vLocal.y));
         col*=uOpen*(.35+.65*frameFade);
         gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
         #include <colorspace_fragment>
       }`
   });
   const vista=new T.Mesh(new T.PlaneGeometry(2.68,1.34),vistaMat);
   vista.position.set(0,1.62,-5.34);
   vista.visible=false;
   root.add(vista);

   return (time,fill,open=0,still=false)=>{
     gauge.scale.y=.84-.49*fill;
     const lift=ease(open);
     rotor.rotation.z=-time*.38-fill*1.83-lift*4.2;
     shutter.position.y=1.62+lift*1.12;
     shutter.scale.y=max(.08,1-lift*.86);
     shutter.visible=lift<.98;
     const show=lift>.02;
     vista.visible=vault.visible=vaultLanterns.visible=show;
     if(show){
       vistaUniforms.uTime.value=still?0:time;
       vistaUniforms.uOpen.value=lift;
       vaultLanterns.rotation.z=still?0:.045*sin(time*1.9)
     }
   }
 }
 // A shallow bed under the drip line, with an open drain at the front.
 const tips=[0,1,2].map(i=>mintLeaf(T,i));
 const soil=group(root),loam=batch(soil),leaves=group(root,0,1.113,-4.943),plot=batch(leaves);
 const blooms=group(leaves),spikes=batch(blooms);
 blooms.visible=false;
 box(0x59442d,0,1.034,-4.965,2.48,.166,.54);
 box(0x271c19,0,1.096,-4.965,2.426,.08,.486);
 loam.box(0x281e1c,0,1.109,-4.965,2.418,.065,.477);
 loam.finish();
 rock.box(0x977358,0,1.018,-4.65,2.52,.147,.112);
 for(let i=-6;i<=6;i++){
   const x=i*.163;
   box(iron,x,1.019,-4.588,.113,.014,.018);
   for(let j=-1;j<=1;j++){
     const k=3*i+j;
     sprig(plot,tips,x+.052*cos(k),j*.124+.019*sin(k),.194+.211*abs(cos(k*7.11)),k+21,spikes);
     for(let n=0;n<3;n++){
       const u=n*19+k*5;
       work.orb(n?0x715038:0x926842,x+.073*cos(u),1.118,-4.943+j*.124+.062*sin(u),.036,.029,.031)
     }
   }
 }
 plot.finish();spikes.finish();
 for(const leaf of tips)leaf.dispose();
 pot(0x91613e,0,1.882,-5.005,.037,2.354,.037,PI/2);
 for(const s of [-1,1])pot(iron,s*1.15,1.88,-5,.064,.14,.064,PI/2);
 pot(brass,0,1.88,-4.921,.036,.229,.036,0,PI/2);
 const drops=group(root,0,1.788,-4.984),drip=batch(drops,light);
 const offsets=[];
 for(let j=-3;j<=3;j++){
   const x=j*.326;
   pot(brass,x,1.827,-4.984,.022,.092,.022);
   pot(0x3e2719,x,1.778,-4.984,.019,.009,.019);
   if(j)pot(0x81562d,x,1.88,-5.005,.052,.104,.052,PI/2);
   // Two droplets per nozzle. Keep their vertices together in one draw.
   for(let k=0;k<2;k++){
     drip.orb(0x76a3ac,x,0,0,.006,.012,.006);
     drip.orb(0xe0fff7,x-.002,.005,.004,.003,.005,.003);
     offsets.push(.143*(k+.45+.38*sin(j*4.94)))
   }
 }
 const water=drip.finish();
 const pos=water.geometry.attributes.position,rest=pos.array.slice();
 water.frustumCulled=false;
 return (time,age,wet,still,returning)=>{
   const turn=still?0:ease(age/.52)*(1-ease((age-2.24)/.56));
   rotor.rotation.z=-2.53*turn;
   drops.visible=!still&&age>.31&&age<2.88;
   if(drops.visible){
     const n=pos.count/offsets.length;
     for(let i=0;i<offsets.length;i++){
       const tick=age-.31-offsets[i],t=tick%.286;
       const y=tick<0||age-t>2.59?.038:-.017-4.9*t*t;
       for(let k=i*n;k<(i+1)*n;k++)pos.setY(k,rest[k*3+1]+y)
     }
     pos.needsUpdate=true
   }
   const open=wet?(still||!age?1:ease((age-.67)/2.57)):0;
   leaves.scale.y=(.875+.125*open)*(1-.019*turn*sin(time*9.4));
   blooms.visible=returning;
   soil.visible=wet
 }
}

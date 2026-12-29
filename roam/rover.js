import {keithHead} from './keith.js';
import {height} from './terrain.js';
import {lunarSilk} from './lunarSilk.js';
// The traveller looks down local -Z, just like the skiff. The world owns
// the root. All cloth, walking and landing motion stays inside this rig.
export function makeTraveller(T,surfaceY=height,{lunar=false}={}){
 const {PI,sin,cos,exp,hypot,atan2,abs,min,max,acos}=Math,tau=PI*2;
 const clamp=(v,l=0,h=1)=>min(h,max(l,v));
 const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
 }
 const root=group(),body=group(root,0,.924),head=group(body,0,.653,-.024);
 const ink=0x211e23,linen=0x423536,coal=0x2b2529,dusk=0x5a4741,rope=0x946441;
 const sole=0x1c171c,hide=0x46261c,saddle=0x783922,brass=0xc08447,ivory=0xf5dfb4,silk=0xe4240a;
 const wool=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
 const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.29});
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide});
 const scarf=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide,emissive:0x5c0c01,emissiveIntensity:.28});
 // Worn flecks in garment space. Fade them at a distance to keep the
 // silhouette clean as the camera pulls back across the desert.
 wool.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 weave;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nweave=position;');
   s.fragmentShader='varying vec3 weave;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 cell = fract(floor(weave * vec3(224.,310.,232.)) * .1061);
     cell += dot(cell,cell.yzx + 31.73);
     float grain = fract((cell.x+cell.y)*cell.z);
     float nearEnough = 1.-smoothstep(1.8,5.7,length(vViewPosition));
     diffuseColor.rgb *= 1.+nearEnough*(.22*grain-.11);
     diffuseColor.rgb += .035*nearEnough*step(.964,grain);
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor = clamp(roughnessFactor + nearEnough*(.14*grain-.07), .76, .98);
   `).replace('#include <opaque_fragment>',`
     outgoingLight += diffuseColor.rgb * .11 * pow(1.-saturate(dot(normal, normalize(vViewPosition))), 2.4);
     #include <opaque_fragment>`)
 };
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,18,12);
 const batches=new Map(),d=new T.Object3D(),col=new T.Color(),q=new T.Vector3(),normal=new T.Matrix3();
 function mesh(parent,g,m){
   const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 // All rigid details moving with one joint share a mesh per finish.
 function part(parent,g,c,x=0,y=0,z=0,w=1,h=1,l=1,tilt=0,twist=0,roll=0,finish=wool){
   if(!batches.has(parent))batches.set(parent,new Map());
   const byMaterial=batches.get(parent);
   if(!byMaterial.has(finish))byMaterial.set(finish,{p:[],n:[],rgb:[],index:[]});
   const {p,n,rgb,index}=byMaterial.get(finish),base=p.length/3;
   d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(tilt,twist,roll,'YXZ');d.updateMatrix();
   normal.getNormalMatrix(d.matrix);col.set(c);
   const a=g.attributes;
   for(let i=0;i<a.position.count;i++){
     q.fromBufferAttribute(a.position,i).applyMatrix4(d.matrix);p.push(q.x,q.y,q.z);
     q.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);n.push(q.x,q.y,q.z);
     const k=a.shade?.getX(i)??1;
     rgb.push(col.r*k,col.g*k,col.b*k)
   }
   for(const i of g.index.array)index.push(i+base)
 }
 const box=(p,c,...v)=>part(p,cube,c,...v),oval=(p,c,...v)=>part(p,sphere,c,...v);
 // Each profile is cut from crown to hem. Small alternate ridges break up
 // the round sections into overlap, puckering, pinched seams and creases.
 function cut(parent,c,rows,wrinkle=.026,roll=0,n=24){
   const g=new T.BufferGeometry(),points=[],idx=[],shade=[];
   for(const [j,[y,w,r,z=0,x=0]] of rows.entries())for(let i=0;i<n;i++){
     const a=tau*i/n,t=j/(rows.length-1);
     const fold=1+wrinkle*(cos(6*a+t*3)+.65*sin(10*a-4*t)+.4*sin(4*a-5*t));
     points.push(x+sin(a)*w*fold,y+wrinkle*r*sin(5*a+4*t),z+r*fold*cos(a));
     shade.push((.96+.09*sin(12*a+t*5))*(1+2.6*(fold-1))*(j===rows.length-1?.84:1));
     if(j){
       const u=(j-1)*n+i,v=(j-1)*n+(i+1)%n;
       idx.push(u,u+n,v,v,u+n,v+n)
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('shade',new T.Float32BufferAttribute(shade,1));
   g.setIndex(idx);g.computeVertexNormals();part(parent,g,c,0,0,0,1,1,1,0,0,roll)
 }
 function clothPanel(parent,m,w,h,dye){
   const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((w+1)*(h+1)*3),3),idx=[],rgb=[];
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
     const u=j*(w+1)+i;
     if(i<w&&j<h)idx.push(u,u+w+1,u+1,u+1,u+w+1,u+w+2);
     dye(col,i/w,j/h,i,j);rgb.push(col.r,col.g,col.b)
   }
   p.setUsage(T.DynamicDrawUsage);g.setIndex(idx);g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   mesh(parent,g,m).frustumCulled=false;
   return fn=>{
     let at=0;
     for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)fn(p,at++,i/w,j/h);
     p.needsUpdate=true;g.computeVertexNormals()
   }
 }
 const face=keithHead(T);face.position.set(0,.063,-.029);head.add(face);
 for(let i=0;i<3;i++){
   const y=-.058-i*.022;
   cut(head,[0xb42009,0xca2811,silk][i],[[y,.106,.113,.007],[y-.013,.133,.142,.01],[y-.038,.16,.164,.013],[y-.068,.152,.154],[y-.073,.123,.145]],.043,i%2?.18:-.105,34)
 }
 // Torso, belt and the leather shoulder strap for a rolled route map.
 cut(body,linen,[[.613,.103,.105],[.575,.187,.125],[.531,.233,.138],[.473,.219,.143],[.291,.166,.118],[.214,.164,.123],[.138,.172,.127],[.042,.184,.134],[-.087,.196,.142],[-.168,.215,.159,.016],[-.179,.204,.143,.015]],.037,0,32);
 cut(body,hide,[[.176,.17,.132],[.164,.18,.137],[.109,.184,.143],[.096,.168,.128]],.021);
 box(body,brass,0,.14,-.143,.084,.052,.014);box(body,hide,0,.14,-.151,.055,.031,.01);
 for(const s of [-1,1]){
   box(body,saddle,s*.127,.091,-.104,.084,.104,.068,0,-s*.48);
   box(body,rope,s*.127,.121,-.127,.094,.046,.047,0,-s*.48);
   box(body,brass,s*.132,.104,-.15,.013,.018,.018,0,-s*.48)
 }
 const legs=[-1,1].map(s=>{
   const thigh=group(root,s*.1),calf=group(thigh,0,-.444),foot=group(calf,0,-.436);
   cut(thigh,ink,[[.066,.075,.076],[.023,.104,.119],[-.128,.116,.109],[-.254,.101,.11],[-.318,.089,.099],[-.362,.096,.098],[-.438,.082,.078],[-.46,.069,.077]],.053);
   cut(thigh,linen,[[.056,.114,.134],[.012,.122,.153],[-.117,.123,.158],[-.176,.127,.155],[-.18,.126,.151]],.037,s*.091);
   cut(thigh,dusk,[[-.156,.13,.161],[-.172,.131,.161]],.028,s*.091);
   oval(calf,coal,0,0,0,.082,.086,.09);
   oval(calf,linen,0,-.016,-.046,.078,.108,.057);
   cut(calf,ink,[[.02,.077,.082],[-.064,.082,.09],[-.122,.089,.091],[-.148,.078,.08],[-.182,.085,.084],[-.249,.067,.066]],.067);
   cut(calf,hide,[[-.149,.085,.091],[-.164,.093,.099],[-.212,.087,.095],[-.346,.065,.075],[-.385,.073,.083],[-.438,.065,.067]],.024);
   for(const y of [-.184,-.236,-.349]){
     const r=y<-.3?.074:.091;
     cut(calf,y===-.236?rope:saddle,[[y,r,r+.009],[y-.023,r+.001,r+.009]],.016,s*.036);
     box(calf,brass,s*r,y-.011,0,.011,.029,.037)
   }
   cut(foot,hide,[[.085,.067,.071],[.018,.074,.078,-.012],[-.014,.082,.139,-.06],[-.041,.084,.156,-.073],[-.067,.085,.157,-.075]],.014);
   cut(foot,sole,[[-.06,.086,.163,-.075],[-.078,.089,.163,-.075],[-.092,.085,.157,-.075],[-.092,.002,.002,-.068]],.004);
   for(let i=0;i<4;i++)box(foot,rope,0,.029-i*.012,-.087-i*.019,.106,.01,.011,.15,0,i%2?.059:-.059);
   const arm=group(body,s*.202,.511),elbow=group(arm,0,-.301),hand=group(elbow,0,-.254);
   cut(arm,linen,[[.06,.018,.021],[.031,.079,.077],[-.04,.096,.104],[-.137,.084,.079],[-.213,.089,.087],[-.246,.074,.082],[-.29,.081,.082],[-.314,.055,.058]],.048);
   cut(arm,dusk,[[-.142,.09,.089],[-.167,.091,.087],[-.184,.087,.083]],.044);
   oval(elbow,ink,0,0,0,.074,.079,.078);
   cut(elbow,coal,[[.017,.071,.075],[-.053,.079,.079],[-.111,.07,.071],[-.164,.062,.058],[-.245,.048,.053]],.071);
   cut(elbow,hide,[[-.087,.079,.08],[-.099,.081,.078],[-.201,.061,.067],[-.232,.063,.069],[-.247,.058,.057]],.023);
   for(const y of [-.104,-.207]){
     const r=y<-.2?.065:.081;
     cut(elbow,rope,[[y,r,r],[y-.018,r,r]],.019);
     box(elbow,brass,s*r,y-.01,0,.01,.029,.024)
   }
   oval(hand,hide,0,-.047,0,.051,.077,.063);
   for(let i=0;i<4;i++)oval(hand,hide,0,-.101+.008*abs(i-2),-.043+.026*i,.034,.046,.018,-.121);
   oval(hand,saddle,-s*.032,-.048,-.055,.023,.051,.025,.46);
   return {s,thigh,calf,foot,arm,elbow,hand}
 });
 // A waxed courier bag, a strapped field roll and a tiny enamel dot mark.
 const pack=group(body,.075,.184,.198);
 box(pack,hide,0,0,0,.278,.199,.103);
 box(pack,saddle,0,.033,.044,.286,.118,.052);
 box(pack,rope,0,.09,.051,.281,.007,.056);
 for(let i=0;i<16;i++)box(pack,rope,-.129+i*.017,.071,.071,.008,.004,.002);
 for(const s of [-1,1]){
   box(pack,hide,s*.096,.013,.074,.03,.178,.013);
   box(pack,brass,s*.096,-.027,.086,.041,.037,.009);
   box(pack,hide,s*.096,-.026,.091,.026,.019,.005)
 }
 box(pack,ivory,0,.024,.072,.089,.069,.009);
 for(const [x,y] of [[0,0],[0,1],[0,2],[1,1],[2,0],[2,2],[2,3],[2,4],[3,3],[4,2],[4,3],[4,4]])
   box(pack,0x97301a,.014*(x-2),.024+.012*(2-y),.08,.008,.008,.003);
 oval(pack,rope,0,.129,.014,.186,.046,.054);
 for(const s of [-1,1]){
   box(pack,hide,s*.102,.133,.021,.031,.084,.106);
   box(pack,brass,s*.102,.148,.078,.026,.022,.007)
 }
 // Flush the rigid rig before adding independent wind-driven cloth.
 for(const [joint,materials] of batches)for(const [finish,b] of materials){
   const g=new T.BufferGeometry();
   for(const [k,v] of [['position',b.p],['color',b.rgb],['normal',b.n]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
   g.setIndex(b.index);mesh(joint,g,finish)
 }
 batches.clear();cube.dispose();sphere.dispose();
 const cape=clothPanel(body,cloth,60,28,(c,u,v,i,j)=>{
   c.setHex(j===27||i===1||i===59?rope:j===25?0x685044:0x392f31);
   c.multiplyScalar((.56+.75*v)*(.93+.18*cos(u*69+v*1.1))*(j===28?.71:1))
 });
 const mantle=clothPanel(body,cloth,48,12,(c,u,v,i,j)=>{
   c.setHex(j===12?rope:0x52403c);c.multiplyScalar(.95+.15*sin(72*u)-.13*v)
 });
 const strap=clothPanel(body,cloth,4,21,(c,u)=>c.setHex(u===.25||u===.75?rope:hide));
 const chest=clothPanel(body,cloth,6,21,(c,u)=>c.setHex(u===0||u===1?rope:hide));
 chest((p,i,u,v)=>{
   const x=-.178+.305*v+(u-.5)*.056;
   p.setXYZ(i,x,.546-.387*v,-.089-.077*sin(PI*v)-.019*v)
 });
 const tails=[0,1].map(k=>clothPanel(head,scarf,42,8,(c,u,v,i,j)=>{
   c.setHex(i===39||i===36?0xe3833b:k?0xbb270d:0xe52d0c);
   c.multiplyScalar((.94+.18*sin(12*v+4*u))*(j===0||j===8?.6:1))
 }));
 const contacts=legs.map(({s})=>({side:s,plant:false,impact:false,weight:0,x:0,z:0,ux:0,uz:-1}));
 const ribbons=lunar&&[lunarSilk(T,false),lunarSilk(T,true)];
 let settle=0;
 const previous=new T.Vector3();
 let cycle=0,speed=0,air=0,touch=0,drift=0,previousYaw=null,wasUp=false;
 function update(dt,t,pace,alt=0,v=0,shelter=0){
   const smooth=n=>1-exp(-dt*n);
   const delta=previousYaw===null?0:root.rotation.y-previousYaw;previousYaw=root.rotation.y;
   drift+=(clamp(atan2(sin(delta),cos(delta))/max(.001,dt),-4,4)*.25-drift)*smooth(6);
   const gap=hypot(root.position.x-previous.x,root.position.z-previous.z);
   previous.copy(root.position);
   const moving=dt>0&&gap<dt*10.5&&gap>.0001;
   const rate=moving?min(abs(pace),gap/dt):0;
   const resting=speed<=.2;
   speed+=(rate-speed)*smooth(15);
   const up=alt>.001||v>0;
   const landing=wasUp&&!up;
   if(landing)touch=1;
   wasUp=up;touch*=exp(-dt*9);
   air+=((up?1:0)-air)*smooth(up?13:19);
   const run=clamp((speed-1.93)/5.3),walking=clamp(speed/1.55),stride=1.22+.282*speed;
   const travelled=moving?gap:0;
   cycle=(cycle+travelled/stride*(1-air))%1;
   const a=cycle*tau,beat=walking*(1-air),sway=beat*sin(a+.18);
   const breath=still?0:sin(t*1.74);
   const {x:px,y:py,z:pz}=root.position,ux=-sin(root.rotation.y),uz=-cos(root.rotation.y);
   // Use the rendered facets at the edge of a dune. The analytic sand curve
   // can be several centimetres higher than the actual triangle there.
   const floor=surfaceY(px,pz);
   if(dt&&abs(py-floor)<1.2)root.position.y=floor+alt;
   const base=.925-.073*run-.073*touch+.009*breath*(1-walking)-beat*(.015+.031*run)*cos(a*2-.94);
   let sink=0;
   for(const contact of contacts){
     const s=contact.side,p=(cycle+(s<0?.5:0))%1,stance=min(.584,.821/stride);
     const f=clamp((p-stance)/(1-stance)),lift=sin(PI*f);
     let z=beat*.5*stance*stride*(p<stance?2*p/stance-1:cos(PI*f))
       +(1-walking)*s*.055+air*(s===1?-.284:.192);
     const planted=!up&&(p<stance||!moving||landing);
     const feetX=px-.123*s*uz+ux*(.075-z),feetZ=pz+.123*s*ux+uz*(.075-z);
     // Follow the weight transfer, not the little bit of motion left
     // after release. During double support only the leading boot lands.
     const plant=planted&&rate>.2&&speed>.2&&(!contact.plant||resting&&p<.5);
     contact.impact=landing||plant;
     contact.weight=landing?1.49:.68+.5*run;
     // Keep the sole fixed for the stance portion, including during a turn.
     if(!planted||!contact.plant||!moving||plant||hypot(feetX-contact.x,feetZ-contact.z)>.17){
       contact.x=feetX;contact.z=feetZ;contact.ux=ux;contact.uz=uz
     }else z=.075-((contact.x-px)*ux+(contact.z-pz)*uz);
     contact.plant=planted;
     const ground=surfaceY(contact.x,contact.z);
     const level=clamp(ground-floor,-.34,.34);
     const incline=Math.atan((surfaceY(contact.x+.089*ux,contact.z+.089*uz)-ground)/.089);
     const roll=Math.atan((surfaceY(contact.x-.089*uz,contact.z+.089*ux)-ground)/.089);
     const anchor=.091+level-.075*sin(incline);
     contact.pitch=clamp(incline,-.65,.65)*(1-air);
     contact.roll=clamp(roll,-.51,.51)*(1-air);
     contact.zLocal=z;contact.lift=lift;
     contact.offset=anchor+beat*lift*(.134+.215*run)*(1+.3*cos(PI*f))+air*(s===1?.263:.142);
     if(planted)sink=min(sink,contact.offset+Math.sqrt(max(.04,.879**2-z*z))-base)
   }
   settle+=(max(-.26,sink)-settle)*smooth(sink<settle?36:15);
   const rise=base+settle;
   body.position.set(.019*sway,rise,0);
   body.rotation.set(-.043-.198*run-.115*touch-.044*air+.007*breath,.135*sway+.084*drift,.039*sway+.073*drift);
   head.rotation.set(.051+.147*run+.083*touch-.045*air,-.081*sway+(still?0:.109*sin(t*.58)*(1-walking))+.145*drift,-.023*sway);
   for(let i=0;i<legs.length;i++){
     const {s,thigh,calf,foot,arm,elbow,hand}=legs[i];
     const {zLocal:z,lift,offset,pitch,roll}=contacts[i],y=rise-offset;
     const reach=clamp(hypot(y,z),.071,.8799),upper=.444,lower=.436;
     const thighBend=acos(clamp((reach**2+upper**2-lower**2)/(2*reach*upper),-1,1));
     const knee=acos(clamp((upper**2+lower**2-reach**2)/(2*upper*lower),-1,1));
     thigh.position.y=rise;thigh.position.x=s*.099+.012*sway;
     thigh.rotation.set(atan2(-z,y)+thighBend,-s*.044,s*(.034+air*.087));
     calf.rotation.x=knee-PI;
     foot.rotation.z=roll-.034*s;
     foot.rotation.x=pitch-thigh.rotation.x-calf.rotation.x-(.58+.63*run)*beat*lift-.51*air;
     arm.rotation.set(-.147-.178*run-s*beat*(.382+run*.394)*cos(a+.245)-s*.36*air,.047*s*sway,s*(.13+.067*run+.329*air+.008*breath));
     elbow.rotation.x=.296+.944*run+.29*air+.029*breath;
     hand.rotation.x=.08+.127*run
   }
   const gust=lunar?2*sway+air:still?0:t*3.73;
   const wind=lunar?0:still?.08:.092*sin(t*1.12)+.061*cos(t*2.48);
   cape((p,i,u,v)=>{
     const arc=(u-.5)*(4.54-v*1.52),flare=v*v;
     const wave=sin(u*9.4-4.3*v+gust);
     const ripple=1+(.051+.018*v)*sin(10*arc+v*1.3+.66*wave)+.025*sin(19*arc+v);
     const w=.173+.234*v+.052*sin(PI*2*v)*exp(-v*2.5);
     const x=w*ripple*sin(arc)+flare*(-.161+wind*.47+drift*.281);
     const hem=.073*sin(8*u+.66)+.021*wave+.022*sin(18*u)-.013*sin(PI*u)+.016*sin(u*36.2);
     const y=.546-v*(1.092-.184*run-.118*air-.121*walking)+flare*(hem+.029*wind-.014*v);
     const z=(.127+.177*v)*ripple*cos(arc)+flare*(.216+.262*run+.08*wave+.111*air+.069*sway);
     p.setXYZ(i,x,y,z)
   });
   mantle((p,i,u,v)=>{
     const arc=(u-.5)*(5.73-1.29*v);
     const fold=1+.057*sin(12*arc+2*v+.16*wind)+.021*cos(21*arc+v);
     const drop=.225+.036*cos(arc*2)-.066*abs(sin(arc))+.052*sin(arc);
     p.setXYZ(i,(.117+.223*sin(1.698*v))*fold*sin(arc),
       .611-v*drop+v*v*(.024*sin(arc*3.3)+.012*sin(gust+arc*4)),
       (.126+.047*v)*fold*cos(arc)+.026*v)
   });
   pack.position.set(.094+.016*sway,.152+.014*cos(a*2)*beat,.251+.042*run+.015*sway);
   pack.rotation.set(.112+.069*run,.129*sway,-.143-.067*sway);
   strap((p,i,u,v)=>{
     const z=.035+.184*sin(min(1,v*2.82)*PI/2)+(pack.position.z-.207)*v*v;
     p.setXYZ(i,-.179+.257*v+(u-.5)*.057,.554-.345*v,z)
   });
   if(lunar){
     for(let i=0;i<2;i++){
       ribbons[i].step(dt,speed,v,atan2(sin(delta),cos(delta)),.31*run+.19*air,still||gap>1);
       tails[i](ribbons[i].vertex)
     }
     return
   }
   // Both tails start at the knot. The wind swings behind the runner as
   // speed rises. A small phase offset lets the two ends uncurl separately.
   for(let n=0;n<2;n++)tails[n]((p,i,u,v)=>{
     const phase=u*(n?7.13:8.83)-gust+n*1.42,k=v-.5;
     const twist=.74*sin(phase*.857+2*n)+.298*sin(phase*2.11);
     const width=(n?.079:.144)*(1-.278*u)*(.886+.114*sin(5*u));
     const length=(n?.833:1.443)*u,angle=.277+.891*run+.142*air+drift*.572;
     const x=-.091-length*cos(angle)+u*(.092*sin(phase*.66)+wind)+u**10*(.022*sin(14*v)+k*.086);
     const y=-.017-(n?.251:.154)*u-.36*shelter*u*u+.127*sin(phase)*u+.078*u*sin(.66*gust+u*3)+cos(twist)*k*width-.016*v*air;
     const z=.114+length*sin(angle)+.091*u*cos(phase*.83)+sin(twist)*k*width+.009*sin(v*9+phase);
     // At the lee of a doorway the cloth drops over the pack. A loose
     // end still lifts, but never stretches across the speaker's face.
     const hang=shelter*(1-run),curve=min(1,u*4);
     p.setXYZ(i,x+hang*(-.091-.088*u+.044*u*sin(phase)+width*k*u-x),
       y+hang*(-.017-length*.93+.021*u*sin(phase)-y),
       z+hang*(.114+.223*curve+.061*u+.031*u*sin(phase)+sin(twist)*k*width-z))
   })
 }
 update(0,0,0);
 return {root,update,contacts}
}

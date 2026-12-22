import {kettleGrip} from './teaHands.js';
import {figure} from './cityHero.js';
import {buildNow} from './construct.js';
const {sin,cos,PI,atan2,exp,min,max}=Math;
const colours=[
 // Skin, hair, pressure suit, sun cape, lining, scarf.
 [0xb5784f,0x23171a,0x554039,0xd19a70,0x71432e,0xe3b580],
 [0x975438,0x221916,0x393435,0xb66b41,0x643c31,0x514139],
 [0xba7444,0x271c1a,0x44413b,0x815039,0x563b2f,0xcd8d53],
 [0x743b27,0x171219,0x63483c,0xf2c585,0x9e5a2f,0xf3c68a],
 [0x935b3b,0x35261d,0x53423b,0xbc8653,0x59352d,0xb69065]
];
const ink=0x1e181c,leather=0x543426,buckle=0xb18759,steel=0x807879;

// Taper each lock separately, with finer hairs breaking the outline.
// These strips live in the head batch, including the flyaways.
function windblown(T,{p,c,index},id){
 const elder=id===4,short=elder||id===2,n=short?106:240;
 const black=new T.Color(elder?0x463b37:id===2?0x130e10:0x201713);
 const gold=new T.Color(elder?0xada79a:id===2?0x533b30:0x796052),tint=new T.Color();
 for(let i=0;i<n;i++){
   const a=i*2.39996323,front=cos(a),side=sin(a);
   const f=max(0,front),thick=i%3!==0;
   const wiggle=sin(i*12.376),part=cos(i*4.781);
   const crown=short?0:f*f,temple=short?0:side*side;
   const flyaway=!short&&i%5===1;
   const low=.129+.058*front+.016*cos(2*a-.5)+.006*wiggle+.008*side+.012*crown-.024*temple+.032*f;
   const high=(elder?.254:short?.268:.283)+.009*part+.008*wiggle+(.014+.012*part+.015*wiggle)*crown+(flyaway?.023:0);
   const grey=elder?.38+.2*part:short?.039+.17*side*side*(1+wiggle):.17+.14*part+temple*(.22+.19*wiggle);
   const tilt=id===2?.48:-.34;
   for(let j=0;j<=8;j++){
     const u=j/8,fade=sin(u*PI),width=(flyaway?.001:thick?.0024:.0013)*(.024+fade**.61);
     const push=(.94+.11*sin(PI*u)-.091*u+wiggle*.057+temple*.074)*(1.-u*u*(short?.815:.32));
     const sway=a+tilt*u+.086*sin(6*u+sin(9*a))+.13*part*u;
     const x=.114*sin(sway)*push+.014*wiggle*fade+.028*crown*u*u+(flyaway?.023*side*u:0);
     const y=low+(high-low)*u+(.002+.004*fade)*sin(i*7.83+u*5.1);
     const z=.016-.132*cos(sway)*push+.069*u*u*f-.011*crown*fade+(flyaway?.022*part*u:0);
     for(let l=-1;l<=1;l++){
       const k=p.length/3;
       p.push(x+l*width*cos(sway),y+(l?-.003:.001)*fade,z+l*width*sin(sway));
       tint.copy(black).lerp(gold,grey+(i%14===1?.38:0)+(short?0:.17*sin(7*a+2*u)+.08*sin(89*a))).multiplyScalar((l===0?1:.44)*(.56+.48*u+.15*sin(i+u*6)));
       c.push(tint.r,tint.g,tint.b);
       if(l>-1&&j)index.push(k-4,k-3,k,k-4,k,k-1)
     }
   }
 }
}

// The crown turns with the skull. The shoulder seam stays in the coat's
// frame. Blend between those two patterns along the bias of the cloth.
function headscarf(T,cloth,head,body,hood,wrap){
 const shape=(parent,range,key)=>{
   const mesh=parent.children.find(o=>o.material===cloth);
   const attr=mesh.geometry.attributes[key],start=range[0];
   const rest=attr.array.slice(start,range[1]);
   attr.setUsage(T.DynamicDrawUsage);
   return {rest,update(put){
     put(attr.array,start,rest);
     attr.clearUpdateRanges();attr.addUpdateRange(start,rest.length);attr.needsUpdate=true
   }}
 };
 const linen=shape(head,hood,'position'),normal=shape(head,hood,'normal');
 const dye=shape(body,wrap,'color'),neck=shape(body,wrap,'position');
 const v=new T.Vector3(),q=new T.Quaternion(),weight=new Float32Array(linen.rest.length/3);
 for(let i=0;i<weight.length;i++)weight[i]=T.MathUtils.smoothstep(.128-linen.rest[3*i+1],0,.27);
 let trail=0;
 return (dt,t)=>{
   q.copy(head.quaternion).invert();
   const turn=head.rotation.y;
   trail+=(turn-trail)*(1-exp(-dt*8));
   const breeze=.006*sin(t*2.36)+.004*sin(t*3.72+.74);
   linen.update((p,at,base)=>{
     for(let i=0;i<base.length;i+=3){
       const w=weight[i/3];
       if(!w)continue;
       v.fromArray(base,i).multiply(head.scale).applyQuaternion(q).divide(head.scale);
       const tug=4*w*(1-w);
       p[at+i]=base[i]+w*(v.x-base[i])+tug*(breeze+.024*(turn-trail));
       p[at+i+1]=base[i+1]+w*(v.y-base[i+1]);
       p[at+i+2]=base[i+2]+w*(v.z-base[i+2])-.008*tug*turn
     }
   });
   normal.update((p,at,base)=>{
     for(let i=0;i<base.length;i+=3){
       const w=weight[i/3];
       if(!w)continue;
       v.fromArray(base,i).applyQuaternion(q);
       p[at+i]=base[i]+w*(v.x-base[i]);
       p[at+i+1]=base[i+1]+w*(v.y-base[i+1]);
       p[at+i+2]=base[i+2]+w*(v.z-base[i+2])
     }
   });
   // A soft chin shadow crosses the upper folds as she turns. The
   // wound linen gathers on the side she turns towards.
   const lean=sin(trail),chin=-.126*sin(turn),nod=min(0,head.rotation.x)*.171,height=.595+nod;
   const front=neck.rest;
   dye.update((p,at,base)=>{
     for(let i=0;i<base.length;i+=3){
       const d=(front[i]-chin)*6.23;
       const level=T.MathUtils.smoothstep(front[i+1],height-.13,height+.02);
       const shade=1-level*(.28+.47*max(0,1-d*d));
       p[at+i]=base[i]*shade;p[at+i+1]=base[i+1]*shade;p[at+i+2]=base[i+2]*shade
     }
   });
   neck.update((p,at,base)=>{
     for(let i=0;i<base.length;i+=3){
       const w=T.MathUtils.smoothstep(base[i+1],.46,.64);
       p[at+i]=base[i]+lean*base[i+2]*.14*w;
       const under=max(0,1-19*(base[i]-chin)**2)*T.MathUtils.smoothstep(-base[i+2],-.056,.051);
       p[at+i+1]=base[i+1]+(lean*base[i]*.107+nod*under)*w;
       p[at+i+2]=base[i+2]-lean*base[i]*.14*w
     }
   })
 }
}

// The port travellers and the two cliff communities use the same gait.
export function villager(...args){return buildNow(buildVillager(...args))}
export function* buildVillager(T,id,wrapped=false,dispatcher=false,cast){
 const [skin,hair,suit,coat,hide,scarf]=dispatcher?[0x944c33,0x271b1b,0x303842,0x476263,0x7a4431,0xb3632c]:colours[id],slim=id===0||id===3;
 const style=wrapped?'bald':dispatcher?'bun':cast?['tucked','ridge','field','bun','crop'][id]:['bald','curl','bun','bun','wave'][id];
 const {root,body,head,eyes,cut,oval,box,joint,solid,finish,batches}=figure(T,{
   skin,hair:cast&&id===4?0x645b52:hair,style,slim,trim:hide,
   cast:wrapped?null:cast,face:dispatcher?5:id,spice:!dispatcher,beard:id===1,swept:!dispatcher
 },!wrapped);
 const fittings=joint(head);
 let hood,collar;
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.309,metalness:.49});
 metal.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 r=reflect(-normalize(vViewPosition),normal);
     float band=pow(max(0.,cos(r.x*8.)),9.);
     outgoingLight+=diffuseColor.rgb*(.16+.56*max(0.,r.y)+.79*band);
     #include <opaque_fragment>
   `)
 };
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
 cloth.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 fibre;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfibre=position;');
   s.fragmentShader='varying vec3 fibre;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=fract(floor(fibre*502.)*.1031);
     q+=dot(q,q.yzx+33.33);
     float yarn=fract((q.x+q.y)*q.z);
     float weave=sin(fibre.y*457.)*cos((fibre.z+fibre.x)*467.);
     float distanceFade=1.-smoothstep(1.7,6.,vViewPosition.z);
     float folds=sin(153.*fibre.y+19.*fibre.x+3.*sin(17.*fibre.z))*.5+.5;
     float weft=cos(1185.*fibre.y+21.*fibre.z)*sin(775.*(fibre.x+.72*fibre.z));
     float threads=1.-smoothstep(.001,.003,max(length(dFdx(fibre)),length(dFdy(fibre))));
     diffuseColor.rgb*=1.+(.31*(yarn-.5)+.062*weave+.117*weft*threads+.045*(folds-.53))*distanceFade;
   `).replace('#include <opaque_fragment>',`
     vec3 facing=inverseTransformDirection(normal,viewMatrix);
     float bounce=max(0.,dot(facing,normalize(vec3(-.68,.48,.59))));
     float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
     outgoingLight+=diffuseColor.rgb*(vec3(.041,.052,.063)+vec3(.289,.223,.154)*bounce);
     outgoingLight+=vec3(.058,.037,.023)*rim*(.42+.58*bounce);
     #include <opaque_fragment>
   `)
 };
 const lens=new T.MeshBasicMaterial({vertexColors:true});
 const tube=new T.CylinderGeometry(1,1,1,14);
 function pipe(node,tint,points,r){
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),max(10,points.length),r,5);
   solid(node,g,tint,0,0,0,1,1,1);g.dispose()
 }
 const cap=(node,tint,x,y,z,r,l,pitch=0,yaw=0,roll=0)=>solid(node,tube,tint,x,y,z,r,l,r,roll,pitch,yaw);
 if(wrapped){
   // Irregular woven bands follow the crown. A few lengths unravel at the temples.
   const wrap=id===4?0x887c53:id===3?0xc6996a:0x80684a;
   const braid=0xb6a77a,warp=0x9b895b,patina=0x8c8676;
   cut(head,wrap,[[.347,.004,.004],[.322,.081,.084],[.26,.142,.146],
     [.174,.154,.166],[.051,.156,.16],[-.069,.143,.135,.009]],.056,28);
   oval(head,wrap,0,.267,.003,.138,.101,.133);
   cut(head,wrap,[[.367,.003,.003],[.352,.086,.089],[.331,.116,.122],[.288,.13,.139],[.248,.145,.15]],.014,26);
   // Wrap the brow on alternating diagonals instead of stacking horizontal rings.
   const {p,c,index}=batches.get(head);
   for(let i=0;i<6;i++){
     const tint=new T.Color([warp,wrap,braid,warp,wrap,braid][i]);
     for(let k=0;k<=38;k++){
       const a=2*PI*k/38,r=.167-.002*i*i+.003*cos(a*11+i);
       const b=.185+.026*i+.006*sin(5*a-i*.73)+(i%2?-.039:.035)*sin(a);
       for(let j=0;j<3;j++){
         const radius=r+(j===1?.005:0)-j*.003*i;
         const light=j===0?.66:j===1?.98:.91,idx=p.length/3;
         p.push(sin(a)*radius,b+(j-1)*.021,cos(a)*(radius+.012));
         c.push(tint.r*light,tint.g*light,tint.b*light);
         if(j&&k)index.push(idx-4,idx-3,idx,idx-4,idx,idx-1)
       }
     }
   }
   for(let i=-9;i<=9;i++){
     const x=i*.013,z=-.175+.041*(i/9)**2,y=.169+.012*sin(i*25);
     pipe(head,i%3?wrap:braid,[[x,.194,z+.008],[x,y+.004,z-.006],[x+.007*sin(i),y-.011,z-.002]],.0022)
   }
   oval(head,leather,0,.033,-.136,.127,.127,.073);
   oval(head,0x352522,0,-.012,-.16,.086,.067,.054);
   const rim=new T.TorusGeometry(.024,.0041,7,22);
   for(const s of [-1,1]){
     oval(head,wrap,s*.139,.089,-.068,.038,.13,.08,.09*s);
     // An eye sits at the end of a long tube, set into a larger leather socket.
     const x=s*.069;
     oval(head,hide,x,.109,-.166,.045,.044,.041);
     cap(fittings,patina,x,.111,-.219,.0258,.104,PI*.5);
     for(const [i,z] of [-.188,-.205,-.253,-.269].entries()){
       solid(fittings,rim,i>1?0xd8d5c7:steel,x,.111,z,1,1,1)
     }
     cap(head,0x0a080a,x,.111,-.271,.0197,.004,PI*.5);
     cap(fittings,0xafa99d,s*.113,.033,-.183,.014,.081,1.291,-s*.343);
     cap(head,ink,s*.117,.021,-.222,.007,.007,1.291,-s*.343);
     for(let j=0;j<2;j++)cap(fittings,patina,s*(.083+j*.052),.334-j*.049,-.043,.008,.089,0,0,-s*(.591+j*.343));
     pipe(head,0x84553d,[[s*.009,.071,-.201],[s*.054,.045,-.21],[s*.083,-.024,-.196],[s*.111,-.068,-.117]],.011);
     pipe(fittings,patina,[[s*.149,.02,-.114],[s*.169,-.066,-.104],[s*.148,-.132,-.176],[s*.057,-.154,-.161]],.004);
     for(let j=0;j<7;j++)pipe(head,j%3?warp:braid,[[s*(.115+.004*j),.151,-.104],[s*(.14+.002*j),.096,-.134+.005*j],[s*(.131+.006*j),.027-j*.01,-.109],[s*(.162+.02*sin(j)),.001-j*.011,-.09]],.0023+.00046*j)
   }
   rim.dispose();
   cap(head,0x895b3d,0,.002,-.212,.042,.032,PI*.5);
   cap(fittings,patina,0,.002,-.23,.035,.012,PI*.5);
   cap(head,ink,0,.002,-.237,.029,.004,PI*.5);
   for(let i=-2;i<=2;i++)box(fittings,0xcdbea1,i*.01,.002,-.24,.004,i%2?.043:i===0?.049:.03,.007);
   cap(fittings,steel,0,-.134,-.164,.032,.136,0,0,PI/2);
   eyes.visible=false
 }else{
   // Blue-within-blue eyes, dark lash lines and an individual weathered hairline.
   const silver=id===1?0x565152:0x503729;
   if(cast&&[1,2,4].includes(id))windblown(T,batches.get(head),id);
   if(cast&&id===3)for(const s of [-1,1])for(let k=0;k<6;k++){
     const x=.066+.015*k;
     pipe(head,k%3?hair:0x38221d,[[s*.041,.242,.071],[s*x,.191,.109],[s*(x+.004),.067,.114],[s*(.117+.012*k),-.061,.098],[s*(.125+.01*k),-.165,.061]],.012)
   }
   // Replace the street model's entire eye surface, including the whites.
   batches.set(eyes,{p:[],c:[],index:[]});
   if(!cast)for(const s of [-1,1]){
     const x=.046*s;
     oval(eyes,ink,x,.001,-.117,.024,.009,.007,.075*s,0,-s*.39);
     oval(eyes,0x193262,x,-.001,-.121,.021,.007,.006,.051*s,0,-s*.39);
     oval(eyes,0x31588e,x,-.002,-.124,.017,.005,.006,.064*s,0,-s*.39);
     oval(eyes,0x477db2,x,-.003,-.127,.009,.005,.005,.046*s,0,-s*.39);
     oval(eyes,0x0d2447,x*.969,-.001,-.131,.005,.006,.003);
     oval(eyes,0xc2edff,x*.969-.003,.002,-.134,.002,.0018,.001);
     pipe(head,new T.Color(skin).multiplyScalar(.62),[[s*.019,.125,-.123],[s*.047,.13,-.115],[s*.072,.124,-.096]],.0018);
     pipe(head,hair,[[s*.018,.143,-.129],[s*.041,.153,-.119],[s*.071,.15,-.101],[s*.088,.143,-.078]],slim?.0049:.0073);
     oval(head,hide,s*.019,.079,-.139,.005,.003,.005);
     if(id===1||id===2||id===4){
       const length=id===1?.036:id===2?.011:.019;
       for(let k=0;k<8;k++){
         const u=k/7;
         oval(head,id===1?0x5c5956:k===5?silver:hair,s*(.006+.085*u),.012+.039*u*u,-.112+.069*u*u,.025,length+.009,.023,.41*s,.035,-s*.57);
         if(id===1)for(let j=0;j<4;j++){
           const v=(k+j*.241)/7,r=cos(19*k+7*j);
           const dye=[0x514f52,0x666364,0x8a8580,0x716e6b][(j+3*k)%4];
           oval(head,dye,s*(.003+.094*v),.006+.041*v*v+.004*r,-.132+.061*v*v+.003*r,.005,.025+.006*r,.0045,s*(.081+.142*r),.045,-s*.44)
         }
       }
       oval(head,id===1?0x56514e:hair,s*.022,.061,-.128,.025,.009,.009,-s*.237)
     }
     if(id===1||id===4){
       for(let k=0;k<11;k++){
         const x=s*(k/10*.102);
         oval(head,k%5?hair:silver,x,.261-.044*(k/10)**2+.009*sin(k*3),-.068+.023*sin(k*.793),.025,.042+.008*cos(k),.038,.441+.372*sin(k*3),.381)
       }
       if(id===1){
         oval(head,0x525052,s*.095,.172,-.046,.014,.073,.028,-s*.282);
         for(let k=0;k<4;k++)oval(head,0x585454,s*(.04+.014*k),.034+.003*k,-.106+.006*k,.018,.026,.018,s*.348)
       }
     }
     if(id===3||id===2||dispatcher){
       for(let k=0;k<6;k++){
         const u=k/5;
         pipe(head,k%3?hair:silver,[[s*(.013+u*.074),.221-.038*u,-.101+.046*u],[s*(.041+.071*u),.266-.062*u,-.043],[s*(.037+.086*u),.268-.081*u,.064],[s*.038,.232,.154]],.011);
         if(id===3)pipe(head,hair,[[s*.052,.23,.138],[s*(.089+.014*k),.13,.179],[s*(.112+.014*k),-.053,.152],[s*(.16+.01*k),-.139,.19]],.018)
       }
     }
   }
   if(id===1){
     if(!cast)cut(head,0x625c59,[[.027,.047,.021,-.111],[.018,.071,.043,-.085],[-.019,.067,.047,-.081],[-.039,.029,.032,-.074],[-.041,.003,.005,-.073]],.052,18);
     pipe(head,ink,[[.009,.079,-.145],[.026,.074,-.148],[.059,.069,-.127],[.099,.063,-.083],[.116,.047,-.035],[.132,-.073,-.012],[.119,-.149,-.064]],.0041);
     cap(fittings,steel,.024,.075,-.147,.0048,.014,0,0,1.28);
     cap(fittings,0xa69c84,.128,-.018,-.019,.007,.032,0,0,.126)
   }
   if(dispatcher){
     // Radio cans and an offset copper mic identify the flight crew.
     pipe(fittings,leather,[[-.132,.131,0],[-.128,.241,.018],[0,.294,.034],[.116,.246,.025],[.13,.146,0]],.018);
     for(const s of [-1,1]){
       oval(head,ink,s*.136,.112,0,.039,.071,.059);
       oval(fittings,0xa57547,s*.151,.12,-.002,.029,.054,.049);
       oval(fittings,steel,s*.171,.12,-.002,.014,.039,.032)
     }
     pipe(fittings,ink,[[.161,.103,-.01],[.146,.042,-.053],[.123,.049,-.116],[.052,.038,-.151]],.005);
     oval(head,ink,.043,.039,-.149,.024,.011,.012)
   }else if(id===0){
     // One piece of linen from the brow to the nape, with a rolled hem.
     if(!cast)cut(head,hair,[[.262,.018,.031,.013],[.247,.072,.088,.019],[.208,.108,.122,.008],[.193,.114,.119,.013],[.171,.11,.105,.032]],.018,27);
     const {p,c,index}=batches.get(head),dye=new T.Color(0xd8a56d),n=80,hem=[];
     hood=[p.length];
     for(let j=0;j<=27;j++){
       const t=j/27,drop=max(0,(t-.53)/.47)**2;
       for(let k=0;k<=n;k++){
         const f=k/n*2-1,a=f*1.49,b=Math.abs(f),tail=b**6;
         const ridge=.004*sin(8*a-3*t)+.008*cos(13*a+t*4)+.004*sin(23*a-7*t);
         const fold=(.28+.72*b)*ridge+.0025*cos(a*4.5-t)+.0018*cos(t*26-5*a);
         // Gather the two free ends under the scarf, far enough back
         // that a turn of the head doesn't lift the binding off the neck.
         const tuck=T.MathUtils.smoothstep(b,.823,.985)*(1-t)**3;
         const x=(.162+fold+.042*tail+.038*drop-(.059+.014*f)*tuck)*sin(a)+.014*sin(t*6+.7)*b+.017*tail;
         const y=.119+(.171+.025*sin(t*4.1))*cos(a)-.311*tail-.428*drop*(1-.88*tail)+fold+.019*f;
         const z=-.174+.393*t+.065*b-.073*tail*t-.052*drop+.013*sin(3*a+2*t)+.068*tuck;
         const i=p.length/3;
         p.push(x,y,z);
         const l=(.81+15*ridge-.29*b-.21*drop)*(j===1?.38:j===2?1.09:j===3?.63:1);
         c.push(dye.r*l,dye.g*l,dye.b*l);
         if(j&&k)index.push(i-n-2,i-1,i,i-n-2,i,i-n-1);
         if(!j)hem.push([x,y,z])
       }
     }
     pipe(head,0xa66b41,hem,.0043);
     // Space the stitches by length along the binding, including the folds.
     const seam=new T.CatmullRomCurve3(hem.map(v=>new T.Vector3(...v)));
     const count=Math.ceil(seam.getLength()/.012);
     for(let i=1;i<count;i++){
       const stitch=p.length/3;
       for(const j of [0,.54]){
         const u=(i+j)/count,v=seam.getPointAt(u),d=seam.getTangentAt(u);
         const x=.00138*d.y,y=.00138*d.x;
         p.push(v.x-x,v.y+y,v.z-.0045,v.x+x,v.y-y,v.z-.0045);
         c.push(.56,.29,.142,.56,.29,.142)
       }
       index.push(stitch,stitch+1,stitch+3,stitch,stitch+3,stitch+2)
     }
     hood.push(p.length);
     // Fine loose hairs, tapered at the ends and swept behind the ear.
     for(const s of [-1,1])for(let i=0;i<31;i++){
       const a=i*4.78+s,u=cos(i*2.38),h=.117+.061*sin(a)+.015*u;
       for(let k=0;k<=10;k++){
         const v=.1*k,bend=sin(v*PI);
         const x=s*(.071+.044*sin(v*2.04)+.007*u+.004*sin(a+v*6));
         const z=-.083+.041*v+.015*u+.008*cos(v*8+a);
         const y=.204-h*v;
         const w=(.002+.0016*sin(a))*(1-v*v);
         const j=p.length/3;
         p.push(x-w,y,z-.44*w,x+w,y,z+.44*w);
         const value=(.024+.011*u+.017*bend)*(1+.41*sin(a+v*7));
         c.push(value,value*.65,value*.49,value*.38,value*.24,value*.2);
         if(k)index.push(j-2,j-1,j,j,j-1,j+1)
       }
     }
   }
 }
 // The stitched hood and the fitted kettle hand are the two most
 // expensive pieces of Ama's costume. Leave room for input between them.
 if(!id&&!dispatcher&&!wrapped)yield;
 const outer=wrapped?0xbaa378:coat;
 if(!wrapped){
   // Keep the jaw's shadow on the throat as the head turns under the sun.
   const throat=new T.Color(skin).multiplyScalar(hood?.39:.63);
   const shade=throat.clone().multiplyScalar(.45);
   cut(body,throat,[[.743,.046,.043,0,0,shade],[.714,.057,.051,0,0,shade],
     [.679,.056,.063,-.003,0,shade],[.649,.06,.067,-.005],[.623,.068,.074,0,0,shade],
     [.601,.081,.08,0,0,shade],[.567,.097,.097]],.003,28)
 }
 cut(body,suit,[[.641,.098,.09],[.571,.134,.117],[.522,.218,.128],[.396,.217,.142],[.204,.175,.122],[-.087,.176,.118]],.022,18);
 // A loose cape rolls over the shoulders and flares clear of the walking feet.
 const cape=joint(body,0,.502,.055),{p,c,index}=batches.get(cape);
 const length=wrapped?1.21:[.97,.641,.997,.73,.803][id];
 const dye=new T.Color(outer),n=29;
 for(let j=0;j<=9;j++){
   const t=j/9;
   for(let k=0;k<=n;k++){
     const f=k/n*2-1,w=.301+.098*t,b=.101+.034*t+.016*sin(29*f+t*3.371)+.026*cos(f*12+t);
     const start=p.length/3,level=-t*length+.058*cos(f*9)*t*t+.022*sin(f*22);
     p.push(w*f,level,b+.166*t-(wrapped?.208:.156)*f*f);
     const light=.81+.169*sin(29*f+t*3.371)-.131*t;
     c.push(dye.r*light,dye.g*light,dye.b*light);
     if(j&&k)index.push(start-n-2,start-1,start,start-n-2,start,start-n-1)
   }
 }
 for(const s of [-1,1]){
   if(!wrapped){
     pipe(body,leather,[[s*.152,.52,hood?-.044:-.145],[s*.21,.401,hood?-.061:-.093],[s*.197,.292,-.078],[s*.175,.178,-.036]],.015);
     oval(body,suit,s*.086,.427,-.115,.122,.096,.055,s*.172);
     for(let i=0;i<5;i++){
       const y=.468-i*.029;
       pipe(body,i%2?0x403332:hide,[[s*.031,y-.042,-.17],[s*.057,y,-.18],[s*.113,y+.018,-.172],[s*.177,y+.019,hood?-.098:-.132]],.008);
     }
     pipe(body,ink,[[s*.198,.507,-.062],[s*.139,.296,-.114],[s*.059,.219,-.137],[s*.064,.104,-.142]],.012);
     for(let j=0;j<4;j++)box(body,suit,s*.069,.28-.048*j,-.134,.121,.043,.043,.179*s);
     for(let j=0;j<6;j++)box(body,ink,s*.137,.366-j*.032,-.082,.086,.012,.086,.283*s);
     pipe(body,steel,[[s*.047,.464,-.181],[s*.021,.371,-.178],[s*.012,.258,-.165],[s*.009,.13,-.156]],.007)
   }else{
     box(body,leather,s*.012,.297,-.179,.083,.616,.041,s*.734);
     for(let j=0;j<4;j++){
       const x=s*(-.131+.086*j),y=.465-.101*j;
       box(body,hide,x,y,-.194,.084,.089,.049,s*.716);
       box(body,buckle,x,y,-.221,.039,.018,.012,s*.716)
     }
   }
   if(wrapped)oval(body,outer,s*.264,.478,.036,.11,.093,.183,s*.11);
   pipe(body,outer,[[s*.168,.522,hood?-.041:-.107],[s*.243,.488,-.099],[s*.28,.333,-.074],[s*.299,.229,.023]],.037);
   box(body,leather,s*.154,.046,-.104,.109,.142,.115);
   box(body,buckle,s*.157,.068,-.17,.044,.022,.015)
 }
 if(wrapped)cut(body,outer,[[.589,.174,.12],[.479,.25,.159],[.147,.182,.144],[.006,.219,.172],[-.26,.262,.171],[-.67,.31,.186]],.068,28);
 cut(body,leather,[[.113,.191,.145],[.093,.218,.163],[.017,.221,.161],[.01,.205,.14]],.019,16);
 box(body,steel,0,.062,-.163,.094,.066,.028);
 box(body,buckle,0,.062,-.18,.064,.036,.015);
 // Stagger the folds around the neck. The inner edge sits under the chin.
 // The outer corner drops to the clasp on the left shoulder.
 if(!wrapped){
   const {p,c,index}=batches.get(body),n=68,linen=new T.Color(scarf);
   const hooded=!!hood;
   if(hooded)collar=[p.length];
   const hem=[];
   for(let i=0;i<=38;i++){
     const t=i/38;
     for(let j=0;j<n;j++){
       const a=2*PI*j/n,front=max(0,-cos(a));
       const wave=21*t+2.3*sin(a*2+id*.61+.98*t)+.65*cos(a*3-t*3);
       const fold=sin(wave)+.24*cos(wave*2+.87)+.17*sin(9*a+6*t+wave*.32)+.074*cos(17*a+t*11);
       const radius=.109+.119*t+.023*sin(PI*t)+.011*fold+.006*sin(3*a);
       const drape=t*(.119+.077*front+.046*sin(a+.28)+.016*sin(a*3+t*2));
       const y=.646+(hooded?.01+.02*front*(1-t):0)-.031*front-drape+.009*fold+.014*sin(a*2+t*4);
       const k=p.length/3,l=k+(j===n-1?1-n:1);
       const x=radius*sin(a),z=(.091+.104*t+.013*fold)*cos(a)-.014-(hooded?.033:.018)*front;
       p.push(x,y,z);
       if(i===38)hem.push([x,y,z]);
       const shade=(.61+.205*fold+.071*sin(a*6+t*9))*(.58+.42*min(1,t*5))*(i===36?.68:1);
       c.push(linen.r*shade,linen.g*shade,linen.b*shade);
       if(i)index.push(k-n,k,l,k-n,l,l-n)
     }
   }
   hem.push(hem[0]);pipe(body,new T.Color(scarf).multiplyScalar(.48),hem,.0036);
   if(hooded)collar.push(p.length);
   for(const s of [-1,1]){
     pipe(body,hide,[[s*.147,.542,hooded?-.074:-.129],[s*.187,.412,hooded?-.102:-.126],[s*.18,.291,-.129],[s*.154,.12,-.114]],.021);
     pipe(body,0x201816,[[s*.16,.535,hooded?-.067:-.132],[s*.198,.411,-.127],[s*.194,.287,-.13],[s*.164,.132,-.124]],.005);
     box(body,ink,s*.184,.364,-.128,.067,.088,.047,-s*.079);
     box(body,steel,s*.184,.365,-.153,.057,.068,.01,-s*.079);
     box(body,hide,s*.184,.364,-.16,.038,.042,.01,-s*.079);
     for(let j=0;j<5;j++)box(body,buckle,s*.185,.343+.009*j,-.167,.038,.0029,.005,-s*.079)
   }
 }else for(let i=0;i<4;i++)oval(body,i===1?hide:scarf,0,.541+i*.017,-.032,.269-.028*i,.058,.172-i*.009,(i%2?.184:-.11),.155);
 if(id||dispatcher||wrapped)for(let j=0;j<3;j++){
   const y=.641-j*.024;
   pipe(body,j===1?outer:scarf,[[-.225,y-.079,-.033],[-.161,y-(id===2?.161:.112),-.156],[-.018,y-(id===2?.183:.123),-.198],[.146,y-.084,-.176],[.22,y-.067,-.062]],.021-j*.002)
 }
 const limbs=[-1,1].map(s=>{
   const leg=joint(root,s*.103,.858),arm=joint(body,s*.253,.478),elbow=joint(arm,0,-.31);
   cut(leg,suit,[[.043,.076,.087],[-.087,.107,.103],[-.32,.086,.09],[-.49,.077,.083],[-.7,.064,.066]],.017);
   if(!id&&!wrapped&&!dispatcher){
     // Ama stands on the rug. The heel and the ball of the foot meet its pile.
     cut(leg,leather,[[-.491,.073,.082],[-.502,.091,.097,0,0,hide],[-.527,.093,.099],
       [-.581,.084,.095,.004],[-.654,.072,.081,.007],[-.693,.075,.086,.008,0,hide],
       [-.709,.069,.077,.008],[-.725,.074,.083,.007],[-.751,.071,.092,-.003],
       [-.774,.082,.119,-.03,0,hide],[-.783,.084,.14,-.049,-s*.003,hide],
       [-.8,.087,.15,-.055,-s*.004],[-.808,.086,.151,-.055,-s*.004]],.026,20);
     cut(leg,ink,[[-.802,.085,.149,-.055],[-.809,.092,.157,-.055,0,0x976039],
       [-.815,.093,.157,-.055,0,hide],[-.82,.094,.159,-.055],[-.835,.091,.155,-.053],
       [-.841,.082,.146,-.05],[-.841,0,0]],.005,20);
     for(let i=0;i<2;i++){
       const y=-.535-i*.113,r=.095-i*.013;
       cut(leg,ink,[[y,r-.012,r],[y-.004,r,r+.007],[y-.021,r,r+.007],[y-.024,r-.011,r]],.012,20);
       box(leg,buckle,s*(r-.019),y-.012,-r*.677,.034,.026,.012,0,0,-s*.76);
       box(leg,leather,s*(r-.015),y-.012,-r*.72,.022,.015,.008,0,0,-s*.76)
     }
     cut(leg,hide,[[-.35,.054,.022,-.066],[-.377,.079,.038,-.065],[-.434,.082,.053,-.062],
       [-.481,.065,.039,-.066],[-.506,.048,.019,-.07]],.014,16);
     for(let j=-1;j<=1;j++)pipe(leg,leather,[[-.061,-.426+j*.028,-.092],[0,-.436+j*.028,-.114+.007*j*j],[.061,-.426+j*.028,-.092]],.006)
   }else{
     cut(leg,leather,[[-.498,.084,.092],[-.523,.094,.091],[-.572,.088,.092],[-.761,.066,.082],[-.819,.085,.145,-.042],[-.848,.09,.158,-.047,0,ink]],.01);
     for(let j=0;j<4;j++)box(leg,ink,0,-.547-.062*j,-.072,.152,.018,.055);
     oval(leg,ink,0,-.428,-.057,.079,.083,.047);
     oval(leg,suit,0,-.428,-.081,.069,.067,.038);
   }
   if(wrapped)cut(leg,outer,[[-.049,.122,.134],[-.334,.139,.132],[-.678,.137,.133]],.046,16);
   const sleeve=wrapped?0xc4ad83:suit;
   cut(arm,sleeve,[[.053,.038,.052],[.018,.103,.114],[-.15,.086,.094],[-.266,.081,.088],[-.342,.069,.068]],.042);
   if(!wrapped){
     // Half mantle sewn over the suit. Break the edge into stacked hems
     // so a moving shoulder exposes cloth and stitching, not a ball joint.
     const dark=new T.Color(outer).multiplyScalar(.484);
     cut(arm,outer,[[.086,.029,.036,0,-s*.083],[.074,.089,.097,0,-s*.048],[.036,.114,.136,0,-s*.019],
       [-.019,.115,.149,0,s*.005],[-.064,.123,.137,0,s*.011],[-.091,.13,.137,0,s*.007],
       [-.104,.121,.141,0,s*.009,dark],[-.117,.127,.138,0,s*.009],[-.126,.121,.139,0,s*.007],
       [-.132,.122,.142,0,s*.01,scarf],[-.137,.093,.108]],.066,36);
     for(let k=0;k<3;k++){
       const i=k*.014;
       pipe(arm,k===1?hide:dark,[[s*(.059+i),-.114,-.092],[s*(.05+i),-.014,-.129],[s*(.028+i),.034,-.112],[-s*.027,.069,-.095],[-s*.113,.093,-.062]],.004)
     }
   }else oval(arm,hide,s*.026,-.036,.002,.107,.112,.116);
   if(!wrapped)for(let k=0;k<5;k++)cap(arm,k%2?ink:hide,0,-.146-k*.024,0,.091-k*.001,.013);
   cut(elbow,sleeve,[[.039,.028,.04],[.006,.081,.079],[-.155,.074,.078],[-.251,.057,.067]],.023);
   cut(elbow,leather,[[-.115,.079,.086],[-.16,.084,.081],[-.21,.076,.067],[-.238,.062,.067]],.014);
   for(let j=0;j<3;j++)box(elbow,ink,s*.067,-.149-.036*j,0,.022,.014,.108);
   if(!id&&!wrapped&&!dispatcher&&s<0){
     const wrist=joint(elbow,0,-.239);
     wrist.add(kettleGrip(T,cloth));wrist.name='Ama grip';
     return {s,arm,elbow,leg,wrist}
   }
   oval(elbow,ink,0,-.295,-.009,.048,.077,.058);
   for(let j=0;j<4;j++)oval(elbow,leather,-s*.008,-.346,-.051+.025*j,.033,.042,.018);
   oval(elbow,leather,-s*.034,-.287,-.067,.02,.038,.021);
   return {s,arm,elbow,leg}
 });
 tube.dispose();finish(node=>node===eyes?lens:node===fittings?metal:cloth);
 root.scale.setScalar([.975,1.085,1.02,.945,.998][id]);root.rotation.y=PI;
 let stride=0,walking=0,hello=0,spoken=0,shield=0;
 function pose(dt,t,pace,turn,attention,speech=0,dust=0){
   shield+=(dust-shield)*(1-exp(-dt*(dust>shield?12:3.6)));
   const delta=turn-root.rotation.y;
   const aim=atan2(sin(delta),cos(delta));
   root.rotation.y+=aim*(1-exp(-dt*4.7));
   // Let the gaze lead the shoulders. Follow the syllable with the jaw
   // and the longer phrase with the hands, leaving pauses between beats.
   spoken+=(speech-spoken)*(1-exp(-dt*(speech>spoken?12:5)));
   walking+=(min(1,pace/1.09)-walking)*(1-exp(-dt*10));
   hello+=(attention-hello)*(1-exp(-dt*4));
   stride+=dt*pace*4.21;
   body.position.y=.914+.024*walking*sin(2*stride)+.006*sin(t*2.31);
   body.rotation.set(-.052*walking,.11*walking*cos(stride),.019*sin(t*1.47));
   cape.rotation.set(-.041-.124*walking+.029*sin(t*2.13),.093*sin(t*2.06),.029*sin(t*1.37));
   const listen=hello*(1-spoken),beat=sin(t*3.26+2.1*id);
   body.rotation.y+=spoken*.12*beat;
   head.rotation.set(.027*sin(t*2.3)+.014*listen+.075*spoken*beat,.24*sin(t*.7)*(1-hello)-body.rotation.y+min(.49,max(-.49,aim))*.8,.042*sin(t*.8)+.087*listen*cos(t*.86));
   eyes.scale.y=1-.969*max(0,min(1,(sin(t*1.83)-.992)*148));
   for(const {s,arm,leg,elbow,wrist} of limbs){
     if(wrist){
       wrist.rotation.set(PI/2,.11,-.16);arm.rotation.y=elbow.rotation.y=0
     }
     const wave=walking*s*cos(stride),lead=s===(id%2?-1:1);
     const raise=lead?hello*.21+spoken*(.73+.39*beat):.13*hello+.28*spoken;
     leg.rotation.x=.347*wave;
     leg.position.y=.858-.042*wave*wave+.074*max(0,-s*sin(stride))*walking;
     arm.rotation.x=-.155-.291*wave+.38*raise;
     arm.rotation.z=s*(.13+.022*sin(t*1.58)+.39*raise);
     elbow.rotation.x=.342+.055*cos(t*2.17)+.94*raise;
     elbow.rotation.z=-s*(.104+.148*raise*sin(t*3.48))
   }
   if(shield>.004){
     // Keep the kettle hand free. Bring the other sleeve across the eyes
     // before the wave hits, then lower it after the last grit has passed.
     const {s,arm,elbow}=limbs[id%2?0:1],f=ease(shield*1.25);
     arm.rotation.x+=f*(1.42-arm.rotation.x);arm.rotation.z+=f*(s*.035-arm.rotation.z);
     elbow.rotation.x+=f*(1.93-elbow.rotation.x);elbow.rotation.z+=f*(-s*.68-elbow.rotation.z);
     body.rotation.x-=.18*f;body.position.y-=.067*f;
     head.rotation.x-=.13*f;head.rotation.y+=s*.29*f;
     cape.rotation.x-=shield*(.32+.065*sin(14*t));cape.rotation.z+=s*.16*f
   }
 }
 // Time the thought, then let the body carry the last gesture out
 // through a pause, a cut-off or a reply. The mouth follows audio only.
 let cue='',age=0,phrase=0,alarm=0;
 const ease=v=>{const u=min(1,max(0,v));return u*u*(3-2*u)};
 const beat=(start,end)=>ease((age-start)*3.6)*ease((end-age)*3.25)*phrase;
 function perform(dt,seconds,line,speech,disturbance,steady){
   if(seconds>=0){cue=line;age=seconds}
   phrase+=((seconds>=0?1:0)-phrase)*(1-exp(-dt*(seconds>=0?12:7)));
   alarm+=((disturbance||0)-alarm)*(1-exp(-dt*9));
   if(phrase<.001&&alarm<.002){head.talk?.(speech);return}
   let glance=0,pitch=0,emphasis=0,hand=0;
   const leads=text=>cue.startsWith(text);
   if(dispatcher){
     glance=leads('The ramp')?-.57*beat(0,1.29):.41*beat(.88,2.32);
     emphasis=beat(1.41,2.59);
     hand=leads('The ramp')?beat(.05,1.44):0
   }else if(id===0){
     if(leads('Rafi')){
       glance=.39*beat(1.21,2.15)-.47*beat(5.49,7.78);
       pitch=-.105*beat(2.7,3.92);
       emphasis=beat(2.56,4.02)+beat(5.79,7.59);
       hand=beat(5.62,7.77)
     }else if(leads('He filled')){
       pitch=-.32*beat(.03,1.79);emphasis=beat(2.38,3.89)+beat(4.44,6.41);
       glance=-.33*beat(.06,1.69);hand=beat(4.75,5.96)
     }else{
       pitch=-.197*beat(.12,1.01);emphasis=beat(1.34,2.51)
     }
   }else if(id===1){
     const sand=leads('Stand');
     glance=sand?.75*beat(.75,3.87):-.42*beat(1.62,2.77);
     pitch=sand?.092*beat(.96,3.86):-.096*beat(.26,1.03);
     emphasis=sand?beat(3.86,5.44):beat(2.56,3.83)
   }else if(id===2){
     const own=leads('I’ve got');
     glance=own?-.29*beat(1.57,3.84):.59*beat(1.51,2.66);
     pitch=own?-.461*beat(1.43,3.82):-.073*beat(.17,1.18);
     emphasis=beat(1.42,2.71)+beat(5.46,6.96);
     hand=own?0:beat(1.87,3.37)
   }else if(id===3){
     glance=.64*beat(1.36,2.85);pitch=-.084*beat(3.17,4.25);
     emphasis=beat(.46,1.51)+beat(4.53,6.24);hand=beat(.28,1.7)
   }else if(id===4&&!wrapped){
     const vane=leads('One turn');
     glance=vane?.53*beat(.06,1.76):-.35*beat(2.12,3.01);
     pitch=vane?.37*beat(.18,1.73):-.18*beat(2.75,4.89);
     emphasis=beat(2.57,3.73);hand=vane?beat(.12,1.84):0
   }
   glance=glance*(1-alarm)+alarm*.64;
   if(!steady){
     head.rotation.y+=glance*.78;
     head.rotation.x+=pitch+.046*emphasis-.103*alarm;
     head.rotation.z+=.074*emphasis*(id%2?-1:1);
     body.rotation.y+=glance*.19;body.position.y-=.02*alarm;
     const {arm,elbow}=limbs[id%2];
     arm.rotation.x+=hand*.64;arm.rotation.z+=(id%2?1:-1)*hand*.52;
     elbow.rotation.x+=hand*.61
   }
   if(head.express)head.express(dt,line,seconds,speech,emphasis+.69*alarm,steady?0:-glance*1.26);
   else head.talk?.(speech)
 }
 // Bend in shoulder space, then counter-rotate the wrist around the bail.
 // This way turning her face cannot pull the kettle out of her hand.
 const grip=limbs[0].wrist;
 const work=grip?{
   reach:new T.Vector3(),pole:new T.Vector3(),down:new T.Vector3(0,-1,0),
   upper:new T.Quaternion(),lower:new T.Quaternion(),twist:new T.Quaternion()
 }:null;
 function hold(bail,weight){
   if(!work||!weight)return;
   const {arm,elbow}=limbs[0],{reach,pole,down,upper,lower,twist}=work;
   head.rotation.order='YXZ';
   head.rotation.x-=.338*weight;head.rotation.y+=.742*weight;
   body.rotation.x-=.109*weight;
   reach.set(0,.039,-.075);
   body.worldToLocal(bail.localToWorld(reach)).sub(arm.position);
   const d=max(.073,min(.5489,reach.length()));
   const length=(.31**2-.239**2+d*d)/(2*d);
   reach.normalize();
   pole.set(-.79,-1,.33);
   pole.addScaledVector(reach,-pole.dot(reach)).normalize().multiplyScalar(Math.sqrt(max(0,.31**2-length**2)));
   pole.addScaledVector(reach,length);
   upper.setFromUnitVectors(down,pole.normalize());
   reach.multiplyScalar(d).addScaledVector(pole,-.31);
   lower.setFromUnitVectors(down,reach.normalize());
   arm.quaternion.slerp(upper,weight);
   elbow.quaternion.slerp(upper.invert().multiply(lower),weight);
   elbow.getWorldQuaternion(twist).invert().multiply(bail.getWorldQuaternion(lower));
   grip.quaternion.slerp(twist,weight)
 }
 const drape=hood?headscarf(T,cloth,head,body,hood,collar):null;
 return {root,body,pose,hold,perform,drape}
}

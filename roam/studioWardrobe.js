import {helix} from './portFaces.js';
const {PI,cos,sin,sqrt,max,min}=Math;
const tau=PI*2;
const ramp=x=>max(0,min(1,x));
const square=x=>x*x;

// Merge shaped locks, clothes and glasses into the same vertex batches as
// the skeleton. Nothing here needs its own material, texture or draw call.
export function wardrobe(T,parts,i,hair,top,skin){
 const {head,body,batches,box,oval,cut,cord,limbs,drape}=parts;
 const {p,c,index}=batches.get(head);
 const shade=new T.Color(hair),shine=new T.Color(i===9?0xbd8854:0xa07865);
 const dye=new T.Color(),along=new T.Vector3(),normal=new T.Vector3(),side=new T.Vector3();
 const v0=new T.Vector3(),v1=new T.Vector3(),point=new T.Vector3();
 function strand(at,r,d,lit=0,n=8,mount=head){
   const {p,c,index}=batches.get(mount);
   dye.copy(shade).lerp(shine,lit);
   v1.fromArray(at(0));
   for(let j=0;j<=n;j++){
     const t=j/n,ring=p.length/3;
     v0.copy(v1);v1.fromArray(at(min(1,t+1/n)));
     along.subVectors(v1,j<n?v0:point).normalize();
     point.copy(v0);
     if(!j)normal.set(0,0,1);
     side.crossVectors(normal,along).normalize();normal.crossVectors(along,side);
     const width=(.029+.971*(1-t*t))*(.76+.24*sin(t*PI));
     for(let q=0;q<5;q++){
       const a=q*tau/5,u=width*r*cos(a),v=width*d*sin(a);
       p.push(point.x+side.x*u+normal.x*v,point.y+side.y*u+normal.y*v,point.z+side.z*u+normal.z*v);
       const light=(.94+.23*cos(a))*(.72+.28*sin(t*PI));
       c.push(dye.r*light,dye.g*light,dye.b*light);
       const k=ring+q,l=ring+(q+1)%5;
       if(j)index.push(k-5,l-5,l,k-5,l,k)
     }
   }
 }
 // The curl at the edge of the ear catches the window light. The
 // lower rim turns inward just behind the jaw and supports the buds.
 const ear=new T.Color(skin);
 for(const s of [-1,1]){
   helix({p,c,index},s,ear,i===9?.116:.105,i===9?.036:.031,i);
 }
 // Short loose ends break up the lip of the fringe.
 if(i===8){
   for(let j=0;j<54;j++){
     const f=j/53,a=-1.127+2.23*f,h=.005*sin(2.23*j)+.003*cos(1.15*j);
     strand(t=>{
       const u=a-.157*sin(2.67*t+.51*f)+.026*sin(t*6+j*1.9);
       return [(.115+.007*sin(2.34*t))*sin(u)+.006,.18-(.029+.004*sin(3.62*u))*t+h+.004*cos(3.31*t+j*.17),
         -(.133+.009*sin(t*3.9)+.002*cos(j*3.2))*cos(u)-.001]
     },.00064+.00076*square(cos(6.93*j)),.00088,.006+.018*square(sin(j)),7)
   }
 }
 if(i===6){
   // Roll the collar back from two open shirt fronts. A single shaped
   // inset under the placket carries the clavicles, slip and pendant.
   const gold=0xc4a168,lining=0x681f28;
   const chest=batches.get(body);
   const rows=[
     [.624,.046,-.04],[.607,.061,-.073],[.592,.067,-.091],[.573,.076,-.107],
     [.553,.073,-.12],[.534,.069,-.128],[.506,.063,-.141],
     [.482,.057,-.154],[.449,.051,-.169],[.417,.044,-.178],
     [.391,.04,-.178],[.39,.04,-.178],[.353,.03,-.174],[.319,.016,-.158],[.301,0,-.15]
   ];
   for(const [k,[y,w,z]] of rows.entries()){
     dye.set(y>.39?skin:lining);
     for(let j=-8;j<=8;j++){
       const f=j/8,x=w*f,u=chest.p.length/3;
       const bone=Math.exp(-((y-.559-.192*Math.abs(x))**2)*12862);
       const relief=.0034*bone-.0025*Math.exp(-x*x*4100);
       chest.p.push(x,y,z+1.27*x*x-relief);
       const light=(.92+.074*bone-.083*Math.exp(-x*x*4200))*(1.-.38*f**6);
       chest.c.push(dye.r*light,dye.g*light,dye.b*light);
       if(k&&j>-8)chest.index.push(u-18,u-17,u,u-18,u,u-1)
     }
   }
   for(const s of [-1,1]){
     // The lapels cast a fine dark line on the fabric beneath the fold.
     const points=rows.map(([y,w,z])=>[s*w,y,z+1.27*w*w-.004]);
     const edge=new T.Color(top).multiplyScalar(.58);
     cord(body,edge,.0062,points);
     cord(body,top,.0053,points.map(([x,y,z])=>[x+s*.001,y,z-.003]));
     cut(body,top,[[.634,.016,.031,-.032,.065*s],[.605,.022,.042,-.058,.074*s],
       [.567,.031,.035,-.092,.089*s],[.545,.034,.029,-.11,.099*s],
       [.512,.024,.021,-.128,.115*s],[.476,.002,.002,-.148,.123*s]],.0014,24);
     cord(body,gold,.0016,[[s*.037,.61,.046],[s*.05,.61,-.044],[s*.056,.593,-.093],
       [s*.051,.55,-.124],[s*.045,.519,-.14],[s*.034,.474,-.161],[s*.019,.441,-.178],[0,.426,-.186]]);
     oval(body,gold,.005*s,.417,-.187,.008,.012,.003,-.48*s)
   }
   for(const {s,arm,elbow} of limbs){
     drape(arm,s,top,[[-.13,.066,.073,0,.004],[-.162,.079,.076],[-.169,.079,.082],[-.198,.081,.092],
       [-.269,.08,.083,0,0,-.01],[-.292,.073,.076],[-.316,.058,.065]],.024);
     drape(elbow,s,top,[[.04,.054,.064],[-.008,.076,.084],[-.084,.081,.078,0,0,.01],
       [-.142,.069,.073],[-.154,.072,.067],[-.158,.07,.065],[-.181,.07,.067],[-.189,.054,.055]],.019)
   }
 }
 if(i===0){
   // Ease the sleeve opening round the upper arm. Keep the rig lengths
   // unchanged so the hands still land on the keys after the chair turns.
   for(const {s,arm,elbow,wrist} of limbs){
     arm.position.x-=s*.008;arm.position.y+=.012;
     for(const node of [arm,elbow]){
       const {p,c}=batches.get(node);
       for(let j=0;j<p.length;j+=3){
         const y=p[j+1],cap=node===arm?ramp((y+.13)/.144):0;
         const inside=ramp(.48-s*p[j]*9);
         p[j]=p[j]*(.824+.179*cap)-s*.003*cap;
         p[j+2]*=.826+.143*cap;
         const light=1-.27*inside*(.45+.55*cap);
         c[j]*=light;c[j+1]*=light;c[j+2]*=light
       }
     }
     wrist.scale.set(.87,.916,.862)
   }
   oval(head,hair,.004,.163,.153,.058,.062,.059);
   for(let k=0;k<27;k++){
     const a=tau*k/27;
     strand(t=>{
       const v=a+2.25*t,r=.055*sin(PI*t)**.68;
       return [.004+r*cos(v),.166+r*sin(v),.12+.096*t+.008*cos(v)]
     },.0038,.006,.008+.022*sin(3*a)**2)
   }
   for(const s of [-1,1]){
     oval(head,0xf1dab8,.113*s,.081,-.007,.0054,.0054,.0054);
     for(let j=0;j<7;j++){
       const f=.5+.5*sin(7.32*j);
       strand(t=>[s*(.084+.022*sin(1.59*t)+.004*f),.184-t*(.059+.009*f)+.001*sin(t*8+j),
         -.067+.045*t+.023*f-.003*sin(4*t+j)],.001,.001,.01+.03*f,9)
     }
   }
 }

 if(i===2){
   // Ryan's flecked five-panel cap. The peak curves down at each temple.
   const cap=0x191c29;
   cut(head,cap,[[.286,.001,.001],[.277,.067,.088],[.258,.104,.117],[.212,.123,.14],
     [.184,.124,.142],[.178,.124,.142,0,0,0x30303f],[.172,.119,.138]],.006,28);
   for(let j=0;j<3;j++){
     const r=j*.003;
     cord(head,0xe4e2df,.002,[[-.023+r,.196+r,-.141],[-.017+r,.219,-.14],[.018,.209,-.141],[.022,.196+r,-.141],[-.023+r,.196+r,-.141]])
   }
   for(let j=0;j<26;j++){
     const x=.097*sin(j*8.39),y=.193+.05*(.5+.5*sin(j*2.97));
     const z=-.141*sqrt(1-square(x/.123))+.008*ramp((y-.218)*40);
     box(head,j%2?0xbcb1a5:0xad664e,x,y,z,.0025,.003,.003,j*4)
   }
   for(let j=0;j<=4;j++)for(let k=0;k<=20;k++){
     const a=(k-10)/10,t=j/4,u=p.length/3;
     p.push(.12*a,.191+.034*t-.019*a*a,-.062-t*.127+.056*a*a*t);
     const v=.009+.006*(j===4);c.push(v,v*1.09,v*1.44);
     if(j&&k)index.push(u-22,u-21,u,u-22,u,u-1)
   }
   oval(head,hair,0,.181,-.107,.095,.023,.032,.09);
   for(let k=0;k<15;k++){
     const u=(k-7)/7;
     strand(t=>[u*.103-.028*(1-t)+.007*sin(8*t+k),.202-.037*t+.007*cos(k),-.104-.027*sin(2*t)+.061*u*u],.012,.01,.014)
   }
   for(const s of [-1,1])for(let k=0;k<7;k++){
     const a=k/6;
     strand(t=>[s*(.102+.021*sin(2*t)+.006*sin(t*6+k)),.206-.088*t-.021*a,
       -.065+.114*a+.022*t],.011,.009,.019)
   }
 }
 if(i===2||i===5||i===8){
   // Kev's gold temples meet the soft square rims in front of the eyes.
   const carbon=0x1b1416;
   if(i===8)cord(head,carbon,.0016,[[-.014,.134,-.117],[-.008,.139,-.121],[0,.14,-.122],[.008,.139,-.121],[.014,.134,-.117]]);
   const wire=i===2?0x595457:i===8?0xb9935d:0x241b17;
   for(const s of [-1,1]){
     if(i!==8){
       const thick=i===5,r=thick?.0031:.0013;
       const contour=thick?[[.012,.141],[.026,.154],[.058,.16],[.082,.154],[.087,.14],[.078,.113],[.065,.1],[.032,.098],[.018,.105],[.012,.121],[.012,.141]]:
         [[.013,.145],[.039,.154],[.077,.154],[.088,.146],[.084,.125],[.071,.114],[.041,.113],[.024,.121],[.013,.145]];
       cord(head,wire,r,contour.map(([x,y])=>[x*s,y,-.123+.256*x+.071*(.133-y)]));
       cord(head,wire,r,[[0,.146,-.124],[s*.008,.146,-.122],[s*.015,.141,-.119]]);
       cord(head,wire,r,[[s*.087,.142,-.101],[s*.103,.142,-.087],[s*.116,.138,-.02],[s*.12,.133,.008],[s*.116,.111,.026]]);
     }else{
       const rim=[[.013,.134],[.017,.14],[.038,.144],[.067,.144],[.081,.14],[.083,.126],
         [.081,.113],[.076,.101],[.066,.096],[.046,.095],[.032,.097],[.022,.103],[.016,.116],[.013,.134]];
       cord(head,carbon,.00165,rim.map(([x,y])=>[s*x,y,-.12+.231*x+.115*(.133-y)]));
       cord(head,wire,.00153,[[.081*s,.135,-.1],[.091*s,.135,-.098],[.107*s,.135,-.034],[.114*s,.132,.009],[.111*s,.105,.026]]);
       box(head,0xc89e6e,.086*s,.135,-.099,.011,.0038,.0043);
       oval(head,0xeaeaea,.118*s,.096,-.014,.008,.009,.009);
       cord(head,0xf5f7f7,.0038,[[.122*s,.096,-.017],[.12*s,.089,-.022],[.117*s,.077,-.036]]);
       oval(head,0x282834,.127*s,.096,-.015,.002,.002,.005)
     }
   }
 }
 if(i===2){
   oval(body,0x273535,-.086,.438,-.155,.041,.051,.009,-.16,.13,.27);
   for(const s of [-1,1])oval(body,0xcff691,-.086+.014*s,.443,-.165+s*.004,.007,.01,.004)
 }
 if(i===1||i===4||i===8){
   // The small embroidered mark clears the shirt fold.
   const floss=i===1?0xffa1b2:i===8?0xc494ff:0x306350;
   for(let j=0;j<2;j++)cord(body,floss,.0035,[[.063+.01*j,.437+j*.012,-.168],
     [.086,.438+j*.012,-.164],[.095,.447+j*.012,-.161],[.118,.448+j*.012,-.154]]);
 }
 if(i===1||i===3||i===9){
   const arm=limbs[0].elbow;
   cut(arm,0x23232a,[[-.217,.052,.047],[-.218,.055,.051],[-.249,.051,.047],[-.251,.048,.046]]);
   oval(arm,0xac9980,-.051,-.231,.003,.006,.025,.023);
   oval(arm,0x19191f,-.055,-.231,.003,.003,.022,.02)
 }
 if(i===9){
   // Ribbed trim on the black training top in the launch film.
   for(const s of [-1,1])cord(body,0x25242b,.0033,[[0,.585,-.097],[.046*s,.592,-.082],[.073*s,.605,-.039],[.081*s,.607,.014],[.07*s,.605,.055]])
 }
 if(i===5||i===7){
   const facing=0x35343b,shirt=i===7?0xeae3da:0x292932;
   const cloth=batches.get(body);
   const rows=[[.598,.061,-.103],[.554,.084,-.128],[.493,.091,-.158],
     [.451,.095,-.176],[.401,.094,-.183],[.353,.088,-.179],[.321,.084,-.153],
     [.282,.08,-.142],[.179,.071,-.142],[.066,.068,-.151]];
   const stripe=[];
   for(const [k,[y,w,z]] of rows.entries()){
     const x=w*max(.014,1-(k-1)*.221);
     stripe.push([x,y,z+x*x]);
     for(let j=-4;j<=4;j++){
       const u=cloth.p.length/3,f=j/4,xx=x*f;
       const light=.92+.046*cos(7*f+4*k)-.21*f*f;
       cloth.p.push(xx,y,z+xx*xx-.001*sin(j*1.7));
       dye.set(shirt);cloth.c.push(dye.r*light,dye.g*light,dye.b*light);
       if(k&&j>-4)cloth.index.push(u-10,u-9,u,u-10,u,u-1)
     }
   }
   oval(body,top,0,.532,.081,.156,.066,.092);
   for(const {s,arm,elbow} of limbs){
     cord(body,facing,.008,stripe.map(([x,y,z])=>[s*x,y,z]));
     cord(body,0x918679,.0018,stripe.map(([x,y,z])=>[s*x,y,z-.008]));
     oval(body,facing,s*.094,.561,-.064,.04,.06,.043,s*.33,.47);
     drape(arm,s,top,[[-.102,.088,.094],[-.147,.089,.093],[-.211,.084,.084],[-.253,.079,.076],
       [-.264,.086,.083,0,0,.01,facing],[-.301,.079,.078],[-.322,.071,.065]],.018);
     drape(elbow,s,top,[[.042,.063,.061],[-.021,.074,.079],[-.063,.078,.081],[-.13,.067,.068],
       [-.18,.061,.067],[-.207,.066,.062],[-.219,.053,.055],[-.244,.052,.051,0,0,-.008,facing],[-.248,.044,.04]],.018)
   }
 }
}

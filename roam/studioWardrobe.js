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
     const width=(.19+.81*(1-t*t))*(.76+.24*sin(t*PI));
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
 const ear=new T.Color(skin),steps=24;
 for(const s of [-1,1]){
   for(const [r,x,value] of [[.01,106,.25],[.32,112,.31],[.534,118,.79],[.674,116,.48],
     [.766,116,.41],[.845,122,.79],[.93,123,1],[1,118,.78],[1.01,111,.55],[.812,98,.43]]){
     for(let j=0;j<steps;j++){
       const a=s*tau*j/steps,h=cos(a),depth=sin(a);
       const y=.102+.031*h*r,z=.001+.008*h*r+(.018+.003*h)*depth*r;
       const k=p.length/3,l=j+1===steps?k+1-steps:k+1;
       p.push(s*(x+4.6*h+4.7*depth*r-1.91)*.001,y,z);
       const shade=value*(.97+.05*h);
       c.push(ear.r*shade,ear.g*shade*.83,ear.b*shade*.821);
       if(r>.01)index.push(k-steps,k,l,k-steps,l,l-steps)
     }
   }
   oval(head,skin,.116*s,.092,-.013,.006,.01,.005);
   cord(head,ear.clone().multiplyScalar(.76),.0021,[[s*.116,.092,.004],[s*.119,.1,.005],[s*.119,.109,.004],[s*.117,.113,-.003]])
 }
 // Let a few fine locks break the silhouette of the measured hairline.
 // Across the top the part and the roots are from the actual portrait.
 if(i===1||i===3){
   const loose=i===3,w=loose?.165:.142,h=loose?.302:.294;
   for(let k=0;k<41;k++){
     const a=2.4*k,r=.676+.324*square(sin(4*k));
     const size=(loose?.017:.011)*(1+.31*cos(k));
     strand(t=>{
       const u=a+t*(loose?6.2:8.3);
       return [(w+.006)*r*sin(a)+size*sin(u),h-.09*r**4+size*cos(u)-(.026+.026*r)*t*t,
         .133*r*cos(a)+.014*sin(u+1.15)]
     },.006,.004,.003+.024*square(sin(a)),11)
   }
   if(loose)for(let j=0;j<2;j++){
     const x=.023*sin(13*j)-.004;
     strand(t=>[x+.016*sin(t*6.1+j*.91),.212-.044*t+.006*sin(j),
       -.134-.012*sin(2.8*t)+.003*cos(t*7+j)],.003,.003,.011+.014*square(sin(j)),11)
   }
 }
 if(i===4||i===5||i===7||i===8){
   const long=i===7||i===4;
   if(i!==8)for(const s of [-1,1]){
     for(let j=0;j<(long?13:6);j++){
       const f=j/13,a=.07+1.624*f;
       const w=.124;
       strand(t=>[s*((w+.008*sin(t*PI))*cos(a)+.007*sin(6*t+j)),
         .211+.029*sin(f*PI)-(long?.104+.093*f:.08)*t+.009*cos(j*5),
         .136*sin(a)+.038*t+.018*cos(t*5+j)*t],long?.014:.006,.009,.008+.019*square(cos(j*1.68)))
     }
   }
   // Flyaways and the fine edge of Kev's cropped fringe.
   if(i===8)for(let j=0;j<41;j++){
     const f=j/20-1,h=.005*sin(2.23*j)+.002*cos(1.15*j);
     const a=f*.985-.123;
     strand(t=>{
       const u=a+.213*sin(t*2.19+j*.03)+.046*sin(t*4.1+j*1.9);
       return [(.101+.028*sin(2.34*t))*sin(u),.212-(.052+.022*f*f)*t+h+.005*cos(3.31*t+j*.17),
         -(.113+.038*sin(2.44*t)+.002*cos(j*3.2))*cos(u)-.001]
     },.0017+.0014*square(cos(6.93*j)),.0012,.0015+.006*square(sin(j)),9)
   }
 }
 if(i===9){
   // A short sweep from the part towards the temple.
   for(let j=0;j<15;j++){
     const h=.005*sin(j*.73),f=j/14;
     strand(t=>{
       const a=.014+.54*f+.169*t;
       return [-.115*sin(a),.244-.033*t-.024*f*f+h,-(.113+.008*sin(t*PI))*cos(a)]
     },.0011,.0009,.008+.052*square(sin(j*1.71)),7)
   }
 }
 if(i===6){
   // Sweep the front locks out of the face. The lower waves move with
   // the shoulders so the ends stay on the blouse as Bahar turns.
   for(const s of [-1,1]){
     for(let j=0;j<15;j++){
       const f=j/14,a=.319+j*.193;
       strand(t=>{
         const arc=.083+1.41*ramp(t*2.41),r=.122+.007*sin(t*11+j);
         return [s*(r*sin(arc)*sin(a+.693)+.008*sin(8*t+j*.61)),.103+.15*cos(arc)-.146*max(0,t-.38),
           -.132*cos(a-.011)*sin(arc)-.025*(1-t)+.01*sin(t*6+j)]
       },.021,.014,.009+.028*f,12)
     }
     for(let j=0;j<12;j++){
       const q=j/11;
       strand(t=>[s*(.087+.077*sin(t*2.1)+.016*sin(14*t+j*.53)+.017*q),
         .733-.371*t-.08*t*q+.018*cos(j),-.022-.155*sin(t*1.96)+.061*q+.014*sin(11*t+j*.51)],
         .023,.016,.015+.026*q,12,body)
     }
   }
   // Lay the white collar around the necklace over a wine-coloured top.
   const gold=0xd1ad69;
   for(const s of [-1,1]){
     cut(body,top,[[.625,.024,.021,-.041,.071*s],[.585,.044,.034,-.062,.086*s],
       [.544,.058,.04,-.091,.092*s],[.514,.049,.028,-.118,.101*s],
       [.468,.003,.005,-.146,.127*s]],.004,16);
     cord(body,gold,.0016,[[s*.058,.598,-.048],[s*.056,.536,-.127],[s*.04,.478,-.16],[0,.433,-.18]]);
     oval(body,gold,.006*s,.427,-.185,.009,.014,.004,-.48*s)
   }
   cut(body,0x60232a,[[.391,.001,.003,-.18],[.391,.078,.008,-.173],[.364,.091,.012,-.17],
     [.291,.072,.01,-.149],[.218,.069,.012,-.133]],.004,22)
 }
 if(i===0){
   oval(head,hair,.009,.154,.159,.067,.07,.059);
   for(let k=0;k<43;k++){
     const a=tau*k/43;
     strand(t=>[.117*cos(a)*(1-.68*t),.164+.088*sin(PI*t)-.101*t*t+.016*cos(a),
       -.008+.197*t+.062*sin(a)],.012,.009,.032*sin(3*a)**2)
   }
   for(const s of [-1,1]){
     oval(head,0xffebcb,.125*s,.069,-.018,.007,.008,.008);
     cord(head,hair,.0012,[[.095*s,.176,-.035],[.109*s,.15,-.021],[.114*s,.12,-.016],[.115*s,.09,-.021]])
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
   if(i===8)cord(head,carbon,.0021,[[-.015,.126,-.117],[-.008,.13,-.121],[0,.131,-.122],[.009,.13,-.121],[.015,.126,-.117]]);
   const wire=i===2?0x595457:i===8?0xb9935d:0x241b17;
   for(const s of [-1,1]){
     if(i!==8){
       cord(head,wire,i===5?.0033:.0018,[[s*.083,.137,-.068],[s*.104,.137,-.047],[s*.119,.124,-.02],[s*.122,.119,.008],[s*.12,.105,.023]]);
     }else{
       const rim=[[.013,.13],[.017,.137],[.038,.14],[.074,.14],[.089,.135],[.089,.116],
         [.086,.096],[.077,.088],[.052,.087],[.03,.091],[.019,.1],[.013,.13]];
       cord(head,carbon,.0022,rim.map(([x,y])=>[s*x,y-.003,-.12+.235*x+.052*(.122-y)]));
       cord(head,wire,.0019,[[.089*s,.128,-.099],[.101*s,.128,-.098],[.111*s,.125,-.034],[.116*s,.122,.009],[.111*s,.102,.026]]);
       box(head,0xc89e6e,.096*s,.129,-.098,.011,.004,.005);
       oval(head,0xeaeaea,.122*s,.096,-.014,.009,.009,.011);
       cord(head,0xf5f7f7,.0044,[[.125*s,.096,-.017],[.123*s,.089,-.021],[.122*s,.076,-.034]]);
       oval(head,0x282834,.131*s,.096,-.015,.002,.002,.005)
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
   const navy=0x17283e;
   cut(body,top,[[.625,.06,.062],[.624,.077,.073],[.6,.11,.088],[.577,.15,.11],[.56,.17,.112]],.004,24);
   for(const s of [-1,1]){
     cut(body,navy,[[.616,.011,.009,-.055,.059*s],[.604,.03,.018,-.065,.076*s],
       [.574,.043,.027,-.082,.088*s],[.542,.037,.022,-.107,.107*s],
       [.517,.002,.002,-.114,.126*s]],.006,16);
   }
   for(const y of [.562,.521])oval(body,0x99927f,0,y,-.14+.469*(y-.506),.005,.005,.002)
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

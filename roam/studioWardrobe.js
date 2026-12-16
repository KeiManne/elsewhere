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
       const y=(i===9?.116:.105)+(i===9?.036:.031)*h*r,z=.001+.009*h*r+(.018+.003*h)*depth*r;
       const k=p.length/3,l=j+1===steps?k+1-steps:k+1;
       p.push(s*(x+(7.3*h+6.3*depth)*r-6.3)*.001,y,z);
       const shade=value*(.97+.05*h);
       c.push(ear.r*shade,ear.g*shade*.83,ear.b*shade*.821);
       if(r>.01)index.push(k-steps,k,l,k-steps,l,l-steps)
     }
   }
   const centre=i===9?.114:.103;
   oval(head,skin,.116*s,centre-.008,-.013,.006,.01,.005);
   cord(head,ear.clone().multiplyScalar(.76),.0021,[[s*.116,centre-.008,.004],[s*.119,centre,.005],[s*.119,centre+.009,.004],[s*.117,centre+.013,-.003]])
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
   if(i===8)for(let j=0;j<54;j++){
     const f=j/53,a=-1.127+2.23*f,h=.005*sin(2.23*j)+.003*cos(1.15*j);
     strand(t=>{
       const u=a-.157*sin(2.67*t+.51*f)+.026*sin(t*6+j*1.9);
       return [(.115+.007*sin(2.34*t))*sin(u)+.006,.18-(.029+.004*sin(3.62*u))*t+h+.004*cos(3.31*t+j*.17),
         -(.133+.009*sin(t*3.9)+.002*cos(j*3.2))*cos(u)-.001]
     },.00064+.00076*square(cos(6.93*j)),.00088,.006+.018*square(sin(j)),7)
   }
 }
 if(i===7){
   // Keep the part slightly off centre. Several short waves fall over
   // the hairline, with more of the fringe gathered near one temple.
   for(let k=0;k<23;k++){
     const f=k/22,a=-.862+1.86*f;
     const length=.025+.026*square(sin(1.73*k))+.008*f;
     strand(t=>{
       const u=a+.126*sin(5*t+f*2)-.238*t+.05*sin(k*1.3);
       return [.122*sin(u),.244-.025*square(a)-t*length+.004*sin(7*t+k),
         -(.099+.022*sin(t*2.4)+.005*sin(5*t+k))*cos(u)]
     },.005+.006*square(sin(2.32*k)),.006,.006+.025*square(sin(k*.726)),9)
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
     // Follow the part over the temple, past the ear and down the back.
     for(let j=0;j<19;j++){
       const f=j/18,a=.976+2.16*f,w=.006*sin(j*3.8);
       strand(t=>{
         const arc=.38+1.208*sin(t*2.18),u=a+.11*sin(4.6*t)+.11*t+.055*s;
         const x=(.129+.011*sin(t*9+.73*j)+w)*sin(u)*sin(arc);
         return [s*(x+.014*(1-f)*t),.123+.141*cos(arc)-(.256+.116*f+.028*sin(3*j))*t*t,
           -.143*cos(u)*sin(arc)+.029*t+.006*sin(7*t+j*.43)]
       },.02,.015,.002+.011*square(sin(j*1.76)),14)
     }
     for(let j=0;j<15;j++){
       const q=j/14;
       strand(t=>{
         const curl=.013*sin(t*11+q*5)+.004*sin(j*2.45+12*t);
         return [s*(.04+.09*sin(2.55*t)+curl+.047*q*t),
           .665-(.31+.066*q)*t+.011*cos(j*2.19),
           .008-.2*sin(t*2.04)+.055*q+.019*sin(12*t+j*.41)]
       },.016,.012,.006+.026*square(cos(j)),14,body)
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
   oval(head,hair,.009,.154,.159,.067,.07,.059);
   for(let k=0;k<43;k++){
     const a=tau*k/43;
     strand(t=>[.101*cos(a)*(1-.68*t),.174+.075*sin(PI*t)-.101*t*t+.009*cos(a),
       .023+.156*t+.052*sin(a)],.011,.009,.032*sin(3*a)**2)
   }
   for(const s of [-1,1]){
     oval(head,0xf1dab8,.113*s,.081,-.007,.0054,.0054,.0054);
     for(let j=0;j<18;j++){
       const f=j/17;
       strand(t=>[s*(.082+.027*sin(1.83*t)+.003*f),.187-.082*t+.007*f,
         -.072+.045*t+.052*f-.004*sin(6*t)],.004,.003,.005+.021*f,9)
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

const mix=(a,b,t)=>a+t*(b-a),seal=0x12131a,metal=0x888990,chrome=0xdbd4c9;
const {PI,sin,cos,sqrt,max}=Math;
const hip=(z,y)=>.943+.052*max(0,sin((-z-.9)*PI/.88))-.151*max(0,(-z-1.63)/.38)**2-.76*(y-.519)**2;
const top=z=>.726-.192*max(0,(-z-1.265)/.74)**1.56;
const lip=z=>.25+sqrt(max(0,.424**2-(z+1.283)**2));
const prow=(q,y)=>-2.073+.074*q**4+.211*(y-.422)**2;
function bonnet(u,v){
 const q=u*2-1,z=-.9-1.099*v;
 const raised=.045*(1-q**6)+.036*(q**2-q**8);
 const y=top(z)+raised*(1-.65*v**5);
 return [q*hip(z,top(z)),y,mix(z,prow(q,y),v**7)]
}

function front(body,lit,paint,windshield){
 const {patch,box}=body;
 patch(paint,26,15,bonnet);
 const glass=(u,v)=>{
   const q=2*u-1;
   return [q*mix(.862,.708,v),mix(.757-.032*q**4,1.201-.038*q**6,v)+.019*sin(PI*v),mix(-.961+.061*q**4,-.292,v)]
 };
 windshield.patch(0x213345,14,7,glass);
 for(const s of [-1,1]){
   patch(paint,6,9,(u,v)=>{
     const [x,y,z]=glass(s>0?1:0,v);
     return [x+s*(.021+.029*sin(PI*u)),y+.047*u,z+.029*u]
   });
   patch(paint,30,7,(u,v)=>{
     const z=-.90-u*1.099,y=mix(lip(z),top(z),v);
     return [s*hip(z,y),y,mix(z,prow(1,y),u**7)]
   });
   patch(seal,30,1,(u,v)=>{
     const z=-.90-u*1.099,y=lip(z);
     return [s*mix(.69,hip(z,y),v),y,z]
   });
   patch(paint,24,3,(u,v)=>{
     const a=u*PI,r=.424+.033*v,z=-1.283+r*cos(a),y=.25+r*sin(a);
     return [s*(hip(z,y)+.009+.012*sin(PI*v)),y,z]
   });
   // Off-white stripes follow the contour of the bonnet.
   patch(0xecdcc2,4,12,(u,v)=>{
     const [x,y,z]=bonnet(.5+s*(.023+.047*u),v);
     return [x,y+.0027,z]
   });
   patch(seal,2,12,(u,v)=>{
     const [x,y,z]=bonnet(.5+s*(.311+.005*u),v);
     return [x,y+.003,z]
   });
   box(seal,s*.898,.249,-.003,.098,.063,1.829);
   box(0x6a6970,s*.947,.256,-.003,.014,.014,1.802)
 }
 patch(paint,26,7,(u,v)=>{
   const q=u*2-1,y=mix(.231,bonnet(u,1)[1],v);
   return [q*hip(-1.999,y),y,prow(q,y)]
 });
 for(const [h,b,a,w,c,t] of [[.214,.243,.96,.99,seal,.042],[.275,.374,.392,.483,seal,.027],[.296,.314,.381,.423,metal,.033],[.329,.341,.389,.438,metal,.033]]){
   patch(c,18,2,(u,v)=>{
     const y=mix(h,b,v),q=(u*2-1)*mix(a,w,v);
     return [q*hip(-1.999,y),y,prow(q,y)-t]
   })
 }
 // Each headlight is fitted to the curvature of the nose. Recess both
 // projectors underneath the daytime strip, behind a single dark bezel.
 for(const s of [-1,1]){
   function lens(target,color,from,to,lower,upper,d){
     target.patch(color,10,3,(u,v)=>{
       const q=mix(from,to,u),y=mix(lower,upper,v)+.051*q**3;
       return [q*s*hip(-1.999,y),y,prow(q,y)-d-.008*sin(u*PI)]
     })
   }
   lens(body,seal,.399,.927,.397,.527,.013);
   lens(body,0x525b67,.419,.898,.41,.514,.021);
   lens(lit,0xffc278,.428,.879,.486,.504,.03);
   lens(lit,0xfff2d1,.462,.604,.421,.478,.027);
   lens(lit,0xfff6dc,.627,.749,.421,.478,.027);
   lens(lit,0xff9a39,.808,.889,.428,.476,.028);
   lens(body,seal,.626,.903,.262,.337,.017);
   lens(lit,0xc8cdce,.712,.844,.284,.296,.026)
 }
}

export function coupeDoor(panel,window,paint,s){
 const pane=(u,v)=>{
   const q=mix(-.9,-.292,v);
   return [s*(mix(.868,.708,v)+.027*sin(v*PI)),mix(.724+.013*u,1.159+.014*sin(u*PI),v),mix(q,.335,u)]
 };
 window.patch(0x1f3145,9,4,pane);
 const outside=(u,v)=>{
   const z=mix(-.895,.333,u),y=mix(.294,.731,v);
   return [s*(.941-.044*(2*v-1)**2+.019*sin(2.4*u)-.014*sin(2*PI*v)),y,z]
 };
 panel.patch(paint,14,8,outside);
 for(const side of [0,1])panel.patch(seal,1,6,(u,v)=>{
   const [x,y,z]=outside(side,v);return [mix(x,s*.805,u),y,z]
 });
 panel.box(0x23232a,s*.831,.489,-.275,.042,.377,1.176);
 panel.box(seal,s*.865,.719,-.282,.09,.055,1.236);
 panel.box(paint,s*.88,.307,-.282,.115,.096,1.228);
 panel.box(0x30333a,s*.957,.637,.16,.026,.052,.197);
 panel.box(metal,s*.976,.644,.16,.014,.028,.165);
 panel.box(seal,s*.795,.949,.317,.039,.475,.049,0,0,s*.338);
 panel.box(seal,s*.706,1.164,.021,.041,.041,.639);
 panel.box(seal,s*.914,.766,-.735,.162,.059,.079,0,0,s*.38);
 panel.patch(paint,12,7,(u,v)=>{
   const a=v*PI,b=u*2*PI;
   return [s*(.997+.093*cos(a)),.822+.057*sin(a)*cos(b),-.766+.099*sin(a)*sin(b)]
 });
 panel.box(0x414956,s*.997,.811,-.693,.141,.061,.028);
 panel.box(0xc2cfdb,s*.997,.811,-.681,.122,.049,.016)
}

// Low wedge with a swept wing and a pair of recessed lamps each side.
// The deck, hips and light panel all end at the same curved perimeter.
export function coupeSkin(body,lit,lamps,paint,lettering,windshield){
 front(body,lit,paint,windshield);
 const {box,patch,disc}=body;
 const end=(x,y)=>2.004-.151*x**4-.18*(y-.546)**2;
 const width=z=>.94+.051*sin(PI*(z-.34)/1.76)**2-.112*max(0,(z-1.54)/.39)**2;
 const high=z=>.734+.051*sin((z-.34)*1.65);
 const side=(z,y)=>width(z)-.67*(y-.56)**2;
 const crown=(q,z)=>high(z)+.034*(1-q**6)+.023*(q*q-q**8);
 const edge=q=>q*side(1.923,high(1.923));
 const deck=(u,v)=>{
   const q=2*u-1,z=mix(.34,1.923,v),y=crown(q,z);
   return [q*side(z,high(z)),y,z+(end(edge(q),crown(q,1.923))-1.923)*v**5]
 };
 patch(paint,22,14,deck);
 patch(paint,28,9,(u,v)=>{
   const q=u*2-1,x=edge(q),y=mix(.257,crown(q,1.923),v);return [x,y,end(x,y)]
 });
 // Edge seals, a rolled rear apron and the rubber skirt silhouetted below it.
 for(const [color,h,t,bow] of [[seal,.218,.081,.026],[paint,.293,.151,.054],[seal,.449,.018,.014],[seal,.478,.233,.01]]){
   patch(color,24,5,(u,v)=>{
     const x=(u*2-1)*edge(1),y=h+t*v+.015*x*x;
     return [x,y,end(x,y)+.005+bow*sin(v*PI)]
   })
 }
 patch(paint,20,8,(u,v)=>{
   const q=2*u-1;return [.716*q,1.225-.04*q**6-.02*(2*v-1)**2,mix(-.292,.715,v)]
 });
 const backlight=(u,v)=>{
   const q=2*u-1;
   return [q*(.703+.084*v),1.204-.404*v-.038*q**4+.024*sin(PI*v),.715+.702*v]
 };
 patch(0x253548,14,6,backlight);
 for(let j=0;j<5;j++){
   patch(0x20232a,10,2,(u,v)=>{
     const [x,y,z]=backlight(u,.042+.186*j+v*.142);
     return [x,y+.012+.038*v,z]
   });
   patch(metal,10,1,(u,v)=>{
     const [x,y,z]=backlight(u,.184+.186*j);return [x,y+.05-.012*v,z]
   })
 }
 for(const s of [-1,1]){
   const low=z=>.282+sqrt(max(0,.399**2-(z-1.283)**2));
   patch(paint,36,9,(u,v)=>{
     const z=mix(.34,1.923,u),y=mix(low(z),high(z),v);
     const x=mix(side(z,y),edge(1),u**12);
     return [s*x,y,z+(end(edge(1),y)-1.923)*u**5]
   });
   patch(seal,36,1,(u,v)=>{
     const z=mix(.34,1.923,u);return [s*mix(.704,side(z,low(z)),v),low(z),z]
   });
   patch(paint,20,3,(u,v)=>{
     const r=.399+.039*v,z=1.283+r*cos(u*PI),y=.282+r*sin(u*PI);
     return [s*(side(z,y)+.007+.016*sin(v*PI)),y,z]
   });
   // Swept sail panels wrap the glass at the sides.
   const sail=(u,v)=>{
     const [x,y,z]=backlight(s>0?1:0,u);
     return [mix(x,s*.857,v),mix(y,.759,v),mix(z,1.407,v)]
   };
   patch(paint,9,5,sail);
   patch(paint,9,5,(u,v)=>{
     const [x,y,z]=sail(0,u);
     return [mix(s*(.704+.153*u),x,v),mix(mix(1.17,.76,u),y,v),mix(.34,z,v)]
   });
   patch(0x202b37,6,5,(u,v)=>{
     const h=(1-u)*v;return [s*(.868-.144*h),.766+.374*h,.37+.756*u+.217*h]
   });
   box(seal,s*.869,.764,.74,.028,.023,.758);
   // Short vertical inlets just ahead of the rear arches.
   for(let i=0;i<4;i++){
     const z=.484+.077*i;
     box(seal,s*(side(z,.522)+.003),.52,z,.021,.147,.048,-.31);
     box(metal,s*(side(z,.522)+.016),.523,z-.024,.008,.136,.007,-.31)
   }
   // Wing struts taper back to the trailing edge.
   for(const k of [-1,1])patch(seal,1,1,(u,v)=>[
     s*(.547+.045*v+k*.021),.759+.232*v,1.536+.127*u+.167*v
   ]);
   box(seal,.549*s,.783,1.601,.092,.03,.225);
   for(const x of [.459,.692]){
     const z=end(x,.603);
     disc(seal,x*s,.604,z+.003,.111,.079,true);
     disc(metal,x*s,.604,z+.04,.098,.013,true);
     disc(0x49101c,x*s,.604,z+.049,.09,.009,true);
     lamps.disc(0xff2d14,x*s,.604,z+.056,.081,.01,true);
     disc(0x68151b,x*s,.604,z+.064,.052,.01,true);
     lamps.disc(0xf0441e,x*s,.604,z+.071,.032,.006,true);
     lamps.box(0xff9461,x*s,.666,z+.064,.07,.009,.006)
   }
   for(const x of [.555,.697]){
     disc(metal,s*x,.257,1.974,.061,.165,true);
     disc(chrome,s*x,.257,2.055,.062,.015,true);
     disc(seal,s*x,.257,2.062,.052,.01,true)
   }
   lit.box(0xff9637,.81*s,.589,1.951,.034,.086,.017);
   for(const x of [.18,.29,.393])box(seal,s*x,.225,2.011,.018,.124,.122,.21);
 }
 // Cambered wing with a dark underside. Both tips curl up and sweep back.
 for(const k of [-1,1])patch(k>0?paint:seal,28,6,(u,v)=>{
   const q=2*u-1;
   return [.936*q,.952+.072*q**4+.055*v+k*.024*sin(PI*v),1.629+.219*v+.092*q*q]
 });
 box(seal,0,.591,2.023,.611,.235,.042);
 lit.box(0xebd7a0,0,.589,2.052,.484,.161,.019);
 lettering(lit,'KM',.591,2.065,.023);
 for(const s of [-1,1])disc(metal,s*.197,.635,2.069,.012,.01,true);
 box(chrome,0,.69,2.053,.5,.014,.032);
 lamps.box(0xff3117,0,.981,1.854,.334,.023,.024)
}

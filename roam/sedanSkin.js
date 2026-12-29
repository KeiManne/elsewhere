import {bay} from './garage.js';

const {PI,cos,sin,abs,min,max,sqrt,exp}=Math;
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>min(1,max(0,x));
const seal=0x12141b,rubber=0x1e1f24,alloy=0xc4c2b9,steel=0x56585c,primer=0x782f2c;
const glassTint=0x233548;

// The moving panels share a continuous reflection with the rest of the body.
// Intersect just the three workshop planes the driver can actually see.
function coating(material,glass){
 const m=material.clone();
 m.roughness=glass?.13:.265;
 m.metalness=glass?.22:.37;
 if(glass){m.opacity=.63;m.forceSinglePass=true}
 m.customProgramCacheKey=()=>glass?'car-glazing':'car-clearcoat';
 m.onBeforeCompile=shader=>{
   material.onBeforeCompile(shader);
   const c=cos(bay.yaw),s=sin(bay.yaw);
   shader.uniforms.serviceBay={value:[bay.x,bay.z,c,s]};
   shader.vertexShader='varying vec3 skinPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskinPoint=position;');
   shader.fragmentShader='varying vec3 skinPoint;uniform vec4 serviceBay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     mat2 toBay=mat2(serviceBay.zw,-serviceBay.w,serviceBay.z);
     vec2 pos=toBay*(street.xz-serviceBay.xy),dir=toBay*mirror.xz;
     float inside=(1.-smoothstep(2.24,2.82,abs(pos.x)))*(1.-smoothstep(3.15,4.08,abs(pos.y)));
     vec3 environment=reflection;
     if(inside>.001){
       vec3 bayLight=reflection;
       float depth=(3.51-street.y)/max(.001,mirror.y);
       vec2 roof=pos+dir*depth;
       if(abs(roof.x)<2.53&&abs(roof.y)<3.57){
         float lamp=abs(mod(roof.y+1.35,2.7)-1.35);
         bayLight=vec3(.035,.042,.065)+vec3(3.,2.83,2.31)*(1.-smoothstep(.028,.135,lamp))*(1.-smoothstep(1.44,1.85,abs(roof.x)));
       }
       float wall=(pos.x+2.36)/max(.001,-dir.x);
       float z=pos.y+dir.y*wall,y=street.y+mirror.y*wall;
       if(abs(z)<3.56&&y>0.&&y<3.6){
         bayLight=mix(vec3(.49,.093,.025),vec3(.054,.082,.108),smoothstep(1.,1.27,y));
         bayLight+=vec3(.49,.24,.054)*exp(-8.*abs(y-1.69));
       }
       float gate=(pos.y+3.47)/max(.001,-dir.y);
       float x=pos.x+dir.x*gate,h=street.y+mirror.y*gate;
       if(abs(x)<2.48&&h>0.&&h<3.5){
         bayLight=mix(vec3(.062,.096,.132),vec3(.44,.116,.032),1.-smoothstep(.076,.124,abs(h-.68)));
         bayLight+=vec3(.095,.091,.082)*smoothstep(.21,.94,sin(h*27.44));
       }
       environment=mix(reflection,bayLight,inside);
     }
     float mineral=fract(sin(dot(floor(skinPoint.zx*280.+skinPoint.y*193.),vec2(12.9898,78.233)))*31.71);
     float fine=1.-smoothstep(.0013,.006,length(fwidth(skinPoint)));
     float dust=(1.-smoothstep(.28,.71,skinPoint.y+.025*sin(skinPoint.z*43.)))*(.09+.09*mineral*fine);
     float coat=${glass?'0.41+0.44*edge':'mix((.16+.49*edge)*smoothstep(.016,.21,diffuseColor.g),.42+.43*edge,glazing)'};
     outgoingLight=max(vec3(0.),outgoingLight-reflection*sheen)+environment*coat;
     outgoingLight=mix(outgoingLight,vec3(.176,.101,.056),dust);
     outgoingLight+=.021*fine*mineral*lacquer;
     #include <opaque_fragment>`);
 };
 return m
}

function wheelRim(batch){
 const w=batch();
 // A single turned tyre with two bead shoulders and four recessed rings.
 const lathe=(tint,a,r,b,q)=>w.patch(tint,36,1,(u,v)=>{
   const angle=u*2*PI,y=mix(r,q,v);
   return [mix(a,b,v),y*cos(angle),y*sin(angle)]
 });
 w.disc(rubber,0,0,0,.96,.56);
 w.disc(steel,0,0,0,.57,.61);
 for(const s of [-1,1]){
   lathe(rubber,0,1,s*.263,.996);
   lathe(rubber,s*.263,.996,s*.334,.936);
   lathe(seal,s*.334,.936,s*.362,.813);
   lathe(rubber,s*.362,.813,s*.351,.665);
   lathe(alloy,s*.351,.665,s*.371,.621);
   lathe(steel,s*.371,.621,s*.266,.585);
   for(const r of [.082,.197])lathe(seal,s*r,.994,s*(r+.028),.999);
   for(let j=0;j<10;j++){
     const a=j*PI/5;
     w.box(j%2?0x898886:alloy,s*.342,.39*cos(a),.39*sin(a),.088,.51,.065,a+.109);
     if(j%2===0)w.disc(0x323239,s*.405,.123*cos(a),.123*sin(a),.034,.044)
   }
 }
 w.disc(alloy,0,0,0,.209,.81);w.disc(steel,0,0,0,.074,.829);
 return w.geometry()
}

export function sedanSkin(T,{body,lit,lamps,doors,windshield,batch,shell,panes,paint}){
 const finish=coating(shell,false),glass=coating(panes,true);
 const {box,patch}=body,hinge=-.9,post=.184,handles=[];
 const width=z=>.948+.025*exp(-19*(abs(z)-1.31)**2)-.154*clamp((abs(z)-1.56)/.55)**2;
 const belt=z=>.899+.03*z-.084*clamp((-z-1.44)/.62)**1.5;
 const skin=(z,y)=>width(z)-.31*(y-.616)**2-.019*exp(-((y-.734)**2)*750);
 const dent=(x,y)=>.069*exp(-36*(x-.56)**2-72*(y-.65)**2);
 const tail=(x,y)=>2.061-.083*x*x-dent(x,y);
 const nose=(x,y)=>-2.119+.115*x*x+.123*(y-.55)**2;
 const dark=0x22232b;
 box(seal,0,.29,0,1.53,.139,3.79);
 box(dark,0,.742,-.82,1.662,.254,.17);
 box(seal,0,.739,.782,1.625,.248,1.211);
 // Crowns on the bonnet, roof and boot. The shoulder turns down gently.
 function deck(front){
   const z0=front?-1.038:1.423;
   const top=(u,v)=>{
     const q=2*u-1,z=mix(z0,front?-2.036:2.0,v),x=width(z)*q;
     const ridge=exp(-((abs(q)-.748)**2)*152)*.018;
     const dip=front?0:exp(-72*(x-.49)**2)*.037*v*v;
     return [x,belt(z)+(.052+ridge)*(1-q**6)-dip,
       mix(z0,front?nose(x,belt(z)):tail(x,belt(z)),v)]
   };
   patch(paint,28,11,top);
   for(const s of [-1,1])patch(rubber,1,12,(u,v)=>{
     const q=top(.5+s*(mix(.39,.368,v)+.004*u),v);
     q[1]+=.0028;return q
   });
 }
 deck(true);deck(false);
 patch(paint,22,10,(u,v)=>{
   const q=2*u-1;return [q*.712,1.425-.058*q**4-.031*(v*2-1)**2,mix(-.514,.626,v)]
 });
 // The front and back glass bow in both axes. Keep the frit at the edge.
 for(const front of [false,true]){
   const wind=(u,v)=>{
     const q=2*u-1,z=mix(front?-1.038:1.423,front?-.514:.626,v);
     return [mix(.85,.712,v)*q,mix(belt(front?-1.038:1.423)+.062,1.394,v)-.058*q**4+.031*sin(PI*v),
       z+(front?-1:1)*.049*(1-q*q)*sin(PI*v)]
   };
   (front?windshield:body).patch(glassTint,18,7,wind);
   for(const y of [0,.97])patch(seal,18,1,(u,v)=>wind(u,y+v*.03).map((q,i)=>i===1?q+.004:q));
   if(!front){
     for(let i=0;i<8;i++)patch(0x4a4446,15,1,(u,v)=>{
       const pt=wind(.033+.934*u,.14+i*.097+.005*v);pt[1]+=.003;return pt
     });
     lamps.box(0xf64426,0,1.345,.739,.30,.021,.043)
   }
 }
 // Rolled end caps, with the bumper a little out of true at the taped corner.
 for(const front of [false,true]){
   const face=front?nose:tail,w=width(front?-2.036:2.006);
   patch(paint,28,11,(u,v)=>{
     const x=(2*u-1)*w,dip=front?0:exp(-72*(x-.49)**2)*.037;
     const y=mix(.268,belt(front?-2.036:2)+.052*(1-(x/w)**6)-dip,v);
     return [x,y,face(x,y)]
   });
   patch(front?paint:0x514f50,24,5,(u,v)=>{
     const x=(2*u-1)*w,y=.259+.237*v+(front?0:.039*x);
     return [x,y,face(x,y)+(front?-1:1)*(.011+(front?.013:.053)*sin(PI*v))]
   });
   patch(steel,24,2,(u,v)=>{
     const x=(u*2-1)*w,y=.395+.022*v+(front?0:.039*x);
     return [x,y,face(x,y)+(front?-.029:.067)]
   });
   patch(seal,24,1,(u,v)=>{
     const x=(2*u-1)*w,y=.482+.014*v+(front?0:.039*x);
     return [x,y,face(x,y)+(front?-.023:.035)]
   })
 }
 box(seal,0,.577,-2.115,.89,.204,.04);
 for(let i=0;i<4;i++)box(steel,0,.514+i*.041,-2.137,.864,.011,.009);
 box(seal,0,.348,-2.133,1.08,.136,.018);
 for(const x of [-.326,-.19,.19,.326])box(steel,x,.349,-2.143,.012,.122,.006);
 // The bent lip interrupts the reflection just above the plate.
 patch(paint,26,4,(u,v)=>{
   const x=(u*2-1)*.775, y=.878+.033*v+.027*x*x-.028*exp(-61*(x-.49)**2);
   return [x,y,tail(x,y)+.009+.023*sin(v*PI)]
 });
 patch(seal,18,1,(u,v)=>{
   const x=(u*2-1)*.764,y=.868+.012*v+.027*x*x-.028*exp(-61*(x-.49)**2);
   return [x,y,tail(x,y)+.016]
 });
 box(steel,0,.699,2.046,.668,.286,.039);
 box(seal,0,.699,2.058,.573,.214,.042);
 lit.box(0xe5d29c,0,.7,2.083,.504,.157,.016);
 // Raised plate letters and the two mounting screws.
 for(const [x,y,w,h,a] of [[-.103,0,.014,.102,0],[-.07,.022,.077,.013,.75],[-.069,-.021,.086,.014,-.82],
   [.016,0,.014,.102,0],[.097,0,.014,.102,0],[.037,.016,.067,.015,-1],[.077,.016,.067,.015,1]]){
   lit.box(seal,x,.7+y,2.096,w,h,.008,0,0,a)
 }
 for(const s of [-1,1])body.disc(steel,s*.217,.747,2.097,.009,.012,true);
 box(alloy,0,.839,2.087,.56,.019,.034);
 for(const s of [-1,1]){
   // Continuous seams through both shut lines, without a fixed panel behind the opening.
   const pivot=new T.Group(),panel=batch(),window=batch(),handle=batch();
   pivot.position.set(.918*s,0,hinge);doors.push(pivot);
   const sill=(z,t)=>[s*skin(z,t),t,z];
   function flank(layer,col,start,end,steps,arch=0){
     const low=z=>arch?.313+sqrt(max(0,.392**2-(z-arch*1.283)**2)):.313;
     layer.patch(col,steps,12,(u,v)=>{
       const z=mix(start,end,u);return sill(z,mix(low(z),belt(z),v))
     });
     layer.patch(col,steps,2,(u,v)=>{
       const z=mix(start,end,u);return [s*mix(skin(z,belt(z)),.836,v),belt(z)+.028*v,z]
     });
     if(arch){
       layer.patch(seal,steps,1,(u,v)=>{
         const z=mix(start,end,u);return [s*mix(.708,skin(z,low(z)),v),low(z),z]
       });
       layer.patch(col,20,3,(u,v)=>{
         const a=PI*u,r=.392+.036*v,z=arch*1.283+r*cos(a),y=.313+r*sin(a);
         return [s*(skin(z,y)+.009+.014*sin(v*PI)),y,z]
       })
     }
   }
   flank(body,paint,-2.036,hinge,30,-1);
   flank(panel,paint,hinge+.006,post-.006,10);
   flank(body,s<0?primer:paint,post,.881,8);
   flank(body,paint,.881,2.006,32,1);
   // Fold the bumper around the quarter panel rather than leaving a flat end.
   for(const front of [true,false]){
     const z=front?-2.036:2.006,w=width(z),face=front?nose:tail;
     patch(paint,3,7,(u,v)=>{
       const y=mix(.31,belt(z),v);
       return [s*mix(skin(z,y),w,u),y,mix(z,face(w*s,y),u)]
     });
     const wrap=(u,v)=>{
       const q=z+(front?1:-1)*u*.265,y=.259+.235*v+(front?0:.039*w*s);
       return [s*(skin(q,max(.31,y))+.012+.017*sin(v*PI)),y,q]
     };
     const bumper=front?paint:0x514f50;
     patch(bumper,7,4,wrap);
     patch(bumper,2,5,(u,v)=>{
       const [x,y]=wrap(0,v);
       const end=face(w*s,y)+(front?-1:1)*(.011+(front?.013:.053)*sin(PI*v));
       return [mix(x,w*s,u),y,mix(z,end,u)]
     });
     patch(seal,7,1,(u,v)=>{
       const q=z+(front?1:-1)*u*.265,y=.483+.014*v+(front?0:.039*w*s);
       return [s*(skin(q,y)+.017),y,q]
     })
   }
   for(const z of [post,.881,hinge])patch(seal,1,9,(u,v)=>{
     const p=sill(z+(u-.5)*.011,mix(.314,belt(z),v));p[0]+=.003*s;return p
   });
   box(rubber,s*.893,.29,0,.112,.087,1.79);
   patch(seal,3,9,(u,v)=>[s*(.672+.009*u),1.425-.058*.95**4-.031*(2*v-1)**2+.004,mix(-.514,.626,v)]);
   patch(steel,1,9,(u,v)=>[s*(.682+.012*u),1.425-.058*.967**4-.031*(2*v-1)**2+.008,mix(-.514,.626,v)]);
   box(alloy,s*.946,.299,0,.017,.017,1.79);
   box(0x1a1920,s*.435,.484,-.09,.612,.142,.544);
   box(dark,s*.436,.843,.141,.589,.66,.127,.11);
   box(rubber,s*.436,1.215,.089,.303,.165,.148);
   panel.box(rubber,s*.868,.593,-.36,.079,.552,1.021);
   for(const z of [hinge+.01,post-.012])panel.box(seal,s*.896,.606,z,.079,.553,.019);
   const side=(u,v,front)=>{
     const z=front?mix(mix(hinge,-.514,v),post,u):mix(post,mix(1.375,.628,v),u);
     return [s*mix(.859,.71,v),mix(belt(z)+.027,1.34,v)+.016*sin(v*PI),z]
   };
   for(const front of [true,false]){
     const layer=front?panel:body;
     (front?window:body).patch(glassTint,8,5,(u,v)=>side(u,v,front));
     for(const at of [0,.936])layer.patch(seal,1,5,(u,v)=>{
       const p=side(at+.064*u,v,front);p[0]+=s*.007;return p
     });
     for(const row of [0,.947])layer.patch(row?seal:alloy,7,1,(u,v)=>{
       const p=side(u,row+.053*v,front);p[0]+=s*.009;return p
     })
   }
   patch(paint,3,8,(u,v)=>{
     const p=side(0,v,true);p[2]-=u*mix(.154,.042,v);p[0]+=s*.014;return p
   });
   patch(paint,4,8,(u,v)=>{
     const p=side(1,v,false);p[2]+=u*mix(.206,.051,v);p[0]+=s*.013;return p
   });
   // Latch, recessed cups and the mirror attached to the moving door.
   for(const [piece,part,z] of [[panel,handle,.013],[body,body,.743]]){
     piece.box(steel,s*.942,.791,z,.019,.057,.214);
     part.box(alloy,s*.968,.801,z,.027,.026,.197);
     for(const e of [-1,1])part.box(alloy,s*.946,.8,z+e*.086,.052,.024,.027)
   }
   panel.box(seal,s*.905,.949,-.783,.122,.045,.08);
   panel.patch(paint,12,7,(u,v)=>{
     const a=PI*2*u,t=.01+1.57*v;
     return [s*(.993+.101*cos(a)*sin(t)),.985+.052*sin(a)*sin(t),-.781-.1*cos(t)]
   });
   panel.patch(0x8d9aab,12,1,(u,v)=>[s*(.993+.093*v*cos(u*2*PI)),.985+.046*v*sin(u*2*PI),-.778]);
   for(const [part,mat] of [[panel,finish],[window,glass],[handle,finish]]){
     const geo=part.geometry();geo.computeBoundingSphere();
     const mesh=new T.Mesh(geo,mat);mesh.position.copy(pivot.position).negate();pivot.add(mesh);
     if(part===handle)handles.push(mesh)
   }
   box(seal,s*.611,.246,2.017,.207,.103,.146);
   box(0x721c1b,s*.658,.361+s*.026,2.088,.162,.026,.011);
   body.disc(steel,s*.611,.237,2.065,.054,.112,true);
   body.disc(seal,s*.611,.237,2.124,.042,.008,true);
   // Smoked housings, projector rings and tiny horizontal flutes on the running lights.
   box(seal,.655*s,.642,-2.065,.382,.183,.043,0,-s*.158);
   for(const x of [.558,.693]){
     const z=nose(x,.65);
     body.disc(alloy,s*x,.654,z-.021,.074,.029,true);
     lit.disc(0xffedcb,s*x,.654,z-.039,.051,.013,true)
   }
   lit.box(0xed8c28,s*.817,.633,-2.069,.043,.106,.031);
   const lamp=(u,v,offset=0)=>{
     const x=.373+.476*u,y=.682+.042*u+v*(.145+.035*u);
     return [x*s,y,tail(x,y)+offset]
   };
   patch(seal,9,5,(u,v)=>lamp(u,v,.012));
   patch(seal,6,1,(u,v)=>{
     const z=2.005-u*.19,y=.714+.195*v+.034*u;
     return [s*(skin(z,y)+.009),y,z]
   });
   (s>0?lit:body).patch(s>0?0xb95123:0x542025,6,1,(u,v)=>{
     const z=2.001-u*.172,y=.738+.154*v+.034*u;
     return [s*(skin(z,y)+.018),y,z]
   });
   patch(s<0?0x411e24:0x971723,9,5,(u,v)=>lamp(.02+.96*u,.069+.85*v,.017));
   if(s<0){
     for(const k of [-1,1])patch(0xc1b9a3,12,1,(u,v)=>lamp(u,.4+k*.375*(2*u-1)+.181*v,.023));
   }else{
     for(let j=0;j<5;j++)lamps.patch(j===3?0xff6128:0xd02319,9,1,(u,v)=>lamp(.04+.711*u,.13+(j+.72*v)*.15,.022));
     lit.patch(0xf5912c,3,1,(u,v)=>lamp(.776+.175*u,.12+.76*v,.021))
   }
   box(seal,s*.873,.321,1.76,.102,.17,.066);
   for(let i=0;i<4;i++)box(i%2?steel:alloy,s*.945,.461+i*.009,.487+.079*i,.016,.009,.259+.031*i,.025*i)
 }
 return {finish,glass,wheel:wheelRim(batch),pull(side,amount){
   handles[side<0?0:1].position.x=side*(-.918+.023*sin(PI*clamp(amount*3.8)))
 }}
}

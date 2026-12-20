import {masonry,lamp,glass} from './civic.js';
import {human} from './cityPeople.js';
import {grip} from './cityGags.js';
import {coastalFinish} from './streetGloss.js';

const {PI,sin,cos,hypot,atan2,abs,min,max,exp}=Math;
const rail=0x31242c,cream=0xffe4b4,red=0xd9382c,aqua=0x22868d,brass=glass+0xd29958;
const steel=glass+0xbfc3bb,bulb=lamp+0xffda86,canvas=3*lamp,flag=4*lamp;
const stallX=-24.84;
const clamp=x=>max(0,min(1,x));

// Keep the work still under the palm, even on a low frame rate.
// The right hand moves the wax or the cloth, the left steadies the
// surfboard or rests on the counter. Both surfaces stay level.
export function counter(T,actor,ice,tool){
 const {root,head,body,limbs}=actor,hold=grip(T,actor);
 // The two-link solve uses the full forearm, including the wrist joint.
 for(const {arm} of limbs)arm.scale.setScalar(1);
 const wax=ice?.026:.043,bench=ice?1.064:1.138;
 let look=0,turn=0,phase=ice?.18:1.57;
 const flat=[-1,1].map(s=>new T.Quaternion().setFromEuler(new T.Euler(PI/2,s*PI/2,0)));
 function hand(s,x,h,z){
   hold(s,x/root.scale.x,(h-root.position.y)/root.scale.y,-z/root.scale.z,1,flat[s>0?1:0]);
   limbs[s>0?1:0].fingers.rotation.z=s*.031
 }
 return function tend(dt,t,reduced,p){
   const along=p?p.z-root.position.z:6,forward=p?p.x-root.position.x:6;
   const interest=p&&!reduced&&forward>0?clamp((3.29-hypot(along,forward))*.92):0;
   look+=(interest-look)*(1-exp(-(interest>look?6.45:2.73)*dt));
   turn+=(max(-1,min(1,atan2(along,forward)))-turn)*(1-exp(-dt*8.4));
   const rest=clamp(2.3*sin(.96*t+(ice?0:2.7))-1.15);
   if(!reduced)phase+=(ice?4.3:6.34)*dt*(1-.96*look)*(1-.89*rest);
   const x=ice?.097+.17*cos(phase):.172+.096*sin(phase)+.113*sin(phase*.25);
   const z=ice?.441+.045*sin(2*phase):.446+.073*cos(phase);
   actor.update(dt,t,0,0,0);
   body.rotation.x-=.196-.043*look;
   body.position.z-=.031;
   body.rotation.y+=.13*(.149-x)-.139*turn*look;
   head.rotation.x=(-.565+.048*sin(phase))*(1-look)+(.195+.034*sin(5*t))*look;
   head.rotation.y=.14*head.rotation.y+(.043-1.71*x)*(1-look)-.99*look*turn;
   tool.position.set(root.position.x+z,bench,root.position.z+x);
   tool.rotation.y=PI*.5+.19*sin(phase);
   hand(-1,ice?-.352:-.374,bench+.027,ice?.361:.429);
   hand(1,x,bench+wax+.0285,z-.079)
 }
}

function enamel(T,gloss,breeze,tools){
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,gloss,{breeze,tools});
   const varying='varying vec3 worldPos; varying vec4 ink;\n';
   s.vertexShader=varying+'attribute vec4 dye; uniform float breeze;\n'+s.vertexShader.replace('#include <project_vertex>',`
     ink=dye;
     if(dye.w==4.)transformed.x+=max(0.,2.88-position.y)*(.075*sin(breeze*3.1+position.z*2.7)+.053*sin(1.7*breeze-position.z*4.9));
     worldPos=(modelMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>`);
   s.fragmentShader=coastalFinish+varying+'uniform vec4 tools;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     vec3 p=worldPos;
     vec2 q=p.zy+p.x*vec2(.71,.32);
     float closeUp=1.-smoothstep(.002,.014,length(fwidth(q)));
     float grain=fract(52.982*fract(dot(floor(q*387.),vec2(.06711,.00584))))-.5;
     diffuseColor.rgb=ink.rgb*(1.+.093*grain*closeUp);
     if(ink.w>2.5){
       vec2 fibre=q*vec2(236.,166.);
       diffuseColor.rgb*=.973+(.08*cos(fibre.x)*cos(fibre.y)+.19*grain)*closeUp;
     }
   `).replace('#include <opaque_fragment>',`
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     float alloy=1.-step(.5,abs(ink.w-2.));
     if(ink.w<2.5)outgoingLight+=coastLobe(p,N,ink.rgb,outgoingLight,.555-.325*alloy,alloy);
     float centre=p.z<5.?1.23:8.93;
     vec3 light=vec3(-24.28,2.496,centre+clamp(floor((p.z-centre)/1.12)+.5,-2.5,2.5)*1.12)-p;
     float glow=clamp(dot(N,normalize(light)),.16,1.)/(.12+dot(light,light));
     outgoingLight+=ink.rgb*vec3(1.22,.63,.31)*glow*.51;
     // Weight the counter around the two hands and the register. Only
     // the upward faces catch this short contact shadow.
     vec2 table=vec2(p.x+24.84,p.z-centre);
     if(abs(table.y)<1.682&&p.y>1.04&&p.y<(centre>5.?1.065:1.15)&&N.y>.74){
       vec2 at=centre>5.?tools.zw:tools.xy;
       vec2 delta=(p.xz-at)*vec2(7.2,10.);
       float stain=exp(-dot(delta,delta));
       delta=(table-vec2(centre>5.?.439:.497,-.361))*vec2(7.,13.);
       stain+=exp(-dot(delta,delta));
       delta=max(vec2(0.),abs(table-(centre>5.?vec2(.414,.843):vec2(.151,1.472)))-.111)*24.;
       stain+=.73*exp(-dot(delta,delta));
       outgoingLight*=1.-.64*clamp(stain,0.,1.);
     }
     outgoingLight*=.62+.38*smoothstep(.03,.29,p.y);
     if(ink.w==1.)outgoingLight+=ink.rgb*3.53;
     #include <opaque_fragment>`)
 };
 return mat
}

// Two hand-lettered light boxes and prices share one sheet. All lettering
// is confined to the huts, including the little sign beside the till.
function notices(T,room){
 const paper=document.createElement('canvas'),scale=room.userData.touchAuto?.75:1;
 paper.width=1024*scale;paper.height=512*scale;
 const c=paper.getContext('2d');c.scale(scale,scale);
 c.textAlign='center';c.textBaseline='middle';
 const geo=new T.BufferGeometry(),points=[],uv=[],ids=[];
 function panel(x,y,z,w,h,l,b,W,H){
   const i=points.length/3;
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
     points.push(stallX+z,y+(v-.5)*h,x-(u-.5)*w);
     uv.push((l+2+(W-4)*u)/1024,1-(b+2+(H-4)*(1-v))/512)
   }
   ids.push(i,i+1,i+2,i,i+2,i+3)
 }
 for(const i of [0,1]){
   const z=i?8.93:1.23;
   const paper=i?'#ffedbc':'#d0fff3',dark=i?'#641f2c':'#103440',light=i?'#f69064':'#61d3c9';
   c.save();c.translate(0,i*128);
   c.fillStyle=dark;c.fillRect(0,0,1024,128);
   c.strokeStyle=light;c.lineWidth=2;c.strokeRect(10,10,1004,108);
   c.shadowColor=light;c.shadowBlur=11*scale;c.fillStyle=paper;
   c.font=i?'italic bold 112px Georgia':'bold 99px Georgia';
   c.fillText(i?'Soft Serve':'SURF RENTAL',512,70,812);
   for(const x of [61,963]){
     c.beginPath();
     for(let j=0;j<16;j++){
       const a=j*PI/8,r=j%2?8:j%4?21:32;
       c.lineTo(x+r*cos(a),64+r*sin(a))
     }
     c.fill()
   }
   c.restore();
   c.save();c.translate(384*i,256);
   c.fillStyle=dark;c.fillRect(0,0,384,256);c.fillStyle=paper;
   c.strokeStyle=light;c.lineWidth=2;c.strokeRect(10,10,364,236);
   c.font='italic bold 39px Georgia';c.fillText(i?'On the cone':'By the hour',192,47);
   c.font='bold 24px monospace';c.textAlign='left';
   const list=i?[['VANILLA','4.00'],['BERRY','4.50'],['CHOC DIP','5.00'],['EXTRA FLAKE','0.50']]:
     [['FOAMIE','10'],['FISH','15'],['LONGBOARD','20'],['WAX','2']];
   list.forEach(([label,cost],j)=>{
     c.fillStyle=paper;c.fillText(label,37,96+j*39);
     c.fillStyle=light;c.fillText('$'+cost,272,96+j*39)
   });
   c.restore();
   panel(z,3.61,.48,5.98,.826,0,128*i,1024,128);
   panel(z-.718,2.139,-1.08,.923,.617,384*i,256,384,256)
 }
 c.fillStyle='#fff1d3';c.fillRect(768,256,256,256);c.fillStyle='#9c3322';c.font='bold 40px Georgia';
 for(const [j,line] of ['NO','REFUNDS','FOR','SEAGULLS'].entries())c.fillText(line,896,303+j*54,229);
 panel(8.235,1.251,.527,.337,.337,768,256,256,256);
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(ids);room.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,toneMapped:false})))
}

function canopy(m,ink){
 const {box,face,bar,turn}=m;
 box(0,3.61,.354,6.11,.942,.21,rail);
 for(const s of [-1,1])box(2.17*s,3.165,.317,.114,.574,.112,brass);
 for(let i=0;i<15;i++){
   const a=-3.375+.45*i,b=a+.45,c=i%2?cream:ink;
   const peak=(x,t)=>[x,3.253-.383*t-.053*sin(PI*t),-1.036+2.067*t];
   const hem=x=>[x,2.731-.127*sin(PI*(x-a)/.45),1.032];
   for(let j=0;j<8;j++){
     const l=a+j*.45/8,r=l+.45/8;
     face(peak(a,j/8),peak(b,j/8),peak(b,(j+1)/8),peak(a,(j+1)/8),canvas+c);
     face([l,2.87,1.031],hem(l),hem(r),[r,2.87,1.031],flag+c);
     face(hem(l),[l,hem(l)[1]-.018,1.032],[r,hem(r)[1]-.018,1.032],hem(r),flag+cream)
   }
   bar(a,3.235,-1.03,a,2.84,1.02,.012,rail,4)
 }
 bar(-3.361,2.849,1.013,3.361,2.849,1.013,.034,rail);
 for(let j=0;j<6;j++){
   const x=(j-2.5)*1.12;
   turn(x,2.436,.56,[[0,0],[.016,.058],[.077,.088],[.127,.07],[.177,.046],
     [.192,.073,brass],[.255,.064,rail],[.258,.012],[.514,.012,rail]],bulb,10)
 }
}

function hut(m,ice){
 const {box,bar}=m,body=ice?0xa83730:0x1f6067,accent=ice?red:aqua;
 box(0,1.56,-4.01,6.62,3.14,5.66,body);
 box(0,2.97,-.554,6.65,.31,1.52,rail);
 box(0,1.954,-1.145,6.38,1.91,.064,ice?0xf7d4ad:0x93c5b6);
 for(let j=0;j<12;j++)box(0,1.076+.145*j,-1.108,6.38,.009,.012,ice?0xc38b75:0x3b7875);
 for(let j=-10;j<=10;j++)box(.31*j,1.946,-1.109,.009,1.769,.011,ice?0xd5967a:0x31716b);
 box(.718,2.139,-1.097,.959,.665,.029,brass);
 for(const s of [-1,1]){
   box(s*3.212,1.46,-.479,.191,2.92,1.42,body);
   box(s*3.184,1.76,.216,.125,2.06,.076,brass);
   box(s*1.169,1.769,-.015,.107,2.276,.129,rail);
   box(s*1.169,1.486,.045,.051,1.222,.038,brass);
   bar(s*3.151,2.115,.106,s*3.151,2.811,1.012,.033,brass);
   box(s*2.132,.493,-.394,2.044,1.018,1.126,body);
   box(s*2.132,1.004,-.206,2.052,.081,1.002,cream);
   box(s*2.132,1.046,.313,2.055,.074,.028,brass)
 }
 box(0,.485,.403,2.338,.942,.505,rail);
 for(let i=-12;i<=12;i++)box(.092*i,.527,.681,.086,.869,.062,i%2?body:accent);
 box(0,.134,.707,2.33,.043,.022,brass);
 box(0,.984,.461,2.346,.093,.632,body);
 box(0,1.034,.461,2.362,.059,.643,cream);
 box(0,1.019,.785,2.345,.012,.016,brass);
 // At the rental hut the board runs the full width of the bench.
 // Put the register on the lower return shelf instead.
 if(!ice)m.at(stallX-.263,-.018,1.23+.629,PI/2);
 box(-.843,1.095,.424,.276,.062,.268,rail);
 box(-.843,1.173,.421,.119,.166,.084,rail);
 box(-.843,1.269,.428,.299,.203,.064,rail);
 box(-.843,1.268,.464,.25,.143,.012,glass+0x263c38);
 box(-.843,1.133,.546,.254,.037,.044,steel);
 box(-.843,1.136,.57,.187,.013,.004,rail);
 const digits=ice?[102,109,63]:[6,109,63,63];
 for(const [k,bits] of digits.entries()){
   const x=-.757-(digits.length-k-1)*.046-(k<digits.length-2?.014:0);
   for(let j=0;j<7;j++)if(bits&(1<<j)){
     const mid=j===6,flat=mid||!(j%3);
     const dx=flat?0:j<3?.017:-.017,dy=mid?0:flat?j?-.041:.041:j===1||j===5?.02:-.02;
     box(x+dx,1.27+dy,.473,flat?.03:.006,flat?.006:.033,.004,lamp+0x7affb0)
   }
 }
 box(-.833,1.229,.473,.01,.01,.005,lamp+0x7affb0);
 if(ice)box(.695,1.251,.499,.359,.366,.053,rail);
 else m.at(stallX,0,1.23,PI/2);
 canopy(m,accent)
}

function rental(m){
 const {turn,box,bar,face}=m;
 for(const s of [-1,1]){
   const x=2.17*s;
   box(x,1.118,-.26,1.853,.157,.57,rail);
   box(x,1.205,-.26,1.863,.033,.55,brass);
   for(let j=-1;j<=1;j++){
     const u=x+j*.594,paint=[0xfcd27d,0xe65831,0x52c8c3,0xd2f4e5][j+1+(s<0?1:0)];
     turn(u,1.144,-.26,[[0,.088],[.067,.159],[.41,.24],[.833,.263],[1.147,.239],
       [1.377,.176],[1.509,.083],[1.56,0]],paint,16,.154);
     box(u,1.912,-.221,.022,1.216,.011,cream);
     for(const h of [1.506,1.541])box(u,h,-.219,.381,.021,.011,rail)
   }
   for(const h of [1.449,2.327])bar(x-.93,h,.032,x+.93,h,.032,.026,brass)
 }
 for(const x of [-.566,.566])box(x,1.069,.445,.114,.031,.337,rail);
 // A fish board on the bench. The rails turn under and the tips kick up.
 const point=(t,v,base)=>{
   const width=.247*(1-.41*t*t-.58*t**10);
   return [t*.968,1.138+.096*t**8-.027*v**4-(base?.067-.039*v**4:0),.444+width*v]
 };
 for(let j=-16;j<16;j++){
   const a=j/16,b=(j+1)/16;
   for(let i=-8;i<8;i++){
     const left=i/8,right=left+.125;
     const tint=abs(i+.5)>6?0x199793:abs(i+.5)<1?0xe8b471:0xfff1ce;
     face(point(a,left),point(a,right),point(b,right),point(b,left),glass+tint)
   }
   for(const s of [-1,1])face(point(a,s),point(b,s),point(b,s,true),point(a,s,true),aqua)
 }
}

function dessert(m){
 const {box,turn,bar}=m;
 for(const s of [-1,1]){
   const x=s*2.12;
   box(x,1.686,-.671,1.41,1.294,.68,steel);
   box(x,1.559,-.331,1.291,.746,.038,rail);
   box(x,1.985,-.302,1.397,.279,.189,glass+0x586067);
   for(let j=-1;j<=1;j++){
     const u=x+j*.386,c=[0xe86461,0xffe3ac,0x793c2a][j+1];
     bar(u,2.231,-.376,u,2.231,-.274,.089,rail,14);
     bar(u,2.231,-.282,u,2.231,-.263,.071,c,16);
     bar(u,1.932,-.357,u,1.932,-.135,.079,steel,12);
     bar(u,1.937,-.18,u,2.12,-.078,.018,steel);
     bar(u,2.052,-.119,u,2.162,-.053,.037,rail,10);
     turn(u,1.728,-.192,[[0,.024],[.056,.033],[.082,.053],[.158,.046]],brass,10);
     box(u,1.141,-.173,.322,.064,.32,steel);
     for(let k=-3;k<=3;k++)box(u+.036*k,1.175,-.165,.019,.004,.21,rail)
   }
   for(let j=-1;j<=1;j++){
     const u=x+.167*j,c=j?cream:0xff5f4b;
     turn(u,1.05,.163,[[0,.048],[.184,.062],[.193,.063],[.2,.057,red],[.22,.065],[.251,.068],
       [.258,.064,red],[.29,.068],[.296,.065,red],[.324,.073],[.331,.069],[.33,.055,rail],[.283,.052,rail]],c,10)
   }
   const v=x+.624*s;
   turn(v,1.048,.041,[[0,.112],[.038,.114],[.049,.098],[.057,.07],[.081,.101],[.301,.103],[.32,.09],
     [.335,.09,brass],[.346,.035,brass],[.385,.021,brass]],glass+0xda8c61);
   for(let j=0;j<5;j++)box(x-.821*s,1.361+j*.061,-.333,.123,.026,.031,rail)
 }
 // The red paper sleeve and wafer rim match the cone Pia carries.
 for(let i=0;i<2;i++){
   const x=.911+i*.14;
   turn(x,1.067,.365,[[0,.054],[.013,.061],[.129,.048],[.219,.054,red],[.232,.061,cream],
     [.263,.064,0xe6a44b],[.275,.066],[.285,.054],[.27,.037,0xb96226]],cream);
   for(let j=0;j<5;j++)turn(x,1.321+j*.025,.365,[[0,.059],[.023,.065],[.024,.052],[.013,.043,0xac692d]],0xeaa94b,10)
 }
}

export function concessions(T,scene,cast,gloss){
 const breeze={value:0},tools={value:new T.Vector4()},mat=enamel(T,gloss,breeze,tools);
 const m=masonry(T,scene,mat);
 const tending=[];
 for(const ice of [false,true]){
   const z=ice?8.93:1.23;
   m.at(stallX,0,z,PI/2);
   hut(m,ice);
   if(ice)dessert(m);else rental(m);
   const actor=human(T,ice?'vendor':'surf',false,cast);
   actor.root.position.set(stallX,.033,z);actor.root.rotation.y=-PI/2;scene.add(actor.root);
   const tool=masonry(T,scene,mat);
   if(ice){
     tool.box(0,.011,0,.162,.022,.223,canvas+0xbc5c40);
     for(const s of [-1,1]){
       tool.bar(-.079,.013,.108*s,.079,.013,.108*s,.012,canvas+0xd57255);
       tool.bar(.079*s,.011,-.105,.079*s,.011,.105,.011,canvas+0xd57255)
     }
     tool.box(0,.02,0,.157,.011,.21,canvas+0xf79778);
     for(const s of [-1,1])tool.box(s*.059,.026,0,.012,.002,.202,cream)
   }else tool.turn(0,0,0,[[0,.051],[.007,.062],[.038,.059],[.043,.048],[.043,0]],0xffd476,12);
   const prop=tool.finish(),work=counter(T,actor,ice,prop);
   tending.push((dt,t,reduced,p)=>{
     work(dt,t,reduced,p);
     tools.value.setComponent(ice?2:0,prop.position.x).setComponent(ice?3:1,prop.position.z)
   })
 }
 m.finish();notices(T,scene);
 return {
   blocked(x,z){
     const u=min(abs(z-1.23),abs(z-8.93));
     return x< -24.5&&z>-2.4&&z<12.5||x< -23.823&&u<1.436||x< -24.24&&u<3.54
   },
   update(dt,t,reduced,p){
     breeze.value=t;
     for(const tend of tending)tend(dt,t,reduced,p)
   }
 }
}

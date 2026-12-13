import {scenery} from './boardwalk.js';
const {PI,sin,max,min}=Math;
const plum=0x302137,red=0xb63528,cream=0xffedbe,slate=0x374352,brass=0xe4a147;

// The shop occupies the actual Ocean Drive lot. Local -Z points down its main aisle.
export const origin=10.41;
export function fittings(T,room,api){
 const ink=new T.MeshBasicMaterial({toneMapped:false});ink.userData.shop=true;
 // A west-facing window casts a warm, oblique pool of light across the floor.
 // Keep these gradients in the room's axes, even when the chase camera turns.
 ink.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 surface,side;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     surface=(instanceMatrix*vec4(position,1.)).xyz;
     side=normalize(mat3(instanceMatrix)*normal);
   `);
   shader.fragmentShader='varying vec3 surface,side;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=surface;
     float window=smoothstep(-1.5,2.88,p.z-p.y*1.4);
     // Project the west mullions onto the tiled aisle. Deep shadows cool
     // towards the freezers while red counter light bounces off the kickboard.
     float grille=abs(fract((p.x-.51*p.z+.34)*.415)-.5);
     float sun=window*smoothstep(.026,.06,grille);
     sun*=1.-.82*smoothstep(.38,.54,abs(p.x-.51*p.z+1.5))*(1.-smoothstep(1.72,1.8,abs(p.x-.51*p.z+1.5)));
     float light=.51+.13*side.y+.08*side.z-.079*side.x;
     float aisle=abs(abs(p.x)-1.826);
     float baseShadow=1.-smoothstep(.68,1.4,max(aisle,abs(p.z)-.94));
     float wallShadow=smoothstep(4.,5.4,abs(p.x))+.65*(1.-smoothstep(-4.4,-2.86,p.z));
     float contact=1.-.39*max(baseShadow,wallShadow)*(1.-smoothstep(.02,.58,p.y));
     float tube=1.-smoothstep(.4,1.89,abs(abs(p.x)-3.17));
     light+=tube*.18+.12*smoothstep(1.,3.4,p.y);
     float skirt=1.-smoothstep(.0,.43,max(aisle-.733,abs(p.z-.055)-1.614));
     contact*=1.-.56*skirt*(1.-smoothstep(.08,.46,p.y));
     vec3 warmth=vec3(.94,.95,1.04)+sun*vec3(1.66,.82,.22);
     diffuseColor.rgb*=contact*light*warmth;
   `)
 };
 const shell=scenery(T,room,ink),lit=scenery(T,room);
 const {box,rod,sign}=shell;
 const glass=new T.MeshBasicMaterial({color:0xa7fff8,transparent:true,opacity:.13,side:T.DoubleSide,toneMapped:false,depthWrite:false});
 function pane(parent,x,y,z,w,h){
   const pane=new T.Mesh(new T.PlaneGeometry(w,h),glass);pane.position.set(x,y,z);parent.add(pane)
 }
 // Bay windows, recessed tracks and an automatic pair of glazed sliding doors.
 const panels=[];
 for(const s of [-1,1]){
   box(3.959*s,1.48,4.87,4.91,.094,.11,cream);
   box(3.959*s,1.59,4.87,4.91,.09,.11,red);
   for(const i of [1.45,3.88,6.302])box(i*s,1.44,4.86,.112,2.85,.146,slate);
   pane(room,3.87*s,1.61,4.856,4.86,2.43);
   box(s*3.863,.234,4.86,4.878,.468,.19,red);
   box(s*3.863,.487,4.86,4.878,.072,.24,brass);
   box(6.32*s,1.89,-.4,.28,3.78,10.77,plum);
   const panel=new T.Group();room.add(panel);panels.push(panel);
   const trim=scenery(T,panel);
   for(const h of [.128,2.683])trim.box(0,h,0,1.436,.13,.096,slate);
   for(const u of [-1,1])trim.box(.692*u,1.393,0,.047,2.61,.089,slate);
   trim.box(0,1.06,0,1.423,.13,.096,red);
   trim.box(0,1.151,0,1.424,.044,.098,cream);
   for(const u of [-1,1])trim.box(-s*.574,1.21,.087*u,.057,.576,.061,brass);
   pane(panel,0,1.41,0,1.394,2.54);
   trim.finish();panel.position.set(.718*s,0,4.998)
 }
 for(const edge of [4.947,5.046])box(0,.044,edge,5.76,.048,.042,slate);
 box(0,2.82,4.977,12.91,.173,.31,slate);
 box(0,2.734,4.965,2.96,.121,.355,plum);
 lit.box(0,2.711,5.152,.19,.035,.02,0x9ee6cf);
 // Painted frontage, Italian strip awning and a double-sided blade over the kerb.
 box(0,3.436,4.98,12.9,1.237,.29,plum);
 for(let i=-16;i<=16;i++){
   const a=i*.388,c=i%2?0xd44226:0xffdd96;
   box(a,2.918,5.576,.394,.084,1.394,c,0,0,.177);
   box(a,2.698,6.257,.392,.243,.063,c)
 }
 box(0,3.698,5.111,12.945,1.23,.298,red);
 for(const h of [3.13,4.235])lit.box(0,h,5.277,12.866,.051,.108,0xffbd59);
 sign(0,3.676,5.279,8.19,1.019,'AFTERGLOW MART','#932923','#fff6ba');
 sign(0,2.47,4.787,1.19,.336,'EXIT','#185552','#faffdc',PI);
 sign(2.588,1.973,4.931,1.694,.49,'OPEN','#241f40','#63ffed');
 for(const n of [-1,1]){
   box(5.84*n,3.634,6.182,.18,1.16,2.494,plum);
   for(const s of [-1,1])sign(5.84*n+.108*s,3.65,6.19,2.38,1.036,'24 H','#762027','#fff6bc',s*PI/2)
 }
 // Insulated ceiling tiles, vent grilles and recessed fluorescent fittings.
 box(0,3.824,-.991,12.79,.22,11.82,0xb7af9c);
 for(let k=-5;k<=5;k++)box(k*1.23,3.692,-1,.033,.043,11.88,0x8a7772);
 for(let k=-5;k<=4;k++)box(0,3.685,k*1.218,12.79,.04,.041,0x827477);
 for(const a of [-3.38,0,3.38])for(const b of [-2.458,.01,2.435]){
   box(a,3.613,b,2.153,.13,.569,slate);
   box(a,3.542,b,2.112,.059,.542,0xead9ab);
   for(const n of [-1,1])lit.box(a,3.488,b+n*.11,1.971,.076,.118,0xfffde9)
 }
 for(const s of [-1,1]){
   box(s*4.97,3.623,.45,1.22,.09,.847,slate);
   for(let i=-5;i<=5;i++)box(s*4.97,3.58,.45+i*.068,1.064,.049,.028,0xc4b9a5);
   box(s*5.99,3.05,0,.75,.33,9.59,red);
   box(s*5.857,2.85,0,1.075,.057,9.59,cream);
   lit.box(s*5.467,2.79,0,.1,.104,9.58,0xffe2ad);
   for(let j=-1;j<=1;j++){
     const b=2.967*j;
     sign(s*5.595,3.057,b,2.63,.487,(s>0?['PANTRY','SWEETS','COFFEE']:['SNACKS','SODA','LOTTERY'])[j+1],'#932923','#fff6ba',-s*PI/2);
     box(s*5.67,3.064,b,.13,.571,2.9,red)
   }
   // Rear storage light and refrigerated door rails.
   box(s*1.21,1.47,-3.78,.083,2.96,.18,slate);
   lit.box(s*1.114,1.44,-3.708,.054,2.86,.047,0x99ede8);
   for(let i=0;i<3;i++){
     box(s*(1.209+1.974*i),1.218,-3.72,.048,2.399,.101,slate)
   }
 }
 box(0,3.34,-4.204,2.543,.758,1.22,plum);
 box(0,3,-6.391,3.57,.156,1.47,slate);
 lit.box(0,2.896,-6.31,2.61,.062,.137,0xb1feff);
 // Paperbacks face the street. The till faces the customer in the aisle.
 for(let j=0;j<8;j++)box(-3.51+.57*sin(j*2),.88,3.735,j%3?.23:.211,.29,.083,j%3?0xffc864:0x3faeb0,.08*sin(j),0);
 box(-4.31,2.96,2.87,.116,.466,1.98,red);
 for(const s of [-1,1])rod(-4.31,3.674,2.87+s*.78,-4.31,3.063,2.87+s*.78,.02,slate);
 shell.finish();lit.finish();
 let open=0,near=false;
 function slide(dt,force){
   if(!near&&force)api.foley('shopBell',.72);
   near=force;
   open=api.reduced?+near:max(0,min(1,open+(force?3.55:-2.61)*dt));
   const ease=open*open*(3-2*open);
   panels.forEach((panel,i)=>panel.position.x=(i?1:-1)*(.718+1.404*ease))
 }
 return {ink,slide}
}

// Six printed wrappers share one atlas and one draw. Match each face to the
// direction in which the shelf opens and leave the caps and cardboard exposed.
export function labels(T,parent){
 const sheet=document.createElement('canvas');sheet.width=768;sheet.height=192;
 const ctx=sheet.getContext('2d'),p=[],uv=[],tone=[],index=[];
 const words=['PIP','Tide','Jam','SUN','No. 8','Mint'];
 const stock=['#c3282e','#00878e','#953363','#dc691a','#173d65','#39734e'];
 const text=['#ffecaf','#ffffe9','#ffcc94','#fff1d2','#cfedf5','#fff0cb'];
 for(let i=0;i<6;i++){
   ctx.save();ctx.translate(i*128+64,94);ctx.fillStyle=stock[i];ctx.fillRect(-64,-94,128,192);
   ctx.fillStyle=text[i];
   ctx.beginPath();ctx.arc(0,19,44,Math.PI,Math.PI*2);ctx.fill();
   for(let j=0;j<5;j++)ctx.fillRect(-43+j*3,22+j*5,86-j*6,3);
   ctx.beginPath();ctx.arc(0,-1,17,0,PI*2);ctx.fillStyle=stock[i];ctx.fill();
   ctx.font=(i%2?'italic bold ':'bold ')+'45px Georgia';ctx.textAlign='center';
   ctx.fillStyle=text[i];ctx.fillText(words[i],0,-36,104);
   ctx.fillRect(-51,-81,102,3);ctx.fillRect(-51,79,102,3);
   ctx.font='bold 15px monospace';ctx.fillText(i===3?'ORANGE':'PORT NAMI',0,65);
   ctx.restore()
 }
 // A sliver of white above the ink supplies the rim and cap reflections.
 ctx.fillStyle='white';ctx.fillRect(0,0,12,12);
 function label(i,x,y,z,w,h,a=0){
   const r=Math.cos(a)*w*.5,d=-sin(a)*w*.5;
   for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
     p.push(x+s*r,y+t*h*.5,z+s*d);
     uv.push((i+.5+s*.455)/6,.5+t*.426);
     const k=(.62+t*.14+s*.038)*(z<0?.86:1);
     tone.push(k,k*.94,k*.89);index.push(p.length/3-1)
   }
 }
 // One indexed mesh for all of the printed stock. The foil highlight bends
 // around the rolled shoulders. Only front rows need a full profile.
 const can=[[.84,0,.24],[1,.06,.9],[1,.11,.3],[1,.11],[1,.9],[1,.9,.8],[.86,.95,.39],[.91,1,1.54],[0,1,.7]];
 const bottle=[[.9,0,.14],[1,.055,.35],[1,.12,.23],[1,.12],[1,.66],[1,.66,.26],[.92,.718,.34],[.46,.846,.45],[.4,.926,.19],[.49,.93,.91],[.49,1,.75],[0,1,1]];
 function drink(i,x,y,z,a,tall){
   const path=tall?bottle:can,r=tall?.077:.083,h=tall?.367:.297,base=p.length/3;
   // Hide the seam at the rear.
   for(let j=-6;j<=6;j++){
     const b=j*PI/6,dx=sin(a+b)*r,dz=Math.cos(a+b)*r;
     const gleam=.28+.59*max(0,Math.cos(b))+.89*Math.cos(b+.52)**30;
     for(let k=0;k<path.length;k++){
       const [radius,t,rim]=path[k];
       p.push(x+dx*radius,y+t*h,z+dz*radius);
       if(rim){
         uv.push(.007,.976);
         tone.push(rim*gleam*.77,rim*gleam*.854,rim*gleam)
       }else{
         uv.push((i+.5+max(-.47,min(.47,j*.164)))/6,k===3?.04:.957);
         const light=gleam*(k===3?.69:1.04);
         tone.push(light*.94,light,light*(z< -3?1.19:.94))
       }
       if(j<6&&k<path.length-1){
         const v=base+(j+6)*path.length+k,next=v+path.length;
         index.push(v,next,v+1,v+1,next,next+1)
       }
     }
   }
 }
 function finish(){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('color',new T.Float32BufferAttribute(tone,3));geo.setIndex(index);
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const stock=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
   stock.userData.shop=true;parent.add(new T.Mesh(geo,stock))
 }
 return {label,drink,finish}
}

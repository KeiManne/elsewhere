import {scenery} from './boardwalk.js';
const {PI,sin,max,min}=Math;
const plum=0x302137,red=0xb63528,cream=0xffedbe,slate=0x374352,brass=0xe4a147;

// The shop occupies the actual Ocean Drive lot. Local -Z points down its main aisle.
export const origin=10.41;
export function fittings(T,room,api,glass){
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
     // Project the same westward ray used by the offline light bake.
     // Allow the soft edge to grow further inside the shop.
     float t=4.86-p.z;
     vec2 pane=vec2(abs(p.x-.4733*t),p.y+.3686*t);
     float penumbra=.036+.016*max(.0,t);
     float edge=min(abs(pane.x-1.45),abs(pane.x-3.88));
     float sun=smoothstep(.029,.069+penumbra,edge);
     sun*=smoothstep(.51,.61+penumbra,pane.y)*(1.-smoothstep(2.03,2.13+penumbra,pane.y));
     sun*=(1.-smoothstep(6.24,6.36,pane.x))*smoothstep(.065,.148+penumbra,abs(pane.y-1.536));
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
     vec3 signGap=max(abs(p-vec3(5.06,2.066,4.735))-vec3(.68,.164,0.),0.);
     diffuseColor.rgb+=vec3(.009,.086,.067)/(1.+48.*dot(signGap,signGap));
   `)
 };
 const shell=scenery(T,room,ink),lit=scenery(T,room);
 const {box,rod,sign}=shell;
 function pane(parent,x,y,z,w,h){
   // The bake has no street and only needs the opaque geometry.
   if(!glass)return;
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
 // Suspend the sign in the end bay, behind the glass and clear of the track.
 for(const x of [4.431,5.689])rod(x,2.264,4.729,x,2.835,4.729,.008,slate);
 box(5.06,2.066,4.723,1.748,.546,.069,plum);
 for(const y of [1.818,2.314])lit.box(5.06,y,4.76,1.677,.012,.014,0x73fff2);
 sign(5.06,2.066,4.761,1.685,.472,'OPEN','#241f40','#63ffed');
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
   box(s*5.99,3.09,0,.75,1.27,9.59,0xd9c9a4);
   box(s*5.857,2.68,0,1.075,.057,9.59,0x693921);
   lit.box(s*5.467,2.629,0,.1,.047,9.58,0xffe2ad);
   // Small cabinet signs leave the hanging checkout sign legible.
   for(let j=-1;j<=1;j++){
     if(s<0&&j===1)continue;
     const b=2.967*j;
     sign(s*5.587,2.972,b,1.546,.266,(s>0?['PANTRY','SWEETS','COFFEE']:['SNACKS','SODA'])[j+1],'#3a2621','#ffe7b9',-s*PI/2);
     box(s*5.67,2.977,b,.133,.34,1.62,0x6d4527)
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

// Two shop windows under the Lyrebird marquee. The whole store shares
// one sheet of printed matter and a single piece of glass.
const {PI,sin,cos,abs,max,min,exp,hypot}=Math;
const lamps=[-4.69,-1.65,1.65,4.69];
const pilots=[-.42,-.14,.14,.42];

// A lyrebird mimics what it hears. Let the shoes on the other side of
// the glass answer once per visit, in the rhythm of the last four steps.
export function footstepReply(roof,glow){
 const {x,z,nx,nz,half,depth}=roof;
 const hits=[];
 let time=0,next=-1,start=0,reverse=false;
 function clear(){hits.length=0;next=-1;glow.fill(0)}
 function step(dt,p,heading,speed,foot,api,blocked){
   const u=(p.x-x)*nz-(p.z-z)*nx,v=(p.x-x)*nx+(p.z-z)*nz;
   if(blocked||abs(u)>half+(next===-1?2.5:1)||v<0||v>depth+1){
     if(hits.length)clear();
     return
   }
   time+=dt;
   if(next===-1){
     // A sprint can carry a shoe over two metres between footfalls.
     // Listen a stride early, but only answer beneath the marquee.
     if(hits.length&&time-hits.at(-1).at>1.1)hits.length=0;
     const last=hits.at(-1);
     if(foot&&(!last||time-last.at>.09)){
       if(hits.length===4)hits.shift();
       hits.push({at:time,u,foot});return
     }
     if(hits.length<4||speed>.25||time-last.at<.54||time-hits[0].at>3.5||abs(u)>half||v>depth)return;
     reverse=last.u<hits[0].u;start=time-hits[0].at;next=0
   }
   const fade=exp(-dt*4.2);
   for(let i=0;i<4;i++)glow[i]=glow[i]<.002?0:glow[i]*fade;
   if(next===4||time-start<hits[next].at-1e-6)return;
   const i=reverse?3-next:next,along=lamps[i]-u;
   const dx=nz*along-nx*(v+.81),dz=-nx*along-nz*(v+.81);
   const d=hypot(dx,dz);
   const pan=(cos(heading)*dx-sin(heading)*dz)/max(1,d);
   api.foley('shopStep',hits[next].foot/(1+d*.09),pan*.86);
   if(!api.reduced)glow[i]=1;
   next++
 }
 return {step,clear,point:{x:x+1.7*nx,z:z+1.7*nz,name:'The Lyrebird',icon:'vinyl'}}
}

// 33 1/3 rpm display platter visible in the front window of The Lyrebird.
export function turntableStep(angle,dt,glow,reduced=false){
 const energy=glow?min(1,(glow[0]+glow[1]+glow[2]+glow[3])*.65):0;
 if(reduced)return {angle,pulse:0};
 const next=(angle+dt*2*PI/1.8)%(2*PI);
 return {angle:next,pulse:energy}
}

function press(T){
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
 const c=sheet.getContext('2d'),ink='#161f22',ivory='#ffefcf',red='#ec4722',gold='#ffc567';
 function rect(x,y,w,h,s){c.fillStyle=s;c.fillRect(x,y,w,h)}
 function circle(x,y,r,s){c.fillStyle=s;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 function type(s,x,y,font,col,w){c.fillStyle=col;c.font=font;c.fillText(s,x,y,w)}
 const stock=[ivory,'#698db2',red,ink,'#31534c','#f4ad4f','#a1ad76','#432c25','#463698','#922027','#ebcb86','#4f8388','#1c3134','#ec8558','#bc3730','#a9bfc1'];
 const titles=['On the Water','Alba','DOWNTOWN','G12','MORNING','The Yarra','NEXT STOP','Blue Room','Resonance','BLUE HOUR','Starlight','WEST 45TH','Midnight','At Chiefs','Marquis','Orchard'];
 rect(0,0,1024,512,ivory);
 for(let i=0;i<titles.length;i++){
   c.save();c.translate(128*(i%8),128*Math.floor(i/8));c.beginPath();c.rect(0,0,128,128);c.clip();
   const b=stock[i],e=stock[(i+3)%16],f=[0,1,2,5,6,10,11,13,15].includes(i)?ink:ivory;
   rect(0,0,128,128,b);
   if(i%4===0){
     for(let j=0;j<14;j++)circle(62+8*sin(j*.4),77,49-3.5*j,j%2?b:e)
   }else if(i%4===1){
     circle(80,56,31,ivory);
     for(let j=0;j<12;j++)rect(j*12,109-22*sin(j*.3)-18*sin(j*.77),11,90,e)
   }else if(i%4===2){
     for(let j=0;j<7;j++)type(titles[i],5,40+12*j,'900 16px Arial',j===3?(f===ink?ivory:gold):f,117)
   }else{
     for(let j=0;j<4;j++){circle(17+33*j,68,27,e);rect(16+j*33,31,13,97,f)}
   }
   type(titles[i],6,23,i%2?'italic bold 23px Georgia':'900 19px Arial',f,115);
   rect(4,4,120,1,f);rect(6,122,50,1,f);circle(117,117,5,red);
   c.restore()
 }
 // Make the lyre and its two rows of tail feathers part of the print.
 rect(0,256,1024,129,'#102422');
 for(const s of [-1,1]){
   c.save();c.translate(512+s*401,325);c.scale(s,1);
   c.strokeStyle=gold;c.lineWidth=3;
   for(let j=-3;j<=3;j++){
     c.beginPath();c.moveTo(0,39);c.quadraticCurveTo(j*3,-17,j*19,-40+2*j*j);c.stroke()
   }
   for(const side of [-1,1]){
     c.beginPath();c.moveTo(0,39);c.bezierCurveTo(110*side,32,92*side,-55,65*side,-19);c.stroke()
   }
   c.restore()
 }
 c.textAlign='center';
 type('The Lyrebird',512,356,'italic bold 114px Georgia',ivory,636);
 for(const y of [264,376])rect(16,y,992,2,gold);
 for(const [i,s] of ['R E C O R D S','B U Y    •    S E L L    •    T R A D E'].entries()){
   rect(i*512,388,512,56,'#efd390');
   type(s,i*512+256,429,'bold 37px Arial',ink,455)
 }
 for(const [i,s] of ['JAZZ','SOUL','NEW YORK','IMPORTS'].entries()){
   rect(i*116,449,112,63,'#24201a');
   type(s,56+i*116,494,'bold 36px Georgia',ivory,102)
 }
 rect(465,448,142,64,ivory);type('USED   $5',536,494,'900 43px Arial',ink,126);
 rect(612,448,272,64,'#163734');
 type('Walk four steps and stop.',748,490,'italic bold 29px Georgia',ivory,251);
 // Walnut grain runs along the board. Keep a plain white swatch for
 // metalwork and bulbs, well away from the other cells at lower mips.
 rect(890,446,134,66,'#fff');
 for(let j=0;j<64;j++){
   const v=207+16*sin(j*33)+11*cos(j*.76);
   rect(892,448+j,70,1,'rgb('+v+','+v+','+v+')')
 }
 // The last 40 pixels of the sheet are a brass bezel and amber lens.
 rect(984,460,40,40,'#020201');
 circle(1004,480,18,'#53361e');circle(1004,481,15,'#100803');
 circle(1004,480,13,'#b45719');circle(1004,477,9,'#d77a33');circle(1001,473,3,ivory);
 const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return tex
}

export function recordShop(T,scene,roof,uniforms,reflect){
 const {x,z,nx,nz,half}=roof,yaw=Math.atan2(nx,nz);
 const pos=[],rgb=[],uv=[],index=[],tint=new T.Color(),hot=new T.Color();
 let seed=34402;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const metal=0x80634a,lip=0xd29f62,trim=0x211b17,oak=0x955336,lacquer=0x603022;
 function quad(vertices,colour,shade,art,light=1){
   const start=pos.length/3;
   tint.set(colour);
   const [a,b,w,h]=art||[971,480,2,2];
   const coords=[a+1,b+h-1,a+w-1,b+h-1,a+w-1,b+1,a+1,b+1];
   for(let j=0;j<4;j++){
     const [x,y,z]=vertices[j];
     pos.push(x,y,z);uv.push(coords[j*2]/1024,1-coords[j*2+1]/512);
     if(shade<0)hot.copy(tint).multiplyScalar(-shade);
     else{
       let pool=0;
       for(const x0 of lamps){
         const d=x-x0,dy=y-2.39,dz=z+.81;
         pool+=2.98/(.61+2.14*d*d+dy*dy+dz*dz*1.07)
       }
       const back=.56*exp(-1.45*(z+3.92)**2)*(.73+.24*cos(x*2.61));
       const damp=min(1,.37+max(0,y)*.46)*shade*light;
       hot.setRGB((.148+pool+back)*damp,(.141+.686*pool+.47*back)*damp,(.191+.405*pool+.34*back)*damp).multiply(tint)
     }
     rgb.push(hot.r,hot.g,hot.b)
   }
   index.push(start,start+1,start+2,start,start+2,start+3)
 }
 const plane=(x,y,z,w,h,c,shade=1,art=null)=>quad([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],c,shade,art);
 function box(x,y,z,w,h,d,c,l=1){
   const a=x-w/2,b=x+w/2,o=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
   plane(x,y,f,w,h,c,l,c===oak||c===lacquer?[892,448,70,64]:null);quad([[a,t,f],[b,t,f],[b,t,k],[a,t,k]],c,l*1.16);
   quad([[b,o,f],[b,o,k],[b,t,k],[b,t,f]],c,l*.64);
   quad([[a,o,k],[a,o,f],[a,t,f],[a,t,k]],c,l*.76);
   quad([[a,o,k],[b,o,k],[b,o,f],[a,o,f]],c,l*.36)
 }
 const cover=(x,y,z,size,i)=>plane(x,y,z,size,size,0xffffff,1,[128*(i%8),128*Math.floor(i/8),128,128]);
 function cone(x,y,z,r,base,h,c,light,steps=22){
   for(let i=0;i<steps;i++){
     const p=2*PI*i/steps,q=2*PI*(i+1)/steps;
     const at=(u,v,w)=>[x+sin(u)*v,w,z+cos(u)*v];
     quad([at(p,r,y),at(q,r,y),at(q,base,y+h),at(p,base,y+h)],c,light*(.77+.19*cos(p)+.3*sin(3*p)))
   }
 }
 // Let the record peek past its sleeve. Only the exposed arc is visible.
 function vinyl(x,y,side){
   const at=(a,r)=>[x+side*(.26+cos(a)*r),y+sin(a)*r,-.567];
   for(let i=0;i<22;i++){
     const a=PI*(i/22-.5),b=a+PI/22;
     const shine=.45+1.96*Math.pow(max(0,cos(2*a+.4)),12);
     quad([at(a,.093),at(b,.093),at(b,.3),at(a,.3)],0x24212c,shine);
     quad([at(a,0),at(b,0),at(b,.093),at(a,.093)],side>0?0xffbe42:0xee4921,.92)
   }
 }
 // Walnut cabinets, sleeves in staggered rows, and a collection of well used bins.
 for(const s of [-1,1]){
   box(s*half,1.91,-2.12,.143,3.76,4.22,oak);
   box(s*half/2,.33,-2.14,half,.21,4.26,lacquer);
   box(s*half/2,3.55,-2.14,half,.20,4.26,trim);
 }
 plane(0,1.84,-4.04,12.7,4.1,0x1e2323);
 for(let q=0;q<12;q++){
   const x=-5.61+q*1.02;
   box(x-.492,1.97,-3.78,.064,3.44,.55,oak);
   for(let m=0;m<6;m++){
     const y=.48+m*.478;
     box(x,y,-3.75,1.02,.044,.66,lacquer);box(x,y+.01,-3.398,.957,.008,.009,metal);
     if((m+q)%3){
       const k=(q*5+m*3)%16;
       cover(x-.216,y+.229,-3.49,.409,k);cover(x+.216,y+.225,-3.51,.397,(k+9)%16)
     }else for(let i=0;i<16;i++)plane(x-.421+i*.057,y+.21,-3.51,.046,.343+.06*rand(),[0xebd09b,trim,metal,0x4b6c70][i%4]);
   }
 }
 for(const [bin,x] of lamps.entries()){
   const side=Math.sign(x);
   box(x,.672,-.765,2.79,.754,.917,lacquer);
   box(x,.976,-.735,2.86,.131,.974,oak);
   box(x,.968,-.222,2.86,.018,.051,lip);
   for(let m=0;m<6;m++){
     const u=x+(m-2.5)*.448;
     for(let j=0;j<6;j++)cover(u,1.197+rand()*.047+j*.026,-.372-j*.106,.397,(bin*6+m+j*7)%16);
     box(u-.214,1.163,-.777,.026,.234,.91,metal)
   }
   box(x,1.068,-.274,2.7,.073,.042,oak);
   plane(x-.63,.82,-.239,.528,.204,0xffffff,1.6,[bin*116,449,112,63]);
   if(bin===0||bin===3)plane(x+.62,.82,-.239,.574,.162,0xffffff,1.3,[465,448,142,64]);
   box(x,3.142,-.812,.021,.875,.021,trim);
   cone(x,2.633,-.81,.315,.089,.229,0x23605d,.91);
   cone(x,2.616,-.81,.321,.321,.026,lip,1.72);
   cone(x,2.603,-.81,.302,.302,.021,0xffcd78,-1.63);
   cone(x,2.511,-.81,.073,.115,.121,0xffd691,-2.41);
   cone(x,2.484,-.81,0,.073,.027,0xffd691,-2.41);
   cone(x,2.858,-.81,.095,.095,.036,lip,1.74);
   box(x,2.88,-.81,.139,.084,.139,metal);
   // The inner pair sits just clear of the sign.
   const a=x+(abs(x)>3?.76:1.04)*side;
   vinyl(a,abs(x)>3?1.745:2.475,abs(x)>3?-side:side);
   for(const u of [-.26,.26])box(a+u,2.53,-.516,.006,2.04,.006,metal);
   for(let j=0;j<2;j++){
     box(a,1.745+j*.73,-.508,.653,.641,.073,trim);
     cover(a,1.745+j*.73,-.465,.608,[3,0,9,6,13,15,2,11][bin*2+j])
   }
 }
 for(let i=-4;i<=4;i++){
   if(!i)continue;
   const a=i*half/4,edge=abs(i)===4;
   box(a,edge?1.945:1.73,.017,edge?.16:.047,edge?3.03:2.6,.138,trim);
   box(a,edge?1.945:1.73,.098,edge?.073:.013,edge?3.03:2.6,.028,metal)
 }
 for(const y of [.47,3.031,3.422])box(0,y,.076,12.48,.057,.151,metal);
 for(const s of [-1,1]){
   box(s*3.14,3.232,.003,5.872,.41,.113,trim);
   plane(s*3.14,3.232,.07,5.872,.37,0xffdeb3,-1.22,[s>0?512:0,388,512,56])
 }
 // Listening plinth and direct-drive turntable displayed centre-window.
 box(0,.672,-.79,1.02,.754,.84,lacquer);
 box(0,.976,-.76,1.09,.128,.9,oak);
 box(0,.968,-.285,1.09,.018,.048,lip);
 box(0,1.072,-.79,.64,.064,.52,trim);
 box(0,1.106,-.79,.62,.014,.5,0x34312d);
 // Tonearm pillar, curved arm resting on the vinyl, and warm amber strobe.
 cone(.235,1.112,-.95,.036,.028,.048,lip,1.5,14);
 box(.162,1.158,-.86,.012,.012,.24,lip,1.4);
 box(.118,1.154,-.75,.024,.016,.042,trim);
 cone(-.235,1.112,-.62,.024,.021,.018,0xffbc58,-2.1,12);
 for(const u of [-2.09,2.09])box(u,2.963,-1.66,.012,1.27,.01,lip);
 box(0,2.353,-1.66,4.57,.65,.122,trim);
 plane(0,2.353,-1.59,4.48,.56,0xffdcc4,-1.57,[0,256,1024,128]);
 // Mirror the pendants at the sign. Up close in portrait, the outer
 // two lights are beyond the edge of the screen.
 box(0,1.966,-1.66,1.59,.144,.101,trim);
 for(const x of pilots)plane(x,1.966,-1.602,.097,.097,0xffffff,-.64,[984,460,40,40]);
 box(0,1.692,-1.66,1.65,.413,.105,metal);
 plane(0,1.692,-1.598,1.588,.365,0xffebcd,-1.48,[612,448,272,64]);
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(index);
 const glow=new Float32Array(4),spin={value:0},pulse={value:0},clock=uniforms?.clock||{value:0};
 const interior=new T.Mesh(g,new T.MeshBasicMaterial({map:press(T),vertexColors:true,side:T.DoubleSide}));
 interior.material.onBeforeCompile=shader=>{
   shader.uniforms.reply={value:glow};
   shader.uniforms.clock=clock;
   shader.vertexShader='uniform vec4 reply;uniform float clock;\n'+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
     vec4 d=abs(position.x-vec4(${lamps.join(',')}));
     vec4 nearLamp=1.-smoothstep(vec4(.28),vec4(1.95),d);
     float lift=dot(reply,nearLamp);
     float breath=.06+.05*sin(clock*1.9+position.x*.9);
     if(uv.x>.96&&uv.y<.125){
       vec4 lens=1.-step(vec4(.08),abs(position.x-vec4(${pilots.join(',')})));
       vColor.rgb*=1.+vec3(18.,23.,28.)*dot(reply,lens)+vec3(.42,.36,.24)*breath;
     }else vColor.rgb*=1.+(vec3(2.35,1.56,.74)*lift+vec3(.32,.21,.1)*breath)*smoothstep(-3.65,-.72,position.z);`)
 };
 interior.material.customProgramCacheKey=()=>'lyrebird';
 interior.position.set(x,0,z);interior.rotation.y=yaw;scene.add(interior);
 // Spinning 12-inch vinyl record with warm groove sheen and crimson label.
 const disc=new T.Mesh(new T.CylinderGeometry(.21,.215,.014,32),new T.ShaderMaterial({
   uniforms:{spin,pulse,clock},
   vertexShader:`varying vec3 p;varying vec3 n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
     uniform float spin,pulse,clock;
     varying vec3 p;varying vec3 n;
     void main(){
       if(abs(n.y)<.5){
         float dots=.5+.5*sin(atan(p.x,p.z)*36.+spin*12.);
         gl_FragColor=vec4(mix(vec3(.24,.22,.2),vec3(.96,.72,.38),dots*(.5+.5*pulse)),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
         return;
       }
       float r=length(p.xz)/.21;
       float a=atan(p.x,p.z)+spin;
       float grooves=.5+.5*sin(r*170.+sin(a*2.)*.8);
       float sheen=pow(abs(cos(atan(p.x,p.z)-.55)),8.)*(.45+.55*grooves);
       vec3 vinyl=vec3(.045,.042,.052)+vec3(1.,.74,.38)*sheen*(.52+.85*pulse+.08*sin(clock*2.2));
       if(r<.33){
         float band=smoothstep(.26,.31,r);
         float ink=smoothstep(.04,.07,abs(sin(a)))*step(.09,r)*step(r,.24);
         vec3 label=mix(vec3(.82,.22,.14),vec3(.98,.79,.42),band+ink*.38);
         vinyl=label*(.78+.48*pulse);
       }
       if(r<.042)vinyl=vec3(.86,.74,.52);
       gl_FragColor=vec4(vinyl,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 disc.position.set(0,1.121,-.79);
 interior.add(disc);
 const pane=new T.Mesh(new T.PlaneGeometry(2*half,3.03),new T.ShaderMaterial({uniforms:{...uniforms,reply:{value:glow}},transparent:true,depthWrite:false,
   vertexShader:`varying vec3 p,n;varying vec2 q;
   void main(){q=position.xy;p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:reflect+`
   varying vec3 p,n;varying vec2 q;
   uniform vec4 reply;
   void main(){
     vec3 ray=normalize(p-cameraPosition);
     vec3 view=onGlass(p,ray,n,vec3(.043,.041,.045),q);
     float r=pow(1.-clamp(-dot(ray,n),0.,1.),2.);
     float streak=.037*noise(q*vec2(181.,3.))+sin(q.y*54.)*.007;
     gl_FragColor=vec4(view*1.32+vec3(.012,.015,.016),.08+.49*r+streak);
     // Project the filaments onto the glass along this view ray so the
     // bloom stays on the bulb when the player walks past at an angle.
     vec2 bulb=q+vec2(dot(ray.xz,vec2(n.z,-n.x)),ray.y)*(.829/max(.06,-dot(ray,n)));
     vec4 dx=bulb.x-vec4(${lamps.join(',')});
     float dy=bulb.y-.605;
     vec4 d2=dx*dx+dy*dy;
     float warmIdle=dot(vec4(.11),1./(1.+d2*14.));
     gl_FragColor.rgb+=vec3(.72,.36,.12)*warmIdle;
     if(dot(reply,vec4(1.))>.001){
       float core=dot(reply,1./(1.+d2*18.));
       float halo=dot(reply,1./(1.+d2*4.2));
       gl_FragColor.rgb+=vec3(2.46,1.08,.31)*core+vec3(.76,.34,.09)*halo;
       gl_FragColor.a+=.52*core+.18*halo;
     }
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`}));
 pane.position.set(x,1.945,z);pane.rotation.y=yaw;pane.translateZ(.019);scene.add(pane);
 const listener=footstepReply(roof,glow);
 let platterAngle=0;
 function step(dt,p,heading,speed,foot,api,blocked){
   listener.step(dt,p,heading,speed,foot,api,blocked);
   if(abs(p.x-x)<28&&abs(p.z-z)<28){
     const next=turntableStep(platterAngle,dt,glow,api.reduced);
     platterAngle=next.angle;
     spin.value=platterAngle;
     pulse.value=next.pulse
   }
 }
 return {...listener,step,glow,lamps,half}
}

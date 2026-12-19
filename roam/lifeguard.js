import {forge} from './streetMetal.js';
import {coastalFinish} from './streetGloss.js';

const {abs,sin,cos,PI,hypot,min,max}=Math;
const stands=[[-29,45,'07'],[-30,-39,'12']];
const deck=1.8,front=2.43,end=6.69,side=2.55,back=-2.82,width=.906;
const wood=0,paint=1,chrome=2,windowpane=3,bunting=4,lamp=5,stone=6;
const pine=0xa0734d,bleach=0xc99f72,tar=0x342c2a,metal=0x766659;
const white=0xfce9bc,vermillion=0xf43b1c,lagoon=0x418080,shade=0x173839;

export function lookout(x,z){
 if(x> -22||x< -33)return 0;
 for(const [a,b] of stands){
   const u=x-a,v=abs(z-b);
   if(v<=side&&u>=back&&u<=front)return deck;
   if(v<=width&&u>front&&u<end)return deck*(end-u)/(end-front)
 }
 return 0
}

export function rail(x,z,vehicle){
 if(x> -22||x< -33)return false;
 for(const [a,b] of stands){
   const u=x-a,v=abs(z-b);
   if(v>side+.076||u<back-.076||u>end+.06)continue;
   if(u>front+.064)return v<width+.062&&(vehicle||v>width-.046);
   return !!vehicle||v>side-.081||u<back+.051||u>front-.048&&v>width-.042||u> -1.56&&u<.91&&v<1.286
 }
 return false
}

export function obstruction(x,z){
 if(x< -34||x> -22)return false;
 if((x+27)**2+(z+29)**2<3.55**2)return true;
 for(const [a,b] of stands)if(abs(x-a+.32)<1.46&&abs(z-b)<1.518)return true;
 return false
}

function batten(T,kit,x,y,z,u,v,w,r,c,k=wood,d=r){
 const a=new T.Vector3(x,y,z),b=new T.Vector3(u,v,w),dir=b.clone().sub(a);
 const part=new T.BoxGeometry(r,dir.length(),d);
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
 const p=a.lerp(b,.5);
 kit.part(part.applyQuaternion(q).translate(p.x,p.y,p.z),c,k)
}

function shelter(T){
 const kit=forge(T),{box,rod,part}=kit;
 const bar=(...args)=>batten(T,kit,...args);
 const span=front-back;
 // Cross-braces and sand-darkened shoes under an open timber floor.
 for(const s of [-1,1])for(const t of [-1,1]){
   const x=2.24*s-.195,z=2.22*t;
   box(x,.882,z,.181,1.764,.181,pine,wood);
   box(x,.147,z,.204,.294,.204,tar,paint);
   box(x,.32,z,.216,.051,.216,metal,chrome);
   bar(x,.217,z-t*.11,x,1.591,-z+t*.11,.086,pine,wood,.137);
   bar(x,.22,z+t*.095,-.39-x,1.575,z+t*.095,.148,pine,wood,.092)
 }
 for(let i=0;i<7;i++)box(back+.142+(span-.284)*i/6,1.624,0,.115,.199,5.12,tar,wood);
 for(let i=0;i<33;i++)box(-.195,1.76,-side+(i+.5)*2*side/33,span,.08,2*side/33-.006,i%3?bleach:pine,wood);
 for(const s of [-1,1]){
   box(-.195,1.672,s*side,span,.242,.071,white,paint);
   box(s>0?front:back,1.672,0,.09,.242,side*2,white,paint);
   for(let j=0;j<=4;j++){
     const x=back+span*j/4,z=s*side;
     box(x,2.204,z,.087,1.036,.083,white,paint);
     if(j){
       const u=s>0?front:back,v=-side+2*side*j/4;
       if(s<0)box(u,2.204,v,.089,1.036,.089,white,paint)
     }
   }
   for(const h of [2.24,2.696]){
     const r=h<2.4?.033:.082;
     box(-.195,h,side*s,span+.096,r,.091,white,paint);
     box(front,h,s*(side+width)*.5,.091,r,side-width,white,paint);
     if(s===-1)box(back,h,0,.092,r,2*side,white,paint);
     bar(front,h,s*width,end,h-deck,s*width,r,white,paint,.089)
   }
   // Ramp stringers run down to the sand. Each board is eased over the next.
   bar(front,1.668,s*width,end,-.132,s*width,.175,pine,wood,.123);
   for(let j=0;j<=3;j++){
     const t=j/3,y=(1-t)*deck;
     box(front+(end-front)*t,.5*(y+.928),s*width,.091,y+.928,.091,white,paint)
   }
 }
 for(let i=0;i<29;i++){
   const t=i/29,x=front+t*(end-front),y=deck*(1-t);
   bar(x,y-.034,0,x+(end-front)/29-.004,y-deck/29-.034,0,.067,i%4?bleach:pine,wood,1.799);
   if(!(i%3))box(x+.071,y-.028,0,.032,.027,1.506,tar,wood)
 }
 // Overlapping boards below a continuous band of tinted glass.
 box(-.325,2.484,0,2.371,1.372,2.49,shade,paint);
 for(let i=0;i<11;i++){
   const h=1.856+i*.112;
   for(const s of [-1,1]){
     const c=i%3===1?0x4e9290:lagoon,w=.034+.003*(i%2);
     box(-.325+s*(1.205+w*.5),h,0,w,.109,2.562,c,wood);
     box(-.325,h,s*(1.245+w*.5),2.41,.109,w,c,wood)
   }
 }
 box(-.325,3.469,0,2.35,.821,2.436,0x113a44,windowpane);
 for(const s of [-1,1]){
   for(const h of [3.045,3.876]){
     box(-.325,h,1.278*s,2.617,.079,.092,white,paint);
     box(-.325+1.255*s,h,0,.103,.079,2.595,white,paint)
   }
   for(const t of [-1,0,1]){
     box(-.325+s*1.21,3.468,t*1.248,.087,.811,.072,white,paint);
     box(-.325+t*1.21,3.468,s*1.248,.068,.811,.089,white,paint)
   }
   box(-.325,3.986,1.52*s,3.21,.185,.084,0x1c555e,paint);
   box(-.325+1.601*s,3.986,0,.084,.185,3.126,0x1c555e,paint)
 }
 for(let i=0;i<19;i++)box(-.325,3.94,(i-9)*.16,3.16,.063,.156,pine,wood);
 box(-.325,4.098,0,3.307,.091,3.202,white,paint);
 for(let i=0;i<22;i++)box(-.325,4.149,(i-10.5)*.145,3.295,.026,.033,white,paint);
 box(-1.588,2.45,-.073,.133,.695,.945,white,paint);
 box(-1.661,2.457,-.073,.021,.591,.841,0xebe2ba,paint);
 for(let i=0;i<4;i++)box(-1.682,2.297+.107*i,-.073,.028,.013,.693,tar,paint);
 box(-.285,2.741,-1.299,.985,1.887,.046,shade,paint);
 box(-.285,2.741,-1.335,.864,1.841,.038,0xd85135,wood);
 box(-.285,3.285,-1.368,.634,.465,.029,shade,windowpane);
 box(-.576,2.723,-1.404,.137,.038,.077,metal,chrome);
 box(1.36,4.082,0,.146,.555,2.117,shade,paint);
 // Bell and lanyard share a yoke. The housing obscures the pivot pin.
 const bell=7,gold=0xfcbb46;
 const tip=-3.195;
 box(back,3.011,-.881,.069,.721,.078,white,paint);
 bar(back,3.095,-.881,tip,3.337,-.881,.049,metal,chrome);
 box(-3.012,3.376,-.881,.448,.061,.07,metal,chrome);
 box(tip,3.376,-.652,.061,.061,.462,metal,chrome);
 rod(tip,3.347,-.524,.046,.14,metal,chrome,'z');
 kit.lathe(tip,3.347,-.524,[[.016,-.012],[.018,-.046],[.051,-.05],[.091,-.08],[.103,-.195],[.14,-.242],[.149,-.259],[.144,-.269],[.129,-.264],[.07,-.106],[.01,-.081]],gold,bell,28);
 rod(tip,3.143,-.524,.014,.281,metal,bell);
 part(new T.SphereGeometry(.033,12,9).translate(tip,3.066,-.524),gold,bell);
 rod(tip,2.943,-.524,.012,.214,white,bell);
 part(new T.TorusGeometry(.041,.009,7,19).rotateY(PI/2).translate(tip,2.797,-.524),vermillion,bell);
 // White bands wound round a cork rescue ring, hung on two brass pegs.
 for(const i of [0,1,2,3]){
   const phase=(i+.38)*PI/2;
   for(const [angle,l,c] of [[phase,.357,white],[phase+.357,PI*.5-.357,vermillion]]){
     const loop=new T.TorusGeometry(.304,.083,9,17,l);
     part(loop.rotateZ(angle).translate(.064,2.313,1.389),c,paint)
   }
 }
 rod(.516,4.769,-.959,.027,2.31,white,chrome);
 const flag=new T.PlaneGeometry(1.128,.604,22,5).translate(1.09,5.58,-.959);
 part(flag,vermillion,bunting);
 return kit.mesh()
}

function beacon(T){
 const kit=forge(T),{box,lathe,rod,part}=kit;
 const slate=0x45575e,enamel=0xd0432e,bronze=0x9c7449;
 const turn=(profile,c,k)=>lathe(0,0,0,profile,c,k,48);
 turn([[3.326,-.09],[3.326,.296],[3.236,.35],[3.084,.35],[3.041,.721],[3.028,.834],[2.989,.878],[1.73,.878],[1.691,1.062]],0xbd9b76,stone);
 turn([[1.712,.914],[1.708,1.336],[1.602,1.423],[1.585,1.533]],slate,paint);
 const radius=h=>1.609-h*.077;
 for(let i=0;i<7;i++){
   const h=1.5+i*.913,e=h+.914;
   turn([[radius(h),h],[radius(e),e]],i%2?enamel:0xffefcd,stone);
   if(i%2){
     turn([[radius(h)+.029,h-.026],[radius(h)+.029,h+.021],[radius(h),h+.039]],enamel,stone);
     const t=.044;
     latheWindow(h+.38,radius(h+.38),i%3===1?PI:0);
     function latheWindow(y,r,a){
       for(const [w,d,c,id] of [[.185,.06,white,paint],[.146,.12,shade,windowpane]]){
         const port=new T.CylinderGeometry(w,w,d,22).rotateX(PI/2).translate(0,y,r+t);
         part(port.rotateY(a),c,id)
       }
     }
   }
 }
 box(.063,1.939,1.447,1.028,2.17,.17,slate,paint);
 for(let i=0;i<8;i++)box(.063+(i-3.5)*.11,1.911,1.553,.106,2.048,.028,0x195360,wood);
 box(.339,1.853,1.603,.161,.039,.076,bronze,chrome);
 turn([[1.053,7.316],[1.086,7.49],[1.199,7.532],[1.243,7.748],[1.887,7.977],[1.891,8.091],[1.978,8.106],[1.979,8.238],[.936,8.239]],slate,paint);
 turn([[1.158,8.23],[1.158,8.626],[1.067,8.687],[1.051,9.819]],bronze,chrome);
 turn([[1.079,8.694],[1.078,9.79]],0xffb54e,lamp);
 turn([[1.069,9.71],[1.428,9.788],[1.412,9.912],[1.196,9.957],[1.03,10.183],[.78,10.441],[.41,10.558],[.093,10.611],[.076,11.71],[0,11.91]],0x354645,chrome);
 for(let i=0;i<16;i++){
   const a=i*PI/8,x=sin(a),z=cos(a);
   rod(x*1.88,8.65,z*1.88,.028,.901,slate,chrome,'y',7);
   rod(x*1.081,9.251,z*1.081,.034,1.181,tar,chrome,'y',7);
   batten(T,kit,x*1.053,7.414,z*1.053,x*1.83,8.021,z*1.83,.104,slate,paint,.087)
 }
 for(const y of [8.591,9.074])part(new T.TorusGeometry(1.88,.03,6,48).rotateX(PI/2).translate(0,y,0),slate,chrome);
 for(let j=0;j<5;j++)turn([[1.078,8.76+.21*j],[1.091,8.775+.21*j],[1.077,8.79+.21*j]],bronze,chrome);
 return kit.mesh()
}

export function lifeguards(T,scene,shore,sign,cutaway){
 shore.bells={value:new T.Vector2()};
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,shore.gloss,{seaBreeze:shore.motionTime,rung:shore.bells});
   const props='varying vec3 plank,station; flat varying float treatment; uniform float seaBreeze;\n';
   s.vertexShader=props+'attribute float finishID; uniform vec2 rung;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     plank=position;treatment=finishID;
     if(finishID==7.){
       float a=instanceMatrix[3].z<0.?rung.x:rung.y;
       vec2 pivot=vec2(-3.195,3.347);
       transformed.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy-pivot)+pivot;
     }
     if(finishID==4.){
       float u=position.x-.526;
       transformed.z+=u*(.113*sin(8.*u-seaBreeze*5.)+.061*sin(21.*u-11.*seaBreeze+position.y*7.));
       transformed.y-=u*(.123+.036*cos(u*9.-4.*seaBreeze));
     }
     station=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   `);
   s.fragmentShader=props+coastalFinish+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float grain=fract(52.982*fract(dot(floor((plank.xz+plank.y*vec2(.51,.79))*242.),vec2(.06711,.00584))));
     float chip=sin(51.*plank.y+sin(plank.x*9.))*sin(87.*plank.x+plank.z*151.)+grain*.81;
     float scale=length(fwidth(plank));
     float wear=1.-smoothstep(.019,.067,scale);
     vec3 tone=diffuseColor.rgb;
     if(treatment==0.){
       float bands=plank.y>.42&&plank.y<1.554?plank.x+plank.z:plank.z+plank.y;
       float line=sin(507.*bands+4.*sin(plank.x*3.2+plank.y)+sin(plank.z*11.));
       diffuseColor.rgb*=.911+wear*(.113*line+.218*(grain-.5));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.453,.271,.133),.58*wear*smoothstep(1.12,1.39,chip));
     }else if(treatment==6.){
       float a=atan(plank.z,plank.x);
       vec2 blocks=vec2(a*5.093,plank.y*4.31);
       blocks.x+=.5*floor(blocks.y);
       vec2 line=abs(fract(blocks)-.5);
       float mortar=smoothstep(.462,.487,max(line.x,line.y));
       diffuseColor.rgb*=.938+wear*((grain-.5)*.17-.218*mortar);
     }else if(treatment==4.){
       if(plank.y<5.58)diffuseColor.rgb=vec3(1.,.59,.019);
     }else{
       diffuseColor.rgb*=.98+wear*(grain-.5)*.18;
     }
     diffuseColor.rgb*=.57+.43*smoothstep(.016,.51,station.y);
   `).replace('#include <opaque_fragment>',`
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     if(treatment==5.){
       vec3 dir=normalize(cameraPosition-station);
       float theta=dot(vec2(sin(.63*seaBreeze),cos(.63*seaBreeze)),dir.xz);
       float beam=pow(abs(theta),26.);
       float lens=.7+.25*cos(plank.y*151.);
       outgoingLight+=vec3(1.,.528,.129)*(.141+4.8*beam)*lens;
     }else if(treatment==3.){
       vec3 r=reflect(normalize(station-cameraPosition),n);
       float sky=smoothstep(-.13,.083,r.y);
       outgoingLight=.55*outgoingLight+mix(vec3(.034,.115,.148),vec3(.72,.57,.442),sky)*.27;
       outgoingLight+=.298*streetReady*streetView(station,r,1.63);
     }else if(treatment==4.){
       outgoingLight+=.53*diffuseColor.rgb;
     }else{
       bool polished=treatment==2.||treatment==7.;
       float rough=polished?.348:treatment==1.?.49:.77;
       outgoingLight+=coastLobe(station,n,tone,reflectedLight.directDiffuse,rough,polished?.78:.056);
     }
     #include <opaque_fragment>
   `);
   cutaway(s)
 };
 const cabins=new T.InstancedMesh(shelter(T),mat,stands.length);
 const light=new T.InstancedMesh(beacon(T),mat,1);
 const m=new T.Matrix4();
 stands.forEach(([x,z,id],i)=>{
   cabins.setMatrixAt(i,m.makeTranslation(x,0,z));
   sign(x+1.443,4.082,z,1.922,.478,'LIFEGUARD  '+id,'#184956','#fff2ca',PI/2)
 });
 light.setMatrixAt(0,m.makeTranslation(-27,0,-29));
 cabins.castShadow=cabins.receiveShadow=light.castShadow=light.receiveShadow=true;
 scene.add(cabins,light)
}

// Both huts signal the same ferry. Stopping the shot leaves it under way.
export function lookoutView(T,camera,api,shore,shuttle,p){
 const eye=new T.Vector3(),aim=new T.Vector3(),q=new T.Quaternion();
 let watching=false,time=0,struck=null,swing=0;
 const station=()=>p.x< -30&&stands.find(([x,z])=>p.x-x< -1.77&&p.x-x>=back&&abs(p.z-z)<1.49);
 function stop(){watching=false}
 function use(){
   if(watching){stop();return true}
   const stand=station();
   if(!stand)return false;
   if(shuttle.hail()){
     struck=stand;swing=.001;api.foley('bell',.94)
   }
   watching=!api.reduced&&api.motion.amount>0;
   time=0;
   api.clear();
   return true
 }
 function prompt(){
   if(!station())return '';
   if(watching)return 'Step back';
   if(!shuttle.crossing)return 'Ring the pier bell';
   return api.reduced||!api.motion.amount?'':'Watch the ferry'
 }
 function frame(dt,input,hero,canWatch,boom,angle,pitch,base){
   if(struck){
     swing+=dt;
     const a=api.reduced?0:.76*sin(swing*13)*Math.exp(-2.45*swing);
     if(struck[1]<0)shore.bells.value.x=a;
     else shore.bells.value.y=a;
     if(swing>3)struck=null
   }
   const stand=station();
   if(!stand||!canWatch||input.x||input.z||input.lookX||input.lookY||input.jump||!shuttle.crossing||api.reduced||!api.motion.amount)stop();
   // A boom obstructed by the hut used to point vertically at the deck.
   if(p.x< -22&&boom<1.64&&lookout(p.x,p.z)===deck){
     const reach=min(.587,boom);
     camera.position.set(p.x+reach*sin(angle),deck+1.628,p.z+reach*cos(angle));
     const glance=stand?max(0,min(.255,(.87-camera.aspect)*.72))*max(0,sin(angle)):0;
     camera.rotation.set(pitch*.72-.26*glance,angle-glance,0,'YXZ');
     hero.root.visible=false
   }
   if(!watching)return 0;
   hero.root.visible=false;
   const [x,z]=stand,{x:bx,y:bz}=shore.wake;
   time+=dt;
   const w=min(1,time/1.03,shuttle.remaining),pull=w*w*(3-2*w);
   eye.set(x+back-.734,4.296,z);
   const dx=bx-eye.x,dz=bz-eye.z,d=hypot(dx,dz);
   const hull=shore.wake.z;
   const fore=(dx*sin(hull)+dz*cos(hull))/d,star=(dx*cos(hull)-dz*sin(hull))/d;
   let left=0,right=0;
   // Fit the two floats inside the horizontal field, including the longer
   // one nearest the viewer. The mid-point of the angles is off-centre.
   for(const a of [-4.36,4.36])for(const b of [-15.6,15.6]){
     const azimuth=Math.atan2(fore*a-star*b,d+star*a+fore*b);
     left=min(left,azimuth);right=max(right,azimuth)
   }
   const span=max(5.53/d,Math.tan((right-left)*.5)/camera.aspect);
   const lens=min(119,Math.atan(span*1.179)*360/PI);
   // Zoom to keep the hull in view as the shuttle clears the sandbar.
   aim.copy(camera.position);q.copy(camera.quaternion);
   camera.position.copy(eye);camera.lookAt(bx,2.848,bz);
   camera.rotation.y+=(left+right)*.5;
   camera.position.lerp(aim,1-pull);camera.quaternion.slerp(q,1-pull);
   return base+(lens-base)*pull
 }
 return {frame,prompt,use,stop}
}

import {runningGear} from './roadBed.js';
import {avenueLight} from './night.js';
import {crossing as pedestrian} from './rightOfWay.js';
import {streetFleet,alloyWheel,vehicleParts} from './trafficSkin.js';
import {coupeSkin,coupeDoor} from './coupeSkin.js';
import {sedanSkin} from './sedanSkin.js';
import {bay} from './garage.js';
import {overlap} from './lanes.js';

// At parking speeds the back wheels trace a tighter arc than the front.
// At speed the tyres take time to recover their grip after a slide, and
// steering into the slide catches the tail cleanly without killing exit pace.
export function gearbox(){
 const {abs,exp,min,max,sign,tan,atan}=Math;
 const limit=(x,a)=>min(a,max(-a,x));
 const relax=(x,target,rate,dt)=>x+(target-x)*(1-exp(-rate*dt));
 let steer=0,yawRate=0,slip=0,reverseDelay=0;
 function reset(){steer=yawRate=slip=reverseDelay=0}
 function step(dt,input,car,speed,sand=false){
   const {x,z,boost,jump}=input,specs=car.handling;
   const fast=abs(speed),throttle=min(1,abs(z)),ratio=min(1,fast/30);
   const brake=speed*z<0&&throttle>.025;
   const tyres=car.tyres,loose=tyres?.sand??(sand?1:0),wet=tyres?.wet||0;
   const target=limit(x,1)*(.58+.42*min(1,abs(x)));
   // Countersteer is steering against the slip angle (turning into the slide).
   const countersteer=speed>2&&!jump&&abs(slip)>.08&&target*slip<0
     ?min(1,(abs(slip)-.08)*3.4)*min(1,abs(target)*1.4):0;
   // Ease into lock at speed. Centre the rack faster on release or countersteer.
   const winding=steer*target>=0&&abs(target)>abs(steer);
   const rackRate=winding?14-6.5*ratio:17+7*countersteer-3*ratio;
   steer=relax(steer,target,rackRate,dt);
   if(abs(steer)<.001)steer=0;
   let velocity=speed;
   reverseDelay=max(0,reverseDelay-dt);
   if(z>=0)reverseDelay=0;
   if(jump||brake||throttle<.025||reverseDelay>0){
     const drag=1.86+fast*.083+fast*fast*.0045;
     const stopping=jump?25-15.5*abs(steer):brake?specs.brake*(.4+.6*throttle):drag;
     velocity=sign(speed)*max(0,fast-stopping*dt*(1-.17*loose-.246*wet));
     // A held brake selects reverse only after the car has actually stopped.
     if(brake&&speed>0&&!velocity)reverseDelay=.105
   }else{
     const top=z<0?8.9:car.speed*(boost?1.24:1);
     const force=z<0?10.8:specs.force*(boost?1.28:1);
     const power=force*throttle*(1-.244*min(1,fast/top)**2);
     const drag=(1-throttle)*(.123*fast+.0065*fast*fast)+max(0,fast-top)*1.82;
     const pace=fast<top?min(top,fast+dt*(power-drag)):fast-dt*drag;
     velocity=sign(z)*max(0,pace)
   }
   if(loose||wet)velocity*=exp(-dt*(loose*.45+wet*.062));
   const pace=abs(velocity),wheel=steer*specs.lock/(1+.052*pace+.0026*pace*pace);
   const curvature=-tan(wheel)/2.566;
   const drift=jump?min(1,pace/6):0;
   const maxRate=min(pace*.342,2.08-1.21*ratio)*(1+.65*drift);
   const desired=limit(velocity*curvature*(1+.95*drift),maxRate);
   yawRate=limit(relax(yawRate,desired,14+4*countersteer+drift-4*ratio,dt),maxRate);
   const yaw=dt*yawRate;
   // The centre of the chassis moves a half wheelbase ahead of the rear axle.
   // Blend to momentum through a handbrake turn and catch it cleanly on countersteer.
   const track=atan(curvature*1.283)*(1-drift)/(1+.011*pace*pace);
   const grip=specs.grip*(1-.22*ratio)*(tyres?.grip??(sand?.67:1))*(1-.86*drift)*(1+.72*countersteer);
   const retain=exp(-dt*grip);
   slip=limit(track+(slip-track)*retain-yawRate*(1-retain)/grip,min(.88,pace*.2));
   const scrubDrag=1-.46*countersteer;
   velocity*=exp(-dt*(abs(slip-track)*.39*scrubDrag+abs(yawRate)*ratio*.083));
   const slideAngle=abs(slip-track);
   const drifting=slideAngle>.13&&pace>4;
   if(tyres){
     tyres.scrub=min(1,pace/7)*min(1,max(drift*.82,(slideAngle-.055)*3.6,(brake?.34:0)*ratio));
     tyres.locked=!!jump
   }
   return {velocity,turn:steer,wheel,slip,yaw,braking:jump||brake||reverseDelay>0,drifting,countersteer,roll:limit(-velocity*yawRate/21,1)}
 }
 return {step,reset}
}

// Detect when the player cuts off, blocks or brushes past a traffic driver so
// the driver can tap the horn and flash their headlamps without spamming.
export function detectCutoff(b,playerPos,playerCar,playerSpeed,dt,braking){
 if(!playerCar||!playerPos||!(dt>0)){b.stuck=0;return null}
 if(b.honkCooldown>0){
   b.honkCooldown=Math.max(0,b.honkCooldown-dt);
   if(b.honkCooldown>0)return null
 }
 const fx=-Math.sin(b.yaw),fz=-Math.cos(b.yaw);
 const dx=playerPos.x-b.x,dz=playerPos.z-b.z;
 const ahead=dx*fx+dz*fz,across=Math.abs(dx*fz-dz*fx);
 const inLane=ahead>2.4&&ahead<11.5&&across<2.25;
 if(inLane&&braking&&b.pace>2.2){
   b.stuck=0;return 'cutoff'
 }
 if(ahead>2.2&&ahead<7.8&&across<2.15&&b.pace<.45){
   b.stuck=(b.stuck||0)+dt;
   if(b.stuck>.65){b.stuck=0;return 'blocked'}
 }else b.stuck=0;
 const carYaw=playerCar.root?.rotation?.y??playerCar.yaw??0;
 if(Math.abs(playerSpeed)>10&&ahead>1.5&&ahead<13&&across<2.75&&b.pace>2.5&&Math.cos(carYaw-b.yaw)<-.5){
   return 'oncoming'
 }
 return null
}

// Brake to the painted line. Once committed to crossing on amber the
// driver clears the intersection, even if the lamp changes overhead.
export function signalLimit(b,t){
 const lane=Math.round(b.x/30),forward=Math.cos(b.yaw);
 if(Math.abs(forward)<.93||Math.abs(b.x-30*lane)>4.6)return Infinity;
 const row=forward>0?Math.floor((b.z+60)/40):Math.ceil((b.z+60)/40);
 if(row<0||row>3)return Infinity;
 const room=Math.abs(b.z+60-row*40)-7.74-b.length;
 const light=avenueLight(lane*4+row,t);
 if(light===2||room<-.2||room<b.pace*b.pace/(light?12:19)-.15)return Infinity;
 return Math.sqrt(12*Math.max(0,room))
}

// The cars share a unit wheel, and each painted shell is a single mesh.
export function motorPool(T,scene){
 const gen=buildMotorPool(T,scene);
 let step;
 do{step=gen.next()}while(!step.done);
 return step.value
}

export function* buildMotorPool(T,scene){
 const {PI,abs,min,max,sin,cos}=Math;
 const black=0x16121f,chrome=0xd6bfa1,glass=0x19293d,trim=0x292333;
 const shell=new T.MeshStandardMaterial({vertexColors:true,metalness:.29,roughness:.36,side:T.DoubleSide});
 const panes=new T.MeshStandardMaterial({color:0x182c41,transparent:true,opacity:.61,metalness:.21,roughness:.16,depthWrite:false,side:T.DoubleSide});
 panes.forceSinglePass=true;
 const reflections=scene.children.find(o=>o.material?.uniforms?.street)?.material.uniforms.street;
 shell.customProgramCacheKey=()=>reflections?'port-car-shell-ref':'port-car-shell';
 panes.customProgramCacheKey=()=>reflections?'port-car-panes-ref':'port-car-panes';
 // Project the reflected ray onto the nearest row of buildings. Passing
 // windows slide across paint and glazing without another scene render.
 shell.onBeforeCompile=panes.onBeforeCompile=shader=>{
   if(reflections){
     shader.uniforms.blockView=reflections;
     shader.fragmentShader='#define STREET_VIEW\nuniform sampler2D blockView;\n'+shader.fragmentShader
   }
   // Instance tint belongs on the painted panels, not the tyres and windows.
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
     T.ShaderChunk.color_vertex.replace('vColor.xyz *= instanceColor.xyz;', 'vColor.xyz *= mix(vec3(1.),instanceColor.xyz,step(.999,min(vColor.r,min(vColor.g,vColor.b))));'));
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 mirror = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     vec3 street = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
     vec2 lane = mod(street.xz+vec2(15.,0.),vec2(30.,40.))-vec2(15.,20.);
     vec2 plane = (vec2(5.6,6.4)-sign(mirror.xz)*lane)/max(abs(mirror.xz),vec2(.001));
     bool avenue = abs(lane.x)<abs(lane.y);
     float distanceToWall = clamp(avenue?plane.x:plane.y,1.,45.);
     vec3 farPoint = street + mirror*distanceToWall;
     float along = avenue?farPoint.z:farPoint.x;
     float cornice = 9.4+3.4*sin(.33*along);
     float building = smoothstep(4.8,6.8,farPoint.x)*(1.-smoothstep(cornice-.6,cornice+.6,farPoint.y));
     vec2 frame = abs(fract(vec2(along*.42,farPoint.y*.327))-.5);
     float pane = (1.-smoothstep(.29,.45,frame.x))*(1.-smoothstep(.22,.39,frame.y));
     vec3 block = mix(vec3(.21,.122,.087),vec3(.052,.082,.109),pane);
     block += vec3(.92,.27,.065)*pane*(1.-smoothstep(0.,.84,abs(farPoint.y-2.6)));
     vec3 coast = mix(vec3(.91,.606,.423),vec3(.13,.25,.43),smoothstep(.015,.83,mirror.y));
     #ifdef STREET_VIEW
       // The shopfronts and the cars use the same street panorama. Its
       // horizontal parallax follows the surface point in world space.
       float direction=sign(mirror.x);
       float az=atan(direction*mirror.z,max(.001,abs(mirror.x)))/PI+.5;
       float el=.5+atan(mirror.y,length(mirror.xz))*2./PI;
       vec2 tile=mirror.x<0.?vec2(0.,street.z>20.?1.:street.z< -20.?2.:0.):vec2(1.,street.z<0.?0.:2.);
       vec2 coord=(tile+clamp(vec2(az,1.-el),.01,.99))*vec2(.5,.25);
       vec3 shop=texture2D(blockView,vec2(coord.x,1.-coord.y),1.15).rgb;
       float amount=(1.-smoothstep(.05,.71,mirror.y))*smoothstep(.045,.31,abs(mirror.x));
       block=mix(block,shop*1.46,.8*amount);
       coast=mix(coast,shop,amount);
     #endif
     coast += vec3(.57,.29,.074)*pow(max(0.,dot(mirror,normalize(vec3(-.21,.205,-1.)))),24.);
     vec3 reflection = mix(vec3(.044,.036,.042),mix(coast,block,building),smoothstep(-.18,.03,mirror.y));
     float edge = pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
     float glazing = step(1.61*diffuseColor.r,diffuseColor.b)*step(.04,diffuseColor.b);
     float lacquer = smoothstep(.047,.21,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
     float sheen = mix(.011+.064*lacquer+.36*edge,.205+.419*edge,glazing);
     #ifdef USE_INSTANCING_COLOR
       sheen*=mix(1.,.68+.16*smoothstep(.9,1.44,street.y),glazing);
     #endif
     outgoingLight*=1.-.72*glazing;
     outgoingLight*=mix(.78,1.,smoothstep(.12,.74,street.y));
     outgoingLight+=reflection*sheen;
     #include <opaque_fragment>
   `)
 };
 const enamel=shell.clone();
 enamel.roughness=.24;enamel.metalness=.34;
 enamel.customProgramCacheKey=()=>reflections?'coupe-paint-ref':'coupe-paint';
 enamel.onBeforeCompile=shader=>{
   shell.onBeforeCompile(shader);
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float clearcoat=smoothstep(.048,.29,max(diffuseColor.r,diffuseColor.b))*(1.-glazing);
     outgoingLight*=1.-.20*clearcoat;
     outgoingLight+=reflection*clearcoat*(.082+.29*edge);
     outgoingLight+=vec3(1.,.74,.44)*pow(max(0.,dot(mirror,normalize(vec3(-.21,.205,-1.)))),251.)*(glazing+.51*clearcoat);
     #include <opaque_fragment>`)
 };
 const lights=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
 const {batch,dispose}=vehicleParts(T),d=new T.Object3D(),c=new T.Color();
 const wheelGeo=alloyWheel(batch,true);
 wheelGeo.computeBoundingSphere();
 const glyphs={K:['101','110','100','110','101'],M:['10001','11011','10101','10001','10001'],T:['111','010','010','010','010'],A:['010','101','111','101','101'],X:['101','101','010','101','101'],I:['111','010','010','010','111']};
 function lettering(group,text,y,z,step,back=true){
   const k=back?1:-1;
   let pen=-(Array.from(text).reduce((a,g)=>a+glyphs[g][0].length+1,0)-2)*.5;
   for(const glyph of text){
     const lines=glyphs[glyph];
     lines.forEach((row,j)=>Array.from(row).forEach((a,i)=>{
       if(a==='1')group.box(black,k*(pen+i)*step,y+(2-j)*step,z,step*.996,step*.996,.005)
     }));
     pen+=lines[0].length+1
   }
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.41,'#ffffff92');fade.addColorStop(1,'#ffffff00');
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
 const lightPool=new T.CanvasTexture(canvas),flat=new T.PlaneGeometry();
 const padCanvas=document.createElement('canvas');padCanvas.width=128;padCanvas.height=256;
 const shade=padCanvas.getContext('2d');
 shade.fillStyle='white';
 for(const [blur,alpha,w,l] of [[11,.61,83,196],[5,.84,72,164]]){
   shade.filter='blur('+blur+'px)';shade.globalAlpha=alpha;
   shade.fillRect(64-w/2,128-l/2,w,l)
 }
 shade.filter='blur(2px)';shade.globalAlpha=1;
 for(const side of [-1,1])for(const end of [-1,1])shade.fillRect(59+38*side,119+57*end,10,18);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(padCanvas),color:0x0c0714,transparent:true,opacity:.89,depthWrite:false,toneMapped:false});
 const roadLight=new T.MeshBasicMaterial({map:lightPool,color:0xffc47a,transparent:true,opacity:.38,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
 const flashLight=new T.MeshBasicMaterial({map:lightPool,color:0xfff1d4,transparent:true,opacity:.82,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 yield;
 // Cut each body shape once. Doors and brake lights still move separately.
 // A white vertex is bare paintwork, the same convention as street traffic.
 const forms=[];
 function coachwork(kind,paint){
   const coupe=kind===0,taxi=kind===1,off=kind===2,altima=kind===3,sedan=taxi||altima;
   const finishPaint=coupe?enamel:shell;
   const body=batch(),lit=batch(),lamps=batch(),{box,loft,disc}=body;
   const radius=off?.407:sedan?.34:.327;
   const belt=off?.99:sedan?.88:.722;
   const hood=off?.97:sedan?.81:.59;
   const roof=off?1.61:sedan?1.395:1.185;
   const bodyBase=off?.415:.272;
   box(black,0,bodyBase+.006,0,1.7,.17,3.74);
   const front=coupe?-1.01:off?-.93:-1.05, rear=coupe?1.39:off?1.67:1.17;
   const topF=coupe?-.26:off?-.57:-.55,topR=off?1.5:.68;
   const hinge=-.9,post=coupe?.34:.184,doors=[],windshield=batch();
   const seatHeight=off?.623:sedan?.485:.392;
   const details=altima?sedanSkin(T,{body,lit,lamps,doors,windshield,batch,shell,panes,paint}):null;
   if(!altima){
     // Split the shell at the pillars. The front cabin is actually hollow.
     if(coupe)coupeSkin(body,lit,lamps,paint,lettering,windshield);
     else{
       loft(paint,[[-2.07,.825,hood-.095],[-1.8,.946,hood],[-1.31,.97,hood+.055],[hinge,.93,belt]],bodyBase);
       loft(paint,[[post,.928,belt+.012],[.9,.934,belt+.035],[1.44,.97,belt+.063],[1.96,.899,belt+.024]],bodyBase);
       loft(glass,[[post,.715,roof],[topR,.707,roof],[rear,.845,belt+.06]],belt-.035);
       box(off?0xf2d08f:paint,0,roof+.006,(topF+topR)*.5,1.433,.065,topR-topF+.073);
     }
     box(trim,0,belt-.106,-.806,1.736,.208,.221);
     if(!coupe)windshield.quad(glass,[-.813,belt,front],[.813,belt,front],[.704,roof,topF],[-.704,roof,topF]);
     for(const s of [-1,1]){
       if(!coupe){
         box(black,s*.933,bodyBase+.064,0,.06,.093,3.67);
         box(chrome,s*.968,bodyBase+.121,0,.014,.025,3.57);
         box(black,s*.909,belt-.018,.71,.046,.039,.85)
       }
       box(black,s*.436,seatHeight,-.09,.61,.141,.543);
       box(trim,s*.436,(seatHeight+roof)*.5-.071,post-.04,.589,roof-seatHeight-.187,.127,.11);
       box(black,s*.436,roof-.166,post-.04,.31,.174,.144);
       const rise=roof-belt;
       if(!coupe)for(const [top,bottom] of [[topF,front],[topR,rear],[post,post]]){
         const a=bottom-top;
         box(paint,.762*s,belt+rise*.5,(top+bottom)*.5,.068,Math.hypot(rise,a,.12),.073,Math.atan2(-a,rise),0,s*.22)
       }
       // Work in car coordinates, then parent both layers to the A-pillar.
       const panel=batch(),window=batch(),pivot=new T.Group(),span=post-hinge,mid=(post+hinge)*.5;
       pivot.position.set(.918*s,0,hinge);doors.push(pivot);
       if(coupe)coupeDoor(panel,window,paint,s);
       else{
         panel.box(paint,.91*s,(belt+bodyBase+.089)*.5,mid,.084,belt-bodyBase-.089,span-.014);
         panel.box(trim,.853*s,(belt+bodyBase+.102)*.5,mid,.044,belt-bodyBase-.11,span-.08);
         panel.box(black,.915*s,belt+.01,mid,.089,.058,span);
         panel.box(chrome,.959*s,belt-.096,post-.17,.041,.033,.194);
         panel.box(chrome,.821*s,belt-.096,mid,.044,.036,.201);
         panel.box(paint,s*.987,belt+.102,front+.23,.195,.103,.19);
         panel.box(chrome,s*.991,belt+.106,front+.33,.173,.064,.014);
         window.quad(glass,[.871*s,belt,hinge],[.871*s,belt,post],[.709*s,roof,post],[.709*s,roof,topF]);
         panel.box(black,.797*s,belt+rise*.5,post-.022,.033,rise+.022,.037,0,0,s*.28);
         panel.box(black,.705*s,roof-.031,(topF+post)*.5,.046,.045,post-topF);
       }
       if(taxi){
         panel.box(black,s*.961,.619,mid,.026,.143,span);
         for(let j=0;j<13;j++)panel.box(0xf5d37d,s*.979,.584+.071*(j%2),-.84+j*.08,.012,.071,.08)
       }
       for(const [layer,material] of [[panel,finishPaint],[window,panes]]){
         const geo=layer.geometry();geo.computeBoundingSphere();
         const part=new T.Mesh(geo,material);part.position.copy(pivot.position).negate();pivot.add(part)
       }
       if(coupe)continue;
       lit.box(0xff9f25,s*.791,hood-.299,-2.083,.11,.06,.045);
       box(chrome,s*.944,belt-.105,1.02,.045,.03,.199);
       box(black,s*.931,belt-.25,.19,.015,.4,.021);
       lit.box(0xffead3,s*.637,hood-.17,-2.086,.287,.125,.041);
       box(black,s*.62,belt-.097,1.97,.481,.193,.073);
       // Recessed lenses with a silver divider and amber corner marker.
       box(0x491321,s*.62,belt-.098,2.013,.446,.158,.018);
       lit.box(0xdb731e,s*.791,belt-.103,2.028,.078,.124,.017);
       lit.box(0xffb657,s*.791,belt-.068,2.038,.073,.017,.006);
       for(const sign of [-1,1]){
         const x=s*(.575+.081*sign);
         lamps.box(0xda271e,x,belt-.099,2.03,.144,.119,.021);
         lamps.box(0xff6e43,x,belt-.084,2.042,.122,.024,.009);
         lamps.box(0xff382a,x,belt-.124,2.042,.122,.012,.008)
       }
       box(0x936554,s*.742,belt-.099,2.039,.011,.132,.011);
       box(chrome,s*.62,belt-.019,2.022,.452,.009,.018);
       box(black,s*.625,bodyBase-.053,2.024,.219,.113,.16);
       box(chrome,s*.625,bodyBase-.023,2.026,.235,.061,.134);
     }
     if(!coupe){
       box(black,0,hood-.204,-2.076,.828,.169,.048);
       for(let k=-4;k<=4;k++)box(chrome,k*.083,hood-.218,-2.107,.019,.089,.016);
       box(black,0,bodyBase+.021,1.973,1.84,.132,.132);
       box(chrome,0,bodyBase+.05,2.045,1.77,.024,.036);
       if(!off)lamps.box(0xf63216,0,roof-.078,topR+.175,.346,.027,.074);
       const plate=off?.644:belt-.119;
       lit.box(0xffdd8e,0,plate,2.013,.54,.206,.038);
       lettering(lit,'KM',plate,2.036,.032);
     }
     if(taxi){
       box(black,0,1.467,-.068,.725,.082,.32);lit.box(0xffcd5c,0,1.563,-.068,.634,.148,.231);
       lettering(lit,'TAXI',1.56,.052,.023);lettering(lit,'TAXI',1.56,-.187,.023,false);
       for(const s of [-1,1]){
         box(black,s*.961,.619,.532,.026,.143,.694);
         for(let j=13;j<22;j++)box(0xf5d37d,s*.979,.584+.071*(j%2),-.84+j*.08,.012,.071,.08)
       }
     }else if(off){
       for(const s of [-1,1]){
         box(black,s*.617,1.715,.46,.066,.125,1.82);
         box(black,s*.97,.515,0,.115,.107,1.83);
         for(const end of [-1,1])box(black,s*.925,.853,1.281*end,.141,.111,.877)
       }
       for(let k=-2;k<=2;k++)box(black,0,1.76,.46+k*.412,1.35,.056,.075);
       disc(black,0,1.136,1.957,.348,.321,true);
       disc(0xe9cc9e,0,1.136,2.127,.257,.039,true);
       disc(black,0,1.136,2.152,.09,.044,true)
     }
   }
   const bodyGeo=body.geometry(),trimGeo=lit.geometry(),glassGeo=windshield.geometry(),lampsGeo=lamps.geometry();
   bodyGeo.computeBoundingSphere();trimGeo.computeBoundingSphere();glassGeo.computeBoundingSphere();lampsGeo.computeBoundingSphere();
   details?.wheel?.computeBoundingSphere();
   return {details,doors,body:bodyGeo,trim:trimGeo,glass:glassGeo,lamps:lampsGeo,
     roof,belt,radius,seatHeight,finish:details?.finish||finishPaint}
 }
 function lacquer(form,paint){
   const g=new T.BufferGeometry(),color=form.attributes.color.clone();
   g.index=form.index;
   Object.assign(g.attributes,form.attributes,{color});
   c.set(paint);
   for(let i=0;i<color.count;i++){
     if(color.getX(i)===1&&color.getY(i)===1&&color.getZ(i)===1)color.setXYZ(i,c.r,c.g,c.b)
   }
   g.boundingSphere=form.boundingSphere?form.boundingSphere.clone():null;
   if(!g.boundingSphere)g.computeBoundingSphere();
   return g
 }
 function car(kind,name,x,z,speed,paint,yaw=0){
   const root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;scene.add(root);
   const coupe=kind===0,taxi=kind===1,off=kind===2,altima=kind===3,sedan=taxi||altima;
   const repeat=coupe||off;
   const shape=forms[kind]??=coachwork(kind,repeat?0xffffff:paint);
   const {details,roof,belt,radius,seatHeight}=shape;
   const finish=shape.finish;
   const doors=repeat?shape.doors.map(frame=>{
     const copy=frame.clone();
     for(const m of copy.children)if(m.material===finish)m.geometry=lacquer(m.geometry,paint);
     return copy
   }):shape.doors;
   const chassis=new T.Mesh(repeat?lacquer(shape.body,paint):shape.body,finish);root.add(chassis);chassis.add(new T.Mesh(shape.trim,lights));
   const lens=lights.clone();
   chassis.add(...doors,new T.Mesh(shape.glass,details?.glass||panes),new T.Mesh(shape.lamps,lens));
   function lowerGlass(side,amount){
     const pane=doors[side<0?0:1].children.find(o=>o.material===(details?.glass||panes));
     pane.position.y=amount*belt;
     pane.scale.y=1-amount;pane.visible=amount<.995
   }
   function door(side,amount,seat,passenger=false){
     settled=false;
     doors[side<0?0:1].rotation.y=side*amount*1.093;
     details?.pull(side,amount);
     if(passenger){
       const bearing=seat>.68?side:0;
       if(bearing!==guest){heave+=bearing?-.15:.12;rollRate+=(bearing?-.18:.14)*side;guest=bearing}
       return
     }
     if(amount>0)driver=side;
     seated=seat
   }
   const wheels=new T.InstancedMesh(details?.wheel||wheelGeo,shell,4);root.add(wheels);
   const subCasters=[];
   root.traverse(o=>{
     if(o.material===shell||o.material===finish){
       o.receiveShadow=o.castShadow=true;
       if(o!==chassis)subCasters.push(o)
     }
   });
   const pad=new T.Mesh(flat,shadow),beam=new T.Mesh(flat,roadLight);
   for(const [o,z,w,l] of [[pad,0,3.02,5.76],[beam,-3.52,3.46,5]]){
     o.rotation.x=-PI/2;o.position.set(0,o===pad?.041:.014,z);o.scale.set(w,l,1);root.add(o)
   }
   const bloom=new T.SpriteMaterial({map:lightPool,color:0xfe260f,transparent:true,opacity:.38,blending:T.AdditiveBlending,toneMapped:false,depthWrite:false});
   const tail=new T.MeshBasicMaterial({map:lightPool,color:0xff2e15,transparent:true,opacity:.39,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
   const flares=[],spills=[];
   for(const s of [-1,1]){
     if(altima&&s<0)continue;
     const flare=new T.Sprite(bloom);
     flare.scale.set(.77,.431,1);flare.position.set(s*.579,belt-.09,2.055);chassis.add(flare);flares.push(flare);
     const spill=new T.Mesh(flat,tail);spill.rotation.x=-PI/2;spill.scale.set(1.16,3.47,1);spill.position.set(s*.60,.022,2.87);root.add(spill);spills.push(spill)
   }
   const handling=coupe?{lock:.688,grip:10.8,force:15.5,brake:30}:sedan?{lock:.787,grip:13.5,force:12.2,brake:27}:{lock:.648,grip:9.7,force:10.7,brake:23};
   const tyres=runningGear();
   // The knuckles follow the road. The suspension moves the body
   // without changing the collision hull or contact patches.
   let rearSpin=0,spin=0,last=0,seated,loaded=false,guest=0,driver=-1,heave=0,pitchRate=0,rollRate=0;
   let settled=false,wasOccupied=false,lastX=1e9,lastZ=1e9,lastYaw=1e9,subShadowOn=true,fxVisible=true;
   function impact(side,forward,strength){
     settled=false;
     const kick=min(1,max(0,strength));
     heave-=.65*kick;pitchRate-=1.48*kick*forward;rollRate-=1.64*kick*side
   }
   function update(dt,t,pace,turn,occupied,brake,roll=0,wheel=turn*.37,dist=null){
     const compact=!!(scene.userData?.touchAuto||scene.userData?.lowPower);
     if(compact){
       const showCar=occupied||dist==null||dist<78;
       if(root.visible!==showCar)root.visible=showCar;
       const wantMainShadow=occupied||dist==null||dist<28;
       if(chassis.castShadow!==wantMainShadow)chassis.castShadow=wantMainShadow;
       if(subShadowOn!==occupied){
         subShadowOn=occupied;
         for(let k=0;k<subCasters.length;k++)subCasters[k].castShadow=occupied
       }
       if(fxVisible!==occupied){
         fxVisible=occupied;
         for(let k=0;k<flares.length;k++)flares[k].visible=occupied;
         for(let k=0;k<spills.length;k++)spills[k].visible=occupied
       }
     }else{
       if(!root.visible)root.visible=true;
       if(!chassis.castShadow)chassis.castShadow=true;
       if(!subShadowOn){
         subShadowOn=true;
         for(let k=0;k<subCasters.length;k++)subCasters[k].castShadow=true
       }
       if(!fxVisible){
         fxVisible=true;
         for(let k=0;k<flares.length;k++)flares[k].visible=true;
         for(let k=0;k<spills.length;k++)spills[k].visible=true
       }
     }
     if(!occupied&&!wasOccupied&&settled&&pace===0&&last===0&&!loaded&&!guest&&
        root.position.x===lastX&&root.position.z===lastZ&&root.rotation.y===lastYaw){
       return
     }
     wasOccupied=occupied;
     const rotation=(pace+last)*.5*dt/radius;
     spin-=rotation;
     if(!occupied||!tyres.locked)rearSpin-=rotation;
     tyres.probe(root.position.x,root.position.z,root.rotation.y,pace);
     const weight=dt?max(-1,min(1,(pace-last)/(dt*28))):0;
     const carrying=seated===undefined?occupied:seated>.68;
     if(loaded!==carrying){
       loaded=carrying;
       if(abs(pace)<.3){heave+=loaded?-.205:.16;rollRate+=(loaded?-.25:.16)*driver}
     }
     last=pace;
     const lean=tyres.roll+roll*(off?.079:taxi?.059:.043)-(loaded?driver*.005:0)-guest*.004;
     // Sharpen brake nose-dive and launch squat while keeping static rest intact.
     const diveScale=weight<0?(off?.078:.062):(off?.068:.052);
     const launchSquat=occupied&&weight>.25&&abs(pace)<8?.011*weight:0;
     const brakeDrop=occupied&&weight< -.2?-.011*abs(weight):0;
     const pitch=tyres.pitch+(occupied?weight*diveScale+launchSquat:0);
     const height=tyres.heave+(loaded?-.016:0)-(guest?.012:0)+brakeDrop;
     // The short substeps also hold for low-power devices and menu returns.
     const steps=max(1,Math.ceil(dt*120)),h=dt/steps;
     for(let k=0;k<steps;k++){
       const rot=chassis.rotation,pos=chassis.position;
       pitchRate+=((pitch-rot.x)*213-pitchRate*16)*h;
       rollRate+=((lean-rot.z)*256-rollRate*17)*h;
       heave+=((height-pos.y)*300-heave*18)*h;
       rot.x=max(-.079,min(.079,rot.x+h*pitchRate));
       rot.z=max(-.117,min(.117,rot.z+h*rollRate));
       pos.y=max(-.085,min(.124,pos.y+h*heave))
     }
     lens.color.setScalar(occupied?(brake?1.65:.544):.306);
     bloom.opacity=occupied?(brake?.63:.136):.02;
     tail.opacity=occupied?(brake?.205:.063):.028;
     beam.visible=occupied;
     let i=0;
     for(const side of [-1,1])for(const end of [-1,1]){
       const angle=end<0?spin:rearSpin;
       d.position.set(side*.886,radius+tyres.wheels[i].y,end*1.283);d.scale.setScalar(radius);
       // The inside tyre describes the smaller circle on a tight bend.
       const tangent=Math.tan(wheel);
       const lock=end<0?Math.atan(tangent/(1-side*.886*tangent/2.566)):0;
       d.rotation.set(altima||side>0?angle:-angle,-lock+(!altima&&side<0?PI:0),0,'YXZ');d.updateMatrix();wheels.setMatrixAt(i++,d.matrix)
     }
     wheels.instanceMatrix.needsUpdate=true;
     settled=!occupied&&pace===0&&last===0&&!loaded&&!guest&&
       abs(heave)<1e-4&&abs(pitchRate)<1e-4&&abs(rollRate)<1e-4&&
       abs(chassis.rotation.x-pitch)<1e-4&&abs(chassis.rotation.z-lean)<1e-4&&abs(chassis.position.y-height)<1e-4;
     if(settled){lastX=root.position.x;lastZ=root.position.z;lastYaw=root.rotation.y}
   }
   update(0,0,0,0,false);
   return {root,chassis,name,speed,update,handling,tyres,door,lowerGlass,impact,width:1.04,length:off?2.18:2.145,seatHeight,roof,side:-1}
 }
 const cars=[
   car(0,'Solstice',-1.68,10,29,0xf33719),
   car(1,'Night Cab',9.5,-22,23,0xf9b329,PI/2),
   car(2,'Rambler',30,-10,19,0x388987)
 ];
 yield;
 cars.push(
   car(2,'Surf wagon',-19.5,39.42,20,0x286980,-PI/2),
   car(0,'Ivory GT',-11.05,45.33,32,0xf0e4d1,PI/2),
   car(0,'Cabrillo',-19.5,48.28,30,0xb34230,-PI/2),
   car(2,'Ranger',-11.05,33.48,21,0x4c5254,PI/2),
   car(0,'Midnight',3.4,35.45,30,0x163e76)
 );
 yield;
 cars.push(car(3,'Nissan Altima',bay.x,bay.z,22,0x999685,bay.yaw));
 yield;

 // Both lanes share the same rolling wheels and light housings.
 const count=16,{convoy,beacons,pose}=streetFleet(T,batch,enamel,lights,count);
 const shadows=new T.InstancedMesh(flat,shadow,count);shadows.frustumCulled=false;
 const headFlash=new T.InstancedMesh(flat,flashLight,count*2);headFlash.frustumCulled=false;headFlash.visible=false;
 const imprint=new T.Matrix4().makeRotationX(-PI/2).scale(new T.Vector3(3,5.52,1));
 imprint.setPosition(0,.025,0);
 scene.add(convoy,beacons,shadows,headFlash);
 const lanes=[-2.29,2.29].map(gap=>{
   const x=30+gap,z=60-gap,b=60-gap;
   const points=[[x,z-8],[x,z-18],[x,0],[x,-z+18],[x,-z+8],[x+1,-z+3],[x+3,-z+1],[x+8,-z],[b-8,-z],[b-3,-z+1],[b-1,-z+3],[b,-z+8],[b,-z+18],[b,0],[b,z-18],[b,z-8],[b-1,z-3],[b-3,z-1],[b-8,z],[x+8,z],[x+3,z-1],[x+1,z-3]];
   // The westbound approach takes Sunset Boulevard to Ocean Drive.
   // The parked coupé and garage still have a clear run to this junction.
   if(gap<0)points.splice(2,6,
     [x,31],[x-.52,26.8],[x-2,24],[x-5,22.4],[18,22.29],
     [10,22.29],[6,21.9],[3,19.2],[1.46,15],[1.18,4],[1.18,-4],[1.18,-26],
     [1.18,-44],[1.42,-54],[3.15,-59],[6,-61.8],[12,-62.29],[29,-62.29]);
   return new T.CatmullRomCurve3(points.map(([u,v])=>new T.Vector3(u,0,v)),true)
 });
 const here=new T.Vector3(),test={width:.965,length:1.99};
 // Pre-bake uniform arc-length lookup tables so traffic sampling runs in O(1)
 // without per-call CatmullRomCurve3 binary searches.
 const LUT_N=1024;
 const laneTables=lanes.map(curve=>{
   const pts=new Float32Array(LUT_N*2);
   for(let i=0;i<LUT_N;i++){
     curve.getPointAt(i/LUT_N,here);
     pts[i*2]=here.x;pts[i*2+1]=here.z
   }
   return pts
 });
 const traffic=[];
 function sample(b,travel,out){
   const lut=b.lut;
   const u=((travel/b.distance)%1+1)%1;
   const f=u*LUT_N,i0=f|0,i1=(i0+1)&(LUT_N-1),a=f-i0;
   const hx=lut[i0*2]+(lut[i1*2]-lut[i0*2])*a;
   const hz=lut[i0*2+1]+(lut[i1*2+1]-lut[i0*2+1])*a;
   const u2=(u+.001*b.direction+1)%1;
   const f2=u2*LUT_N,j0=f2|0,j1=(j0+1)&(LUT_N-1),a2=f2-j0;
   const ax=lut[j0*2]+(lut[j1*2]-lut[j0*2])*a2;
   const az=lut[j0*2+1]+(lut[j1*2+1]-lut[j0*2+1])*a2;
   out.x=hx;out.z=hz;out.yaw=Math.atan2(hx-ax,hz-az);
   if(!b.pass)return;
   const {start,length,shift}=b.pass,d=(travel-start)*b.direction;
   const phase=d<length?d/length:1-max(0,d-length-10)/8;
   if(phase<=0)return;
   const offset=shift*phase*phase*(3-2*phase);
   out.x+=cos(out.yaw)*offset;out.z-=sin(out.yaw)*offset;
   out.yaw-=Math.atan(shift*6*phase*(1-phase)/(d<length?length:-8))
 }
 function parking(x,z,a,car){
   // A gap between moving cars is not a parking space. Test both loops.
   for(const b of traffic.slice(0,2)){
     const line={line:b.line,lut:b.lut,distance:b.distance,direction:b.direction};
     for(let m=0;m<b.distance;m+=1.5){
       sample(line,m,test);
       if(overlap(x,z,a,car?.width||.44,car?.length||0,{...test,length:2.82}))return false
     }
   }
   return true
 }
 function plan(b,road,car,residents){
   // Only plan around abandoned cars. Leave pedestrians and oncoming
   // vehicles room to move by braking, never by skipping along the spline.
   if(b.pass){
     if((b.travel-b.pass.start)*b.direction<b.pass.length+18)return;
     b.pass=null
   }
   const parked=()=>cars.some(other=>other!==car&&overlap(test.x,test.z,test.yaw,1.04,2.12,other));
   for(let m=1;m<=16;m++){
     sample(b,b.travel+b.direction*m,test);
     if(!parked())continue;
     const length=max(3,m-1);
     // On Ocean Drive a pass to the right would trap pedestrians between
     // the passing car and the shop windows. Use the open side of the road.
     const waterfront=test.x<4&&test.z<17&&test.z> -53;
     for(const shift of waterfront?[-2.27,-2.79,-3.16,-3.46,-3.68,-4.09]:[2.27,-2.27,3.16,-3.16,4.59]){
       b.pass={start:b.travel,length,shift};
       let clear=true;
       for(let d=.5;d<=length+18;d+=.65){
         sample(b,b.travel+b.direction*d,test);
         if(parked()||!road.safe(test.x,test.z,b,test.yaw,true)||
            residents.some(({root})=>root.visible&&overlap(root.position.x,root.position.z,0,.49,0,test))){clear=false;break}
       }
       if(clear)return
     }
     b.pass=null;return
   }
 }
 function start(road,p,car){
   traffic.length=0;
   for(let i=0;i<count;i++){
     const idx=i%2,line=lanes[idx],lut=laneTables[idx],distance=line.getLength();
     // Leave room at the opening crosswalk while the traveller gets their bearings.
     const b={...test,line,lut,distance,check:i*.022,travel:i/count*distance+(idx?0:19),direction:idx?-1:1,pace:0,cruise:min(14,distance*(idx?.039:.033)),_accDt:0};
     // Saved parking spots can be anywhere on the loop. Only choose a free
     // spawn here, never advance or respawn a blocked car during play.
     for(let j=0;j<80;j++){
       sample(b,b.travel,b);
       if(road.clear(b.x,b.z,b.width,b.length,b.yaw)&&!overlap(p.x,p.z,0,.42,0,b))break;
       b.travel+=5.4
     }
     traffic.push(b)
   }
   update(0,road,p,car)
 }
 // A parked body can move only as far as the kerb, a bystander or another
 // car permits. Traffic takes a push along its own lane, then brakes to rest.
 function shunt(other,nx,nz,speed,road,car){
   if(!other||other===car||!(speed>.45))return;
   const shove=min(6,speed*.36);
   if(other.root){
     const a=other.root.rotation.y;
     other.impact(nx*cos(a)-nz*sin(a),-nx*sin(a)-nz*cos(a),min(1,speed/17));
     other.push={x:-nx*shove,z:-nz*shove}
   }else if(traffic.includes(other)){
     const along=nx*sin(other.yaw)+nz*cos(other.yaw);
     // In a queue a tap from behind must not restart the driver's reaction timer.
     if(along>0&&speed<4.5){
       if(!other.pause)other.pace+=along*shove;
       return
     }
     other.kick=along*shove;
     other.pause=.39+shove*.081;
     other.pace=0
   }
 }
 const pushShape={x:0,z:0,yaw:0,width:0,length:0};
 let lastHonk=-10,trafficTick=0,convoyShadowOn=true;
 const convoyMeshes=[...convoy.children,beacons];
 const cabinMesh=convoy.children[0];
 function isFree(b,delta,padding,road,car,p,reserve,residents){
   sample(b,b.travel+delta*b.direction,test);
   const {x,z,yaw,width,length}=test;
   if(!road.clear(x,z,width+padding,length+padding,yaw,b)||b.pass&&!road.safe(x,z,b,yaw,true))return false;
   if(!car&&overlap(p.x,p.z,0,.39+padding,0,test))return false;
   if(reserve&&reserve(test))return false;
   for(let j=0;j<residents.length;j++){
     const r=residents[j].root;
     if(r.visible&&overlap(r.position.x,r.position.z,0,.36+padding,0,test))return false
   }
   return true
 }
 function update(dt,road,p,car,residents=[],reserve,t=0,crossing=null,feet,react,playerSpeed=0,viewAngle=null){
   const compact=!!(scene.userData?.touchAuto||scene.userData?.lowPower);
   if(convoyShadowOn===compact){
     convoyShadowOn=!compact;
     for(let i=0;i<convoy.children.length;i++){
       const m=convoy.children[i];
       if(m.isInstancedMesh&&m!==cabinMesh&&!m.material?.transparent)m.castShadow=convoyShadowOn
     }
   }
   for(let ci=0;ci<cars.length;ci++){
     const b=cars[ci];
     if(!b.push)continue;
     if(b===car){b.push=null;continue}
     const pos=b.root.position,a=b.root.rotation.y;
     const {x,z}=b.push,steps=max(1,Math.ceil(Math.hypot(x,z)*dt/.12));
     pushShape.yaw=a;pushShape.width=b.width;pushShape.length=b.length;
     for(let k=0;k<steps;k++){
       const u=pos.x+x*dt/steps,v=pos.z+z*dt/steps;
       pushShape.x=u;pushShape.z=v;
       let blocked=!road.safe(u,v,b,a)||reserve?.(pushShape)||(!car&&overlap(p.x,p.z,0,.42,0,pushShape));
       if(!blocked)for(let j=0;j<residents.length;j++){
         const r=residents[j].root;
         if(r.visible&&overlap(r.position.x,r.position.z,0,.4,0,pushShape)){blocked=true;break}
       }
       if(blocked){b.push=null;break}
       pos.x=u;pos.z=v
     }
     if(b.push){
       const drag=Math.exp(-4.4*dt);
       b.push.x*=drag;b.push.z*=drag;
       if(Math.hypot(b.push.x,b.push.z)<.048)b.push=null
     }
   }
   trafficTick++;
   const hasView=viewAngle!=null;
   const vs=hasView?sin(viewAngle):0,vc=hasView?cos(viewAngle):0;
   if(cabinMesh)cabinMesh.count=0;
   let flashes=0,anyPosed=false,posedLast=false;
   for(let i=0;i<traffic.length;i++){
     const b=traffic[i];
     const dx=b.x-p.x,dz=b.z-p.z,d2=dx*dx+dz*dz;
     const behind=compact&&hasView&&d2>45*45&&(dx*vs+dz*vc)>.35*Math.sqrt(d2);
     const veryFar=compact&&dt>0&&(d2>95*95||behind);
     const midFar=compact&&dt>0&&!veryFar&&d2>52*52;
     let stepDt=dt;
     if(veryFar){
       b._accDt=(b._accDt||0)+dt;
       if((trafficTick+i)&3)continue;
       stepDt=b._accDt;b._accDt=0
     }else if(midFar){
       b._accDt=(b._accDt||0)+dt;
       if((trafficTick+i)&1)continue;
       stepDt=b._accDt;b._accDt=0
     }else if(b._accDt){
       stepDt+=b._accDt;b._accDt=0
     }
     if(!veryFar&&(b.check-=stepDt)<=0){plan(b,road,car,residents);b.check=midFar?.45:.21}
     // Local distance, rather than elapsed world time, drives each vehicle.
     // Look ahead to brake for traffic and check the next pose before committing.
     const walk=d2<40*40?pedestrian(b,p,feet,-sin(b.yaw),-cos(b.yaw),b.length+.97,b.width+.48):Infinity;
     let target=min(signalLimit(b,t),b.pass?7.2:b.cruise,Math.sqrt(12*walk));
     // Drivers nearest a commotion brake once. Keep the separation and
     // signal checks active when they pull away again.
     if(b.alarm>0){
       b.alarm=max(0,b.alarm-stepDt);
       if(b.alarm>4.16)target=0
     }
     // Leave space for the runner outside the mart. Let cars already on
     // the crossing clear it, otherwise both the driver and runner wait.
     if(crossing&&abs(b.x)<4.6&&cos(b.yaw)>.93){
       const room=b.z-b.length-crossing.z-1.48;
       if(room>=-.12&&room>=b.pace*b.pace/20-.12)target=min(target,Math.sqrt(12*max(0,room)))
     }
     const lookStep=veryFar?2.4:midFar?1.8:1.15;
     for(let m=1;m<=b.pace*b.pace/12+2.2;m+=lookStep){
       if(isFree(b,m,.11,road,car,p,reserve,residents))continue;
       target=min(target,Math.sqrt(12*max(0,m-2.2)));break
     }
     const braking=target<b.pace-.03;
     if(car&&stepDt>0&&!veryFar&&d2<28*28){
       const reason=detectCutoff(b,p,car,playerSpeed,stepDt,braking);
       if(reason){
         b.flash=.68;b.honkCooldown=6.5;
         if(t-lastHonk>2.1){lastHonk=t;react?.({x:b.x,z:b.z,reason,pace:b.pace})}
       }
     }
     b.pace=max(b.pace-10*stepDt,min(target,b.pace+4.7*stepDt));
     if(b.pause>0){
       b.pause=max(0,b.pause-stepDt);b.pace=0;
       b.kick=b.pause?b.kick*Math.exp(-4.7*stepDt):0
     }
     const speed=b.kick||b.pace;
     if(speed&&stepDt){
       const subLen=veryFar?.38:midFar?.28:.17;
       const steps=Math.ceil(abs(speed)*stepDt/subLen),stride=speed*stepDt/steps;
       for(let n=0;n<steps;n++){
         // Brake with a margin ahead, but allow a touching bumper to pull clear after a shunt.
         if(!isFree(b,stride,0,road,car,p,reserve,residents)){b.pace=b.kick=0;break}
         b.travel+=stride*b.direction;b.x=test.x;b.z=test.z;b.yaw=test.yaw
       }
     }
     d.position.set(b.x,0,b.z);d.scale.set(1,1,1);d.rotation.set(0,b.yaw,0);d.updateMatrix();
     pose(i,d.matrix,b,braking||b.pace<.25,stepDt,p);shadows.setMatrixAt(i,d.matrix.multiply(imprint));
     anyPosed=true;
     if(i===traffic.length-1)posedLast=true;
     if(b.flash>0){
       b.flash=max(0,b.flash-stepDt);
       if(!veryFar&&(b.flash>.48||(b.flash>.12&&b.flash<.34))){
         const sy=sin(b.yaw),cy=cos(b.yaw);
         // Crisp double-beam headlamp flash onto the bonnet line and asphalt ahead.
         d.position.set(b.x-sy*2.04,0.58,b.z-cy*2.04);d.rotation.set(0,b.yaw,0);d.scale.set(1.65,.62,1);d.updateMatrix();
         headFlash.setMatrixAt(flashes++,d.matrix);
         d.position.set(b.x-sy*4.4,.03,b.z-cy*4.4);d.rotation.set(-PI/2,b.yaw,0,'YXZ');d.scale.set(3.2,5.6,1);d.updateMatrix();
         headFlash.setMatrixAt(flashes++,d.matrix)
       }
     }
   }
   if(anyPosed){
     shadows.instanceMatrix.needsUpdate=true;
     if(!posedLast){
       for(let i=0;i<convoyMeshes.length;i++)convoyMeshes[i].instanceMatrix.needsUpdate=true;
       if(beacons.instanceColor)beacons.instanceColor.needsUpdate=true;
       if(cabinMesh?.instanceColor)cabinMesh.instanceColor.needsUpdate=true
     }
   }
   headFlash.visible=flashes>0;
   if(flashes){headFlash.count=flashes;headFlash.instanceMatrix.needsUpdate=true}
 }
 function disposePool(){
   for(const kind of [0,2]){
     const shape=forms[kind];
     if(!shape)continue;
     shape.body?.dispose();
     for(const frame of shape.doors)for(const m of frame.children)if(m.material===shape.finish)m.geometry?.dispose()
   }
   forms.length=0
 }
 dispose();
 return {cars,traffic,convoy,beacons,start,update,parking,shunt,dispose:disposePool}
}

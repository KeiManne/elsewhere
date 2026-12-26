import {scenery} from './boardwalk.js';

const {sin,cos,PI}=Math;
const ink=0x191920,edge=0x34323b,plum=0x753ed7,lemon=0xfad681;

export function shoulderRig(T,kev){
 const camera=new T.Group();camera.name='Viewfinder';kev.root.add(camera);
 const metal=scenery(T,camera),{box,tube:rod}=metal;
 box(0,0,0,.202,.121,.093,ink);
 box(-.086,-.008,-.028,.044,.124,.099,edge);
 box(0,.068,-.011,.073,.051,.065,ink);
 box(.017,.073,.029,.05,.032,.031,edge);
 box(0,0,.048,.132,.085,.011,0x282633);
 // The director sees a miniature viewfinder with one live tally.
 box(0,0,.055,.115,.069,.004,0x514b59);
 box(0,-.017,.058,.114,.035,.003,0x395e5b);
 box(-.009,.004,.059,.026,.013,.002,lemon);
 box(-.009,-.006,.059,.042,.007,.002,0xe0d4af);
 for(let i=0;i<5;i++)rod(.083,.036-.016*i,.047,.083,.036-.016*i,.057,.009,0x5c5a62);
 for(const [z,r,dye,w] of [[-.049,.091,edge,.129],[-.063,.094,0x937766,.007],[-.083,.098,ink,.045],[-.12,.102,edge,.044],[-.151,.108,ink,.053],[-.203,.117,edge,.019]]){
   rod(0,0,z,0,0,z-w,r,dye)
 }
 for(let i=0;i<18;i++)rod(0,0,-.122-i*.0042,0,0,-.124-i*.0042,.111,0x24232c);
 rod(0,0,-.222,0,0,-.225,.096,0x121220);
 metal.oval(0,0,-.226,.042,.042,.008,0x193332);
 metal.oval(.013,.022,-.233,.009,.005,.002,0xbbccda);
 box(.058,.061,0,.019,.018,.017,0xea5431);
 // Receiver, top handle, short shock mount and windscreen.
 for(const z of [-.094,.014])box(0,.113,z,.012,.055,.018,edge);
 box(0,.143,-.046,.022,.023,.151,ink);
 rod(.036,.125,-.021,.036,.125,-.139,.026,edge);
 for(let j=0;j<13;j++){
   metal.oval(.034+.013*sin(j*3),.13+.01*cos(j*3),-.136-.003*j,.028,.025,.048,j%3?edge:0x4e4c53)
 }
 metal.finish();
 const lamp=new T.Mesh(new T.CircleGeometry(.006,9),new T.MeshBasicMaterial({color:0xff4f33}));
 lamp.position.set(.084,.034,.059);camera.add(lamp);
 // Both ends are fixed to the camera. The slack follows its acceleration.
 const geometry=new T.PlaneGeometry(1,1,1,32);
 const band=new T.Mesh(geometry,new T.MeshStandardMaterial({color:plum,side:T.DoubleSide,roughness:.79}));
 band.frustumCulled=false;kev.root.add(band);
 const tape=geometry.attributes.position,grip=new T.Vector3(),turn=new T.Quaternion();
 const handle=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0));
 // The elbow supporting the lens has to clear the front of his ribs.
 const support=new T.Vector3(.83,-.7,-.27),right=new T.Vector3(-.72,-.84,-.04);
 const cradle=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,-1.09,'ZXY'));
 return (time,lift,pan,pitch,recording,yaw)=>{
   const carry=sin(PI*lift);
   const dx=-.294+.263*lift+.109*carry,dz=-.064-.237*lift-.115*carry;
   camera.position.set(dx*cos(yaw)+dz*sin(yaw),1.059+.506*lift,dz*cos(yaw)-dx*sin(yaw));
   camera.rotation.set(pitch*lift-.384*(1-lift),pan+yaw,.079*sin(time*2.3)*(1-lift),'YXZ');
   lamp.visible=recording;
   // Both contact points are on the rig, so the wrists follow its pitch.
   const q=camera.quaternion;
   grip.set(-.124,-.004,-.002).applyQuaternion(q).add(camera.position);
   kev.hold(-1,grip.x,grip.y,grip.z,1,turn.multiplyQuaternions(q,handle),right);
   const catchUp=T.MathUtils.smoothstep(lift,.098,.51);
   kev.limbs[1].wrist.userData.close(catchUp);
   grip.set(.017,-.064,-.07).applyQuaternion(q).add(camera.position);
   // Reach around the ribs before bringing the hand across to the lens.
   const arc=1-catchUp;
   grip.x+=arc*(.27*cos(yaw)-.29*sin(yaw)-grip.x);
   grip.y+=arc*(1.144-grip.y);
   grip.z+=arc*(-.27*sin(yaw)-.29*cos(yaw)-grip.z);
   kev.hold(1,grip.x,grip.y,grip.z,Math.min(1,5*lift),turn.multiplyQuaternions(q,cradle),support);
   for(let j=0;j<=32;j++){
     const a=j/32,d=sin(a*PI);
     const w=.073*d*(1-.43*lift);
     for(let b=0;b<2;b++){
       const edge=.012*(2*b-1);
       grip.set(-.096+.192*a+edge*cos(PI*a)+.104*sin(2*a*PI),.033,.025).applyQuaternion(q).add(camera.position);
       tape.setXYZ(2*j+b,grip.x+w*.315*sin(time*2.591),grip.y-d*.423-edge*d,grip.z-w-.05*d*lift)
     }
   }
   tape.needsUpdate=true;geometry.computeVertexNormals()
 }
}

export function cueCard(T,jock){
 const mount=new T.Group();jock.root.add(mount);
 const card=scenery(T,mount);
 card.box(0,0,0,.413,.242,.005,0xffe9c3);
 card.sign(0,.022,-.0035,.322,.136,'NORTH PIER','#fff0ca','#28242c',PI);
 card.sign(.088,-.079,-.0035,.204,.053,'Take 03','#fff0ca','#c63925',PI);
 card.sign(0,.024,.0035,.192,.056,'Fastlane','#fff0ca','#b23127',0,true);
 card.finish();
 const wrist=new T.Vector3(),grasp=new T.Quaternion(),plane=new T.Quaternion(),turn=new T.Euler();
 const palm=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2);
 return (t,show,upside)=>{
   const angle=PI*upside;
   const twist=sin(angle)*show,h=.836+.329*show-.058*twist,z=-.391+.078*show+.064*twist;
   // Present the card to the listener, even when they approach beside the couch.
   const yaw=jock.listen*Math.max(-1,Math.min(1,jock.yawLook));
   mount.position.set(z*sin(yaw),h,z*cos(yaw));
   mount.rotation.set(.763*(1-show)+.072+.146*twist,yaw+.066*sin(t),angle,'YXZ');
   // Roll the wrists with the cue card. Feed its corners between the
   // fingers as the grip travels from the short edges to the long ones.
   const roll=.526*sin(2*angle),a=angle-roll;
   const edge=1/Math.max(Math.abs(cos(a))/.2065,Math.abs(sin(a))/.121);
   plane.setFromEuler(turn.set(mount.rotation.x,mount.rotation.y,roll,'YXZ'));
   grasp.multiplyQuaternions(plane,palm);
   for(const s of [-1,1]){
     wrist.set((edge+.026)*s,-.025,.074).applyQuaternion(plane).add(mount.position);
     jock.hold(s,wrist.x,wrist.y,wrist.z,1,grasp)
   }
 }
}

export function lunchFork(T,grace){
 const mount=new T.Group(),metal=scenery(T,mount);
 grace.limbs[1].wrist.add(mount);
 mount.position.set(-.033,-.075,-.023);
 metal.box(0,-.026,0,.016,.131,.006,0xb4b4b8);
 metal.box(-.005,-.026,.003,.004,.129,.001,0xededeb);
 metal.rod(0,.036,0,0,.103,.012,.011,0x7c8493);
 metal.rod(.004,.036,0,.004,.103,.012,.004,0xf4f6fc);
 metal.box(0,.107,.012,.036,.023,.005,0x798293);
 for(const i of [-3,-1,1,3]){
   const x=.005*i,y=.166-.0015*Math.abs(i);
   metal.rod(x,.116,.012,x,y,.006,.0046,0x5d5960);
   metal.rod(x+.0015,.116,.014,x+.0015,y,.008,.0024,0xf9f7f3)
 }
 metal.finish();
 const grip=new T.Quaternion(),pose=new T.Euler();
 return (raise,t)=>{
   grace.limbs[1].wrist.userData.close(Math.min(1,raise*1.8));
   mount.visible=raise>.035;
   if(!mount.visible)return;
   const point=.5-.5*cos(PI*Math.min(1,Math.max(0,(t-.57)/.43)));
   mount.rotation.set(-2.016,-.81,.083,'ZXY');
   grip.setFromEuler(pose.set(1.923-.527*point,.168+.125*point,.12,'YXZ'));
   grace.hold(1,.186+.045*point,1.056+.207*raise+.012*sin(t*6),-.219-.1*point,raise,grip)
 }
}

// The plug stays in shot when the lid closes. Its cable runs round the
// mug and disappears behind Grace's monitor, into the desk trunking.
function ethernet(T,base){
 const body=0x252935,wire=0xf9b523;
 base.box(-.19,.016,-.064,.034,.014,.018,body);
 base.rod(-.204,.016,-.064,-.235,.013,-.064,.006,body);
 base.box(-.261,.013,-.064,.059,.022,.029,0x7c8193);
 base.box(-.29,.013,-.064,.004,.018,.024,body);
 base.box(-.302,.013,-.064,.025,.015,.017,0xebe1bf);
 base.box(-.304,.022,-.064,.022,.006,.008,0xe8d6aa,0,0,.23);
 base.box(-.283,.025,-.057,.006,.002,.004,0x8dea49);
 base.box(-.32,.013,-.064,.017,.016,.018,wire);
 for(let i=0;i<4;i++)base.box(-.331-i*.004,.013,-.064,.002,.012,.013,0xe49316);
 const path=new T.CatmullRomCurve3([[-.324,.013,-.064],[-.371,.009,-.072],[-.394,.002,-.115],
   [-.372,.001,-.231],[-.298,.001,-.303],[-.261,.001,-.473],[-.284,.001,-.61],[-.254,.001,-.727]].map(v=>new T.Vector3(...v)));
 const points=path.getPoints(34);
 for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i];
   base.tube(p.x,p.y,p.z,q.x,q.y,q.z,.009,wire)
 }
}

function slide(T){
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=392;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#f4ede5';ctx.fillRect(0,0,640,392);
 ctx.fillStyle='#18191f';ctx.fillRect(0,0,640,69);
 ctx.fillStyle='#146348';ctx.fillRect(0,0,423,69);
 ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(25,20,35,24);ctx.fillStyle='#fff';ctx.fillRect(34,49,17,3);
 ctx.font='600 31px Arial';ctx.fillText('You’re presenting',82,45);
 ctx.fillStyle='#b72438';ctx.fillRect(429,7,204,55);
 ctx.fillStyle='#fff';ctx.font='600 26px Arial';ctx.fillText('Stop sharing',451,43);
 ctx.fillStyle='#19191b';ctx.font='600 42px Arial';ctx.fillText('Fastlane',38,146);
 ctx.font='bold 82px Arial';ctx.fillText('Launch plan',34,286);
 ctx.fillStyle='#c82539';ctx.fillRect(38,317,115,9);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const screen=new T.Mesh(new T.PlaneGeometry(.339,.207),new T.MeshBasicMaterial({map,toneMapped:false}));
 screen.position.set(0,.123,.01);
 return screen
}

export function laptop(T,room,light){
 const computer=new T.Group(),lid=new T.Group();
 computer.add(lid);room.add(computer);
 const base=scenery(T,computer),back=scenery(T,lid);
 computer.position.set(-2.841,.781,-3.541);
 computer.rotation.y=PI/2;
 base.box(0,.013,0,.368,.021,.247,0x90919c);
 base.box(0,.002,0,.354,.006,.235,0x373841);
 base.box(0,.024,-.04,.326,.002,.124,0x454750);
 for(let j=0;j<6;j++)for(let i=0;i<15;i++){
   if(j===5&&i>3&&i<10)continue;
   const space=j===5&&i===3;
   base.box((i-7+(space?3:0))*.0214,.027,-.091+j*.0203,space?.148:.0198,.005,.018,j===0&&i===14?0x3d3e43:ink)
 }
 base.box(0,.024,.069,.148,.002,.079,0x666771);
 base.box(0,.025,.069,.145,.001,.076,0x92939e);
 base.tube(-.15,.03,-.112,.15,.03,-.112,.016,0x343340);
 ethernet(T,base);
 lid.position.set(0,.042,-.114);
 back.box(0,.12,0,.371,.242,.01,0x757581);
 back.box(0,.123,.006,.359,.225,.004,ink);
 back.box(0,.231,.011,.054,.012,.003,ink);
 back.box(.013,.233,.013,.003,.003,.002,0x67df82);
 lid.add(slide(T));
 base.finish();back.finish();light.cast(computer);
 return lid
}

// Two copies of the same paper, both sampling the portrait already in use.
// On Anish's laptop it only covers the slide, leaving the call bar intact.
export function wallpaper(T,root,grace,cast,lid){
 const boat={value:0};
 const mat=new T.ShaderMaterial({
   uniforms:{sheet:{value:cast.map},loaded:cast.ready,boat},
   vertexShader:`
     varying vec2 v;
     void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     uniform sampler2D sheet;
     uniform float boat,loaded;
     varying vec2 v;
     void main(){
       vec2 cell=v*vec2(4.,2.);
       float angle=.172*(mod(floor(cell.x)+floor(cell.y),2.)*2.-1.);
       vec2 q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(fract(cell)-.5);
       vec3 paper=mix(vec3(.83,.176,.21),vec3(1.,.644,.479),v.y);
       float d=abs(q.x);
       if(boat>.5){
         paper=mix(vec3(.04,.201,.26),paper,step(-.068,q.y));
         float edge=min(.09-q.y,min(q.y+.112,.423-d+q.y));
         float sail=min(q.y-.058,.346-1.12*d-q.y);
         vec3 hull=mix(vec3(1.11,.972,.785),vec3(.87,.568,.316),step(q.y,.32*q.x));
         paper=mix(paper,hull,smoothstep(-.012,.005,max(edge,sail)));
       }else{
         vec3 photo=texture2D(sheet,(vec2(1.5,2.5)+q*vec2(1.014,1.08))/vec2(5.,3.)).rgb;
         if(loaded<.5){
           float glyph=min(.034-abs(d-.093+q.y*.42),.197-abs(q.y));
           glyph=max(glyph,min(.082-d,.03-abs(q.y+.05)));
           photo=mix(vec3(.19,.042,.079),vec3(1.),smoothstep(-.01,.01,glyph));
         }
         float cut=length(q*vec2(1.19,1.));
         paper=mix(paper,vec3(.996,.929,.811),1.-smoothstep(.428,.448,cut));
         paper=mix(paper,photo,1.-smoothstep(.395,.408,cut));
       }
       gl_FragColor=vec4(paper,1.);
       #include <colorspace_fragment>
     }
   `
 });
 const pane=new T.Mesh(new T.PlaneGeometry(.678,.351),mat);
 pane.rotation.y=-PI/2;pane.position.set(grace.x+.91,1.184,grace.z);
 root.add(pane);
 const copy=new T.Mesh(new T.PlaneGeometry(.339,.171),mat);
 copy.position.set(0,.105,.011);lid.add(copy);
 return (saved,call)=>{
   const photos=call.phase==='fork'&&call.time>=.91;
   copy.visible=call.phase==='share'&&call.time>=.29&&call.time<2.32;
   pane.visible=photos||!!saved&&!copy.visible;
   boat.value=photos||copy.visible?0:1
 }
}

export function sprintClock(T,root){
 const clock=scenery(T,root);
 for(const x of [-2.704,-1.9])clock.box(x,3.878,-9.074,.012,1.82,.012,0x282126);
 clock.box(-2.302,2.77,-9.054,1.072,.397,.097,0x392627);
 clock.box(-2.302,2.77,-9.003,1.031,.376,.024,0x1a1414);
 clock.finish();
 const face=document.createElement('canvas');face.width=256;face.height=80;
 const ctx=face.getContext('2d');
 const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;map.userData.keepCanvas=true;
 const digits=new T.Mesh(new T.PlaneGeometry(.987,.308),new T.MeshBasicMaterial({map,toneMapped:false}));
 digits.position.set(-2.302,2.77,-8.985);root.add(digits);
 let prior;
 return time=>{
   const left=51*60+44-Math.floor(time)%3105;
   if(left===prior)return;
   prior=left;
   ctx.fillStyle='#1b1717';ctx.fillRect(0,0,256,80);
   ctx.fillStyle='#ff895f';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold 69px monospace';
   ctx.fillText(String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0'),128,43);
   map.needsUpdate=true
 }
}

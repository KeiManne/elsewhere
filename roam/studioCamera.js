import {scenery} from './boardwalk.js';

const {sin,cos,PI}=Math;
const ink=0x191920,edge=0x34323b,plum=0x753ed7,lemon=0xfad681;

export function shoulderRig(T,kev){
 const camera=new T.Group();kev.root.add(camera);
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
 const cradle=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,.527,'ZXY'));
 return (time,lift,pan,pitch,recording)=>{
   camera.position.set(-.294+.263*lift,1.027+.538*lift,-.064-.237*lift);
   camera.rotation.set(pitch*lift-.384*(1-lift),pan,.079*sin(time*2.3)*(1-lift),'YXZ');
   lamp.visible=recording;
   // Both contact points are on the rig, so the wrists follow its pitch.
   const q=camera.quaternion;
   grip.set(-.124,-.004,-.002).applyQuaternion(q).add(camera.position);
   kev.hold(-1,grip.x,grip.y,grip.z,1,turn.multiplyQuaternions(q,handle));
   grip.set(.068,-.04,-.054).applyQuaternion(q).add(camera.position);
   kev.hold(1,grip.x,grip.y,grip.z,Math.min(1,lift*1.729),turn.multiplyQuaternions(q,cradle));
   for(let j=0;j<=32;j++){
     const a=j/32,d=sin(a*PI);
     const w=.277*d*(1-.43*lift);
     for(let b=0;b<2;b++){
       const edge=.012*(2*b-1);
       grip.set(-.094+.188*a+edge*cos(PI*a),.033,.009).applyQuaternion(q).add(camera.position);
       tape.setXYZ(2*j+b,grip.x+w*.315*sin(time*2.591),grip.y-d*.406-edge*d,grip.z-w-.131*d*lift)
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

export function laptop(T,room,light){
 const computer=new T.Group(),lid=new T.Group();
 computer.add(lid);room.add(computer);
 const base=scenery(T,computer),back=scenery(T,lid);
 computer.position.set(-2.841,.781,-3.541);
 base.box(0,.015,0,.368,.024,.247,0x86878b);
 for(let j=0;j<5;j++)base.box(0,.031,-.083+j*.023,.316,.006,.018,ink);
 base.box(0,.031,.066,.149,.003,.08,0x62626b);
 lid.position.set(0,.034,-.114);
 back.box(0,.12,0,.371,.242,.01,0x757581);
 back.box(0,.123,.006,.359,.225,.004,ink);
 back.box(0,.123,.009,.339,.207,.003,0xffb1a2);
 back.sign(0,.124,.012,.311,.084,'Nice try.','#ffb1a2','#80203e',0,true);
 base.finish();back.finish();light.cast(computer);
 return (angle,shut)=>{
   computer.rotation.y=PI/2+.984*angle;
   lid.rotation.x=-.262+shut*1.761
 }
}

// Anish's wallpaper prank outlives the shoot. Use the very same face
// that sits across the desk. A blocked sheet leaves the design board up.
export function wallpaper(T,root,grace,cast){
 const boat={value:0};
 const mat=new T.ShaderMaterial({
   uniforms:{sheet:{value:cast.map},boat},
   vertexShader:`
     varying vec2 v;
     void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     uniform sampler2D sheet;
     uniform float boat;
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
         vec3 photo=texture2D(sheet,(vec2(1.5,2.5)+q*.908)/vec2(5.,3.)).rgb;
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
 return saved=>{pane.visible=!!cast.ready.value||!!saved;boat.value=saved?1:0}
}

export function sprintClock(T,root){
 const clock=scenery(T,root);
 for(const x of [-2.704,-1.9])clock.box(x,3.878,-9.074,.012,1.82,.012,0x282126);
 clock.box(-2.302,2.77,-9.054,1.072,.397,.097,0x392627);
 clock.box(-2.302,2.77,-9.003,1.031,.376,.024,0x1a1414);
 clock.finish();
 const face=document.createElement('canvas');face.width=256;face.height=80;
 const ctx=face.getContext('2d');
 const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;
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

import {grasp} from './grasp.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original arcade silhouettes. Bake the enamel, trim and wraps into one
// vertex-coloured mesh per prop. Only the selected one enters the draw list.
function props(T,firstPerson){
 const paint=new T.MeshPhongMaterial({vertexColors:true,specular:0x726855,shininess:31});
 const box=new RoundedBoxGeometry(1,1,1,1,.135),tube=new T.CylinderGeometry(1,1,1,12).toNonIndexed();
 const parts=[],models={},colour=new T.Color();
 const night=0x191e28,steel=0x485668,ivory=0xffe3b9,chrome=0xabb5bd,red=0xbf3920;
 function add(shape,tint,x,y,z,a,b,c,pitch=0){
   const g=shape.clone().scale(a,b,c).rotateX(pitch).translate(x,y,z);
   const data=new Float32Array(3*g.attributes.position.count);
   colour.setHex(tint);
   for(let i=0;i<data.length;i+=3)colour.toArray(data,i);
   g.setAttribute('color',new T.BufferAttribute(data,3));parts.push(g)
 }
 function finish(id){
   const mesh=new T.Mesh(mergeGeometries(parts),paint);
   mesh.visible=false;mesh.castShadow=mesh.receiveShadow=true;
   models[id]=mesh;parts.length=0
 }
 // A two-tone black and brushed silver compact with a strip of ferry blue.
 add(box,night,0,0,.005,.063,.196,.085,-.19);
 add(box,steel,0,.085,-.083,.074,.084,.318);
 add(box,chrome,0,.126,-.086,.062,.009,.302);
 add(box,night,0,.046,-.106,.062,.046,.239);
 add(box,0x68bfd1,0,.08,.026,.076,.054,.019);
 add(box,night,0,-.089,.023,.071,.031,.091);
 add(box,0x313c49,0,.098,.071,.063,.061,.011);
 for(const s of [-1,1]){
   add(box,night,.018*s,.136,.049,.018,.014,.018);
   add(box,ivory,.018*s,.137,.059,.005,.004,.001);
   for(let i=0;i<7;i++)add(box,0x222935,s*.037,.091,.011-i*.007,.002,.05,.003,.19)
 }
 add(box,0x19212e,0,.136,-.221,.009,.016,.018);
 add(box,0xe58e55,0,.139,-.211,.005,.005,.001);
 add(box,0x253142,0,.131,-.076,.047,.003,.094);
 add(tube,0x5c6973,0,.108,-.076,.017,.088,.017,Math.PI/2);
 finish('glock');
 // Two different silhouettes at the scale of the chase camera. The long
 // props share the same wrist anchors so swapping doesn't pop the sleeves.
 for(const rifle of [true,false]){
   const wood=rifle?0xa65029:0x273741,trim=rifle?0xfab04b:0xee5533;
   add(box,night,0,.018,0,.068,.209,.081,-.29);
   add(box,wood,0,.053,.191,.081,.125,.324,-.17);
   add(box,night,0,.026,.349,.092,.148,.034,-.17);
   add(box,trim,0,.033,.302,.084,.127,.018,-.17);
   add(box,rifle?steel:chrome,0,.085,-.09,.091,.13,.339);
   add(box,night,0,.142,-.093,.08,.035,.33);
   if(rifle){
     add(box,night,0,-.046,-.142,.073,.193,.104,.17);
     add(box,night,0,-.164,-.181,.073,.104,.114,.48);
     add(box,steel,0,-.2,-.2,.078,.027,.119,.48);
     add(box,wood,0,.076,-.349,.083,.099,.243);
     add(box,steel,0,.109,-.567,.052,.05,.244)
   }else{
     for(const x of [-.028,.028])add(tube,steel,x,.112,-.509,.031,.583,.031,Math.PI/2);
     add(box,night,0,.044,-.344,.103,.089,.257);
     for(let j=0;j<5;j++)add(box,wood,0,.042,-.265-.041*j,.108,.098,.018);
     add(box,red,0,.075,.003,.096,.107,.049)
   }
   add(box,trim,0,.085,-.438,.091,.091,.021);
   for(const s of [-1,1]){
     add(box,steel,s*.017,.175,-.121,.011,.032,.021);
     for(let i=0;i<6;i++)add(box,0x384454,s*.042,.124,-.152-i*.014,.011,.033,.008,.05)
   }
   add(box,night,0,.153,-.62,.009,.058,.014);
   add(box,trim,0,.18,-.612,.006,.006,.002);
   for(let j=0;j<7;j++)add(box,0x394353,0,.161,-.094+j*.017,.074,.009,.011);
   finish(rifle?'ak':'shotgun')
 }
 // Turned ash, red end bands and a dark wrap, drawn in the same frame
 // as the other props, with the handle centred in the right palm.
 const profile=[[0,-.14],[.032,-.14],[.034,-.129],[.021,-.117],[.019,.154],[.032,.373],
   [.053,.586],[.055,.802],[.052,.841],[.046,.85],[0,.853]].map(([r,h])=>new T.Vector2(r,h));
 add(new T.LatheGeometry(profile,14).toNonIndexed(),ivory,0,0,0,1,1,1,-Math.PI/2);
 for(const [z,r,h,tint] of [[-.105,.024,.017,red],[.021,.023,.232,night],[.135,.024,.019,red],
   [.568,.054,.031,red],[.602,.055,.012,night],[.806,.056,.032,red]])
   add(tube,tint,0,0,-z,r,h,r,-Math.PI/2);
 finish('bat');
 if(firstPerson){
   // A cuff and curled fingers sit on the existing palm anchor. Both the
   // hand and the front sight move in camera space through a recoil.
   const fingers=grasp(T,[49,-22,64],0,0,[
     [[-36,12,-12],[-.18,.07,-.98],[-27,51,12]],
     [[14,20,-91],[-.43,.17,-.89],[64,17,-49]],
     [[-18,-10,-53],[-.98,-.08,.17],[54,-7,-67]],
     [[-14,-33,-47],[-.93,-.09,.34],[54,-30,-58]],
     [[-8,-54,-43],[-.91,-.1,.39],[47,-50,-60]]
   ],1,.32).toNonIndexed();
   fingers.deleteAttribute('finish');
   const {position:p,color:c,normal:n}=fingers.attributes;
   fingers.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2));
   colour.setHex(0xb67656);
   for(let i=0;i<p.count;i++){
     const v=.8+.14*n.getY(i)+.08*n.getX(i);
     c.setXYZ(i,colour.r*v,colour.g*v,colour.b*v)
   }
   parts.push(fingers);
   add(tube,0x262736,.063,-.109,.247,.084,.324,.078,1.917);
   add(tube,0x161820,.049,-.042,.109,.062,.078,.067,1.917);
   for(let j=0;j<4;j++)add(tube,0x333743,.049,-.029-j*.004,.077+j*.011,.063,.005,.068,1.917);
   finish('hand')
 }
 return models
}

export function heldProps(T,hero,scene){
 const models=props(T,!!scene),{body,limbs}=hero;
 const eye=scene&&new T.Group(),hand=scene&&new T.Group();
 if(eye){
   scene.add(eye);eye.add(hand);hand.add(models.hand);eye.visible=false;
   models.hand.visible=true;models.hand.castShadow=false;
   hand.scale.setScalar(.64)
 }
 for(const [key,m] of Object.entries(models))if(key!=='hand')body.add(m);
 const right=limbs.find(l=>l.s===1),left=limbs.find(l=>l.s===-1);
 const v=()=>new T.Vector3(),axis=v(),side=v(),up=v(),back=v(),palm=v(),basis=new T.Matrix4();
 const {smoothstep,clamp,lerp}=T.MathUtils;
 // Solve in torso space. Body sway, running and landing pass straight
 // through to the prop, without a second smoothed copy of the walk cycle.
 function reach({s,arm,elbow},to){
   const a=-elbow.position.y,b=.349;
   axis.subVectors(to,arm.position);
   const d=clamp(axis.length(),.09,a+b-.001);axis.normalize();
   side.set(.51*s,-.76,.74).cross(axis).normalize();
   const along=(a*a+d*d-b*b)/(2*d);
   up.crossVectors(axis,side).multiplyScalar(-Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(axis,-along).normalize();
   back.crossVectors(side,up);
   arm.quaternion.setFromRotationMatrix(basis.makeBasis(side,up,back));
   elbow.rotation.set(Math.acos((d*d-a*a-b*b)/(2*a*b)),0,0)
 }
 let active=null;
 function align(camera){
   if(!eye?.visible)return;
   eye.quaternion.copy(camera.quaternion);eye.position.copy(camera.position)
 }
 function hide(){
   if(active){active.visible=false;if(active.parent!==body)body.add(active)}
   active=null;if(eye)eye.visible=false
 }
 function update(id,camera,pulse=0,first=false){
   const item=models[id];
   if(item!==active){hide();if(!item)return;active=item;item.visible=true}
   if(!item)return;
   const t=1-clamp(pulse,0,1),p=item.position;
   if(eye)eye.visible=first;
   item.castShadow=!first;
   if(first){
     align(camera);
     if(item.parent!==hand)hand.add(item);
     p.set(0,0,0);item.rotation.set(0,0,0);
     const side=Math.min(1,camera.aspect/.91),compact=id==='glock',bat=id==='bat';
     if(bat){
       const cut=smoothstep(t,.09,.51)*(1-smoothstep(t,.53,.99));
       hand.position.set(side*(.246-.31*cut),-.236-.057*cut,-.441);
       hand.rotation.set(.801-1.05*cut,-.208+1.269*cut,.126,'YXZ')
     }else{
       hand.position.set(side*(compact?.147:.204),-.185+pulse*.023,(compact?-.354:-.394)+pulse*.046);
       hand.rotation.set(.075+pulse*(compact?.241:.105),side*(compact?.16:.195),-.062,'YXZ')
     }
     return
   }
   if(item.parent!==body)body.add(item);
   if(id==='bat'){
     const through=smoothstep(t,.05,.59),sweep=through*(1-smoothstep(t,.68,1));
     const load=Math.sin(Math.PI*smoothstep(t,0,.34));
     const out=Math.sin(Math.PI*smoothstep(t,.09,.93));
     body.rotation.y+=.59*sweep-.27*load;
     p.set(.31+.095*load-.392*sweep,.283+.089*load-.064*sweep,-.226-.252*out);
     item.rotation.set(2.02+.16*load-2.05*out,-.75*load+1.12*sweep+.75*(1-out),0,'YXZ');
     left.arm.rotation.z-=.51*out;
     left.elbow.rotation.x+=.58*out
   }else{
     const compact=id==='glock',lift=1-smoothstep(t,.39,1);
     const yaw=camera.rotation.y-hero.root.rotation.y-body.rotation.y;
     const turn=clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.25,.25);
     const rise=clamp(camera.rotation.x-body.rotation.x,-.44,.44)+pulse*(compact?.19:.09);
     if(compact)p.set(.383-.072*lift,.009+.475*lift,-.178-.425*lift);
     else p.set(.17-.01*lift,.218+.239*lift,-.267+.053*lift);
     item.rotation.set(lerp(compact?-.68:.46,rise,lift),lerp(compact?-.58:1.24,turn,lift),0,'YXZ');
     if(!compact)reach(left,palm.set(0,.032,-.29+.084*lift).applyQuaternion(item.quaternion).add(p))
   }
   reach(right,p)
 }
 function tip(point){
   if(!active)return;
   if(!active.geometry.boundingBox)active.geometry.computeBoundingBox();
   point.set(0,.102,active.geometry.boundingBox.min.z);
   active.localToWorld(point)
 }
 return {update,hide,tip,align}
}

import {bayOrigin,deathStar} from './deathStar.js';
import {plateHull} from './airframe.js';
import {berth} from './berth.js';
import {mailShuttle} from './sunport.js';
import {decal} from './placements.js';
// Aster mail planes. Sections are cut in the local XY plane and lofted down the keel.
// The outer skin, machinery and luminous trim each share a draw across the whole craft.
const {PI,sin,cos,min,max}=Math,turn=PI*2;
// The transport faces into the bay. The local frame looks the other
// way, so transform its sun through 180 degrees about the vertical.
export const dockSun=[-89,48,-17];
function tooling(T,scene,fleck){
 const cube=new T.BoxGeometry().toNonIndexed(),tube=new T.CylinderGeometry(1,1,1,12).toNonIndexed();
 const part=new T.Object3D(),v=new T.Vector3(),tint=new T.Color();
 const alloys=new T.MeshPhongMaterial({vertexColors:true,shininess:39,specular:0x505563,side:T.DoubleSide});
 alloys.onBeforeCompile=shader=>{
   shader.uniforms.paint={value:fleck};
   shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=position;');
   shader.fragmentShader='varying vec3 panel;uniform sampler2D paint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=vec2(panel.z*.88+panel.y*.33,panel.x*.66-panel.y*.4);
    vec3 scratch=texture2D(paint,p*.073).rgb;
    float scuff=texture2D(paint,p*vec2(.068,1.74)).g;
    vec2 uv=fract(p*vec2(1.5,1.1)),grid=min(uv,1.-uv);
    vec2 fade=1.-smoothstep(vec2(.004),max(fwidth(p)*2.,vec2(.014)),grid);
    float line=max(fade.x,fade.y)*(1.-smoothstep(.007,.095,length(fwidth(p))));
    diffuseColor.rgb*=clamp(.49+scratch.r*.58+scratch.b*.13+scuff*.30,.53,1.12)*(1.-line*.48);
   `).replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vViewPosition);
    float edge=1.-abs(dot(eyeDir,normal));
    outgoingLight+=vec3(.22,.32,.47)*pow(edge,4.)*smoothstep(.88,2.8,panel.y);
    outgoingLight*=.62+.38*smoothstep(.1,2.8,panel.y);
    #include <opaque_fragment>`)
 };
 const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
 // Keep the same plate map on parked and airborne couriers. The canopy catches
 // the bright hangar strips at grazing angles, without a live reflection pass.
 const lacquer=alloys.clone();
 lacquer.onBeforeCompile=shader=>{
   alloys.onBeforeCompile(shader);
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(vColor.b>.035&&vColor.b>vColor.r*2.75){
      vec3 r=reflect(-eyeDir,normal);
      float band=1.-smoothstep(.015,.085,abs(r.y-.22*r.x-.19));
      outgoingLight=mix(outgoingLight,vec3(.033,.096,.155),.14+.73*pow(edge,2.))
                   +vec3(.46,.64,.75)*(.23*band+.092*max(0.,r.y));
    }else{
      float worn=smoothstep(.61,.78,scuff*.55+scratch.b*.45);
      outgoingLight*=.94+.10*scratch.g-.25*worn;
    }
    #include <opaque_fragment>`)
 };
 plateHull(T,scene,lacquer);
 return function die(airframe=false){
   const skin={p:[],c:[]},lit={p:[],c:[]};
   function triangle(a,b,c,paint,on=false){
     const arr=on?lit:skin;arr.p.push(...a,...b,...c);tint.setHex(paint);
     for(let k=0;k<3;k++)arr.c.push(tint.r,tint.g,tint.b)
   }
   function quad(a,b,c,d,paint,on){triangle(a,b,c,paint,on);triangle(a,c,d,paint,on)}
   function block(x,y,z,w,h,l,paint,rx=0,ry=0,rz=0,glow=false,shape=cube){
     part.position.set(x,y,z);part.rotation.set(rx,ry,rz,'YXZ');part.scale.set(w,h,l);part.updateMatrix();
     const pts=shape.attributes.position,arr=glow?lit:skin;tint.setHex(paint);
     for(let j=0;j<pts.count;j++){
       v.fromBufferAttribute(pts,j).applyMatrix4(part.matrix);
       arr.p.push(v.x,v.y,v.z);arr.c.push(tint.r,tint.g,tint.b)
     }
   }
   function cylinder(x,y,z,r,l,c,on=false){block(x,y,z,r,l,r,c,PI/2,0,0,on,tube)}
   function section(ribs,material){
     const profile=[[-1,-.23],[-.88,.41],[-.52,1],[.52,1],[.88,.41],[1,-.23],[.57,-1],[-.57,-1]];
     const rings=ribs.map(([x,y,z,w,h])=>profile.map(([a,b])=>[x+a*w,y+b*h,z]));
     rings.forEach((ring,i)=>{
       for(let j=0;j<8;j++){
         const k=(j+1)%8;
         if(i)quad(ring[j],ring[k],rings[i-1][k],rings[i-1][j],material(i,j));
         if(i===0||i===rings.length-1)triangle(ring[j],ring[k],ribs[i].slice(0,3),material(i,j))
       }
     })
   }
   // Tapered box spars with vertical as well as horizontal sweep.
   function vane(points,thickness,skin,edge){
     const offset=points.map(([x,y,z])=>[x,y-thickness,z]);
     quad(...points,skin);quad(...offset,skin);
     for(let j=0;j<4;j++){const k=(j+1)%4;quad(points[k],points[j],offset[j],offset[k],edge)}
   }
   function finish(){
     const g=new T.Group();
     for(const src of [skin,lit]){
       if(!src.p.length)continue;
       const geo=new T.BufferGeometry();
       geo.setAttribute('position',new T.Float32BufferAttribute(src.p,3));
       geo.setAttribute('color',new T.Float32BufferAttribute(src.c,3));geo.computeVertexNormals();
       g.add(new T.Mesh(geo,src===skin?(airframe?lacquer:alloys):light))
     }
     return g
   }
   return {quad,block,cylinder,section,vane,finish}
 }
}
const ivory=0xeee1c7,iron=0x4b4f5b,black=0x151924,ceramic=0xbcb9aa,copper=0xb26732,beige=0xada088,glass=0x133344;
const aqua=0x6bdcff,hot=0xfff8e0,amber=0xff9159;
function courier(die,paint,heavy=false){
 const {quad,block,cylinder,section,vane,finish}=die(true);
 const length=heavy?5.7:7.79;
 section([[0,1.78,-length,.32,.17],[0,1.95,-4.36,.88,.47],[0,2.2,-2.2,1.58,.78],[0,2.43,.47,1.76,1.04],[0,2.24,2.12,1.88,.86],[0,2.36,3.98,1.36,.66],[0,2.37,4.23,1.13,.5]],
   (i,j)=>j>4?iron:j===0||j===4?i%2?paint:beige:i===6?black:i===4?ceramic:ivory);
 // Smoked, faceted flight canopy, including forward windscreen and canopy hoops.
 const hood=[[0,2.49,-4.05,.57,.12],[0,2.92,-2.44,.89,.62],[0,3.1,-1.74,.961,.65],[0,3.12,-1.60,.981,.656],[0,3.04,-.56,.966,.68],[0,3.11,-.37,1.012,.672],[0,3.08,.35,1.03,.48],[0,3.04,1.49,.52,.22]];
 section(hood,(i,j)=>i===3||i===5||i>5?i===7?ceramic:iron:j===2?0x395468:glass);
 // Spine and aft service panel frame the central heat exchanger.
 section([[0,3.46,.48,.21,.07],[0,3.58,1.56,.31,.24],[0,3.45,3.21,.21,.16],[0,3.16,4,.19,.11]],
   (i,j)=>j===2?paint:i>1?iron:ceramic);
 block(0,2.33,4.239,1.19,.58,.17,iron);block(0,2.34,4.339,1.04,.32,.06,black);
 for(let i=0;i<10;i++)block((i-4.5)*.099,2.34,4.377,.047,.27,.051,beige);
 for(let i=0;i<7;i++)block(0,3.312-i*.054,1.03+i*.305,1.09,.092,.154,i===0?paint:iron,.093);
 for(const s of [-1,1]){
   const sx=n=>s*n;
   vane([[sx(.46),2.04,-length+.04],[sx(1.71),2.51,-2.23],[sx(1.74),2.54,1.57],[sx(.92),2.19,-3.21]],.16,paint,iron);
   // The nose cap, glazing bead, and folded shoulder carry the livery back to the wing.
   const seam=(z,h,w)=>[s*w,h,z];
   quad(seam(-4.03,2.593,.34),seam(-2.44,3.568,.488),seam(-2.44,3.568,.425),seam(-4.03,2.593,.285),iron);
   vane([seam(-length,1.835,.273),seam(-4.39,2.275,.851),seam(-4.32,2.247,.655),seam(-length,1.79,.16)],.073,iron,black);
   vane([seam(.71,3.24,.78),seam(2,3.23,.94),seam(4.51,2.75,1.18),seam(3.86,2.94,.48)],.14,iron,black);
   for(let j=0;j<3;j++)block(s*.677,2.73,4.19+j*.037,.046,.25,.064,j===1?copper:iron,0,0,s*.19);
   // Overlapping wing plates and adjustable forked tips. Bay 04 has a tall dorsal spine.
   const u=heavy?5.82:6.44,y=heavy?2.06:2.83;
   vane([[sx(1.21),2.46,-2.79],[sx(u),y,heavy?-1.9:1.36],[sx(u),y-.03,3.39],[sx(1.46),2.44,3.57]],.35,ceramic,iron);
   vane([[sx(1.32),2.54,-2.77],[sx(u),y+.08,heavy?-1.85:1.39],[sx(u),y+.055,heavy?-.85:1.89],[sx(1.54),2.55,-1.63]],.12,paint,iron);
   vane([[sx(4.4),y+.03,2.96],[sx(u),y+.08,2.73],[sx(u),y+.06,3.31],[sx(4.41),y+.01,3.46]],.15,paint,iron);
   if(!heavy){
     // A cranked panel runs into the split tail. An exposed hinge sits in the gap.
     vane([seam(.02,2.68,3.93),seam(1.76,2.91,6.14),seam(2.62,2.89,6.17),seam(2.84,2.662,3.94)],.183,ivory,iron);
     vane([seam(3.18,2.59,3.92),seam(3.12,2.77,5.32),seam(4.13,2.73,5.53),seam(3.85,2.61,3.92)],.18,iron,black);
     cylinder(s*4.14,2.55,3.68,.15,1.37,black);
     cylinder(s*4.14,2.55,4.27,.098,.22,copper);
   }
   const tip=heavy?5.96:5.07;
   for(let j=0;j<3;j++){
     const t=j===0?0:j===1?.64:.81,f=j===0?.64:j===1?.81:1;
     const fin=n=>[sx((heavy?.42:1.15)*n+tip),y-.14+n*(heavy?1.9:2.04),1.38+2.09*n];
     const tail=n=>[sx((heavy?.42:1.15)*n+tip),y-.14+n*(heavy?1.9:2.04),3.49+1.02*n];
     const a=fin(t),b=tail(t),c=tail(f),d=fin(f);
     const out=p=>[p[0]+s*.093,p[1],p[2]];
     const tint=j===1?ivory:paint;
     quad(a,b,c,d,tint);quad(out(d),out(c),out(b),out(a),tint);
     quad(a,d,out(d),out(a),iron);quad(b,c,out(c),out(b),black);
     if(j===2)quad(c,d,out(d),out(c),iron)
   }
   block(sx(u),y-.17,2.43,.175,.28,2.65,black);
   block(sx(u),y-.167,3.82,.17,.19,.17,s===1?0x7dfae2:0xff4933,0,0,0,true);
   if(heavy){
     section([[-2.82,-.11,.64,.52],[-2.36,.11,1.58,1.09],[-.8,.14,1.62,1.14],[2.13,.06,1.63,1.11],[2.6,0,1.29,.7]].map(([z,h,w,d])=>[sx(4.65),2.17+h,z,w*.64,d]),(i,j)=>j>4?iron:i%2?paint:ivory);
     for(let j=0;j<9;j++)block(sx(5.69),2.27,-1.81+j*.455,.115,1.43,.108,iron);
   }
   const x=sx(2.53);
   // Annular nacelle plating. Longitudinal strakes continue around the exhaust shroud.
   const ribs=[[-2.91,.78],[-2.81,.92],[-2.61,.96],[-2.28,.96],[-2.21,.89],[-.89,1.04],[-.68,1.08],[.77,1.21],[.87,1.23],[1.23,1.21],[1.41,1.05],[2.76,1.06],[2.95,1.17],[3.3,1.1],[3.54,1.04],[4.01,1.01],[4.18,.92],[4.36,.88],[4.39,.74],[4.24,.65]];
   const panels=[iron,black,ivory,iron,ceramic,paint,ivory,iron,paint,iron,ceramic,iron,black,copper,iron,black,beige,iron,black];
   const at=(a,z,r)=>[x+r*cos(a),2.34+r*sin(a),z];
   for(let i=0;i<20;i++){
     const a=turn*i/20,b=turn*(i+.983)/20;
     for(let k=1;k<ribs.length;k++){
       const [z,r]=ribs[k-1],[q,p]=ribs[k];
       quad(at(a,z,r),at(b,z,r),at(b,q,p),at(a,q,p),k===15&&i%2?black:k===7&&i%5===0?beige:panels[k-1])
     }
     if(i%2===0){
       block(x+cos(a)*1.07,2.34+sin(a)*1.07,2.13,.122,.175,1.31,i%4?iron:beige,0,0,a);
       block(x+cos(a)*1.026,2.34+sin(a)*1.026,3.75,.136,.132,.42,ceramic,0,0,a)
     }
     // The plume sits behind the cowl lip. Twenty overlapping petals expose
     // a sliver of the hot lining between them, with soot at the trailing edge.
     const tone=heavy?0xf47821:0x259ad8,end=turn*(i+1)/20;
     quad(at(a,4.22,.639),at(end,4.22,.639),at(end+.12,4.09,.50),at(a+.12,4.09,.50),tone,true);
     quad(at(a,4.09,.50),at(end,4.09,.50),at(end,4.062,.30),at(a,4.062,.30),heavy?amber:aqua,true);
     quad(at(a,4.062,.30),at(end,4.062,.30),at(end,4.08,0),at(a,4.08,0),hot,true);
     const lip=4.55+(i%2)*.067;
     quad(at(a,4.17,.932),at(b,4.17,.932),at(b-.012,lip,.794),at(a+.012,lip,.794),i%2?iron:0x777876);
     quad(at(a+.012,lip,.794),at(b-.012,lip,.794),at(b-.024,lip,.696),at(a+.024,lip,.696),0x292b34);
     quad(at(a+.024,lip,.696),at(b-.024,lip,.696),at(b-.072,4.15,.492),at(a+.072,4.15,.492),i%2?0x272f43:0x465364);
     block(x+cos(a)*.47,2.34+sin(a)*.47,-2.914,.72,.054,.098,iron,0,0,a+.38)
   }
   cylinder(x,2.34,-2.86,.77,.03,black);
   cylinder(x,2.34,-3,.29,.37,iron);cylinder(x,2.34,-3.19,.16,.04,beige);
   cylinder(x,2.34,4,.74,.044,black);
   block(sx(1.21),2.36,4.28,.16,.099,.22,amber,0,0,0,true);
   for(let j=0;j<7;j++)block(sx(1.78),3.08,-.46+j*.21,.34,.23,.127,iron,0,0,-.15*s)
 }
 const root=finish(),kit=die();
 for(const s of [-1,1]){
   kit.block(s*2.42,.88,1.75,.25,1.66,.29,iron,0,0,s*.29);
   kit.block(s*2.68,.69,1.85,.113,1.39,.21,ceramic,0,0,-s*.178);
   kit.block(s*2.51,.126,1.86,.76,.225,1.81,black);
   kit.block(s*2.51,.318,1.87,.48,.154,.91,copper);
   kit.block(s*2.51,.241,1.87,.72,.103,1.65,iron);
   kit.cylinder(s*2.57,.46,1.79,.174,.87,iron);
   kit.block(s*2.44,.871,1.48,.131,.981,.141,ceramic,-.61);
   kit.block(s*2.44,1.057,1.34,.224,.56,.231,black,-.61)
 }
 kit.block(0,.81,-3.41,.26,1.44,.29,iron,.14);
 kit.block(0,.118,-3.51,.71,.21,1.54,black);
 kit.block(0,.58,-3.44,.16,.49,.32,ceramic,.14);
 const gear=kit.finish();gear.name='feet';root.add(gear);return root
}

// Counter-rotating freight wheels. The centre is left clear for short-range couriers.
function relay(die,x,y,z,r){
 const {block,finish}=die(true);
 for(let i=0;i<96;i++){
   const a=turn*i/96,U=cos(a),V=sin(a);
   block(U*r,V*r,0,2.64,r*.068,i%3===0?6.4:4.24,i%6===0?copper:i%2?iron:beige,0,0,a);
   block(U*(r-1.54),V*(r-1.54),0,.37,r*.052,.54,i%6===0?hot:aqua,0,0,a,true);
   if(i%8===0){
     block(U*(r+3),V*(r+3),0,6,2.13,9.48,ceramic,0,0,a);
     block(U*(r+4.6),V*(r+4.6),0,1.6,2.21,9.65,i%3===0?copper:iron,0,0,a);
     block(U*(r+5.6),V*(r+5.6),4.86,1,1,.27,amber,0,0,a,true)
   }
 }
 const root=finish();root.position.set(x,y,z);return root
}

function longboat(die){
 const {block,section,cylinder,finish}=die(true);
 section([[0,0,-47,1.9,1.64],[0,1,-39,5,4],[0,0,-27,6,4],[0,0,-11,7,6],[0,0,21,9,7],[0,0,31,12,7],[0,0,39,7,4]],(i,j)=>j>=5?black:i===3?copper:j===4?iron:ceramic);
 for(const s of [-1,1]){
   block(s*11,0,5,7,3,64,black);
   for(let i=0;i<10;i++){
     const z=-24+i*6.2;
     block(s*10,0,z,6.5,8,5.45,i===4||i===1?copper:i%2?beige:iron);
     block(s*13.28,2,z,.56,.3,4,i%4?hot:aqua,0,0,0,true);
     block(s*13.35,-.4,z,.5,1.7,3.27,black)
   }
   for(const x of [7,14]){
     cylinder(s*x,0,33,3.3,12,black);cylinder(s*x,0,39,2.96,1,iron);cylinder(s*x,0,39.77,2,.57,aqua,true)
   }
 }
 for(let i=0;i<5;i++){
   block(0,6+i*1.94,24,9-i*.64,1.99,16-i*2,i%2?iron:beige);
   block(0,6+i*1.94,16+i,7-i*.42,.35,.56,amber,0,0,0,true)
 }
 for(let i=0;i<3;i++)block(2.5-i*2.5,16,23+i*1.38,.24,4+i*3,.24,iron);
 return finish()
}

export function fleet(T,scene,camera,api,fleck,tex,reduced,screen,key){
 const die=tooling(T,scene,fleck),red=courier(die,0xbb3421),cream=courier(die,0xc08133,true);
 const V=(...xyz)=>new T.Vector3(...xyz);
 const arrival=mailShuttle(T,scene);
 arrival.shuttle.scale.setScalar(.605);
 const lock=berth(T,api,arrival,screen,tex,reduced);

 const entries=[],glow=new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,color:0x249fff,opacity:.67});
 for(let i=1;i<=6;i++){
   const heavy=i===3||i===5,plane=i===1?arrival.shuttle:(heavy?cream:red).clone();
   const side=i>3?1:-1;
   plane.position.set(side*13.6,0,14-17*((i-1)%3));
   plane.rotation.y=i===4?.12:i===3?-.76:i===5?.49:i===1?.045:.08;
   plane.traverse(o=>{if(o.isMesh&&o.material.isMeshPhongMaterial)o.castShadow=o.receiveShadow=true});
   if(i===4)decal(T,plane,"shuttle",1.11,.45,0,2.34,4.411);
   plane.name=i===4?'Aster 04':i===2?'Airmail':'parked-'+i;
   scene.add(plane);
   const gear=plane.getObjectByName('feet'),jets=[];
   if(i!==1)for(const s of [-1,1]){
     const m=glow.clone();m.color.setHex(heavy?0xf55925:0x3697f7);
     const jet=new T.Sprite(m);jet.position.set(s*2.53,2.34,4.72);plane.add(jet);jets.push(jet)
   }
   entries.push({plane,gear,jets})
 }
 const wheel=relay(die,8,10,-109,23),gate=relay(die,8,10,-196,26),barge=longboat(die);
 wheel.name='First ring';gate.name='Second ring';
 const tanker=barge.clone();barge.name='Freighter';tanker.name='Tanker';tanker.position.set(-107,8,-214);tanker.rotation.set(.24,2.31,.28);
 barge.position.set(96,-10,-183);barge.rotation.set(-.047,1.01,-.072);
 const exterior=dockShell(T);exterior.visible=false;scene.add(wheel,gate,barge,tanker,exterior);
 const ship=entries[3],airmail=entries[1],atRest=ship.plane.position.clone();
 const pts=[[13.6,0,14],[13,7.4,11],[12.7,8,-13],[12.32,8,-61],[8,8,-109],[8,8,-196],[11,8,-287],[93,41,-354],[178,63,-256],[132,37,-162],[58,17,-101],[13.4,8,-81],[12.76,7,-36],[12.64,6.42,4],[13.6,0,14]];
 const course=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
 const eye=V(),forward=V(),look=V(),axis=V(0,1,0),normal=V(),m=new T.Matrix4(),q=new T.Quaternion(),back=V(),point=V(),face=V();
 const cameraEye=new T.PerspectiveCamera(),fog=scene.fog.density;
 const windowLight=key.position.clone(),solar=V(...dockSun).normalize().multiplyScalar(67).add(key.target.position);
 const passes=[[4*19/14,-.71],[5*19/14,.67],[11.54,-.42]];
 let flying=false,clock=0,bend=0,thrust=0,far=660,speed=0;
 function feet(fold){
   const gear=ship.gear;
   gear.visible=fold<1;gear.position.y=fold*1.48;
   gear.scale.y=1-.76*fold
 }
 const smooth=n=>{n=max(0,min(n,1));return n*n*(3-2*n)};
 function stop(done=false){
   if(!flying)return;
   ship.plane.position.copy(atRest);ship.plane.rotation.set(0,.12,0);feet(0);key.position.copy(windowLight);
   scene.fog.density=fog;exterior.visible=false;camera.far=far;camera.updateProjectionMatrix();
   api.root.classList.remove('mailrun');flying=false;const boost=api.root.querySelector('#thumbs [data-control=boost]');if(boost)boost.textContent='Run';api.prompt('');
   api.vehicle('','WASD move  ·  E use  ·  G saber  ·  Shift run');
   if(done)api.discover('liner-flight','You made the mail run. One postcard for the far side of the moon.')
 }
 function toggle(){
   if(flying){stop();return}
   flying=true;clock=thrust=bend=speed=0;far=camera.far;camera.far=1750;
   api.root.classList.add('mailrun');
   const boost=api.root.querySelector('#thumbs [data-control=boost]');if(boost)boost.textContent='Boost';
   api.vehicle('','W accelerate  ·  A D bank');
   api.note(api.mobile()?'Bank with the stick. Push up to boost.':'A and D bank through the rings. Hold W for more speed.',3);
   api.prompt('End flight')
 }
 function steer(dt,input){
   const boost=input.boost||input.z>0;
   thrust+=((boost?1.65:input.z<0?.63:1)-thrust)*(1-Math.exp(-dt*3.6));
   const was=clock;
   clock+=dt*(clock<1.15||clock>16?1:thrust);
   if(clock>=19){stop(true);return}
   // Pilot input banks in the clear. The landing crew takes over inside the bay.
   const s=clock/19,k=14*s;exterior.visible=k>4.9&&k<13.46;
   const free=smooth((k-3.1)/.83)*(1-smooth((k-9.16)/.92));
   const lift=smooth(k/.92)*(1-smooth((k-13)/.98));
   // Let the engine wind down before the landing struts start to load.
   speed=4+lift*(13+free*13)*thrust;
   key.position.copy(windowLight).lerp(solar,free);
   bend+=(input.x*free-bend)*(1-Math.exp(-dt*4.4));
   course.getPoint(s,point);course.getTangent(s,forward);
   if(k<1.74)forward.lerp(normal.set(-.05,0,-1),1-smooth((k-.9)/.84));
   // Slide backwards into the landing berth in the last two seconds.
   if(k>10.94){
     // Swing the view through the open aisle on the port side. The
     // original starboard turn put the eye beyond the walls of Bay 04.
     const theta=-PI+(PI+.12)*smooth((k-12.23)/1.38);
     forward.lerp(face.set(-sin(theta),0,-cos(theta)),smooth((k-10.94)/.56))
   }
   forward.normalize();normal.crossVectors(forward,axis).normalize();
   point.addScaledVector(normal,8.87*bend*free);ship.plane.position.copy(point);
   m.lookAt(back.set(0,0,0),forward,axis);q.setFromRotationMatrix(m);
   if(!reduced){
     course.getTangent(min(1,s+.012),face);
     const roll=free*max(-.86,min(.86,normal.dot(face)*-1.55-.49*bend));
     q.multiply(cameraEye.quaternion.setFromAxisAngle(back.set(0,0,1),roll))
   }
   ship.plane.quaternion.slerp(q,1-Math.exp(-dt*9.8));
   feet(smooth((k-.48)/.69)*(1-smooth((k-12.58)/.73)));
   if(was<.12&&clock>=.12)api.foley('pressure',.97);
   if(was<.74&&clock>=.74)api.foley('gear',.57);
   for(const [second,pan] of passes){
     if(was<second&&clock>=second)api.foley('flyby',.79,pan)
   }
   if(was<17.26&&clock>=17.26)api.foley('gear',.81);
   if(was<18.58&&clock>=18.58)api.foley('pressure',1);
   if(was<18.73&&clock>=18.73)api.foley('gear',1.12);
   scene.fog.density=fog*(1-.924*lift);
   const portrait=camera.aspect<.86;
   const range=(portrait?23.7:15)+1.45*free;
   const lens=(portrait?76:60)+(reduced?0:4.2*thrust)*free;
   // In the hangar the chase arm stays below the aft bulkhead and inside the uprights.
   eye.copy(point).addScaledVector(forward,-range);
   eye.y+=6.21+1.21*free;
   if(k<3.3||k>11.22){
     eye.z=min(eye.z,22.48);eye.x=min(21.71,eye.x);
     if(eye.z>20&&portrait)eye.y+=max(0,range-eye.distanceTo(point))*.49;
     eye.y=min(17.86,eye.y)
   }
   look.copy(point).addScaledVector(forward,1.53+free*3.17);look.y+=3.15;
   cameraEye.position.copy(eye);cameraEye.lookAt(look);
   if(!reduced)cameraEye.rotateZ(-bend*.115);
   camera.position.copy(eye);
   if(clock<.13)camera.quaternion.copy(cameraEye.quaternion);
   else{
     // The portrait lens has half the horizontal room through the
     // hairpin. Catch the turn in proportion to the closing speed.
     const rate=portrait?19*max(1,thrust):9;
     camera.quaternion.slerp(cameraEye.quaternion,1-Math.exp(-dt*rate))
   }
   camera.fov=lens;camera.updateProjectionMatrix()
 }
 function update(dt,t,input,clearBay,hangarVisible){
   lock.update(t);
   wheel.rotation.z=t*.081;gate.rotation.z=-t*.105;
   barge.position.x=96+sin(t*.11)*6;barge.position.y=-13+cos(t*.17)*3;
   const pilot=airmail.plane;
   // The cargo flight holds clear of the crew while Bay 02 is in use.
   pilot.position.set(-12.73+1.24*sin(t*.32),6.48+.62*sin(t*.42),-(clearBay?32:4)-48*(1-cos(t*.179)));
   pilot.rotation.set(.04*cos(t*.45),.26*cos(t*.39),.14*sin(t*.57),'YXZ');
   airmail.gear.visible=false;
   if(flying)steer(dt,input);
   for(const craft of entries){
     craft.plane.visible=flying||hangarVisible||craft===airmail;
     if(!craft.plane.visible)continue;
     const run=craft===airmail||craft===ship&&flying;
     const size=run?(6.6+.42*sin(t*14.2)+.75*thrust):3.28;
     for(const jet of craft.jets)jet.scale.set(size*1.32,size,1)
   }
   return flying
 }
 return {model:red,lock,toggle,stop,update,get speed(){return flying?speed:null},get active(){return flying}}
}

// During the return leg the player sees the full-size hangar through
// the same eight-sided aperture used by the incoming transport. The
// thickness of the equatorial lip is 0.2% of the radius in both views.
export function dockShell(T){
 const sky={space:{value:1},twilight:{value:0},lightAxis:{value:new T.Vector3(...dockSun).normalize()}};
 const shell=deathStar(T,sky,true);
 const radius=820;
 shell.scale.setScalar(radius);shell.rotation.y=Math.PI;
 shell.position.set(0,10-radius*bayOrigin.y,radius*bayOrigin.z-48);
 return shell
}

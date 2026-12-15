import {scenery} from './boardwalk.js';
import {reliefMap} from './relief.js';
import steel from './surfaces/steel.jpg';
import {liftDoor} from './footpath.js';

const {PI,min,max,tan}=Math;
const smooth=k=>(k=min(1,max(0,k)),k*k*(3-2*k));

// The last frame on the pavement and the first in the lift must see
// exactly the same patch of bronze, including on a very wide screen.
export function liftEye(aspect,fov){
 return min(1.41,1.117/(aspect*tan(fov*PI/360)))
}

function finish(T,scene,passenger){
 const {plate,loaded}=reliefMap(T,scene,steel);
 const metal=new T.MeshBasicMaterial({toneMapped:false,fog:false});
 metal.onBeforeCompile=s=>{
   s.uniforms.grain={value:plate};
   s.uniforms.finished=loaded;
   s.uniforms.passenger=passenger;
   const vary='varying vec3 point,cut,normalAt,eye,edges,local;\n';
   s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec4 board=instanceMatrix*vec4(position,1.);
     vec3 p=(modelMatrix*board).xyz;
     cut=board.xyz;
     vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     local=position*span;edges=span*.5+abs(normal);
     normalAt=normalize(mat3(instanceMatrix)*normal);
     // On the pavement the lift faces west. Upstairs it faces +Z.
     if(modelMatrix[0].x<.5){
       point=vec3(p.z-(${liftDoor.z}),p.y,5.53-p.x);
       eye=vec3(cameraPosition.z-p.z,cameraPosition.y-p.y,p.x-cameraPosition.x);
     }else{
       point=vec3(p.xy,p.z-5.25);
       eye=cameraPosition-p;
     }
   `);
   s.fragmentShader=vary+'uniform sampler2D grain; uniform float finished; uniform vec2 passenger;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 paint=diffuseColor.rgb;
     vec3 p=point,n=normalize(normalAt);
     float x=abs(p.x);
     // The brass, figured wood and opal are separate inlays in one batch.
     float gold=step(.443,paint.r);
     float lamp=step(.93,paint.r);
     float stone=step(.16,paint.r)*(1.-gold);
     vec2 st=abs(n.y)>.6?cut.xz:vec2(cut.x+cut.z,cut.y);
     vec3 wear=(texture2D(grain,st*vec2(1.44,.82)).rgb-.5)*finished;
     float brush=texture2D(grain,st*vec2(.61,4.7)).r-.5;
     vec3 a=abs(n.y)>.6?vec3(1,0,0):normalize(vec3(n.z,.001,-n.x));
     n=normalize(n+(wear.y*a+wear.z*cross(a,n))*(.21-.121*stone));
     // Roll the edge normal over the last few millimetres of every rail.
     vec3 e=edges-abs(local);
     float edge=min(e.x,min(e.y,e.z));
     float slope=1.-smoothstep(.0006,mix(.009,.004,gold)+fwidth(edge),edge);
     vec3 tangent=cross(dFdy(p),n)*dFdx(edge)+cross(n,dFdx(p))*dFdy(edge);
     n=normalize(n-.71*slope*tangent*inversesqrt(max(1.e-19,dot(tangent,tangent))));
     vec3 v=normalize(eye),r=reflect(-v,n);
     vec3 bulb=vec3(1.565*sign(p.x),2.072,.274)-p;
     float d=length(bulb);
     float glow=(.18+.82*max(0.,dot(n,normalize(bulb))))/(.105+d*d);
     float roof=1.-smoothstep(1.2,2.48,x);
     float well=roof*(1.-smoothstep(-.16,.28,p.z));
     float down=max(0.,dot(n,normalize(vec3(-p.x,2.96-p.y,-.86-p.z))));
     vec3 light=mix(vec3(.54,.47,.53)+max(n.z,0.)*vec3(.37,.26,.17),vec3(.37,.263,.21),well);
     light+=vec3(1.,.701,.391)*(glow*.83+well*(.2+1.72*down));
     light+=vec3(1.,.722,.405)*roof*.62*exp(-3.7*abs(p.y-2.71));
     float fleck=wear.r+.42*brush*finished;
     float jamb=smoothstep(1.007,1.211,x)*(1.-smoothstep(-.24,.098,p.z));
     float bottom=smoothstep(-.04,.45,p.y);
     float lining=well*(1.-smoothstep(1.,1.24,x))*(1.-gold);
     float rim=mix(1.,.377+.623*smoothstep(.004,.034,edge),lining);
     float corner=1.-.47*jamb-.21*exp(-6.*abs(2.84-p.y));
     vec3 colour=paint*max(.23,1.+(.67+.56*gold)*fleck)*light*corner*rim;
     colour*=mix(vec3(.86,.85,.827),vec3(.48,.342,.279),gold);
     // Light under the parcel and the soles reaches the door threshold too.
     if(p.y<.15&&n.y>.58&&x<1.22){
       vec2 uv=p.xz*vec2(2.39,2.42);
       float nap=texture2D(grain,uv).r-.5;
       colour*=max(.28,1.+.79*nap*finished)*(.39+.61*exp(-.68*dot(p.xz-vec2(0.,-1.33),p.xz-vec2(0.,-1.33))));
     }
     // Narrow streaks follow both diffusers and the horizontal canopy.
     // A broad cool patch faces the sky beyond the street.
     vec3 hit=p+r*max(0.,1.72-p.z)/max(.101,r.z);
     float wall=smoothstep(.08,.44,r.z);
     vec2 slit=abs(vec2(abs(hit.x)-1.56,hit.y-2.06));
     float strip=exp(-3.22*slit.x-2.2*max(0.,slit.y-.49));
     float top=exp(-6.4*abs(hit.y-2.81));
     float flash=pow(max(0.,dot(r,normalize(bulb))),21.);
     float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
     vec3 env=vec3(.122,.182,.243)*(.44+.56*smoothstep(.4,2.7,hit.y));
     env+=vec3(1.48,1.,.61)*(strip+top*.47);
     env+=vec3(2.21,1.43,.613)*(exp(-13.4*slit.x)*exp(-slit.y*1.6)+.45*exp(-4.6*abs(hit.y-1.52)-abs(hit.x)));
     vec3 tint=mix(vec3(.128,.098,.083),vec3(.94,.71,.415),gold);
     colour+=tint*(wall*env+vec3(1.08,.72,.41)*flash/(.16+d*d)+.276*fres)*(.9+.61*fleck);
     colour*=mix(.37,1.,max(bottom,n.y));
     colour+=slope*gold*vec3(.59,.38,.12)*max(0.,dot(n,vec3(-.39,.66,.15)));
     colour*=.64+.36*smoothstep(.018,.19,p.y+max(0.,n.y));
     if(n.y>.7&&p.y<.17){
       vec2 q=(p.xz-passenger)*vec2(3.4,2.68);
       colour*=1.-.83*exp(-dot(q,q));
     }
     diffuseColor.rgb=mix(colour,vec3(3.81,2.43,1.24)*(.88+.12*n.y),lamp);
   `)
 };
 return metal
}

// An opal window on the left leaf reads through a brass bezel. Paint
// the floor strip once and move the strip as the car travels.
function dial(T,parent){
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=96*19;
 const c=canvas.getContext('2d');c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='#241519';c.fillRect(0,0,canvas.width,canvas.height);
 c.font='bold 62px Georgia';c.shadowBlur=13;c.shadowColor='#f97a32';c.fillStyle='#ffe3a0';
 for(let i=0;i<19;i++)c.fillText(i===18?'PH':i||'G',96,96*i+51);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.repeat.y=1/19;map.anisotropy=4;
 const plate=new T.Mesh(new T.PlaneGeometry(.214,.107),new T.MeshBasicMaterial({map,fog:false}));
 plate.position.set(-.224,1.921,.057);parent.add(plate);
 return floor=>map.offset.y=(18-floor)/19
}

export function entrance(T,scene,block){
 const passenger={value:new T.Vector2(0,9)},metal=finish(T,scene,passenger);
 const brass=0xc98a50,gilt=0xe3b878,ebony=0x28191a,walnut=0x6d3925;
 const {box,dot,finish:build}=scenery(T,block,metal);
 box(0,1.42,-2.52,8.65,3.01,.18,ebony);
 box(0,.027,-1.19,2.68,.055,2.584,0x792331);
 for(const x of [-1.04,1.04])box(x,.06,-1.16,.009,.009,2.177,0x99574a);
 for(const z of [-2.247,-.074])box(0,.06,z,2.087,.009,.009,0x99574a);
 box(0,2.853,-1.18,2.67,.054,2.54,ebony);
 box(0,2.805,-1.15,1.9,.038,1.88,0xffdfab);
 for(let i=-3;i<=3;i++)box(.28*i,2.781,-1.15,.015,.022,1.92,brass);
 for(let i=-1;i<=1;i++)box(0,2.78,-1.15+.68*i,1.94,.022,.018,brass);
 for(const x of [-1.12,1.12])box(x,.06,-1.16,.029,.009,2.342,brass);
 for(const z of [-2.25,-.063])box(0,.06,z,2.264,.009,.029,brass);
 for(let i=-7;i<=7;i++){
   box(i*.163,1.48,-2.405,.149,2.901,.093,i%2?0x7f3823:walnut);
   box(i*.163,1.17,-2.347,.017,2.45,.016,brass)
 }
 for(const y of [.2,.994,2.671])box(0,y,-2.329,2.61,.058,.058,brass);
 for(const z of [.05,.125,.2])box(0,.058,z,2.49,.023,.037,brass);

 const doors=new T.Group(),leaves=[];
 block.add(doors);
 let display;
 for(const side of [-1,1]){
   // Cut limestone on a dark plinth, with a light box at each jamb.
   box(side*2.81,1.45,-1.24,3.03,2.96,2.48,0x42322d);
   for(let j=0;j<5;j++)box(side*2.88,.49+j*.537,.034,2.46,.531,.074,j%2?0xa8957e:0xab9279);
   box(side*2.88,.12,.052,2.46,.24,.115,ebony);
   box(side*2.88,.238,.111,2.46,.018,.018,brass);
   for(let j=0;j<8;j++){
     box(side*1.288,1.46,-.22-j*.29,.052,2.86,.277,walnut);
     box(side*1.251,1.03,-.22-j*.29,.067,.071,.295,brass)
   }
   box(side*1.46,1.45,.062,.517,2.9,.12,ebony);
   for(let k=0;k<4;k++)box(side*(1.248+.048*k),1.45,.173-.015*k,.031,2.86,.096,brass);
   box(side*1.565,1.244,.153,.141,.369,.063,brass);
   for(const y of [1.296,1.187]){
     dot(side*1.565,y,.191,.046,ebony);
     dot(side*1.565,y,.204,.036,y>1.2?0xffe0a2:gilt)
   }
   box(side*1.565,2.071,.139,.233,.84,.055,brass);
   box(side*1.565,2.071,.201,.174,.702,.112,0xffe5b9);
   for(const y of [1.723,1.779,2.363,2.419])box(side*1.565,y,.205,.205,.028,.139,brass);
   for(const t of [-1,1])box(side*1.565+t*.053,2.066,.266,.01,.671,.019,brass);

   const leaf=new T.Group();doors.add(leaf);leaves.push(leaf);
   const f=scenery(T,leaf,metal);
   f.box(side*.608,1.446,-.079,1.205,2.89,.089,ebony);
   // The centre gasket hides the room until the doors actually part.
   f.box(side*.009,1.446,-.056,.0184,2.89,.068,0x100d16);
   for(const x of [.029,.082,1.119,1.172])f.box(side*x,1.451,-.01,.028,2.886,.052,x<.05?gilt:brass);
   // A setting sun divided by the meeting stile. The rays on the two
   // leaves carry the fan above the upstairs stage down to the pavement.
   f.box(side*.601,1.452,-.025,.985,2.771,.032,brass);
   for(const [y,h] of [[.548,.667],[1.874,1.902]]){
     f.box(side*.601,y,-.009,.948,h,.027,ebony);
     f.box(side*.601,y,.004,.912,h-.034,.02,walnut);
     for(const s of [-1,1]){
       f.box(side*.601,y+s*(h/2-.046),.016,.853,.009,.008,brass);
       f.box(side*.601+s*.427,y,.016,.009,h-.092,.008,brass)
     }
   }
   // Set the rays into the upper field. Leave a solid rim around
   // the fan so the rays never run through the vertical border.
   for(let i=0;i<8;i++){
     const a=i*.158+.084,u=Math.cos(a),v=Math.sin(a);
     const span=min(1.023/u,1.55/v);
     f.rod(side*.37*u,1.192+.37*v,.022,side*span*u,1.192+span*v,.022,i%2?.012:.02,brass)
   }
   for(let j=0;j<10;j++){
     const y=.036*j,width=Math.sqrt(.361*.361-y*y)-.052;
     f.box(side*(.052+width/2),1.192+y,.029,width,.028,.015,gilt)
   }
   for(const y of [1.146,1.084,1.025])f.box(side*.573,y,.024,.902,.016,.018,brass);
   if(side<0){
     f.box(-.224,1.921,.034,.259,.15,.044,gilt);
     // Sit flush with the rim while clearing the raised rays.
     display=dial(T,leaf)
   }
   f.finish()
 }
 build();
 let aperture=0;
 const open=k=>{
   aperture=min(1,k);
   leaves[0].position.x=-1.205*k;leaves[1].position.x=1.205*k
 };
 display(0);
 function street(k,pos){
   open(smooth(k));
   if(pos)passenger.value.set(pos.z-liftDoor.z,5.53-pos.x)
 }
 function ride(room){
   room.add(doors);doors.position.z=5.25
 }
 function travel(k){
   const split=smooth((k-.61)/.265);
   doors.visible=split<1;
   open(1.729*split);
   display(Math.round(18*smooth(k/.55)))
 }
 function leave(){
   block.add(doors);doors.position.z=0;doors.visible=true;
   display(0);open(0);passenger.value.set(0,9)
 }
 return {street,ride,travel,leave,get closed(){return 1-aperture}}
}

import {bench} from './studioBench.js';
import {scenery} from './boardwalk.js';

const {sin,cos,PI,max,min}=Math;
const tau=2*PI,steel=0x374547,sea=0x408675,cream=0xffeed3,gold=0xc28041;
const damp=x=>{const u=max(0,min(1,x));return u*u*(3-2*u)};
export const fanZ=-2.84,mugZ=-7.328,boatZ=-3.257;
export const boatTravel=age=>damp((age-.184)/2.847);
export const atSea=u=>boatZ+(mugZ+.298-boatZ)*u;
export const swing=t=>.427*sin(1.57*t);
export const takeFor=angle=>Math.abs(angle)<.12?'straight':'spin';

function wind(T,stage){
 const stand=scenery(T,stage);
 stand.oval(0,.027,fanZ,.104,.026,.105,sea);
 stand.rod(0,.021,fanZ,0,.182,fanZ,.034,gold);
 stand.box(0,.038,fanZ+.079,.071,.021,.035,cream);
 stand.finish();
 const yoke=new T.Group(),rotor=new T.Group();stage.add(yoke);yoke.add(rotor);
 yoke.position.set(0,.225,fanZ);
 const shroud=scenery(T,yoke),blades=scenery(T,rotor);
 shroud.tube(0,0,.021,0,0,.162,.119,sea);
 shroud.tube(0,0,.145,0,0,.169,.086,steel);
 shroud.tube(0,0,.159,0,0,.175,.047,gold);
 shroud.box(0,.14,-.021,.013,.013,.069,0xe6522e);
 // The metal cage has a red top sight pointing down the table.
 for(let j=0;j<40;j++){
   const a=tau*j/40,b=tau*(j+1)/40,x=sin(a),y=cos(a);
   for(const z of [-.049,.039])shroud.rod(.139*x,.139*y,z,.139*sin(b),.139*cos(b),z,.007,steel);
   if(j%2===0){
     shroud.rod(.139*x,.139*y,-.049,.034*x,.034*y,-.079,.004,steel);
     shroud.rod(.139*x,.139*y,.039,.049*x,.049*y,.039,.004,steel)
   }
 }
 for(let j=0;j<4;j++){
   const a=j*PI/2;
   blades.oval(.069*sin(a),.069*cos(a),0,.034,.063,.009,cream,.5-a,0,.14)
 }
 shroud.tube(0,0,-.079,0,0,-.061,.073,gold);
 blades.finish();shroud.finish();
 return (angle,time)=>{
   yoke.rotation.y=angle;
   rotor.rotation.z=time
 }
}

function ferry(T,stage){
 const paper=[],dyes=[],tint=new T.Color();
 const triangle=(colour,...points)=>{
   tint.setHex(colour);
   for(const v of points){paper.push(...v);dyes.push(tint.r,tint.g,tint.b)}
 };
 const peak=[0,.178,0];
 for(const s of [-1,1]){
   const a=[s*.032,0,-.119],b=[s*.032,0,.119],c=[s*.061,.085,0];
   const d=[0,.11,-.207],e=[0,.11,.207];
   triangle(cream,a,b,c);triangle(0xe6d1ae,d,a,c);triangle(0xf9edda,e,c,b);
   triangle(0xd9c4a2,d,c,e);
   triangle(0xfffbea,[0,.043,-.139],[s*.021,.049,0],peak);
   triangle(0xeedcc3,peak,[s*.021,.049,0],[0,.043,.139])
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(paper,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(dyes,3));geo.computeVertexNormals();
 const ship=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}));
 const stripe=scenery(T,ship);stripe.sign(.019,.108,-.016,.078,.026,'$12.80','#fff4d6','#383334',PI/2);
 stripe.box(.001,.186,.005,.006,.07,.006,0xb17b48);
 stripe.box(-.018,.209,.005,.042,.024,.005,0xe8592b);
 stripe.finish();stage.add(ship);
 return ship
}

function lighthouse(T,stage){
 const beacon=new T.Group();stage.add(beacon);
 beacon.position.set(.012,0,mugZ);
 const bits=scenery(T,beacon);
 bits.tube(0,0,0,0,.187,0,.169,0xae3b24);
 bits.tube(0,.136,0,0,.153,0,.172,cream);
 bits.tube(0,.02,0,0,.052,0,.172,cream);
 bits.tube(0,.187,0,0,.194,0,.134,cream);
 bits.tube(0,.194,0,0,.238,0,.091,0x2a423e);
 bits.tube(0,.238,0,0,.257,0,.111,0xe2a53a);
 const bulb=new T.Mesh(new T.SphereGeometry(.037,20,12),new T.MeshBasicMaterial());
 bulb.scale.y=.961;bulb.position.y=.268;beacon.add(bulb);
 for(let j=0;j<12;j++){
   const a=j*PI/12,b=(j+1)*PI/12;
   bits.rod(.074+.063*sin(a),.1+.061*cos(a),0,.074+.063*sin(b),.1+.061*cos(b),0,.022,0xb34729)
 }
 bits.finish();return {beacon,bulb}
}

export function deskFan(T,room,light){
 const stage=new T.Group();room.add(stage);stage.position.set(bench.x,bench.height+.001,0);
 const fan=wind(T,stage),ship=ferry(T,stage),mug=lighthouse(T,stage);
 // A thin inked strip between the backs of the monitors.
 const roll=scenery(T,stage);
 roll.box(0,.003,-5.158,.428,.006,4.934,0x376570);
 for(const s of [-1,1]){
   roll.box(.193*s,.006,-5.158,.005,.003,4.91,0xe8b567);
   for(let j=0;j<45;j++){
     const z=-2.954-j*.102;
     roll.box(.176*s,.007,z,j%5?.008:.026,.003,.004,cream)
   }
 }
 roll.finish();light.cast(stage);
 let motor=0;
 function run(dt,t,angle,age,swirl,reduced){
   const run=age>=0;
   if(run&&!reduced)motor=(motor+dt*39*damp(age*2.6)*damp((4.56-age)*.91))%tau;
   fan(angle,motor);
   const u=run?reduced?1:boatTravel(age):0;
   const yaw=(swirl?tau*damp((u-.086)/.714):0)-PI*.5*damp((u-.777)/.201);
   const flutter=run&&!reduced?sin(u*PI):0;
   const dart=(swirl?sin(yaw)*.073:angle*.36)*(1-damp((u-.67)/.19));
   ship.position.set(dart*flutter,.007+.018*flutter*(.68+.29*sin(t*28)),atSea(u));
   ship.rotation.set(.071*flutter*sin(t*9.8),yaw-.119*flutter,.118*flutter*cos(t*15.46));
   mug.beacon.rotation.y=run&&!reduced?.68*damp((age-2.962)*2.26):0;
   mug.bulb.material.color.setRGB(.77,.46,.192).multiplyScalar(1+3.7*damp((age-2.38)*5.4))
 }
 return {run,ship}
}

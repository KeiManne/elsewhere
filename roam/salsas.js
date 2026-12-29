import {pastor} from './comal.js';
import {vinyl} from './turntable.js';
import {counterMesh} from './counterMesh.js';
import {food,lime,plates} from './masa.js';
import {seats,tables} from './taqueriaRoom.js';

const {PI,cos,sin,min,max,abs}=Math;
const clamp=x=>max(0,min(1,x));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)};
const tau=2*PI;

// Rolled rims catch the line of the range light. Each salsa sits a little
// below the lip of its pan, with seeds at the surface, not on the rim.
export function pans(T,root,mat,x,top){
 const m=counterMesh(T,root,mat);
 plates(m,seats,tables);
 vinyl(m,food);
 pastor(m,food);
 const p=new T.Vector3(),tilt=new T.Euler();
 for(const s of [-1,1])for(const j of [0,1]){
   const cx=x+s*.077,cz=-5.582+j*.095;
   const edge=[[.0,-.008,.177],[.006,-.004,.3],[.074,-.0017,.67],[.076,0,1],[.079,.001,1.3],
     [.081,0,1.27],[.081,-.0048,.934],[.079,-.006,.74],[.059,-.0062,.28]];
   const shape=a=>Math.sign(a)*abs(a)**.23;
   m.grid(48,edge.length-1,(u,v,i,k)=>{
     const [h,r,strength]=edge[k];
     const dx=shape(sin(tau*u))*(.075+r),dz=shape(cos(tau*u))*(.046+r);
     m.vertex(cx+dx,top+h,cz+dz,0xa79a86,strength,food.metal)
   },true);
   if(s<0&&j){
     // Rotate each half about its cut face. Bake the transforms into the
     // same mesh as the tray, even where a cut faces the back of the bar.
     const fruit=[
       [-43,-17,53,-.51,-.23],[-2,-16,48,-.59,.44],[37,-13,54,-.54,-.79],
       [-43,17,61,.86,.44],[1,14,52,.45,2.62],[43,18,62,.71,-.47],
       [-25,-4,80,.56,.57],[16,-8,83,-.1,-.45],[33,16,95,1.03,-.47],
       [-36,14,95,1.1,-.28],[-8,-8,104,.48,-.8]];
     m.grid(48,1,(u,v)=>{
       m.vertex(cx+shape(sin(tau*u))*.0696*v,top+.041,cz+shape(cos(tau*u))*.0404*v,0x312f07)
     },true);
     for(const [x,z,y,angle,roll] of fruit){
       tilt.set(angle,x*.041,roll);
       lime({grid:m.grid,vertex(a,b,c,col,lit,...uv){
         p.set(a,b-.021,c).applyEuler(tilt).multiplyScalar(.862);
         m.vertex(cx+x*.001+p.x,top+y*.001+p.y,cz+z*.001+p.z,col,lit*(.26+.75*ease((y-56+p.y*1e3)/38)),...uv)
       }},22)
     }
     continue
   }
   const y=top+.062+.009*j;
   m.grid(48,7,(u,v)=>{
     const dx=shape(sin(tau*u))*.0696*(1-v),dz=shape(cos(tau*u))*.0404*(1-v);
     const r=.00166*sin(137*dx+.64)*cos(183*dz+s);
     m.vertex(cx+dx,y+.0021*(1-v)**9+r,cz+dz,0xffffff,(.37+.94*ease(v*4))*(j?.94:.69),s>0?food.roja:food.verde,.5+dx*6.76*s,.5+dz*10.71)
   },true);
   for(let k=0;k<26;k++){
     const px=.062*sin(k*14.379+j),pz=.034*cos(k*36.61+1.87*s);
     const a=k%5?.00138:.0026;
     m.lathe(cx+px,y+.00166*sin(137*px+.64)*cos(183*pz+s),cz+pz,[[0,a,0x97351a],[.00082,a*.79,k%4?0xe7ab66:0x732819],[.0014,0,0xf2c774]],6,0,1.46)
   }
 }
 for(const s of [-1,1])for(let i=0;i<2;i++){
   const c=0xafadb0;
   for(let j=0;j<1+2*i;j++)m.lathe(x+.193*s,top+.0048*j,-5.55+.085*i+.007*s*i,
     [[0,.019,c],[.003,.023,c],[.02,.0324,c],[.024,.033,c],[.025,.031,c],
      [.017,.028,c],[.005,.021,c],[.004,0,c]],24,food.metal);
 }
 // Warm counter accents beside the salsa rack: a glazed terracotta salt
 // pinch bowl with chilli flakes and a small radish & herb garnish dish.
 const sx=x-.286,sz=-5.535;
 m.lathe(sx,top,sz,[[0,.022,0x8c3a22],[.005,.028,0x9e4326],[.026,.032,0xb34f2c],
   [.029,.031,0xd47f4a],[.026,.027,0x8c3a22],[.015,.024,0xe8dcc4],[.016,0,0xf2e7d0]],24,food.clay);
 for(let k=0;k<8;k++){
   const a=k*tau/8+.3,r=.007+.011*(k%2);
   m.lathe(sx+r*sin(a),top+.016,sz+r*cos(a),[[0,.0022,0xb62b12],[.0018,0,0xe85a22]],5,food.salsa)
 }
 const gx=x-.284,gz=-5.442;
 m.lathe(gx,top,gz,[[0,.034,0x74331f],[.004,.044,0x964429],[.014,.048,0xc2703d],
   [.016,.045,0xd8a16b],[.007,.036,0x612b1b],[.006,0,0x4e2216]],26,food.clay);
 for(let k=0;k<5;k++){
   const a=k*1.26+.2,r=.015+.008*(k%2);
   m.lathe(gx+r*sin(a),top+.008+.002*(k%2),gz+r*cos(a),
     [[0,.011,k%2?0xd74656:0x3f6e24],[.003,.012,k%2?0xf2dde0:0x588a30],[.004,0,k%2?0xf8eef0:0x3e6821]],10,food.onion)
 }
 // Compact brushed steel napkin holder with folded cream napkins on the right.
 const nx=x+.292,nz=-5.532;
 for(const s of [-1,1]){
   m.grid(6,4,(u,v)=>{
     const px=nx+s*.026,py=top+.004+v*.074,pz=nz+(u-.5)*.082;
     m.vertex(px,py,pz,0xb9b2a7,.82+.18*v,food.metal)
   },true)
 }
 for(let j=-2;j<=2;j++){
   const dx=j*.0082;
   m.grid(4,4,(u,v)=>{
     m.vertex(nx+dx+.0015*sin(v*5+j),top+.005+v*.088,nz+(u-.5)*.074,0xf0e2c6,.9+.1*v,food.paper)
   },true)
 }
 return m.build()
}

// The ribbon runs from the spoon's low edge to the first undressed
// section of the filling. Delay the landing by the time of flight.
export function spoon(T,rack,meal,mat,fillings){
 const ladle=new T.Group();rack.add(ladle);
 const bowl=counterMesh(T,ladle,mat),chrome=0xeee3da;
 bowl.lathe(0,0,0,[[-.009,0,chrome],[-.008,.012,chrome],[-.005,.019,chrome],[-.001,.0236,chrome],
   [.0003,.024,chrome],[.0007,.0232,chrome],[0,.0227,chrome],[-.0038,.019,chrome],[-.0065,.012,chrome],[-.0079,0,chrome]],38,food.metal,.722);
 bowl.grid(12,14,(u,v)=>{
   const w=.0036+.004*ease((v-.47)*2.08)+.0021*(1-v)**6;
   bowl.vertex(.021+.129*v,.036*v+.00137*sin(u*tau),.035*v+cos(u*tau)*w,chrome,.81+.15*sin(u*tau),food.metal)
 },true);
 bowl.build();
 const well=counterMesh(T,ladle,mat);
 well.lathe(0,0,0,[[0,.023,0x911803],[.002,.019,0xb4330c],[.00241,0,0xbd2b0b]],32,food.salsa,.714);
 const scoop=well.build();
 const syrup=counterMesh(T,rack,mat),rows=18,sides=8;
 syrup.grid(sides,rows,(u,v)=>syrup.vertex(.0033*sin(tau*u),v*.057,.0033*cos(tau*u),0xc22409,1,food.salsa),true);
 const ribbon=syrup.build(),g=ribbon.geometry;
 ribbon.frustumCulled=false;
 const lip=new T.Vector3(),spot=new T.Vector3();
 function track(u){
   spot.x=(.5-u)*.114;
   spot.z=.014*sin(u*17.4+.49)
 }
 const slices=148;
 const paths=fillings.map(({height})=>{
   const m=counterMesh(T,meal,mat);
   let last=.026;
   const y=new Float32Array(slices+1);
   m.grid(9,slices,(u,v,i,j)=>{
     if(!i){
       track(v);
       last+=.49*(max(.009,height(spot.x,spot.z)+.001)-last);y[j]=last
     }
     const w=.0059*(.84+.18*sin(v*35)+.164*cos(v*78))*(.02+Math.pow(sin(PI*v),.35));
     m.vertex(spot.x,last+cos(tau*u)*w*.637,spot.z+sin(tau*u)*w,0xb62307,1+.144*cos(74*v),food.salsa)
   },true);
   return {mesh:m.build(),y}
 });
 const grip=new T.Vector3();
 return (t,hand,order)=>{
   const crossing=ease(min((t-.113)*4.33,(.892-t)*4.517));
   const tilt=ease(min((t-.294)*9.6,(.714-t)*11.3));
   const pour=ease((t-.342)/.293),land=ease((t-.412)/.293);
   const path=paths[order];
   for(const item of paths)item.mesh.visible=item===path&&land>0;
   const index=Math.round(slices*land);
   path.mesh.geometry.setDrawRange(0,9*6*index);
   // Rest in the front red pan before and after service.
   track(pour);
   ladle.rotation.x=.179+tilt*1.139;
   ladle.position.set(.048*(1-crossing)+spot.x*crossing,.063+.079*crossing+.021*sin(PI*crossing),-.399*(1-crossing)+(.006+spot.z)*crossing);
   scoop.visible=crossing>.031&&pour<1;
   scoop.scale.setScalar(max(.01,1-pour**3));
   grip.set(.106,.024,.023).applyQuaternion(ladle.quaternion).add(ladle.position);
   hand.rotation.x=ladle.rotation.x*.294;
   hand.position.set(0,-.019,-.001).applyQuaternion(hand.quaternion).add(grip);
   ribbon.visible=t>.34&&t<.711;
   if(!ribbon.visible)return;
   lip.set(0,0,-.0157).applyQuaternion(ladle.quaternion).add(ladle.position);
   track(land);spot.y=path.y[index]+.008;
   const a=clamp((t-.635)/.076),b=clamp((t-.34)/.076);
   const p=g.attributes.position;
   for(let j=0;j<=rows;j++){
     const v=a+(b-a)*j/rows;
     const h=.0033*(1-.37*v+.152*sin(v*21-t*47))*(1-a**3);
     for(let i=0;i<sides;i++){
       const angle=i*tau/sides;
       const k=v*v;
       p.setXYZ(j*sides+i,lip.x+(spot.x-lip.x)*v+h*sin(angle),
         lip.y+(spot.y-lip.y)*k,lip.z+(spot.z-lip.z)*v+h*cos(angle))
     }
   }
   p.needsUpdate=true;g.computeVertexNormals()
 }
}

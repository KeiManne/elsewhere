import {height as dune} from '../src/sand.js';
const {abs,sin,cos,max,min,sqrt}=Math;
export const rim=330;
// The courtyards are cut into the hillside. Keep their pad elevations
// independent of later dune edits and common to baking, walking and driving.
export const home={x:-146,z:118,lee:.79};
export const steps={x:-98,y:.256,z:-79,name:'Red Steps',icon:'house'};
export const well={x:93,y:-8.823,z:44,name:'Saltwell',icon:'house'};
// The same lee that stops the wind at the traveller's ears also shelters
// the airborne sand. The exposed crest and the open approaches stay loud.
export function shelter(x,z){
 function edge(a){const t=max(0,min(1,a));return t*t*(3-2*t)}
 // The veranda protects the landing and the first few steps outside.
 if(x< -118&&z>95)return home.lee*edge((17-abs(x-home.x))/9)*edge((16-abs(z-home.z-4))/9);
 if(x< -75&&z< -58)return edge((19-abs(x-steps.x))/9)*edge((14-abs(z-steps.z))/10);
 if(x>70&&z>22)return edge((19-abs(x-well.x))/9)*edge((14-abs(z-well.z))/10);
 return .83*edge((36-abs(x))/13)*edge((37-abs(z+128))/14)
}
// Only the two gates with a pass number render across the sand.
export const border={
  city:{x:76,z:-270,y:0,heading:0,depth:62.48,halfWidth:63},
  valley:{pass:2,x:-267,z:-18,y:-6,heading:Math.PI/2,depth:31,halfWidth:5.5},
  circuit:{pass:3,x:270,z:0,y:-.32,heading:-Math.PI/2,depth:30,halfWidth:85}
};
export function coords(key,x,z){
  const g=border[key],u=x-g.x,v=z-g.z;
  return {x:u*cos(g.heading)-v*sin(g.heading),z:g.depth+u*sin(g.heading)+v*cos(g.heading)}
}
// The lane is measured across the local road. Leave three metres of sand
// on the far side of the line so reverse gear works immediately on return.
export function turnout(key,lane){
  const g=border[key],width=key==='city'?2.6:key==='valley'?border.valley.halfWidth-.2:4.4;
  const across=max(-width,min(width,lane??0));
  return {x:g.x+cos(g.heading)*across+3*sin(g.heading),z:g.z-sin(g.heading)*across+3*cos(g.heading)}
}
// Clear width for the skiff's centre between the two terraced verges.
// The last few metres run straight between the lantern posts on either side.
export function orchardWidth(distance){
  const u=max(0,min(1,(distance-4)/27));
  return border.valley.halfWidth-.2+8.1*u*u
}
export function orchardBank(x,z){
  const gate=border.valley,d=x-gate.x,side=abs(z-gate.z);
  if(d>32.5||d< -80||side>40)return false;
  const line=orchardWidth(d);
  return side>line+1e-6&&(d<1.5||side<line+5.84)
}
// Slide along the bank only on contact, leaving both open sand and a
// deliberate turn away from the gate entirely under the player's control.
export function slideOrchard(x,z,nx){
  const gate=border.valley,d=x-gate.x;
  if(nx>=x||d<0||d>32.5)return z;
  const side=z-gate.z;
  if(abs(side)>orchardWidth(d)+1e-6)return z;
  const room=orchardWidth(nx-gate.x);
  return gate.z+max(-room,min(room,side))
}
export function crest(z){
  const v=z-133;
  return .43*v+9*sin(v*.042)+.65*sin(v*.15)
}
export function height(x,z){
  // The three roads meet the neighbouring terrain at grade.
  let y=dune(x,z);
  const far=min(1,max(0,(sqrt(x*x+z*z)-48)/80));
  y+=far*(4.8*sin(.042*x+.025*z)+2.7*cos(.032*z-.054*x));
  // A field of transverse dunes. The lee side falls at a much sharper angle
  // than the windward slope. The crest is continuous all the way to the ridge.
  if(z>39){
    const f=min(1,(z-39)/64),mix=f*f*(3-2*f),v=z-133;
    const line=x+crest(z);
    const u=(line+1500)%125;
    const ridge=max(-27,-min(u*.65,(125-u)*.31));
    const roll=3.9*cos(.039*z+.016*x)+2.4*sin(.071*x-.044*z);
    const bed=26+ridge+roll+2.2*sin(z*.075+x*.016)+.069*v;
    y+=(bed+.085*y-y)*mix
  }
  function blend(offset,elevation,width){
    const t=max(0,min(1,(width-offset)/(width*.62)));
    y+=(elevation-y)*t*t*(3-2*t)
  }
  // Keep the actual landing strips level, with undisturbed dunes between them.
  const c=border.city,v=border.valley,r=border.circuit;
  blend(max(abs(x-c.x)-18,z-c.z-27),-.13,25);
  blend(max(abs(z-v.z)-11,x-v.x-22),.02,23);
  blend(max(abs(z-r.z)-12,r.x-x-29),.04,23);
  blend(max(abs(x)-26,abs(z+129)-23),0,18);
  blend(max(abs(x-home.x)-8,abs(z-home.z)-8),13,15);
  if(x< -75&&z< -56)blend(max(abs(x-steps.x)-7,abs(z-steps.z)-2),steps.y,11);
  if(x>70&&z>23)blend(max(abs(x-well.x)-7,abs(z-well.z)-2),well.y,11);
  return y
}

const {sin,cos,PI,min,max,acos,hypot,atan2}=Math;

// Build both a hand fan and a swept headdress from plumes. The grooved
// vanes curl back at their tips. Breaks in the outer edge catch the light.
export function plumes(T,parent,cloth,colour,edging,hand){
 const pos=[],rgb=[],indices=[];
 const dye=new T.Color(colour),gold=new T.Color(edging);
 function row(v,w,x,y,z,d,curl,shade){
   const j=pos.length/3;
   for(let i=-3;i<=3;i++){
     const m=i/3,b=w*m,l=.015*m*m;
     pos.push(x+b*cos(d)-l*sin(d),y+b*sin(d)+l*cos(d),z+curl*m*m-.012*(1-Math.abs(m)));
     const pigment=i?dye:gold,light=i?shade*(.66+.365*cos(m*PI)):1.25;
     rgb.push(pigment.r*light,pigment.g*light,pigment.b*light);
     if(i>-3&&v){
       const k=j+3+i;
       indices.push(k-8,k-1,k,k-8,k,k-7)
     }
   }
 }
 const count=hand?9:7;
 for(let j=-count;j<=count;j++){
   const a=j/count*(hand?1.245:.997);
   const length=hand?.446-.026*a*a:.298+.211*cos(a*1.41)+.034*sin(j*2.48);
   for(let i=0;i<=24;i++){
     const u=i/24,f=length*u,gap=i>8&&sin(i*93.41+j*51.7)>.84?.62:1;
     const w=gap*(.005+(hand?.049:.062)*sin(PI*u)**.64*(.21+u));
     row(i,w,sin(a)*f,cos(a)*f,.005*(j%2)+u*u*(hand?.035:.146)+.065*a*a*u,-a,
       -.015+.032*cos(j*2),(.69+.074*(j%3)+.46*u)*(.71+.46*gap))
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const plume=new T.Mesh(geometry,cloth);parent.add(plume);
 if(hand)plume.rotation.z=PI;else plume.position.set(0,.216,.009);
 return plume
}

// The foot on the stage supports the sway. Solve out from that ankle so
// it stays put while the other dancer answers one beat later.
export function danceStep(a,s,angle,x,z,bow,marks){
 const beat=angle+(s>0?PI*.66:0),sway=sin(beat);
 const count=(angle/PI+64)%16;
 const turn=Math.max(0,Math.min(1,(count-(s>0?10:12))/2.05));
 const pirouette=turn*turn*(3-2*turn);
 const spin=sin(pirouette*PI);
 const yaw=PI-.51+sin(beat*.5)*.21*(1-bow)+s*2*PI*pirouette;
 const sw=.079*sway*(1-bow);
 a.root.rotation.y=yaw;
 a.root.position.set(x+sw*cos(yaw),.36,z-sw*sin(yaw));
 const dip=.036*(1+cos(beat*2))*.5+.057*bow;
 a.body.position.y=.958-dip;
 a.body.rotation.set(-.04-.51*bow,-.151*cos(beat)+s*.08,-.094*sway*(1-bow));
 a.head.rotation.set(.02+.19*bow,-.105*cos(beat)+.26*s*spin,.068*sway);
 const stretch=sin(beat*.5)*.69+.267*cos(beat*1.5);
 for(const {s:side,arm,elbow,hip,knee,shoe} of a.limbs){
   const high=side===-s;
   const lift=max(0,-side*sway)*(1-bow);
   const u=side*(.197-.065*spin)-sw/a.root.scale.x;
   const front=.057*side-.097*lift+.07*spin;
   const dy=.842-dip-.168*lift;
   const dx=u-side*.094;
   const across=hypot(dy,dx),bend=acos(min(1,hypot(front,across)/.914));
   const split=atan2(-front,across),tilt=atan2(dx,dy);
   hip.position.set(side*.094,.935-dip,0);
   hip.scale.set(1,1,1);
   hip.rotation.set(split+bend,0,tilt,'ZXY');
   knee.rotation.set(-2*bend,0,0);
   shoe.rotation.set(bend-split-.355*lift,0,-tilt,'XZY');
   const contact=marks[side===1?1:0];
   shoe.getWorldPosition(contact.position);contact.position.y=.364;
   contact.scale.setScalar(.743-.21*lift);
   const show=high?1.914+stretch:.983-.677*stretch;
   arm.rotation.z=side*(show*(1-bow)+(high?.88:.28)*bow);
   arm.rotation.x=.37+.17*cos(beat)+bow*.513;
   elbow.rotation.x=high?.29+.196*sin(beat*.5):.674+.45*lift
 }
 return {beat,spin}
}

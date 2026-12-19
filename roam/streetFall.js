// Full actors and the instanced city crowds solve the same joints.
const {sin,PI,max,min,hypot,atan2,acos}=Math;
const clamp=t=>max(0,min(1,t)),blend=(a,b,m)=>a+(b-a)*m;
export function streetFall({pelvis,body,head,limbs},impact){
 if(impact.fatal)collapse(impact);
 else recover(impact.fall,impact.side);

 // The hips drop first, then shoulders, wrists and heels settle separately.
 // Hold the final articulated pose even after the street moves out of view.
 function collapse({time,side,toward=1,spread=.5}){
   const ease=(a,b)=>{const x=clamp((time-a)/(b-a));return x*x*(3-2*x)};
   const t=ease(0,.185),land=ease(.07,.408),flat=ease(.17,.55);
   const rebound=sin(PI*clamp((time-.409)/.153));
   const rest=ease(.47,.93),w=side*(.18+.13*spread);
   const y=.964-.793*land+.036*rebound+(toward<0?.025:0)*flat;
   for(const node of [pelvis,body]){
     const top=node===body;
     node.position.set(blend(node.position.x,.033*side*flat,t),blend(node.position.y,y,t),0);
     node.rotation.set(blend(node.rotation.x,toward*(top?.28+1.317*flat-.074*rebound:.41*land),t),
       blend(node.rotation.y,w*(1-.94*flat),t),blend(node.rotation.z,-w*(top?.95:.37)*land,t))
   }
   head.rotation.set(toward*(-.33*land+.398*ease(.34,.65)),toward<0?side*(1.38*ease(.26,.52)+.13*rest):w*(.34+1.7*rest),-w*.52*land);
   for(const {s,hip,knee,shoe,arm,elbow} of limbs){
     const first=s===side;
     const swing=ease(first?.07:.16,first?.43:.53),loose=ease(first?.36:.45,first?.81:.93);
     // Solve each link to ground height. Turn the toe out when face down.
     const toe=toward<0;
     const heel=.113+(toe?.286:.162)*(swing-loose)+(toe?.006:-.011)*loose;
     const flex=(first?.163+.12*spread:.04)*(toe?0:1);
     const joint=.11+(y-.169)*.504+flex*swing;
     const thigh=toward*acos(max(-1,min(1,(y-joint)/.457)));
     const calf=toward*acos(max(-1,min(1,(joint-heel)/.457)));
     hip.position.y=pelvis.position.y;hip.position.x=s*.102+pelvis.position.x;
     hip.rotation.set(blend(hip.rotation.x,thigh,t),-s*toward*(first?.38:.15)*swing,0,'YXZ');
     knee.rotation.set(blend(knee.rotation.x,calf-thigh,t),0,0);
     shoe.rotation.set(blend(shoe.rotation.x,(toe?-1.65:1.51)*swing-calf,t),
       -s*(toe?1.29:.34)*swing,0);
     const bend=(first?.36:.16)+.61*spread;
     arm.rotation.set(blend(arm.rotation.x,toward*((toward<0?1.13:.74)*(1-loose)-(first?.2+.14*spread:.192)*loose),t),0,
       s*(.32+(.42+bend)*flat-.32*loose));
     elbow.rotation.set(blend(elbow.rotation.x,1.01*(1-loose)-.064*toward*loose,t),0,s*(.22-(first?.96:.45)*loose))
   }
 }
 // Hands come up, hips hit, one leg overruns the other. The return starts
 // on one elbow, then shifts the weight over the planted foot.
 function recover(time,side){
   function ease(a,b){const f=clamp((time-a)/(b-a));return f*f*(3-2*f)}
   const mix=ease(0,.21)*(1-ease(1.03,1.36));
   const drop=ease(.08,.335),rock=ease(.28,.46),prop=ease(.51,.87),stand=ease(.82,1.34);
   const y=.87-.658*drop+.037*prop+.67*stand;
   const tilt=.18+.71*drop+.52*rock-1.69*prop-.45*stand;
   const twist=side*(.27*drop+.2*prop)*(1-stand);
   const shift=side*(.064*drop+.059*prop)*(1-stand);
   for(const node of [pelvis,body]){
     node.position.y=blend(node.position.y,y,mix);
     node.position.x=blend(node.position.x,shift,mix);
     node.rotation.x=blend(node.rotation.x,node===body?tilt:.22*drop,mix);
     node.rotation.y=blend(node.rotation.y,node===body?twist:twist*.46,mix);
     node.rotation.z=blend(node.rotation.z,node===body?-twist*.53:0,mix)
   }
   head.rotation.x=blend(head.rotation.x,-.39*drop+.54*prop,mix);
   for(const l of limbs){
     const {s,hip,knee,shoe,arm,elbow}=l,front=s===side;
     const kick=Math.sin(PI*clamp((time-(front?.14:.24))/.48));
     const stretch=ease(.04,.35);
     const reach=(.17+stretch*(front?.59:.415))*(1-prop)+(front?.34:-.24)*prop*(1-stand);
     const dy=y-.106-kick*(front?.26:.14);
     const bend=acos(clamp(hypot(reach,dy)/.914));
     hip.position.y=pelvis.position.y;hip.position.x=s*.102+pelvis.position.x;
     hip.rotation.x=blend(hip.rotation.x,atan2(reach,dy)+bend,mix);
     hip.rotation.z=blend(hip.rotation.z,s*(.09+.175*drop),mix);
     knee.rotation.x=blend(knee.rotation.x,-2*bend,mix);
     shoe.rotation.x=blend(shoe.rotation.x,-hip.rotation.x-knee.rotation.x+.18*kick,mix);
     const brace=front?.48:-.52;
     arm.rotation.x=blend(arm.rotation.x,1.42+brace-drop*(1.14+brace)-tilt*.73+prop*brace,mix);
     arm.rotation.z=blend(arm.rotation.z,s*(.32+.96*rock-.96*prop),mix);
     elbow.rotation.x=blend(elbow.rotation.x,.72+.38*kick-.48*rock+.4*prop,mix)
   }
 }
}

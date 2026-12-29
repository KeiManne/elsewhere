// Each wave is attached to the contact point in metres. Keep three
// slots for the player so passing traffic cannot erase a fresh step.
export function streetWater(){
 const taps=new Float32Array(8*4),active={value:0};
 let main=0,background=0,enabled=true;
 function tick(dt,on){
   enabled=on;
   if(!on){
     if(active.value)taps.fill(0);
     active.value=0;return
   }
   let end=0;
   for(let i=0;i<active.value*4;i+=4){
     taps[i+2]+=dt;
     if(taps[i+2]>=.85)taps[i+3]=0;
     if(taps[i+3])end=i/4+1
   }
   active.value=end
 }
 function tap(x,z,force,other=false){
   if(!enabled||!(force>.02))return;
   const i=other?3+background++%5:main++%3;
   taps[i*4]=x;taps[i*4+1]=z;taps[i*4+2]=0;taps[i*4+3]=Math.min(force,1.5);
   if(i>=active.value)active.value=i+1
 }
 return {tap,tick,uniforms:{waterTaps:{value:taps},tapCount:active}}
}

export const surfaceWake=`
 uniform int tapCount;
 uniform vec4 waterTaps[8];
 vec2 wakeSlope(vec2 p){
   vec2 slope=vec2(0.);
   for(int i=0;i<8;i++){
     if(i>=tapCount)break;
     vec4 hit=waterTaps[i];
     vec2 q=p-hit.xy;
     float r2=dot(q,q);
     if(hit.w>0.&&r2<1.44){
       float r=sqrt(r2+.00001);
       float front=.058+hit.z*1.31-r;
       if(front>-.084&&front<.38){
         float env=smoothstep(-.084,.012,front)*(1.-smoothstep(.015,.38,front));
         float primary=sin(54.*front);
         float echo=.38*sin(92.*(front-.076))*smoothstep(.02,.12,front);
         float wave=(primary+echo)*env;
         slope+=q/max(.051,r)*wave*hit.w*(1.-smoothstep(.025,.85,hit.z));
       }
     }
   }
   return slope;
 }
`;

// Sweep each lock into the existing portrait mesh. Parallel transport
// keeps its lighter side continuous through a bend or a change of slope.
const {sin,cos,PI,abs,min}=Math,tau=2*PI;
export function locks(base,style,length){
 if(!length&&style!=='plait'&&style!=='knot')return base;
 return (T,at,index,uv,dye,...rest)=>{
   base(T,at,index,uv,dye,...rest);
   const w=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
   const p=new T.Vector3(),tint=new T.Color(),colour=new T.Color(dye);
   const V=(...xyz)=>new T.Vector3(...xyz);
   function sweep(path,steps,n,width,tone=1,base=colour){
     const line=Array.from({length:steps+1},(_,i)=>path(i/steps));
     u.set(1,0,0);
     for(let k=0;k<=steps;k++){
       const t=k/steps,r=width(t);
       w.subVectors(line[min(steps,k+1)],line[k?k-1:0]).normalize();
       if(abs(w.dot(u))>.98)u.set(0,1,0);
       v.crossVectors(w,u).normalize();u.crossVectors(v,w);
       for(let j=0;j<n;j++){
         const a=tau*j/n,f=sin(3*a+t*3.13);
         p.copy(line[k]).addScaledVector(u,cos(a)*r*(1+.065*f)).addScaledVector(v,sin(a)*r);
         tint.copy(base).multiplyScalar(tone*(.89+.19*f+.14*cos(5*a-t*4.02)+.12*sin(t*7.66)));
         const h=at(p.x,p.y,p.z,tint,10,0,0,0,0,0);
         if(k){
           const next=j+1===n?h+1-n:h+1;
           index.push(h-n,next-n,h,next-n,next,h)
         }
       }
     }
   }
   if(style==='plait'){
     // Three interleaved strands. Each passes alternately over and under
     // the others before gathering under the elastic above the ends.
     for(let j=0;j<3;j++)sweep(t=>{
       const a=tau*((2.46+.75*t)*t+j/3)+.13*sin(t*18+j),r=(.024-.015*t)*min(1,(1-t)*16);
       const x=.027*sin(4.1*t)+r*sin(a)+.0065*sin(7.01*t);
       return V(x,.174-.443*t,.122+.112*(1-(1-t)**3)+.51*r*sin(2*a)+.006*sin(7.18*t))
     },81,9,t=>.0205-.011*t+.0019*cos(17*t+4*j),1.03+.23*cos(9*j));
     sweep(t=>V(-.018,-.254-.025*t,.238),5,14,t=>.016+.002*sin(PI*t),1,new T.Color(0x402222));
     for(let i=-6;i<=6;i++)sweep(t=>V(-.018+.0031*i*(.42+1.09*t)+.0065*sin(t*3.41+i)+.009*t*t,
       -.269-t*(.072+.018*cos(i*4)),.238+.009*sin(i*7.91)*(.48+t)),7,5,t=>.0059*(1.01-t*t),1.26+.31*cos(4*i));
   }else if(style==='knot'){
     // A twisted coil wrapped back on itself, rooted below the crown.
     for(let i=0;i<10;i++)sweep(t=>{
       const a=tau*(t*1.12+i*.1),r=.031+.017*sin(PI*t)+.006*cos(4*a+t*7);
       return V(r*cos(a)+.008*sin(t*6),.201+r*sin(a)*.89-.026*t,.097+.067*sin(PI*t)+.007*cos(3*a))
     },25,7,t=>.012+.009*sin(t*PI),.83+.22*cos(i*4.93))
   }else{
     // The locks start beneath the top hair, turn around the shoulders
     // and finish at slightly different lengths.
     for(let j=-10;j<=10;j++)sweep(t=>{
       const a=j*.134,b=.007*sin(8.101*j+8*t)+.003*sin(j*3+t*16);
       const s=sin(a),fall=length+.023*sin(7.1*j)+.012*cos(12.91*j);
       return V(s*(.091+.037*sin(PI*t)+.02*t)+b+.018*t*t,.174-.049*s*s-(.174+fall)*t,
         .017+.11*cos(a)+(.122+.056*s*s)*sin(2*t)+b+.008*cos(5.22*j))
     },13,7,t=>(.016+.004*sin(11.7*j))*(1-.984*t**6),.98+.25*sin(j*2.45))
   }
 }
}

// A tea seller's stand. Eight turned stiles support a pierced
// copper collar. The tray lifts clear of the collar without the legs.
const {PI,cos,sin,abs,hypot,min,max}=Math;
const brass=0xbd8140,edge=0xeebd70,rust=0x7d4323,wood=0x632d1e,blue=0x1f4a47,black=0x261619;
const x=.472,z=.537;
export const rug=9;

export function teaFurniture(m,tin,walnut){
 // Dyed wool under the stand. Keep the middle flat under the feet and
 // lift the outside edge where the selvedge has started to roll up.
 function thread(u,v,tail=0,fibre=0){
   const s=u*2-1,t=1-v*2;
   const w=.978*s+.018*sin(t*3.1+1.7*s)+.008*sin(t*9.21+s)+fibre;
   const d=.793*t+.011*sin(s*5.3+1.7*t)+.003*cos(s*31)+tail;
   const a=.219+w*.993-d*.118,b=.377+w*.118+d*.993;
   const dist=hypot(a-x,b-z),fold=sin(15*w+6*d+cos(6*d));
   const rim=max(abs(t),abs(s));
   const y=.019+.005*fold*fold*max(0,min(1,(dist-.322)*3))+.004*rim**16;
   const shade=(.42+.58*min(1,max(0,(dist-.17)*1.98)))*(1-.26*rim**22);
   return [a,y,b,shade]
 }
 m.grid(42,32,(u,v)=>{
   const [a,y,b,shade]=thread(u,v);
   m.vertex(a,y,b,0xfbe8d6,shade,rug,u,v)
 });
 for(const end of [0,1])for(let i=0;i<93;i++){
   const u=(i+.5)/93,side=end?-1:1;
   const length=.052+.021*sin(5.29*i)+.022*cos(i*.73);
   m.grid(1,3,(s,t)=>{
     const k=(s-.5)*(.014-.008*t)+t*.007*sin(i*1.3);
     const [a,y,b,shade]=thread(u,end,side*t*length,k);
     m.vertex(a,y-t*.017,b,i%7===3?rust:0xd9b280,shade*(1-.29*t),walnut)
   })
 }

 const hoop=rows=>m.lathe(x,0,z,rows,64,tin);
 hoop([[.018,.318,black],[.021,.355,black],[.03,.359,rust],[.034,.352,brass],
   [.04,.35,black],[.059,.346,blue],[.063,.349,edge],[.066,.346,rust],[.071,.317,black],[.018,.318,black]]);
 hoop([[.368,.318,black],[.375,.353,rust],[.379,.359,edge],[.383,.357,rust],
   [.389,.349,brass],[.395,.347,black],[.396,.317,black],[.368,.318,black]]);
 hoop([[.611,.323,black],[.615,.351,brass],[.622,.357,edge],[.629,.357,rust],[.643,.36,blue],
   [.649,.364,edge],[.657,.36,rust],[.666,.358,black],[.679,.385,rust],[.687,.39,edge],
   [.694,.391,brass],[.699,.371,black],[.694,.322,black],[.611,.323,black]]);
 const post=[[.042,.036,black],[.078,.04,rust],[.081,.042,edge],[.09,.042,brass],
   [.094,.036,wood],[.112,.037,blue],[.149,.029,blue],[.171,.022,black],[.183,.026,brass],
   [.188,.026,edge],[.198,.02,wood],[.224,.028,wood],[.289,.031,wood],[.341,.026,wood],
   [.38,.019,black],[.392,.029,brass],[.406,.024,rust],[.421,.031,blue],[.463,.042,blue],
   [.484,.042,brass],[.504,.03,wood],[.616,.031,wood],[.644,.03,black]];
 const step=PI/4,curve=[.331,.355,.359,.357,.35,.349,.354,.354];
 const heights=[.379,.379,.385,.394,.398,.411,.614,.621],patina=[black,rust,edge,brass,black,blue,blue,edge];
 for(let i=0;i<8;i++){
   const theta=step*i+.25;
   m.lathe(x+.324*sin(theta),0,z+.324*cos(theta),post,14,walnut);
   // Arch and return flange. The open centre gives the far rail a dark
   // silhouette through the nearest one instead of painting in a hole.
   for(const s of [-1,1]){
     m.grid(14,7,(u,v,j,k)=>{
       const a=theta+step*(.035+.465*u);
       const angle=s<0?theta+step-(a-theta):a;
       const rise=.207*Math.pow(u,.366)+.008*sin(11*u);
       const r=curve[k];
       const h=heights[k]+(k<6?rise:0);
       m.vertex(x+r*sin(angle),h,z+r*cos(angle),patina[k],.47+.29*sin(PI*v),tin)
     })
   }
 }
}

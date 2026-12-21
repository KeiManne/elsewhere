const {sin,cos,min,max,floor,PI,exp}=Math;
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
export const releaseTime=1.67;
// Feed six ratchet steps. The first visible line is the bottom of the
// graph. Text passes the blade at its printed size even at half stroke.
export function printPose(sheet,t,age,air,free,reduced,ground){
 const feed=min(1,age*2.31);
 const length=reduced?1:.035+.965*(.84*feed+.16*floor(feed*6)/6);
 const flight=free&&!reduced?min(2.26,max(0,age-releaseTime)):0;
 const gust=free&&!reduced?smooth((age-releaseTime+.23)/.28):0;
 const pressed=smooth((flight-1.54)/.72);
 const lift=(1-pressed)*gust,phase=reduced?0:t;
 const {geometry}=sheet,{widthSegments:w,heightSegments:h,width,height}=geometry.parameters;
 const {position:p,uv}=geometry.attributes;
 const stride=height*length/h;
 // Integrate along the arc, holding the hinge at the cutter. The turn
 // travels down the paper with a lag towards the free end.
 let y=0,z=0;
 for(let j=0;j<=h;j++){
   const u=j/h;
   if(j){
     const s=(j-.5)/h*length;
     const roll=.16+.24*s+(reduced?0:s*(.15*sin(11*phase-s*5)+.018*(air-12)));
     const bend=(1-pressed)*(roll+lift*s*(.55+.38*sin(17*phase-s*4.6)));
     y-=cos(bend)*stride;z+=sin(bend)*stride
   }
   for(let i=0;i<=w;i++){
     const x=(i/w-.5)*width,k=j*(w+1)+i;
     const curl=(1-pressed)*x*x*u*length*(.33+.24*sin(phase*9-u*6));
     p.setXYZ(k,x,y,z+curl);
     uv.setY(k,length*(1-u))
   }
 }
 p.needsUpdate=uv.needsUpdate=true;geometry.computeVertexNormals();
 const carry=flight-.273*(1-exp(-flight/.273));
 sheet.position.x=-.132+5.7*carry;
 sheet.position.z=.423+1.12*(1-exp(-flight*3))+.13*carry;
 const ice=pressed?ground(sheet.position.x,sheet.position.z)+.014:0;
 sheet.position.y=1.174*(1-pressed)+ice*pressed+.49*lift*sin(flight*3.23)+.16*lift*sin(flight*7.13);
 sheet.rotation.set(-.64*lift*sin(flight*5.1)-pressed*PI/2,
   .39*lift*sin(flight*9.7)+pressed*.72,1.24*lift*sin(flight*4.43),'YXZ');
 return pressed
}

import {surfaceNormals} from './surfaceNormals.js';
// A wind-cut buttress. The order of the beds is shared around the entire
// outcrop. Vertical splits widen at the exposed edge of a hard layer.
const {PI,sin,cos,abs}=Math;

export function sandstone(T,phase,columns,beds,erosion=0,round=false){
 const xyz=[],rgb=[],index=[],ring=[];
 const tau=PI*2;
 for(let i=0;i<columns;i++){
   const a=i*tau/columns,s=sin(a),c=cos(a);
   const fracture=abs(sin(4*a+phase+.57*sin(3*a+phase)));
   const cleft=(1-fracture)**4;
   const run=.056*sin(5*a+2*phase)+.083*cos(3*a+phase)+.034*sin(11*a+phase);
   // Broad, sheared faces with a few fissures cutting all the way down.
   const edge=.96/(s**6+c**6)**(1/6);
   const tip=.077*cos(2*a+phase)+.035*sin(7*a+phase)-.092*cleft;
   ring.push({s,c,a,tip,cleft,r:edge*(.90+run-.26*cleft)})
 }
 function slice(height,width,light){
   const start=xyz.length/3;
   // Exposed caps weather into shoulders. Preserve a steeper break on
   // the lee side and keep the same split running down the full wall.
   const shoulder=round?Math.max(0,(height-.73)/.31)**2:0;
   for(let i=0;i<columns;i++){
     const {s,c,a,tip,r,cleft}=ring[i];
     const cut=.041*sin(a*7+phase+5.7*height)+.017*cos(13*a+39*height);
     const neck=1-erosion*height**1.7*(.84-.16*cos(3*a+phase));
     const crown=1-shoulder*(.24+.083*sin(3*a+phase));
     const radius=neck*width*crown*(r*(1.11-.246*height)+cut-.053*height*cleft);
     const x=s*radius,z=c*radius;
     const fall=.043*x+.072*z+.016*sin(3*a+phase)*width;
     const y=height-.5+tip*height**3*width*(round?.39:1)+fall*(.62+.38*height)-shoulder*width*.04;
     xyz.push(x+height*(.083-.22*erosion),y,z-.102*height);
     const shade=light*(1-.43*cleft+.093*cos(9*a+height*7.4)+.061*sin(23*a));
     rgb.push(shade,shade*(.94+.108*height),shade*(.91+.13*height));
     if(!start)continue;
     const p=start+i,q=start+(i+1)%columns;
     index.push(p-columns,q-columns,q,p-columns,q,p)
   }
 }
 slice(0,1.05,beds&&!round?.63:.53);
 if(!beds)slice(.82,.966,.71);
 for(let i=1;i<=beds;i++){
   const height=(i+(i===beds?0:.18*cos(i*4.69+phase)))/beds;
   const width=.947+.039*sin(phase+4*i)+.042*cos(2*i+phase);
   const light=.83+.14*cos(3*i+phase)+height*.175;
   // The soft seam below each shelf recedes into occlusion. The bevel above
   // it catches the low sun even when the tall face is in shadow.
   slice(height-.39/beds,width-.047,light*.69);
   slice(height-.28/beds,width+.014,light*.92);
   slice(height,width,light*1.12)
 }
 slice(1.023,.75,1.18);
 if(beds)slice(1.031,.375,1.13);
 const cap=xyz.length/3;
 xyz.push(.083-.22*erosion,.539,-.102);rgb.push(1.16,1.13,1.09);
 for(let i=0;i<columns;i++)index.push(cap-columns+i,cap-columns+(i+1)%columns,cap);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(index);surfaceNormals(T,geo);
 return geo
}

import {comb} from './hair.js';

// Cross sections from the ears to the crown. Each row follows the fringe,
// temples and nape separately, with an offset for the part in the hair.
// Dimensions are in millimetres in the head's local coordinates.
// The other profiles follow the same sections. A shorter temple, higher
// crown or wider curls each change the silhouette in both directions.
function cut(edge,temple,high,width,shift,depth=139){
 return [
   [edge+5,temple-9,37,96,99,84,0],
   [edge,temple-4,45,111,117,117,0],
   [edge-3,temple,63,width*.9,depth*.94,134,0],
   [edge+5,temple+21,86,width*.98,depth,144,shift*.2],
   [edge+.27*(high-edge),temple+.418*(high-temple),126,width,depth*1.016,147,shift*.4],
   [edge+.55*(high-edge),temple+.648*(high-temple),171,width*.956,depth*.91,145,shift*.56],
   [edge+.79*(high-edge),temple+.808*(high-temple),204,width*.813,depth*.744,128,shift*.71],
   [high-13,high-17,high-43,width*.61,depth*.48,101,shift*.82],
   [high-4,high-6,high-15,width*.35,depth*.2,65,shift],
   [high,high,high,1,-15,16,shift*.93]
 ]
}
const cuts={
 0:cut(188,116,282,116,6,123),
 1:cut(181,143,295,146,-8,142),
 3:cut(185,129,302,162,-5,144),
 4:cut(193,122,289,131,6,132),
 5:cut(186,117,286,126,-4,131),
 6:cut(187,121,281,125,2,121),
 7:cut(178,129,279,133,-8,136),
 8:[
   [159,110,43,95,98,87,-3],
   [158,116,51,106,118,108,-4],
   [164,129,68,113,133,128,-6],
   [173,145,83,121,144,142,-6],
   [189,169,122,126,146,149,-4],
   [216,198,167,125,139,144,-4],
   [241,232,207,107,115,126,1],
   [258,254,241,78,76,97,5],
   [269,267,261,42,29,60,9],
   [273,273,273,1,-15,16,10]
 ],
 9:[
   [184,102,29,97,102,98,-1],
   [189,119,45,109,116,123,-1],
   [202,146,72,116,120,139,-2],
   [218,173,102,121,121,145,-3],
   [237,201,139,122,118,148,-3],
   [253,229,176,114,109,139,-5],
   [269,252,214,99,91,122,-9],
   [282,275,249,73,63,97,-12],
   [291,289,277,42,28,63,-9],
   [296,296,296,1,-16,17,-5]
 ]
};

export function hairCut(i){
 const sections=cuts[i];
 if(!sections)return;
 return (T,at,index,uv,hair,p,edges,skin,scalp)=>{
   const {sin,cos,min,max,PI}=Math;
   const first=p.length/3,n=112,colour=new T.Color(hair),fade=colour.clone(),curly=i===1||i===3;
   for(const [r,[front,side,back,w,d,b,dx]] of sections.entries()){
     const v=r/(sections.length-1);
     for(let j=0;j<=n;j++){
       const a=(2*j/n-1)*PI,c=cos(a),s=sin(a);
       const fringe=(curly?5:i===8?4:1.7)*(sin(14*a)+.51*cos(31*a))*(1-v)**3;
       const wave=sin(v*PI)*((i===8?2.6:1.5)*sin(9*a+1.1*v)+1.25*sin(18*a-1.4*v)+.68*sin(35*a));
       let x=dx+(w+wave*(curly?2.8:1))*s;
       let y=side+(c>0?front-side:back-side)*c*c+fringe+wave*(curly?2.9:1);
       let z=-(d-b)*.5-(.5*(d+b)+wave*(curly?2.3:1))*c;
       // Tuck the nape into the neck rather than leaving a hollow shell.
       if(c<0&&r<4){
         z+=([59,95,124,142][r]-b)*c*c;
         x*=1+[.109,.021,-.028,-.009][r]*c;
         y+=c*[3,6,4,2][r]
       }
       // Sample the upper hair rather than the photographed forehead
       // when the shorter locks wrap around the ears and nape.
       const beyond=min(1,max(0,(.31-c)*1.91));
       const frontUV=.5+a/PI,backUV=.5+.34*s+.081*sin(a*4.21+v*1.3);
       const u=min(1,max(0,frontUV+(backUV-frontUV)*beyond));
       const lifted=v+(i===9?.083:i===8?0:.036)*sin(v*PI);
       const t=lifted+beyond*(.52-.619*lifted+.037*sin(a*9+2*v));
       const temple=min(1,max(0,(.7-c)*2.63));
       const blend=(1-beyond*(.48+.36*(1-v)**1.5))*(1-.66*temple*(1-v));
       // Four segments per interval from temple to temple. Grow the hair
       // directly out of the forehead for styles with an exposed hairline.
       const open=i!==8&&!curly&&i!==7;
       const join=open&&r<3?min(1,max(0,(c-.291)*4.08))*[1,.57,.093][r]:0;
       if(open&&c>0&&r<5){
         const t=(j-n/2)/4+edges.length;
         const left=Math.floor(t),q=t-left;
         const edge=k=>(1-q)*p[3*edges[left%edges.length]+k]+q*p[3*edges[(left+1)%edges.length]+k];
         const w=min(1,c*2.5)*[1,.928,.755,.511,.22][r];
         x+=(-edge(0)*1000-x)*w;
         y+=(edge(1)*1000+r*(i===6?6:4)-y)*w;
         z+=(edge(2)*1000-r*3-z)*w
       }
       // The undercut rises over the ear. Keep a strip in front of the
       // temple and a softer patch behind, where the short hair ends.
       if(!curly&&i!==6){
         const hollow=max(0,1-11*(c+.045)**2)*max(0,1-v*2.51);
         x*=1-.127*hollow;
         y+=(i===9?34:i===8?5:22)*hollow
       }
       // Clip the short back and sides to the skull. Vary the width of
       // the fade as it curves round the ear and under the occipital bone.
       const crop=i===0||i===4||i===5||i===8||i===9;
       const close=crop?min(1,max(0,(.74-c)*2.48)):0;
       const taper=close*max(0,1-v*(i===8?3.43:2.26));
       if(taper){
         x*=1.-.146*taper;
         z*=1.-.12*taper;
         y+=taper*(3*sin(a*6)+1.1*sin(25*a)-6*s**4);
         if(i===8)y-=taper*11
       }
       if(i===9){
         // The swept front stands away from the head above the temple.
         const lift=max(0,c)**2*sin(v*PI);
         y+=lift*(16-7.5*s+3*sin(9*a+3*v));
         x-=17*lift;
         z-=lift*(8.+4.*sin(12*a+1.43*v));
         y+=v*v*6+c*(1.6*sin(4*a+2*v)-3*c)*sin(v*PI);
         x*=1+.024*v;
         x+=11*c*sin(v*PI)*sin(2*a+.56)
       }
       if(i===6){
         // The part disappears between the two front sections.
         z+=max(0,c)*sin(PI*v)*8
       }
       if(i===8){
         // The gold arm sits above the ear and below the short fade.
         y+=(38*max(0,1-c*c*1.97)-3*c**4+4*sin(a*3.6)*max(0,c))*max(0,1-r/4)-.139*fringe;
         // Sweep the part towards one temple and soften the edge above the frames.
         y+=sin(a*3.32+.42)*c*5*sin(v*PI)+sin(v*PI)*4.2*s;
         const fall=max(0,c)**3;
         y+=fall*(sin(12.2*a+.22)*3.44+sin(15.36*a-.84)*2.95-3.2)*(1.-v)**2;
         z-=fall*(2.9*sin(13*a-v*4)+2.33*cos(27*a+6*v))*sin(PI*v);
         x+=7*sin(v*PI)*c
       }
       const [u1,v1]=skin(-x*.001,y*.001);
       fade.copy(colour);
       if(taper>0)fade.lerp(scalp,taper**2*.51*(.718+.22*sin(a*55)+.17*sin(a*127)));
       const k=at(-x*.001,y*.001,z*.001,fade,10,0,0,0,0,blend*(1.-taper),-join,-1,u1,v1,j/n,v);
       uv[uv.length-2]=(i%5+.01+.98*u)/5;
       const root=i===6?.168+.146*temple:i===0?.021+.28*temple:i===9?.16*temple:0;
       uv[uv.length-1]=(i<5?1/6:0)+(.02+.96*(t+root*(1-t)))/6;
       if(j&&r)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
     }
   }
   comb({p,at,uv,index},first,n,sections.length-1,colour,curly?'curl':i===0?'bun':i===6?'long':i===8?'crop':'wave');
   if(i===6)waves(T,at,index,uv,hair)
 }
}

// One continuous section down each side of the part, and another behind
// the ear. The bends clear the collar before the tips settle on the shirt.
function waves(T,at,index,uv,hair){
 const {cos,sin,PI}=Math,n=48,rows=23,dye=new T.Color(hair);
 const point=new T.Vector3();
 const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
 for(const s of [-1,1])for(const front of [true,false]){
   // These guides radiate out of the part. Adjacent locks cross the
   // temple and the side of the head at different heights.
   const curves=[];
   if(front)for(let j=0;j<=n;j++){
     const u=.5-.5*cos(2*PI*j/n),depth=u*u;
     const rail=[
       [-3,201+91*Math.sqrt(u),-109+103*depth],
       [44,220+68*Math.sqrt(u),-116+135*depth],
       [86,205+63*u,-98+147*u],
       [104+26*u,161+72*u,-85+156*u],
       [112+36*u,96+58*u,-67+158*u],
       [129+35*u,32+36*u,-52+122*u],
       [125+35*u,-42+19*u,-98+106*u],
       [122+49*u,-115,-146+49*u],
       [111+56*u,-176,-171+52*u],
       [114+72*u,-251,-186+46*u],
       [78+85*u,-364-66*u,-202+61*u]
     ];
     curves.push(new T.CatmullRomCurve3(rail.map(a=>new T.Vector3(...a).multiplyScalar(.001))))
   }
   for(let r=0;r<=rows;r++)for(let j=0;j<=n;j++){
     const t=r/rows,phi=2*PI*j/n,u=.5-.5*cos(phi);
     const down=smooth((t-.334)/.416),brow=smooth(t/.284);
     const ripple=cos(34*u+1.3*sin(7*t)+s)*.0029+sin(u*59-2*t)*.0016;
     const tip=smooth((t-.682)/.318);
     const weight=(1.03-.24*cos(8.51*u+s))*(1.-.896*tip);
     const face=(.021*sin(phi)+ripple)*weight;
     const sweep=Math.sin(t*10.3+.92*s+.87*u);
     const length=(front?.613:.632)+.017*s+.043*sin(5.7*u+s)+.021*sin(16*u)+.021*ripple*280;
     let x,y=.242-(front?.009:.047)*u-length*t,z;
     if(front){
       curves[j].getPoint(t,point);
       const cap=smooth(t/.27),loose=sin(PI*t);
       const offset=face*smooth(t/.079)+.0061*sweep*loose;
       x=point.x+offset*(.11+cap)+.007*sweep*loose;
       x+=.009*sin(t*14+4*u+s)*cap+s*(.003-.006*t);
       y=point.y+offset*(1-cap)-tip*(length-.583);
       z=point.z-.81*offset+.012*sin(t*9.3+s+.73*u)*loose
     }else{
       const a=1.278+1.902*u+.165*sweep;
       x=(.087+.061*brow+face+.006*sweep)*sin(a);
       z=.011-(.105+.055*brow+face)*cos(a)+down*(.136-.086*u)
     }
     const k=at(s*x,y,z,dye,10,0,0,0,0,.39,0,-2,0,0,(front?.02:.418)+u*.392,1-t*.935);
     uv[2*k]=(1.5+s*(.09+.24*u+.034*sweep))/5;
     uv[2*k+1]=(.731+.137*cos(4.29*t+u*3.51))/6;
     if(r&&j){
       if(s>0)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
       else index.push(k-n-2,k,k-n-1,k-n-2,k-1,k)
     }
   }
 }
}

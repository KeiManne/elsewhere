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
 6:cut(187,121,295,134,2,132),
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
 return (T,at,index,uv,hair,p,edges,skin)=>{
   const {sin,cos,min,max,PI}=Math;
   const n=84,colour=new T.Color(hair),curly=i===1||i===3;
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
       const blend=1-beyond*(.48+.36*(1-v)**1.5);
       // Three segments per interval from temple to temple. Grow the hair
       // directly out of the forehead for styles with an exposed hairline.
       const open=i!==8&&!curly&&i!==7;
       const join=open&&r<3?min(1,max(0,(c-.51)*3.7))*[1,.58,.136][r]:0;
       if(open&&c>0&&r<5){
         const t=(j-n/2)/3+edges.length;
         const left=Math.floor(t),q=t-left;
         const edge=k=>(1-q)*p[3*edges[left%edges.length]+k]+q*p[3*edges[(left+1)%edges.length]+k];
         const w=min(1,c*2.5)*[1,.928,.755,.511,.22][r];
         x+=(-edge(0)*1000-x)*w;
         y+=(edge(1)*1000+r*(i===6?10:6)-y)*w;
         z+=(edge(2)*1000-r*3-z)*w
       }
       if(i===9){
         y+=v*v*6+c*(1.6*sin(4*a+2*v)-3*c)*sin(v*PI);
         x*=1+.043*v
       }
       if(i===8){
         // The gold arm sits above the ear and below the short fade.
         y+=(38*max(0,1-c*c*1.97)-3*c**4+4*sin(a*3.6)*max(0,c))*max(0,1-r/4)-.139*fringe;
         // Sweep the part towards one temple and soften the edge above the frames.
         y+=sin(a*3.32+.42)*c*5*sin(v*PI)+sin(v*PI)*4.2*s;
         x+=7*sin(v*PI)*c
       }
       const [u1,v1]=skin(-x*.001,y*.001);
       const k=at(-x*.001,y*.001,z*.001,colour,10,0,0,0,0,blend,-join,-1,u1,v1);
       uv[uv.length-2]=(i%5+.01+.98*u)/5;
       uv[uv.length-1]=(i<5?1/6:0)+(.02+.96*t)/6;
       if(j&&r)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
     }
   }
 }
}

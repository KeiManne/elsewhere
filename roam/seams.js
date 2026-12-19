// Coordinates above zero predate the mine. The save still counts cells
// from that plane and simply uses negative indices for the new layers.
export const depth=96;
export const B={
 sunstone:16,copper:17,basalt:18,glass:19,iron:20,cap:21,core:22,root:23,
 ochre:24,pine:25,coal:26,cactus:27,
 fruit:28,stew:29,hide:30,bone:31,bow:32,blade:33,arrow:34,coat:35,
 lamp:36,tonic:37,drill:38,fang:39,meat:40,thread:41,bench:42,bat:43
};
export const blockCount=28;
export const minerals=['Sunstone','Copper ore','Basalt','Blue ice','Iron ore','Glowcap','Star crystal','Bedrock','Ochre','Fir bough','Coal','Cactus',
 'Apple','Mushroom stew','Hide','Bone','Hunting bow','Iron sword','Arrow','Iron coat','Headlamp','Cherry tonic','Crystal pick','Crystal blade','Steak','Silk','Workbench','Cedar bat'];
export const pigments=[0x514151,0x455754,0x312f41,0x77d8e9,0x67575c,0xc45039,0x343960,0x241f2d,0xbe663e,0x285746,0x524c50,0x5c8849];
export function block(id){return id>=1&&id<=12||id>=15&&id<blockCount&&id!==B.root}
export const camp={x:-3.48,y:6,z:16.46,name:'Bea',icon:'ride'};
export const mouth={x:-12.5,y:5,z:17.5,name:'West mine',icon:'lamp'};
export const vein={x:-28.5,y:2,z:17.5,name:'Sunstone',icon:'sun'};
export const landings=[
 [-24,1,17,'West mine'],[-24,-14,-13,'Copper works'],[13,-34,-13,'Mushroom halls'],
 [13,-52,19,'Ice caves'],[-14,-68,19,'Black seams'],[-14,-84,-14,'Crystal vault'],[14,-93,-14,'End of the line']
];
export const trackY=x=>Math.max(1,6-Math.floor(Math.max(0,-x-10)/2));

const {min,max,floor,round,abs}=Math;
export function* haulRoad(){
 for(let n=1;n<landings.length;n++){
   const [x,y,z]=landings[n-1],[a,b,c]=landings[n];
   const span=abs(x-a)+abs(z-c),dx=Math.sign(a-x),dz=Math.sign(c-z);
   for(let i=0;i<=span;i++){
     const j=i<=3?y:i>=span-3?b:y-round((y-b)*(i-3)/(span-6));
     yield {x:x+dx*i,y:j,z:z+dz*i,dx,dz,i}
   }
 }
}
export function stopAt(y){
 let k=0;
 while(k+1<landings.length&&y<=landings[k+1][1]+2)k++;
 return k
}
function sequence(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function decorateTiles(draw){
 const rand=sequence(47096);
 for(let b=16;b<blockCount;b++){
   const c=pigments[b-16];
   const rgb=k=>[c>>16,(c>>8)&255,c&255].map(n=>round(n*k)).join(' ');
   draw(b,0,0,16,16,'rgb('+rgb(1)+')');
   for(let n=0;n<78;n++){
     const x=floor(rand()*16),y=floor(rand()*16),w=min(16-x,1+floor(5*rand()));
     draw(b,x,y,w,1,'rgb('+rgb(.69+rand()*.54)+')')
   }
 }
 // The seams keep a consistent direction, including under a lantern.
 for(const [b,shadow,ores] of [
   [16,'#342331',['#ad5420','#e29728','#ffce48','#fff79a']],
   [17,'#282426',['#9b4d30','#da7949','#55ac91','#a4d6b5']],
   [20,'#372634',['#9c6249','#d4a78f','#e7c7b5','#f8e1d3']],
   [22,'#251f45',['#2e4fb2','#4a9be0','#46f3ff','#e6f7ff']],
   [26,'#302732',['#23212a','#1b1922','#14151e','#464859']]
 ]){
   for(let vein=0;vein<3;vein++){
     let y=1+vein*5;
     for(let x=1;x<14;x++){
       y=max(1,min(13,y+floor(rand()*3)-1));
       if((b===16||b===22)&&vein===1){y=14-x}
       else if(rand()<.45)continue;
       const i=floor(rand()*3);
       draw(b,x-1,y-1,4,3,shadow);draw(b,x,y,2,2,ores[i]);draw(b,x,y,1,1,ores[i+1])
     }
   }
 }
 for(let i=0;i<16;i++){
   draw(B.glass,i,i,1,1,'#dbfaff');draw(B.glass,(i+6)%16,i,1,1,'#acdcff');
   draw(B.ochre,0,i,16,1,['#78372580','#ee95426b','#79262913','#ef90484a'][floor(i/2)%4]);
   if(i%3===2)draw(B.cactus,i,0,1,16,'#2a653f');
   const x=floor(rand()*14),y=floor(rand()*14);
   draw(B.pine,x,y,1,2,'#92c086');
   if(i<9){
     draw(B.cap,x,y,2,2,'#ffe284');draw(B.cap,x+1,y,1,1,'#fffdea');
     draw(B.cactus,x,y,1,2,'#c1c580')
   }
 }
}

// The caves connect by a sloping haul road. Hollow the surrounding rock
// first, then cut the road so random cave intersections cannot remove a step.
export function* digSeams(get,set,rand=sequence(847737)){
 const roll=n=>floor(rand()*n);
 const paint=(x,y,z,b)=>{if(y>-depth&&abs(x)<39&&abs(z)<39)set(x,y,z,b)};
 for(let y=-depth;y<0;y++){
   const rock=y===-depth?B.root:y<-61?B.basalt:y<-32&&y>-56?3:8;
   for(let z=-40;z<40;z++)for(let x=-40;x<40;x++){
     const band=(x*3+z+y*6+((x*z)>>4))&63;
     set(x,y,z,y===-depth||band>9?rock:y<-38?8:B.basalt)
   }
   if(y%24===0)yield
 }
 for(let i=0;i<2230;i++){
   let x=roll(75)-37,z=roll(75)-37,y=-roll(depth-3)-1;
   const chance=rand();
   const b=y<-61&&chance<.21?B.core:chance<.26?B.sunstone:chance<.47?B.iron:chance<.71?B.copper:B.coal;
   const n=3+roll(6);
   for(let j=0;j<n;j++){
     if(y<2)paint(x,y,z,b);
     x+=roll(3)-1;z+=roll(3)-1;y+=roll(3)-1
   }
 }
 function room(x,y,z,r,h,d,rare,main){
   for(let dx=-r;dx<=r;dx++)for(let dz=-d;dz<=d;dz++){
     const q=(dx/r)**2+(dz/d)**2;
     if(q>1+rand()*.18)continue;
     const a=x+dx,c=z+dz,ceiling=max(2,floor(h*Math.sqrt(max(0,1-q*.82))+rand()*1.6));
     const bed=y-(main&&q<.43?0:roll(3));
     if(main&&q<.43)paint(a,y-1,c,y<-52?B.basalt:8);
     for(let j=bed;j<y+ceiling;j++)paint(a,j,c,0);
     if(rare&&rand()<.47)paint(a,bed-1,c,rare);
     if(q<.29)continue;
     if(rand()<.086){
       const spike=1+roll(max(1,ceiling-1)),kind=rare||B.basalt;
       if(rand()<.45){
         for(let j=0;j<spike;j++)paint(a,y+ceiling-j-1,c,kind)
       }else{
         for(let j=0;j<spike;j++)paint(a,bed+j,c,kind);
         if(y<-24&&y>-45&&spike>1)paint(a,bed+spike,c,B.cap)
       }
     }
   }
 }
 for(let i=0;i<74;i++){
   const y=-13-roll(78);
   room(roll(62)-31,y,roll(62)-31,4+roll(4),3+roll(5),4+roll(4),y<-47&&y>-59?B.glass:0,false)
 }
 yield;
 // A cold rock coast, a red scree field and two small stands of firs.
 // Keep the old stream, bridge and town footprints clear.
 for(let z=-39;z<39;z++)for(let x=-39;x<39;x++){
   if(!(z<-23||x>26||x<-31&&z<1))continue;
   let y=43;
   while(y>0&&[0,5,7,9,11].includes(get(x,y,z)))y--;
   if(y<=5||![1,3,8,12].includes(get(x,y,z)))continue;
   if(x>26&&z>-10){
     for(let j=0;j<min(4,y);j++)set(x,y-j,z,B.ochre);
     if(rand()<.027&&!get(x,y+1,z)&&!get(x,y+2,z)){
       set(x,y+1,z,B.cactus);set(x,y+2,z,B.cactus)
     }
   }else if(z<-23&&x>0){
     set(x,y,z,y>12?9:B.glass)
   }else if(!(x%5)&&!(z%5)&&rand()<.61&&!get(x,y+1,z)&&y<23){
     for(let j=1;j<7;j++)set(x,y+j,z,11);
     for(let j=0;j<5;j++){
       const k=2-floor(j/2);
       for(let a=-k;a<=k;a++)for(let c=-k;c<=k;c++){
         if(abs(a)+abs(c)>k+1||get(x+a,y+j+3,z+c))continue;
         set(x+a,y+j+3,z+c,B.pine)
       }
     }
   }
 }
 for(let n=1;n<landings.length;n++){
   const [x,y,z]=landings[n],rare=[0,0,B.iron,B.glass,B.basalt,B.core,B.core][n];
   room(x,y,z,n===6?7:9,n===6?7:10,8,rare,true);
   for(let j=0;j<4;j++){
     const a=x+(j%2?4:-4),c=z+(j<2?-4:4);
     if(n===2){
       for(let h=0;h<4;h++)paint(a,y+h,c,11);
       for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++)paint(a+i,y+4,c+k,B.cap)
     }else{
       paint(a,y,c,B.basalt);paint(a,y+1,c,6)
     }
   }
   // The supports, caps and hanging faults are ordinary mineable cells.
   // The final cut below keeps the railway clear even where they cross it.
   if(n===1||n===4){
     for(const d of [-5,4]){
       for(const s of [-1,1]){
         for(let j=-3;j<=7;j++)paint(x+s*5,y+j,z+d,j===1||j===5?B.copper:11);
         for(let j=0;j<3;j++)paint(x+s*(4-j),y+4+j,z+d,2);
         paint(x+s*4,y+3,z+d,6)
       }
       for(let j=-4;j<=4;j++)paint(x+j,y+7,z+d,11);
       paint(x,y+6,z+d,B.copper);paint(x,y+5,z+d,6)
     }
     for(let j=-4;j<4;j++)paint(x-5,y+6,z+j,2)
   }
   if(n===2){
     for(const [dx,dz,h] of [[-6,1,2],[6,2,3],[-2,-5,6],[3,-5,2]]){
       for(let j=-3;j<h;j++)paint(x+dx,y+j,z+dz,11);
       for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
         const r=abs(i)+abs(j);
         if(r<=2)paint(x+dx+i,y+h-(r===2?1:0),z+dz+j,B.cap)
       }
     }
   }
   if(n===3){
     // Glacial light filters down ice pipes. The footing off the sleepers slides.
     for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++){
       if(j*j+k*k<=24)paint(x+j,y-1,z+k,B.glass);
       if((j*23+k*7)%11||j*j+k*k>=43)continue;
       const tip=5+abs(j+k)%4;
       for(let i=tip;i<=11;i++)paint(x+j,y+i,z+k,i===tip+1?B.core:B.glass)
     }
   }
   if(n===5){
     for(let j=-6;j<=6;j++){
       const h=9-floor(j*j*.15);
       for(let k=0;k<2;k++)paint(x+j,y+h,z-4+k,k?B.glass:B.core)
     }
   }
   // Set the working face on the far side of the crossing. The haul
   // road bends here and used to hollow out two of the ore faces.
   if(n===1||n===2||n===4||n===5){
     const material=n===1?B.copper:n===2?B.iron:n===4?B.coal:B.core;
     const dz=n===4?3:-3;
     for(let j=-2;j<=2;j++){
       const top=j===1?4:j<0?1:2;
       for(let k=0;k<top;k++)paint(x+j,y+k,z+dz,k===3||j===-2?8:material)
     }
   }
 }
 for(const {x,y,z,dx,dz,i} of haulRoad()){
   for(let offset=-1;offset<=1;offset++){
     const u=x+offset*dz,v=z+offset*dx;
     for(let k=0;k<4;k++)paint(u,y+k,v,0);
     paint(u,y-1,v,offset===0?12:i%5===0?2:8);
     if(offset===1&&i%7===4)paint(u,y-1,v,6)
   }
 }
 // A walkable cut under the western hill. An ore face is exposed at
 // shoulder height. A right turn before the face leads into the caverns.
 for(let x=-4;x>=-28;x--){
   const y=trackY(x);
   for(let z=16;z<=18;z++){
     for(let j=y;j<(x>=-11?20:y+4);j++)set(x,j,z,0);
     set(x,y-1,z,x>=-10?1:z===17?8:12);
     if(x<-11&&!get(x,y+4,z))set(x,y+4,z,8)
   }
   if(x<-9&&x%4===0){
     for(let z=15;z<=19;z++)set(x,y+3,z,11);
     for(const z of x===-24?[19]:[15,19])for(let j=0;j<3;j++)set(x,y+j,z,j===2?6:11)
   }
 }
 for(let z=16;z<=18;z++)for(let y=1;y<=4;y++)set(-29,y,z,y===2||y===1&&z===17||y===3&&z===18?B.sunstone:8);
 set(-27,4,16,6);set(-26,4,18,6);
}

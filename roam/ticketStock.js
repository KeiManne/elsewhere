// Master artwork for the press. Print it locally at half size only if the
// street sheet was lost in transit. The standard game uses the WebP.
export function letterpress(scale=1){
 const canvas=document.createElement('canvas');
 canvas.width=1536*scale;canvas.height=1024*scale;
 const p=canvas.getContext('2d',{alpha:false});
 p.scale(scale,scale);
 const paper='#f9ebc8',ruby='#952027',blue='#122636',ink='#201b18',blk='#161915';
 const sans='Helvetica Neue',slab='Georgia',mono='Menlo';
 const rect=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h)};
 const rule=(x,y,w,h,c,n=2)=>{p.strokeStyle=c;p.lineWidth=n;p.strokeRect(x,y,w,h)};
 function label(s,x,y,h,c=ink,f=sans,w=2000,b='bold'){
   p.fillStyle=c;p.font=b+' '+h+'px "'+f+'"';p.textAlign='center';p.fillText(s,x,y,w)
 }
 function panel(x,y,w,h,c,draw){
   p.save();p.translate(x,y);p.beginPath();p.rect(0,0,w,h);p.clip();rect(0,0,w,h,c);draw();p.restore()
 }
 function star(x,y,r,c){
   p.fillStyle=c;p.beginPath();
   for(let j=0;j<=16;j++){
     const t=j*Math.PI/8,R=j%2?.21*r:j%4?.63*r:r;
     p.lineTo(x+Math.cos(t)*R,y+Math.sin(t)*R)
   }
   p.fill()
 }
 rect(0,0,1536,1024,blk);
 for(let i=0;i<2;i++){
   const dye=i?blue:ruby,day=i?'FRI':'THU';
   panel(768*i,0,768,292,paper,()=>{
     for(let j=0;j<36;j++){
       p.beginPath();p.ellipse(302,141,120+j*8,38+j*3.3,.312+j*.047,0,Math.PI*2);
       p.lineWidth=1.2;p.strokeStyle='#dfd3ae';p.stroke()
     }
     rule(12,12,744,268,dye,3);
     rect(20,20,554,38,dye);
     label('D U F F Y    S Q U A R E      ★      B O X    O F F I C E',297,46,18,paper,sans,484);
     label('CHIEFS',297,143,91,dye,slab,393,'bold italic');
     for(const x of [69,522])star(x,111,32,dye);
     label('L I V E    F R O M    T H E    P I E R',297,171,20,ink,mono);
     rect(20,185,554,3,dye);
     for(const [u,field,value] of [[112,'NIGHT',day],[282,'SHOW','9.30 PM'],[467,'SEAT','G 12']]){
       label(field,u,209,16,dye,mono);
       label(value,u,261,53,ink,sans,165)
     }
     for(const u of [194,376])rect(u,197,2,64,dye);
     for(let j=0;j<42;j++)rect(587,j*7,2,4,ink);
     rect(601,20,147,83,dye);
     label(day,674,80,54,paper,sans);
     label('G 12',674,158,51,ink,slab);
     label('ADMIT ONE',674,189,17,ink,mono);
     for(let j=0;j<27;j++)rect(610+4.8*j,204,1+(j*13%7)%3,36,ink);
     label('04 7061'+(i+1),674,260,17,ink,mono)
   })
 }
 for(let j=0;j<9;j++)panel(16+j*168,298,160,122,blk,()=>{
   label('0'+(j+1),80,99,101,j===4?'#fff2c9':'#ddd2b9',sans,147,'bold')
 });
 panel(0,436,372,88,'#0c2419',()=>{
   rule(5,5,362,78,'#79d28f',2);
   label('LAST TWO',186,65,57,'#aaffb8',mono,337)
 });
 panel(396,436,285,106,'#6f151b',()=>{
   rule(7,7,271,92,paper);
   label('CLOSED',142,72,53,paper,sans,246);
 });
 for(let j=0;j<2;j++)panel(711+j*307,436,288,119,paper,()=>{
   rule(6,6,276,107,blue,3);
   label('WINDOW',144,49,32,blue,sans,254);
   label(j?'◀  05':'05  ▶',144,99,49,blue,sans)
 });
 panel(548,570,372,88,'#400f10',()=>{
   rule(5,5,362,78,'#f36d49');
   label('SOLD OUT',186,65,57,'#ffac7e',mono,337)
 });
 for(let j=0;j<10;j++)panel(151*j,683,146,60,j%3?'#dfcda1':'#efe6c9',()=>{
   label(['ORCHESTRA','HOUSE','RETURNS','BALCONY','PRESS'][j%5],73,23,17,blue,mono,127);
   label('BOX '+(211+j*32),73,49,23,ink,slab)
 });
 panel(945,571,245,91,'#e8bd61',()=>{
   rule(6,6,233,79,'#433425',3);label('VERA',122,67,56,'#1e1912',sans,194)
 });
 panel(1210,570,307,91,'#15191a',()=>{
   label('W I L L    C A L L',154,62,33,'#f7d9a5',sans,262)
 });
 panel(0,757,177,143,'#ffdc7d',()=>{
   p.rotate(-.051);
   for(const [s,row] of [['No comps',48],['for',84],['drummers',121]])label(s,83,row,29,blue,'Noteworthy',143);
   rect(20,128,127,2,ruby);
 });
 // A paper cup from the cart out front. Leave twelve pixels of
 // bleed either side for the seam round the back.
 panel(186,757,481,149,'#15507b',()=>{
   for(const y of [11,127]){
     rect(0,y,481,2,paper);rect(0,y+12,481,2,paper);
     for(let j=0;j<39;j++)rule(1+j*13,y+2,8,7,paper,2)
   }
   for(const x of [122,362]){
     star(x-90,77,15,paper);star(x+90,77,15,paper);
     label('7th Ave',x,83,43,paper,slab,155,'bold italic');
     label('C O F F E E',x,111,18,paper,sans)
   }
 });
 panel(677,757,181,146,'#d3d0c5',()=>{
   rect(0,0,181,25,'#11191d');
   label('S E R V I C E',90,18,13,paper,mono);
   label('P-05',90,71,41,ink,sans);
   for(let j=0;j<32;j++)rect(20+j*4.54,81,1+(j*11%7)%3,30,ink);
   label('031  592  076',90,134,14,ink,mono)
 });
 const schedule=['SUN','MON','TUE','WED','THU','FRI','SAT'];
 panel(868,757,247,145,'#ecdeb6',()=>{
   label('EVENING CALLS',123,25,16,ruby,mono);
   schedule.forEach((s,j)=>{
     label(s,21+j*34,51,11,blue,mono);
     for(let k=0;k<3;k++)rule(6+j*34,56+k*28,31,25,'#a6916e',1);
     label([3,4,5,6,7,8,9][j],20+j*34,74,14,ink,mono)
   });
   for(let n=1;n<=12;n++){
     const x=11+(n*34)%238,y=61+28*Math.floor(n/7);
     p.beginPath();p.moveTo(x,y);p.lineTo(x+21,y+15);p.moveTo(x+17,y);p.lineTo(x,y+15);p.strokeStyle=ruby;p.lineWidth=1.8;p.stroke()
   }
 });
 panel(1129,757,382,147,paper,()=>{
   rect(0,0,382,37,'#192024');label('47 St   •   Broadway',191,29,25,paper,sans);
   for(let j=0;j<6;j++){
     p.fillStyle=j<4?'#f6c538':'#d83b26';
     p.beginPath();p.arc(39+61*j,74,22,0,Math.PI*2);p.fill();
     label('NQRW12'[j],39+61*j,83,24,j<4?ink:paper)
   }
   label('D U F F Y   S Q U A R E',191,129,18,blue,mono)
 });
 for(let n=0;n<5;n++)panel(516+74*n,924,67,91,blk,()=>{
   rule(1,1,66,90,'#3b3b3b',2);
   label(['1','2','3','4','↲'][n],34,56,30,paper,mono)
 });
 panel(895,920,621,97,'#ddd3b2',()=>{
   label('ALL SALES FINAL',312,64,48,blue,sans,578)
 });
 panel(0,573,515,94,'#1c2221',()=>{
   label('THE LATE SHOW',258,66,47,paper,slab,453,'italic bold')
 });
 panel(0,919,496,54,'#211818',()=>{
   label('T I C K E T S    A T    T H E    W I N D O W',248,36,19,paper,sans,448)
 });
 panel(20,980,219,42,blk,()=>label('SPEAK HERE',109,31,25,paper,mono,205));
 return canvas
}

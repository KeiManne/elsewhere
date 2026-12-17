// Set the very small type once, away from the title screen and the render loop.
// node production/chiefs-paper.cjs
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
function press(){
 const canvas=document.createElement('canvas');
 canvas.width=2048;canvas.height=1024;
 const p=canvas.getContext('2d',{alpha:false});
 const ivory='#f8eac6',gold='#d2a051',black='#201b1d',teal='#134344',red='#a62a1c',burgundy='#591623';
 const serif='Georgia',block='Helvetica Neue',type='Menlo';
 function rect(x,y,w,h,fill){p.fillStyle=fill;p.fillRect(x,y,w,h)}
 function rule(x,y,w,h,colour,l=1){p.lineWidth=l;p.strokeStyle=colour;p.strokeRect(x,y,w,h)}
 function title(txt,x,y,size,colour,font=serif,width=1e4,weight='bold'){
   p.fillStyle=colour;p.font=weight+' '+size+'px "'+font+'"';p.textAlign='center';p.fillText(txt,x,y,width)
 }
 function dot(x,y,r,c){p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fillStyle=c;p.fill()}
 function line(x,y,X,Y,c,l=1){p.lineWidth=l;p.strokeStyle=c;p.beginPath();p.moveTo(x,y);p.lineTo(X,Y);p.stroke()}
 function tile(x,y,w,h,c,draw){
   p.save();p.translate(x,y);p.beginPath();p.rect(0,0,w,h);p.clip();rect(0,0,w,h,c);draw();p.restore()
 }
 rect(0,0,2048,1024,black);
 const range=[
   ['Hibari','雲雀',ivory,red],['Aoi','蒼',teal,ivory],['North Pier','北港',black,gold],
   ['Twelve','十二',burgundy,gold],['Sazanami','漣',ivory,teal],['Matsuba','松葉',ivory,black],
   ['Low Tide','汐',ivory,black],['Kissa','喫茶',red,ivory],['Ash','炭',black,ivory],
   ['House No. 4','四番',gold,black],['Kobe','神戸',teal,gold],['Iroha','いろは',ivory,red]
 ];
 range.forEach(([name,mark,bg,ink],i)=>tile(i%6*256,Math.floor(i/6)*192,256,192,bg,()=>{
   rule(9,9,238,174,ink,2);rule(14,14,228,164,ink,.9);
   if(i%3===0){
     title('P O R T   N A M I',128,35,13,ink,type);
     for(let k=0;k<15;k++){
       const a=k*Math.PI/7.5;
       line(128+Math.cos(a)*22,69+Math.sin(a)*22,128+Math.cos(a)*36,69+Math.sin(a)*32,ink,1.6)
     }
     dot(128,69,21,ink);title(mark,128,76,19,bg,block);
     title(name,128,143,51,ink,serif,195,'italic bold')
   }else if(i%3===1){
     dot(128,79,55,i===4?red:gold);title(mark,128,100,62,bg,serif,93);
     for(let k=0;k<5;k++)for(let j=0;j<7;j++){
       p.beginPath();p.arc(j*45-8+(k%2)*22,126+k*8,23,Math.PI,Math.PI*2);
       p.strokeStyle=ink;p.lineWidth=2;p.stroke()
     }
     rect(47,117,162,31,bg);title(name.toUpperCase(),128,141,24,ink,block,158)
   }else{
     for(let k=0;k<5;k++)rect(25,40+18*k,206,3,ink);
     dot(128,77,61,bg);dot(128,77,52,ink);
     title(mark,128,94,50,bg,serif,82);
     title(name,128,146,34,ink,serif,184)
   }
   title((i%2?'RESERVE':'SMALL BATCH')+'    '+(1978+i),128,169,13,ink,type,194)
 }));
 tile(0,384,720,161,black,()=>{
   rule(5,5,710,151,gold,5);rule(14,14,692,133,gold,2);
   title('C H I E F S',360,116,113,ivory,serif,548);
   for(const x of [49,671]){dot(x,80,9,gold);dot(x,80,5,black)}
 });
 tile(0,548,704,213,'#756c5f',()=>{
   for(let j=0;j<213;j+=3)rect(0,j,704,1,'#c5c0a644');
   for(const x of [235,469]){
     rect(x-101,17,202,106,black);rect(x-93,23,186,94,'#ffc772');
     for(let i=-14;i<15;i++){
       const a=i*.038,t=i%4?.94:.89;
       line(x+Math.sin(a)*157,191-Math.cos(a)*157,x+Math.sin(a)*157*t,191-Math.cos(a)*157*t,i<8?black:red,1.8)
     }
     title('VU',x,100,18,black,block);
     line(x,117,x+(x===235?57:-35),42,black,3)
   }
   for(let i=0;i<7;i++)title(['PHONO','TUNER','TAPE','MONO','AUX','LINE','POWER'][i],189+i*54,151,11,ivory,type);
   rule(4,4,696,205,black,3)
 });
 tile(704,384,564,411,'#fff5d8',()=>{
   rule(15,15,534,381,'#c69462',1.5);
   title('P O R T   N A M I    /    2 F',282,52,16,burgundy,type);
   title('Dear you,',156,135,57,black,serif,242,'italic');
   title('The Lived Experiment',190,186,26,black,serif,310,'italic');
   for(let i=0;i<5;i++)line(40,199+i*34,524,199+i*34,'#56452944');
   p.translate(420,317);p.rotate(-.193);rule(-18,-18,109,109,red,3);
   for(const [x,y] of [[0,0],[0,1],[0,2],[1,1],[2,0],[2,2],[2,3],[2,4],[3,3],[4,2],[4,3],[4,4]])dot(x*18,y*18,6.2,red)
 });
 tile(1280,409,256,146,red,()=>{
   rule(11,10,234,126,ivory,2);
   title('CHIEFS',128,71,45,ivory,serif);
   title('PORT NAMI  /  2F',128,101,17,ivory,type)
 });
 tile(1280,562,255,151,ivory,()=>{
   rect(10,10,235,131,teal);
   title('AFTER HOURS',127,54,27,ivory,block);
   line(25,70,229,70,gold,2);
   title('FRI  23.45',127,111,27,gold,type)
 });
 tile(1536,390,122,330,'#534c42',()=>{
   title('QUARTZ',61,39,21,ivory,block);
   for(let i=0;i<25;i++)rect(64,i*10+60,i%4?12:28,1.8,ivory);
   for(let i=-3;i<=3;i++)title(String(i),38,185+i*40,19,ivory,type)
 });
 tile(1664,384,384,384,ivory,()=>{
   dot(192,192,180,red);dot(192,192,174,ivory);dot(192,192,167,red);
   dot(192,192,164,ivory);
   for(let i=0;i<48;i++){
     p.save();p.translate(192,192);p.rotate(i*Math.PI/24);
     line(0,133,0,156,red,i%3?1.4:4);p.restore()
   }
   title('2 F',192,102,24,red,type);
   title('Chiefs',192,227,93,red,serif,253,'italic bold');
   title('PORT NAMI',192,269,21,red,type)
 });
 tile(1024,938,320,86,black,()=>{
   rule(4,4,312,78,gold,2);title('N A M I    A U D I O',160,38,21,gold,block);
   title('MODEL  15A   /   STEREO',160,64,14,ivory,type)
 });
 for(let i=0;i<8;i++)tile(i*128,972,128,46,ivory,()=>title(['A – B','C – D','E – G','H – J','K – L','M – P','Q – S','T – Z'][i],64,34,29,black,type));
 for(let i=0;i<8;i++)tile(1280+(i%4)*181,789+Math.floor(i/4)*43,181,43,ivory,()=>{
   title(['OFF SALE','P O R T','K O B E','H O U S E','R E S E R V E','I S L A Y','O S A K A','K Y O T O'][i],90,31,23,black,type,155)
 });
 tile(1386,936,612,87,ivory,()=>{
   title('FIRST SET   /   PORT NAMI   /   1963',306,49,23,black,type,568);
   line(92,67,516,67,red,2)
 });
 for(let i=0;i<4;i++)tile(i*236,799,236,164,i%2?teal:ivory,()=>{
   const pen=i%2?ivory:black;
   rect(13,11,209,32,red);
   title(['ADMIT  ONE','GUEST  PASS','BOX  OFFICE','SIDE  B'][i],118,35,22,ivory,type);
   title(i===1?'Blue Hour':'Chiefs',117,91,41,pen,serif,196,'italic bold');
   title(i===1?'22.15  /  TONIGHT':'MARCH  15  /  1963',118,119,15,pen,type);
   for(let j=0;j<19;j++)rect(10+j*12,136,8,3,pen);
   title('Nº 0148'+i,118,154,12,pen,type)
 });
 return canvas.toDataURL('image/webp',.959).split(',')[1]
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium'});
 try{
   const page=await browser.newPage({offline:true});
   const file=path.join(__dirname,'../roam/surfaces/press.webp');
   const data=await page.evaluate(press);
   fs.writeFileSync(file,Buffer.from(data,'base64'))
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

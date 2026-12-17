// Print the title, browser surround and subtitles separately from the film.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const base=path.resolve(__dirname,'../..'),dir=path.resolve(process.argv[2]);
const font=name=>fs.readFileSync(path.join(base,'assets/fonts/bonum-'+name+'-regular.woff2'),'base64');
const icons=fs.readFileSync(path.join(base,'roam/build.cjs'),'utf8');
const seals=['key','blocks','race','blade'].map(art=>icons.match(new RegExp(art+":'([^']+)'"))[1]);
const lines=JSON.parse(fs.readFileSync(path.join(dir,'copy.json')));
async function draw({roman,italic,seals,lines}){
 for(const [name,src] of [['Book',roman],['It',italic]]){
   const face=new FontFace(name,'url(data:font/woff2;base64,'+src+')');
   document.fonts.add(await face.load())
 }
 const paper='#fff4de',gold='#f8c886',night='#0e0c0b';
 const c=document.createElement('canvas'),p=c.getContext('2d'),out={};
 function reset(w=1600,h=900){c.width=w;c.height=h;p.textBaseline='alphabetic';p.lineJoin='round';p.lineCap='round'}
 function save(id){out[id]=c.toDataURL('image/png')}
 function rect(x,y,w,h,r,color){p.fillStyle=color;p.beginPath();p.roundRect(x,y,w,h,r);p.fill()}
 function label(s,x,y,font,clr=paper,spacing=0,align='center'){
   p.font=font;p.textAlign=align;p.letterSpacing=spacing+'px';p.fillStyle=clr;p.fillText(s,x,y);
 }
 function head(s,x,y,size,colour=paper){
   const parts=s.split('*'),widths=parts.map((s,i)=>{
     p.font=size+'px '+(i%2?'It':'Book');p.letterSpacing=-size*.043+'px';return p.measureText(s).width
   });
   let dx=x-widths.reduce((a,b)=>a+b,0)/2;
   if(dx<36)throw Error('Headline too wide: '+s);
   for(const [i,q] of parts.entries()){
     label(q,dx,y,size+'px '+(i%2?'It':'Book'),i%2?gold:colour,-size*.043,'left');dx+=widths[i]
   }
 }
 for(const [id,kind,s] of lines){
   if(kind==='sub'){
     reset(1600,116);p.font='500 52px "Helvetica Neue",Arial';p.letterSpacing='-.6px';
     const w=Math.ceil(p.measureText(s).width)+64;
     if(w>1520)throw Error(s);
     rect(800-w/2,9,w,91,12,'rgba(13,10,9,.87)');
     label(s,800,72,p.font,'#fffaf3',-.6);
   }else if(kind==='deck'){
     reset(1600,268);
     const g=p.createLinearGradient(0,0,0,c.height);g.addColorStop(0,'#07050400');g.addColorStop(.57,'#0705049e');g.addColorStop(1,'#070504d6');
     rect(0,0,c.width,c.height,0,g);p.shadowColor='#000a';p.shadowBlur=12;p.shadowOffsetY=2;
     head(s,800,160,73);
   }else{
     reset(1600,146);head(s,800,104,kind==='short'?69:81)
   }
   save(id)
 }
 reset(1216,68);
 rect(0,0,1216,90,21,'#272525');
 for(const [i,col] of ['#fa635a','#f7c04c','#65c774'].entries())rect(23+28*i,26,16,16,9,col);
 label('Elsewhere',124,45,'33px It',paper,-1.3,'left');
 rect(339,11,717,46,13,'#3c3938');label('keithjmenezes.com/elsewhere',699,43,'500 28px "Helvetica Neue",Arial','#f7f5f1',-.15);
 p.strokeStyle='#ece8df';p.lineWidth=2.4;
 p.stroke(new Path2D('M1092 35h23m-9-9 9 9-9 9M1160 22v26m-13-13h26'));save('chrome');
 reset(72,82);
 p.translate(6,6);p.fillStyle='#101011';p.lineWidth=3.7;p.strokeStyle='#fafaf8';const mouse=new Path2D('M2 2L3 55 16 43 26 66 37 61 26 39 46 38Z');p.stroke(mouse);p.fill(mouse);save('cursor');
 function stamp(i,X,Y,r,color,thick=true){
   p.save();p.translate(X,Y);p.rotate([-.15,.13,-.08,.12][i]);p.strokeStyle=color;p.lineWidth=thick?3.7:2.45;
   p.beginPath();p.arc(0,0,r,0,Math.PI*2);p.stroke();
   if(thick){p.lineWidth=1.35;p.beginPath();p.arc(0,0,r-6,0,Math.PI*2);p.stroke()}
   const k=r*.048;p.scale(k,k);p.translate(-12,-12);p.lineWidth=2.15;p.stroke(new Path2D(seals[i]));p.restore()
 }
 for(let count=0;count<=4;count++){
   reset(482,134);
   rect(7,7,468,120,9,'rgba(18,13,11,.89)');
   for(let i=0;i<4;i++)stamp(i,76+110*i,67,41,i<count?gold:'#87776a',i<count);
   save('stamps'+count)
 }
 reset(1600,900);
 for(let i=0;i<4;i++)stamp(i,647+i*102,238,37,gold,false);
 head('Elsewhere',800,504,205);
 label('Play in your browser',800,619,'500 45px "Helvetica Neue",Arial',paper,-.54);
 label('keithjmenezes.com/elsewhere',800,704,'62px Book',gold,-2.2);
 save('end');
 return out
}
(async()=>{
 const b=await chromium.launch();
 try{
   const data=await (await b.newPage()).evaluate(draw,{roman:font('web'),italic:font('sloped'),seals,lines});
   for(const [key,src] of Object.entries(data))fs.writeFileSync(path.join(dir,key+'.png'),Buffer.from(src.split(',')[1],'base64'))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

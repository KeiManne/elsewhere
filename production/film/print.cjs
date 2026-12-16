// Title plates. The same sloped Bookman cut is used on the game's mail.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const folder=process.argv[2],second=process.argv.includes('--window');
const portrait=process.argv.includes('--portrait'),short=portrait||process.argv.includes('--short');
async function plates({book,sloped,grain,seals,second,short,portrait}){
 const install=async(name,src)=>{
   const face=new FontFace(name,'url(data:font/woff2;base64,'+src+')');
   document.fonts.add(await face.load())
 };
 await Promise.all([install('title',sloped),install('type',book)]);
 const paper=new Image();paper.src='data:image/webp;base64,'+grain;await paper.decode();
 const surface=document.createElement('canvas');
 const width=portrait?1080:1920,height=portrait?1920:816;
 surface.width=width;surface.height=height;
 const c=surface.getContext('2d',{willReadFrequently:true}),result={};
 function save(name){
   result[name]=surface.toDataURL().split(',')[1];c.clearRect(0,0,width,height)
 }
 function backdrop(){
   const g=c.createRadialGradient(910,345,13,937,305,1070);
   g.addColorStop(0,'#2a1c19');g.addColorStop(.54,'#171315');g.addColorStop(1,'#08090a');
   c.fillStyle=g;c.fillRect(0,0,1920,816);
   c.globalAlpha=.064;
   c.fillStyle=c.createPattern(paper,'repeat');c.fillRect(0,0,1920,816);
   c.globalAlpha=1
 }
 function line(str,font,y,tracking,colour='#fff2d7'){
   c.fillStyle=colour;c.font=font;c.textAlign='center';c.textBaseline='alphabetic';c.letterSpacing=tracking+'px';
   const m=c.measureText(str);
   c.fillText(str,width/2+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y)
 }
 function orbit(t){
   c.save();
   c.translate(960,401);c.rotate(-.26+.027*t);
   c.strokeStyle='rgba(213,160,98,.19)';
   for(let r=0;r<2;r++){
     c.lineWidth=r?1:2;
     c.beginPath();c.ellipse(0,0,818+r*6,236+r*5,0,0,Math.PI*2);c.stroke()
   }
   const orbit=5.011+.746*t;
   c.translate(818*Math.cos(orbit),236*Math.sin(orbit));c.rotate(.26-.027*t);
   c.shadowColor='rgba(251,151,57,.68)';c.shadowBlur=12;
   const g=c.createRadialGradient(-3,-3,1,-3,-3,12);
   g.addColorStop(0,'#ffdba0');g.addColorStop(1,'#915331');
   c.fillStyle=g;c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();
   c.fillStyle='#2a1917';c.beginPath();c.arc(3.2,.5,7.15,0,Math.PI*2);c.fill();
   c.restore()
 }
 function die(which,j,n){
   // Use the four postmarks on the notice, in the order of the film.
   const inks=['#5d2e43','#384f2c','#922f17','#13374a'];
   const t=j/(n-1),tap=.044*Math.exp(-j*.61)*Math.cos(1.39*j);
   const scale=7.34*(1+tap-.096*t);
   c.save();
   c.translate(960+113*(.5-t),416+(.5-t)*42);
   c.rotate([-.139,.088,-.07,.121][which]+.067*(t-.5)-tap);
   c.scale(scale,scale);
   const fill=c.createRadialGradient(-18,-42,4,-15,-28,203);
   fill.addColorStop(0,'#efcf92');fill.addColorStop(.52,'#c19161');fill.addColorStop(1,'#553626');
   c.fillStyle=fill;c.fillRect(-256,-114,512,228);
   c.save();c.scale(.26,.26);
   c.globalAlpha=.164;c.globalCompositeOperation='multiply';
   c.fillStyle=c.createPattern(paper,'repeat');c.fillRect(-1024,-512,2048,1024);
   c.restore();
   c.lineJoin='round';c.lineCap='round';
   for(let i=0;i<4;i++){
     const x=106*(i-which);
     if(Math.abs(x)>185)continue;
     c.save();c.translate(x,0);
     c.strokeStyle=i>which?'#987452':inks[i];
     c.rotate([-.074,.047,-.07,.1][i]);
     c.globalAlpha=i>which?.53:.92;
     if(i===which){
       c.globalAlpha=.94-.31*Math.exp(-2.4*j);
       c.shadowColor='rgba(35,15,7,.25)';c.shadowOffsetY=2.26;c.shadowBlur=2.7
     }
     c.lineWidth=3.55;
     c.beginPath();c.arc(0,0,37,0,Math.PI*2);c.stroke();
     c.translate(-27,-27);c.scale(2.25,2.25);c.lineWidth=1.49;
     c.stroke(new Path2D(seals[i]));c.restore()
   }
   c.strokeStyle='#915c37';c.lineWidth=1.7;c.beginPath();c.moveTo(-261,49);c.lineTo(261,49);c.stroke();
   c.fillStyle='#562d1b';c.fillRect(-253,62,506,53);
   c.restore();
   const g=c.createLinearGradient(0,0,1920,106);
   g.addColorStop(0,'#26110ad2');g.addColorStop(.36,'#26110a05');g.addColorStop(.59,'#26110a00');g.addColorStop(1,'#26110aaf');
   c.fillStyle=g;c.fillRect(0,0,1920,816)
 }
 function glow(x,y,r,colour){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function stars(t){
   c.fillStyle='#05060a';c.fillRect(0,0,width,height);
   glow(width/2+138,height-78-144*t,1130,'#2023388a');
   glow(width/2-254+224*t,-258,1238,'#43190750');
   let seed=318;
   const rand=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
   for(let i=0;i<987;i++){
     const x=rand()*(width+56)-28,y=rand()*(height+36)-18,r=rand()**5;
     c.globalAlpha=(.05+.59*r)*Math.min(1,Math.abs(y-height/2-24)/186);
     c.fillStyle=i%4?'#aab9d9':'#ffe6c7';
     const d=(.6+1.42*r);
     c.fillRect(x+(x-width/2)*.008*t,y+(y-height/2)*.008*t,d,d)
   }
   c.globalAlpha=1;
 }
 // The window on Tove's book, right down to the sill and the narrow stiles.
 function oneLight(t,end){
   const zoom=end?1:1.026+.041*(1-(1-t)**2.17);
   const y=258;
   c.save();stars(t);
   c.translate(960,405);c.scale(zoom,zoom);c.translate(-960,-405);
   if(end){
     line('Play in your browser','55px type',326,-.69,'#e8cca2');
     line('keithjmenezes.com/elsewhere','87px title',451,-3.11,'#fff2d9');
     line('Captured in game with cinematic cameras','31px type',716,0,'#b4b3bb')
   }else{
     const flare=.78+.22*Math.exp(-4.4*t);
     c.globalAlpha=flare;
     glow(960,y,625,'#be522225');glow(960,y,170,'#e1863734');
     glow(960,y,58,'#ffc36141');
     c.globalAlpha=1;
     c.translate(960,y);
     const g=c.createLinearGradient(0,-33,0,31);
     g.addColorStop(0,'#fff2a9');g.addColorStop(.5,'#fff6cd');g.addColorStop(1,'#ffbb6e');
     c.shadowBlur=18;c.shadowColor='#ec872ade';c.fillStyle=g;
     for(let i of [-24,3])for(let j of [-35,-1])c.fillRect(i,j,21,28);
     c.fillRect(-33,32,66,4);
     c.translate(-960,-y);
     c.shadowBlur=8;c.shadowColor='#fca25335';
     const foil=c.createLinearGradient(257,505,1558,411);
     const centre=.416+.112*t;
     foil.addColorStop(0,'#d8b17c');foil.addColorStop(centre-.294,'#f4deb9');
     foil.addColorStop(centre,'#fff9db');foil.addColorStop(centre+.256,'#f6e7cd');foil.addColorStop(1,'#bd9167');
     line('Elsewhere','248px title',527,-15.86,foil);
     c.shadowColor='transparent';c.globalAlpha=Math.min(1,t*5.2);
     line('A GAME BY KEITH MENEZES','31px Courier New, Courier, monospace',630,4.06,'#e2c8a2')
   }
   c.restore()
 }
 // The four impressions start exactly where the letter left them on Alba.
 function lookUp(j,t){
   c.save();
   stars(t);
   const ease=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
   const tilt=ease((j-1)/21),stay=1-tilt;
   const x=width/2,y=portrait?945:417;
   const stamps=portrait?[[304,878],[482,868],[652,857],[821,846]]:
      [[760,437],[910,428],[1056,419],[1200,409]];
   c.lineJoin='round';c.lineCap='round';
   for(let i=0;i<4;i++){
     const [u,v]=stamps[i];
     c.save();
     c.translate(u*stay+(x+(i-1.5)*(portrait?142:129))*tilt,v*stay+(portrait?676:191)*tilt);
     const r=((portrait?68:58)*stay+(portrait?48:42)*tilt)/37;
     c.transform(r,-.062*r*stay,.169*r*stay,r*(1-.303*stay),0,0);
     c.rotate([-.096,.035,-.06,.104][i]);
     c.lineWidth=2.28;
     c.strokeStyle=['#ebb1a6','#b6d5a6','#ffb17c','#9ccad6'][i];
     c.shadowBlur=15*stay;c.shadowColor=c.strokeStyle;
     c.beginPath();c.arc(0,0,37,0,Math.PI*2);c.stroke();
     c.translate(-27,-27);c.scale(2.25,2.25);c.lineWidth=1.5;
     c.stroke(new Path2D(seals[i]));c.restore()
   }
   const ink=ease((j-5)/18);
   c.globalAlpha=ink;
   c.translate(x,y);c.scale(1+.021*t,1+.021*t);c.translate(-x,-y);
   const foil=c.createLinearGradient(width*.06,y,width*.94,y-44);
   const glint=.25+.55*t;
   foil.addColorStop(0,'#ce9e6c');foil.addColorStop(glint-.18,'#f5dab4');
   foil.addColorStop(glint,'#fff8dc');foil.addColorStop(glint+.18,'#f6e4c7');foil.addColorStop(1,'#d9ad7c');
   c.shadowBlur=9;c.shadowColor='#fbad5437';
   line('Elsewhere',portrait?'184px title':'251px title',y+(portrait?41:53)+22*(1-ink),portrait?-11.3:-15.86,foil);
   c.shadowColor='transparent';
   c.globalAlpha=ease((j-11)/16);
   line('keithjmenezes.com/elsewhere',portrait?'52px type':'56px type',portrait?1160:607,-1.3,'#f8eddc');
   line('Captured in game with cinematic cameras','31px type',portrait?1375:733,-.11,'#b7b6c0');
   c.restore()
 }
 window.plateFrame=(id,j,n)=>{
   const t=j/(n-1);c.clearRect(0,0,width,height);
   if(short)lookUp(j,t);
   else if(second)oneLight(t,id==='address');
   else if(id==='name'){
     backdrop();orbit(t);
     const zoom=1+.043*(1-(1-t)**1.76);
     c.save();c.translate(960,396);c.scale(zoom,zoom);c.translate(-960,-396);
     line('Elsewhere','263px title',484,-17.1);
     c.globalAlpha=Math.min(1,t*6.1);
     line('A GAME BY KEITH MENEZES','32px Courier New, Courier, monospace',255,4.52,'#e6ca9d');
     c.restore()
   }else if(id==='play'){
     backdrop();
     c.save();c.translate(960,366);c.scale(1+.014*t,1+.014*t);c.translate(-960,-366);
     line('Elsewhere','159px title',362,-10.6);
     line('keithjmenezes.com/elsewhere','56px type',496,-1.2);
     c.restore();
     line('Captured in game with cinematic cameras','31px type',715,-.2,'#c7ab8c')
   }else die(Number(id.slice(-1))-1,j,n);
   return surface.toDataURL('image/jpeg',.987).split(',')[1]
 };
 const lines=short?[['lens','That’s the shot.'],['higher','Look up.']]:second?[
   ['poem','I wrote a poem on the way here.'],['window','Home is a light in a window.'],['left','I left mine on.'],
   ['camera','That’s the shot. Look up.'],['fox','Oh, listen.'],['lap','Last lap. Bring it home.'],
   ['see','I can see my window from here.'],['off','I really should go and turn that light off.']
 ]:[['ask','Did you find what you went up there for?'],['glass','Your ice has melted.']];
 for(const [name,text] of lines){
   const g=c.createLinearGradient(0,portrait?1230:562,0,portrait?1540:816);
   g.addColorStop(0,'rgba(8,5,6,0)');
   if(short)g.addColorStop(.68,'rgba(8,5,6,.52)');
   g.addColorStop(1,'rgba(8,5,6,.54)');
   c.fillStyle=g;c.fillRect(0,portrait?1210:560,width,portrait?710:256);
   c.shadowColor='rgba(8,6,5,.9)';c.shadowBlur=7;c.shadowOffsetY=3;
   const font='500 '+(portrait?60:45)+'px Helvetica Neue, Helvetica, sans-serif';
   const baseline=portrait?1450:747;
   if(short)line(text,font,baseline,.03,'#151314');
   line(text,font,baseline,.03,'#fffaf0');
   c.shadowColor='transparent';save(name)
 }
 return result
}
(async()=>{
 const b=await chromium.launch();
 try{
   const data=file=>fs.readFileSync('assets/'+file,'base64');
   const pg=await b.newPage({offline:true,viewport:{width:1920,height:816}});
   const build=fs.readFileSync('roam/build.cjs','utf8');
   const seals=['key','blocks','race','blade'].map(art=>build.match(new RegExp(art+":'([^']+)'"))[1]);
   const result=await pg.evaluate(plates,{book:data('fonts/bonum-web-regular.woff2'),sloped:data('fonts/bonum-sloped-regular.woff2'),grain:data('paper/grain-1.webp'),seals,second,short,portrait});
   fs.mkdirSync(folder,{recursive:true});
   for(const [key,url] of Object.entries(result))fs.writeFileSync(path.join(folder,key+'.png'),Buffer.from(url,'base64'));
   const reel=short?{postmarks:105}:second?{light:114,address:132}:{name:108,play:147,seal1:13,seal2:13,seal3:13,seal4:13};
   for(const [id,n] of Object.entries(reel)){
     for(let j=0;j<n;j++){
       const jpeg=await pg.evaluate(args=>plateFrame(...args),[id,j,n]);
       fs.writeFileSync(path.join(folder,id+'-'+String(j).padStart(3,0)+'.jpg'),Buffer.from(jpeg,'base64'))
     }
     console.log(id,n)
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

import {loadout} from './loadout.js';
import {places} from './places.js';
import {openAtlas} from './atlas.js';
import {waterline} from './waterline.js';
import {height,rim,border} from './terrain.js';

const {hypot,min,max,round,PI,cos,sin}=Math;
const tau=PI*2,dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const extents={nyc:[0,37,473],taqueria:[.31,-4.925,11.1],melbourne:[-1,-389,1112],gym:[0,-12,28],moon:[0,0,52],dunes:[0,0,rim*2+36],city:[17,0,144],liner:[0,21,142],valley:[0,0,84],jazz:[0,0,13],house:[0,0,13]};
function surface(size){
 const el=document.createElement('canvas');el.width=el.height=size;
 return el.getContext('2d')
}
function brush(c){
 const box=(x,z,w,d,t)=>{c.fillStyle=t;c.fillRect(x,z,w,d)};
 function line(points,t,width=1,fill=false){
   c.beginPath();points.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));
   if(fill){c.closePath();c.fillStyle=t;c.fill()}
   else{c.strokeStyle=t;c.lineWidth=width;c.stroke()}
 }
 function dot(x,z,r,t){c.fillStyle=t;c.beginPath();c.arc(x,z,r,0,tau);c.fill()}
 return {line,box,dot}
}
let dunesRelief;
function stepDunesRelief(compact,rows=Infinity){
 const n=compact?168:232,span=extents.dunes[2];
 if(!dunesRelief||dunesRelief.n!==n){
   if(dunesRelief)dunesRelief.ctx.canvas.width=dunesRelief.ctx.canvas.height=0;
   const ctx=surface(n);
   dunesRelief={n,ctx,pixels:ctx.createImageData(n,n),row:0,done:false}
 }
 if(dunesRelief.done)return dunesRelief.ctx.canvas;
 const {ctx,pixels}=dunesRelief,end=min(n,dunesRelief.row+rows);
 for(let j=dunesRelief.row;j<end;j++){
   const z=(j/n-.5)*span;
   for(let i=0,k=j*n*4;i<n;i++){
     const x=(i/n-.5)*span,b=height(x,z),slope=height(x-.5,z-.5)-b;
     const light=min(43,max(-54,2.9*b+64*slope-(Math.abs(b-round(b))<.09?17:0)));
     pixels.data[k++]=210+light;pixels.data[k++]=148+light;pixels.data[k++]=86+light;pixels.data[k++]=255
   }
 }
 dunesRelief.row=end;
 if(end>=n){ctx.putImageData(pixels,0,0);dunesRelief.pixels=null;dunesRelief.done=true}
 return dunesRelief.done?ctx.canvas:null
}
function drawBase(id,data,print,compact=false){
 const size=print?print.canvas.width:compact?(id==='melbourne'?800:512):id==='melbourne'?1600:892,c=print||surface(size);
 if(print)c.save();
 const {box,line,dot}=brush(c);
 let [cx,cz,span]=extents[id]||[0,0,110];
 const track=data.route?.map(p=>[p.x,p.z]);
 if(track?.length){
   const xs=track.map(p=>p[0]),zs=track.map(p=>p[1]);
   cx=(max(...xs)+min(...xs))/2;cz=(max(...zs)+min(...zs))/2;
   span=max(max(...xs)-min(...xs),max(...zs)-min(...zs))*1.25
 }
 if(id==='liner'&&data.deck){cz=-22;span=57}
 const unit=size/span;
 c.translate(size/2,size/2);c.scale(unit,unit);c.translate(-cx,-cz);
 const dark=id==='city'||id==='liner'||id==='melbourne'||id==='nyc';
 const base=dark?'#142736':id==='valley'?'#807551':'#b87b4d';
 box(cx-span,cz-span,span*2,span*2,base);
 if(id==='moon'){
   for(let i=0;i<140;i++)for(let j=0;j<140;j++){
     const x=i*span/140-26,z=j*span/140-26;
     const slope=data.ground(x-.3,z)-data.ground(x,z);
     box(x,z,.39,.39,'hsl(230 6% '+min(78,max(20,54+slope*180))+'%)')
   }
 }else if(id==='dunes'){
   // Reuse the elevation raster across returns and pre-warm it during cover.
   c.drawImage(stepDunesRelief(compact),-span/2,-span/2,span,span);
   c.strokeStyle='#773a248c';c.lineWidth=.48;c.setLineDash([1.3,.94]);c.strokeRect(-rim,-rim,rim*2,rim*2);
   for(const g of Object.values(border))line([[0,2],[g.x,g.z]],'#744338',.84);
   c.setLineDash([]);
   for(const side of [-1,1])box(border.city.x+side*7.83-1.7,border.city.z-8,3.4,10,'#624335');
   for(let x=-318;x<border.valley.x;x+=5)for(let z=-48;z<18;z+=5)dot(x,z,3.65,z<-15?'#758755':'#969056');
   for(let j=0;j<43;j++)dot(295+sin(j*.148)*27,cos(j*.148)*65,4.7,'#674739');
   box(-14,-139,29,6,'#573530');box(-6,-146,8,14,'#774435')
 }else if(id==='nyc'&&data.street&&print){
   // Use the actual building outlines and the same cross streets as the cabs.
   box(-321,-384,642,834,'#fff9e9');
   for(const poly of data.street.islands)line(poly.points,'#ecdec4',1,true);
   for(const poly of data.street.squares)line(poly.points,'#dfb488',1,true);
   for(const poly of data.street.towers){
     if(poly.x1< -237||poly.x0>237||poly.z1< -200||poly.z0>274)continue;
     line(poly.points,poly.h>96?'#c7ac8f':'#d7c4a8',1,true);
     c.closePath();c.strokeStyle='#f2e4ce';c.lineWidth=1.28;c.stroke()
   }
   for(let j=0;j<7;j++)box(-25.8+j*.39,-144.17+j*2.5,11.72-j*.39,1.9,'#bb3a27');
   c.font='italic 16px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
   for(const {st,z} of data.crossings){
     const name=st+({42:'nd',43:'rd'}[st]||'th')+' St';
     c.lineWidth=5;c.strokeStyle='#fff9e9';c.strokeText(name,-173,z);
     c.fillStyle='#634b36';c.fillText(name,-173,z)
   }
 }else if(id==='nyc'&&data.street){
   box(-321,-384,642,834,'#272633');
   for(const poly of data.street.islands)line(poly.points,'#777688',1,true);
   for(const poly of data.street.squares)line(poly.points,'#d4a684',1,true);
   for(const poly of data.street.towers)line(poly.points,'#505269',1,true);
   box(-26,-144,12,17,'#ff3e3b')
 }else if(id==='melbourne'){
   box(-644,-1048,1288,1430,'#4a4544');
   line([[-623,-69],[-265,-56],[-110,-32],[0,-2],[200,57],[644,154]],'#2c6076',95);
   line([[-166,288],[-35,219]],'#373434',62);
   line([[-204,-211],[165,-211]],'#a19487',30);
   for(const z of [-329,-445,-561,-677,-794])line([[-225,z],[203,z]],'#a19487',z===-445||z===-677?25:11);
   line([[117.53,-794],[117.53,-858]],'#dfc899',5);
   line([[117.53,-823.4],[138.7,-823.4]],'#dfc899',3);
   box(-15.3,-964,30.6,1146,'#9c8e7e');
   box(-2,-964,4,1146,'#524945');
   for(const z of [-494.65,-758.24])for(const s of [-1,1])box(s*4.32-1.2,z-10,2.4,20,'#ffde79');
   box(-298,-196,281,30,'#bd824e');box(-52,-178,36,106,'#b4824b');
   dot(-38,-182,14,'#558579');dot(-57,84,32,'#7a6252');
   line([[-142,26],[-86,37],[-13,53]],'#dfc899',14)
 }else if(id==='city'){
   if(print){
     box(-56,-73,146,146,'#94bfbf');
     for(let z=-76;z<72;z+=6)for(let x=-56;x<90;x+=12){
       const u=x+Math.sin(z)*4;
       line([[u,z],[u+2,z-.5],[u+4,z]],'#cee0d6',.42)
     }
   }
   for(let z=-54;z<69;z+=.5){
     const coast=waterline(z);
     if(coast< -8.5){
       if(print)box(coast-1,z,1.3,.58,'#e2ece0');
       box(coast,z,-coast-8.5,.58,print?'#f4d8a3':'#eac283')
     }
   }
   box(-22,32,13.6,21,print?'#afa997':'#606272');
   for(let z=33;z<52;z+=2.8)box(-21,z,5,.2,'#e6d590');
   box(-8,-72,84,144,print?'#e6d9bf':'#535560');box(-12,-72,4,144,print?'#a9b486':'#948171');
   const pier=print?'#cd9b70':'#976c57',paving=print?'#fff9e9':'#ded3b6';
   box(-32,-21,24,45,pier);box(-32,-63,24,8,pier);
   for(let i=0;i<15;i++)box(-32,-21+i*3,21,.29,print?'#e5b990':'#735749');
   for(let x=0;x<=60;x+=30)for(let z=-60;z<=60;z+=40){
     if(z<60)box(x-4.45,z,8.9,40,paving);
     if(x<60)box(x,z-4.45,30,8.9,paving);
     if(z<60&&x<60){
       box(x+5.38,z+6.4,19.24,27.2,print?'#f5ead4':'#242838');
       for(let j=0;j<6;j++){
         const u=x+6+(j%2)*9.5,v=z+7+Math.floor(j/2)*8.9;
         box(u,v,8.45,8,print?j%3===0?'#cead8d':'#d7c2a4':'#383c4b');
         if(print)box(u+.6,v+.6,7.25,.55,'#fff3d979')
       }
     }
   }
   for(const z of [-60,20])box(-30,z-2.55,30,5.1,print?'#faeed9':'#dfcfa9');
   if(print){
     for(let z=-65;z<70;z+=5)if(Math.abs(z)!==20&&Math.abs(z)!==60)dot(-10,z,1.26,'#718965');
     c.setLineDash([2,2]);
     for(const x of [0,30,60])line([[x,-59],[x,59]],'#d4ba94',.37)
   }else for(let i=0;i<16;i++)line([[-49,i*10-75],[-46,i*10-76],[-43,i*10-75]],'#37606d',.6)
 }else if(id==='liner'){
   for(let i=-22;i<24;i++){
     box(-74,i*5,148,.09,'#224558');box(i*5,-55,.09,155,'#224558')
   }
   const polygon=data.deck?[[-21,-4],[-21,-25],[-12,-40],[12,-40],[21,-25],[21,-4]]:[[-15,-42],[-25,-32],[-25,55],[-14,62],[-11,83],[11,83],[14,62],[25,55],[25,-32],[15,-42]];
   line(polygon,'#275062',1,true);line(polygon.concat([polygon[0]]),'#93cdd2',.35);
   if(!data.deck){
     for(const s of [-1,1]){
       for(let i=0;i<7;i++)box(s*18-4,-30+i*8,8,5.2,'#153041');
       box(s*12-7,32,14,23,s===-1?'#9f5c38':'#1d3546');
       box(s*5,8,.45,22,'#88c1ca')
     }
     box(-8,63,16,17,'#426e52');box(-9,57,18,.65,'#f3a148')
   }else for(let i=0;i<7;i++)box(-14+4*i,-22,2.7,6,'#173441')
 }else if(id==='taqueria'){
   box(-4.51,-8.52,9.674,7.18,'#dab283');
   box(-4.46,-8.51,9.56,2.863,'#70473c');
   box(-3.334,-5.727,6.615,.846,'#af5330');
   box(-4.46,-5.63,.74,3.72,'#af5330');
   for(const z of [-6.86,-4.62,-2.438]){
     box(3.88,z-.221,.66,.442,'#af3324');
     for(const j of [-1,1])dot(4.19,z+.59*j,.172,'#ad2518')
   }
   box(1.18,-1.53,1.11,.152,'#fff3b0')
 }else if(id==='gym'){
   box(-14,-26,28,28,'#102336');box(-9,-25,18,25,'#757e89');
   box(3.72,-23,2.6,20,'#3b8056');box(-4.12,-14.89,6.94,6.94,'#175899');
   box(-3.85,-14.62,6.39,6.39,'#f4efe6');box(-8.5,-24.6,6,6.65,'#225995');
   for(let i=0;i<5;i++)dot(-6.44,-5.92-i*2.235,.39,'#202028')
 }else if(id==='valley'){
   for(let x=-40;x<40;x++)for(let z=-40;z<40;z++){
     const t=data.tile(x,z);box(x,z,1.05,1.05,t)
   }
 }else if(track?.length){
   box(cx-span,cz-span,span*2,span*2,'#204350');
   c.lineJoin='round';line(track,'#b78a65',span*.17);line(track,'#d1bd90',span*.123);
   line(track,'#30313d',span*.061);line(track,'#ece7cf',span*.006)
 }else if(print&&(id==='jazz'||id==='house')){
   const w=id==='jazz'?4.31:5.5,d=id==='jazz'?3.74:4.6;
   box(-7,-7,14,14,'#eadcc5');
   box(-w-.12,-d-.12,2*w+.24,2*d+.24,'#8c775c');
   box(-w,-d,w*2,d*2,'#f7e9d2');
   for(let z=-d;z<d;z+=.29)box(-w,z,w*2,.014,'#e2d2b7');
   for(const [x,z,a,b] of data.walls||[])box(x-a,z-b,a*2,b*2,'#be996f');
   if(id==='jazz'){
     box(-4.31,-3.74,5,1.18,'#957050');
     box(-4.31,-1.39,3.82,1.14,'#ba885f');
     box(-3.4,2.97,5.93,.77,'#967050');
     box(.8,-3.87,3.23,.26,'#7cacae');
     box(3.15,-3.17,.83,6.72,'#72896e');
     for(const x of [-3.72,-2.65,-1.49])dot(x,.21,.25,'#715648');
     for(const z of [-.79,1.9])dot(2.506,z,.695,'#c89362');
     box(-4.43,1.44,.24,1.09,'#fff8e8')
   }
 }else {
   box(-5.5,-4.6,11,9.2,'#d3b384');
   for(const [x,z,w,h] of data.walls||[])box(x-w,z-h,w*2,h*2,'#855539')
 }
 if(print)c.restore();
 return {cx,cz,span,base,canvas:c.canvas}
}
function player(c,x,y,yaw,size){
 const {line,dot}=brush(c);
 dot(x,y,size*1.39,'#0006');
 c.save();c.translate(x,y);c.rotate(-yaw);c.scale(size,size);
 const shape=[[0,-1.34],[.91,1],[0,.59],[-.91,1],[0,-1.34]];
 c.lineJoin='round';line(shape,'#fffce0',.37);line(shape,'#e3371e',1,true);
 c.restore()
}
export function journal($,api,found,icons){
 let target,chart,zone,last,version,desert;
 const radar=$('#radar'),dial=radar.querySelector('canvas').getContext('2d'),out=radar.querySelector('output');
 function clearRoute(){target=null;last=-1}
 function reset(id){
   if(chart&&chart!==desert)chart.canvas.width=chart.canvas.height=0;
   zone=id;chart=null;clearRoute();radar.hidden=true
 }
 function render(c,data,small,width){
   const rev=data.deck??data.revision??0;
   const compact=api.mobile();
   if(!chart||version!==rev){chart=zone==='dunes'&&!compact?(desert??=drawBase(zone,data,null,false)):drawBase(zone,data,null,compact);version=rev}
   const {span,base,canvas,cx,cz}=chart;
   const center=small?data:{x:cx,z:cz},sz=c.canvas.width;
   const unit=sz/(small?min(span,zone==='liner'?48:zone==='valley'?41:67):span);
   const X=x=>sz*.5+(x-center.x)*unit,Z=z=>sz*.5+(z-center.z)*unit;
   const {box,line,dot}=brush(c);box(0,0,sz,sz,base);
   if(!small&&['city','nyc','jazz','house'].includes(zone))drawBase(zone,data,c);
   else c.drawImage(canvas,X(cx-span/2),Z(cz-span/2),span*unit,span*unit);
   if(target){
     c.setLineDash([sz*.024,sz*.014]);
     line([[X(data.x),Z(data.z)],[X(target.x),Z(target.z)]],'#fff4a6',sz*.009);c.setLineDash([])
   }
   if(small){
     for(const p of data.points){
       const a=p.name===target?.name,x=X(p.x),z=Z(p.z);
       dot(x,z,a?16:11,'#23202a');
       dot(x,z,a?12:7,a?'#ffe837':p.icon==='car'?'#59dde3':p.icon==='shop'?'#81f393':'#fff7de')
     }
     if(target){
       const a=Math.atan2(target.z-data.z,target.x-data.x),r=min(sz*.43,dist(data,target)*unit);
       dot(sz/2+cos(a)*r,sz/2+sin(a)*r,13,'#fee43a')
     }
   }
   player(c,X(data.x),Z(data.z),data.yaw,sz*(small?.056:.025));
   if(small)return;
   return {
     xy:p=>[X(p.x)*width/sz,Z(p.z)*width/sz],
     water:zone==='city'?(u,v)=>{
       const x=cx+(u/width-.5)*span,z=cz+(v/width-.5)*span;
       const pier=x>=-32&&(z>=-21&&z<=24||z>=-63&&z<=-55);
       return x>76||x<Math.min(-12,waterline(z))&&!pier
     }:null
   }
 }
 function warm(){
   if(zone==='dunes')stepDunesRelief(api.mobile(),16)
 }
 function tick(level,t,cover){
   if(cover){warm();return}
   if(!level.chart||zone==='circuit'||t-last<.092)return;
   const room=zone==='gym'||zone==='jazz'||zone==='house'||zone==='taqueria';
   if(room&&!target){radar.hidden=true;return}
   last=t;
   const s=level.chart();
   radar.hidden=!!(s.hide||s.indoors);
   if(radar.hidden)return;
   if(target){
     target=s.points.find(q=>q.name===target.name);
     if(target&&(zone!=='valley'||target.y==null||Math.abs(target.y-s.y)<3)&&dist(s,target)<(room?1.25:zone==='valley'?2:3)){
       api.foley('compass',.79);api.note(target.name,1.8);target=null
     }
   }
   render(dial,s,true);
   out.textContent=target?target.name+' · '+round(dist(s,target))+' m':s.speed!=null&&zone!=='city'?s.speed+' km/h':'';
   out.hidden=!out.textContent
 }
 function atlas(id,level,page,inside,go,recover,close,local){
   function mark(p){
     target=target?.name===p.name?null:p;
     level.waypoint?.(target);close();
     api.note(target?'Follow the yellow dot to '+target.name+'.':'Waypoint cleared.',2.7)
   }
   openAtlas({$,api,found,icons,id,level,page,inside,go,recover,local,target,render,mark})
 }
 function pack(id,level,page,inside,close){
   if(level.inventory){page(places[id].name,'','valleyPack');level.inventory(inside,close);return}
   const list=level.items?.()||[];
   const relics=[['water-run','Ama’s tea'],['liner-storm','Night shift'],['phil-spar','Phil’s scorecard'],['phil-chase','Gym ban'],['coordinates','Alba coordinates'],['answer','Folded paper'],['alba','Alba rock'],['vesper','Vesper basalt'],['ice-log','Vesper weather log'],['liner-pin','Sparring pin'],['sand-song','Song of the dunes'],['grove-fox','Fox friend'],['soda','Pacific pass'],['valley-letter','Pressed blossom'],['pier','Ferry ticket'],['record','Jazz record'],['coffee','Coffee ring'],['orrery','Pocket planet'],['sunflower','Sunflower'],['port-orbit','Orbit token'],['port-jack','Mox’s token']].filter(([k])=>found.has(k));
   if(['city','liner','circuit','dunes','moon'].includes(id)){loadout(id,level,api,page,inside,close,relics);return}
   const slots=list.map((q,i)=>'<button data-item="'+q.id+'" aria-pressed="false" class="'+(q.locked?'locked':q.active?'on':'')+'"><span>'+ (icons[q.icon]||icons.stash)+'</span>'+q.name+'<small>'+(q.locked?'Find':q.active?'In use':q.count??'')+'</small></button>').join('');
   page(places[id].name+'  /  Inventory','<h2 id="heading">'+({city:'Glove box',melbourne:'Along the Yarra',nyc:'On Broadway',taqueria:'At the counter',liner:'Flight kit',circuit:'Pit box',gym:'Gym bag',jazz:'Record case',house:'Desk drawer'}[id]||'Saddlebag')+'</h2><div class="gear">'+slots+'</div><section class="inspect"><p></p><button class="action"></button></section>'+(relics.length?'<div class="relics">Keepsakes &nbsp; / &nbsp; '+relics.map(a=>a[1]).join(' · ')+'</div>':''),'inventory');
   const buttons=inside.querySelectorAll('[data-item]'),use=$('.inspect .action');
   function select(i){
     const item=list[i];
     if(!item){$('.inspect').hidden=true;return}
     buttons.forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
     $('.inspect p').textContent=item.description;
     use.hidden=!!item.locked||!item.action;use.innerHTML=(item.action||'')+' '+icons.arrow;
     use.onclick=()=>{close();level.equip(item.id)}
   }
   buttons.forEach((b,i)=>b.onclick=()=>select(i));select(max(0,list.findIndex(a=>a.active)))
 }
 function route(name,level){
   target=level.chart().points.find(q=>q.name===name);
   if(target)api.note('Follow the yellow dot to '+name+'.',3)
 }
 return {tick,warm,atlas,reset,clearRoute,pack,route}
}

import {masonry,lamp,glass} from './civic.js';
import {floor} from './riverWalk.js';
import {littleBourke,lanterns,bollards,alleyMouth} from './tramStreets.js';
import {plate} from './swanston.js';

const names=[
 '金龍茶樓/Golden Dragon','老字號/Old House','蘭花坊/Orchid Florist','新華書店/New Books','佳味餅家/Bakery',
 '鴻記/Hung Kee','珍珠奶茶/Bubble Tea','紅燈籠/Red Lantern','香滿樓/Jasmine','和記麵家/Noodles',
 '廣東點心/Dim Sum','小食堂/Canteen','春天茶室/Spring Tea','福滿樓/Good Fortune','新月書局/Moon Books','平安堂/Herbs',
 '海鮮酒家/Seafood','家常菜/Home Kitchen','麵包坊/Bread Shop','老茶館/Tea Room','大同市場/Mini Mart','雲吞麵/Wonton',
 '港式燒味/Roast House','剪髮/Barber','東方花店/Flowers','旅遊社/Travel','生果店/Fresh Fruits','金鳳酒家/Phoenix',
 '小籠包/Dumplings','照相館/Studio','甜品屋/Desserts'
];
const rooms=[11,1,5,6,2,0,9,7,11,1,11,1,0,11,6,3,1,11,2,0,4,1,1,9,5,6,4,11,1,10,2];
const {cos,sin,PI}=Math;
const plaster=[0xa34e31,0xe9cda1,0x985238,0xca974e,0x823d2d,0xd6c5a7,0x939684,0xae654f];
const enamel=[0x732720,0x153f3e,0xaf2420,0x203d49,0x41302b,0xad652c];
const brick=0x763526,pearl=0xf7dea3,honey=0xe7a739,green=0x224e37,iron=0x283337;
const ink=0x211819,brown=0x643a25,maroon=0xaa2218,red=0xc61d14;
const light=lamp+0xffdf91,black=glass+0x201d20,asphalt=0x4000000+0x675d55;
const sidewalk=0x3000000+0x8f8073,frame=0xa69586;

// The bilingual blades and fascia are painted together. A blade reads
// the right way from either end of the street.
function lettering(T,scene){
 const p=[],uv=[],idx=[];
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const w=256,h=49,rows=Math.ceil(names.length/3);
 canvas.width=w*3;canvas.height=h*rows;
 for(const [i,text] of names.entries()){
   const x=(i%3)*w,y=Math.floor(i/3)*h;
   const [han,latin]=text.split('/');
   ctx.fillStyle=['#9c231a','#173c35','#b21a14','#f3d798','#f1dbb0','#202d32'][i%6];ctx.fillRect(x,y,w,h);
   ctx.fillStyle=i%6===3||i%6===4?'#b62010':'#ffe7a3';
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold 32px "PingFang TC", serif';
   ctx.fillText(han,x+65,y+24,119);
   ctx.font='bold 19px Arial';ctx.fillText(latin.toUpperCase(),x+189,y+24,116);
   ctx.fillRect(x+128,y+9,1,30)
 }
 function rect(x,y,z,angle,wid,height,u0,v0,u1,v1){
   const k=p.length/3,dx=cos(angle)*wid*.5,dz=-sin(angle)*wid*.5;
   for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){
     p.push(x+dx*a,y+(b-.5)*height,z+dz*a);
     uv.push((a<0?u0:u1)/canvas.width,1-(b?v0:v1)/canvas.height)
   }
   idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 function paint(i,side,x,z,width,H,arm){
   const l=(i%3)*w,b=Math.floor(i/3)*h;
   rect(x,floor+H,z-side*.471,side<0?0:PI,width-.539,.967,l+3,b+2,l+253,b+47);
   for(const dir of [-1,1]){
     const xx=arm+dir*.083;
     rect(xx,floor+H-.532,z-side*1.274,PI*dir*.5,2.129,.498,l+133,b+3,l+252,b+46)
   }
 }
 function finish(){
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(idx);
   scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map})))
 }
 return {paint,finish}
}

function lantern(m,x,y,z){
 const {turn,bar}=m;
 turn(x,y,z,[[-.391,.082],[-.36,.134],[-.319,.129],[-.262,.234,lamp+0xeb3911],[-.155,.317,lamp+0xfe4516],
   [0,.344,lamp+0xfb3414],[.149,.324,lamp+0xff4815],[.278,.211,lamp+0xce2b0b],[.33,.128,red],[.351,.149],[.403,.141]],honey,10);
 for(const s of [-1,1]){
   bar(x+s*.096,y-.373,z,x+s*.069,y-.633,z,.021,red,4,.044)
 }
 bar(x,y-.34,z,x,y-.447,z,.046,honey,5)
}

function overhead(T,scene,mat){
 const m=masonry(T,scene,mat),{bar,turn,box}=m;
 for(const [i,x] of lanterns.entries()){
   let z0=littleBourke-5.751,y0=17.916;
   for(let k=-3;k<=4;k++){
     const y=16.873+.077*k*k,z=littleBourke+1.369*k;
     bar(x,y0,z0,x,y,z,.019,iron,4);
     if(k<4){
       const l=.617+.179*mod(i+k+7,3);
       bar(x,y,z,x,y-l+.37,z,.014,brown,4);
       lantern(m,x,y-l,z)
     }
     z0=z;y0=y
   }
   // Cast iron pavement posts with four opal globes.
   const side=i%2===0?-1:1,z=littleBourke+side*3.352;
   turn(x,floor,z,[[0,.19],[.123,.211],[.284,.164],[.577,.118],[.77,.076],[4.543,.044],[4.641,.021]],iron,7);
   for(let j=0;j<4;j++){
     const u=x+cos(j*PI*.5)*.478,v=z+sin(j*PI*.5)*.478;
     bar(x,floor+3.757,z,u,floor+4.153,v,.047,iron,5);
     bar(u,floor+4.159,v,u,floor+3.54,v,.045,iron,4);
     turn(u,floor+3.483,v,[[0,.073],[.068,.189,light],[.224,.236,light],[.356,.163,light],[.389,.141],[.435,0]],iron,8)
   }
   box(x,11.199,z,.276,.061,.276,green)
 }
 m.finish(false)
}
const mod=(n,b)=>n%b;

function window(m,x,y,w,warm,cornice,round){
 const {box,face}=m,h=2.098,r=w*.5;
 box(x,y+1.062,.095,w,h,.057,warm?lamp+0x9a6632:black);
 if(round){
   for(let k=0;k<8;k++){
     const point=(i,b,d)=>[x+b*cos(i*PI/8),y+h+b*sin(i*PI/8),d];
     face(point(k,r,.14),point(k+1,r,.14),[x,y+h,.14],null,warm?lamp+0x956033:black);
     face(point(k,r+.146,.197),point(k+1,r+.146,.197),point(k+1,r,.197),point(k,r,.197),cornice)
   }
 }
 for(const side of [-1,1])box(x+side*(r+.056),y+1.029,.147,.131,2.224,.163,cornice);
 box(x,y+1.087,.157,.046,2.143,.092,brown);
 box(x,y+1.543,.159,w,.081,.091,brown);
 box(x,y-.036,.104,w+.467,.16,.46,cornice)
}

function front(m,texts,id,side,x,z,w,corner){
 const {box,at,bar}=m;
 at(x,floor,z,side===-1?0:PI);
 const colour=plaster[(id*5+3)%8],tone=enamel[id%6];
 const H=4.219+id%4*.132,levels=corner?3:1+id%3;
 const tall=H+.503+3.51*levels;
 const classic=id%4!==0,trim=classic?0xc5aa82:0x6d6055;
 box(0,tall*.5,-.793,w,tall,1.663,colour);
 for(const s of [-1,1]){
   box((w-.314)*s*.5,(tall+4.24)*.5,.108,.287,tall-4.237,.314,trim);
   if(classic)for(let j=0;j<7;j++)box((w-.44)*s*.5,tall-3.189+j*.497,.209,.448,.221,.23,trim)
 }
 const count=Math.max(2,Math.round(w/2.3));
 for(let j=0;j<levels;j++){
   for(let k=0;k<count;k++){
     const u=-w*.5+w*(k+.5)/count;
     window(m,u,H+1.041+3.51*j,Math.min(1.381,w/count*.576),mod(j*7+id*5+k,11)<2,trim,classic)
   }
   box(0,H+.719+3.51*j,.126,w,.21,.459,trim)
 }
 for(const [dy,h,b,ink] of [[0,.134,.437,brick],[.19,.262,.497,trim],[.412,.118,.671,pearl]]){
   box(0,tall+dy,.023,w+.05,h,b,ink)
 }
 const length=(w-.758)/4;
 box(0,.206,.127,w,.42,.298,tone);
 box(0,3.672,.158,w,.776,.245,green);
 for(let j=0;j<4;j++){
   const a=-2*length+j*length,b=a+length;
   m.window(a,b,.352,3.47,.244,4*length,rooms[id]);
   box(a,1.817,.298,.094,3.411,.137,ink);
   box((a+b)*.5,2.776,.349,length,.137,.098,tone);
   if(j===2){
     box((a+b)*.5,.166,.357,length,.269,.423,frame);
     box(a+.16,1.263,.427,.045,.481,.062,honey)
   }
 }
 for(const s of [-1,1]){
   box(s*(w*.5-.173),1.999,.163,.363,3.981,.427,tone);
   box(s*w*.317,H-.623,.997,.054,.062,1.572,iron);
   bar(s*w*.317,H+.573,.262,s*w*.317,H-.626,1.465,.029,iron,4)
 }
 box(0,H-.714,.984,w,.193,1.884,tone);
 box(0,H-.819,1.108,w*.696,.037,.099,light);
 box(0,H-.688,1.929,w,.105,.067,honey);
 box(0,H,.217,w,1.158,.499,tone);
 box(0,H+.588,.273,w,.088,.687,trim);
 const blade=w*.5-.642;
 box(blade,H-.532,1.274,.152,.591,2.237,tone);
 texts.paint(id,side,x,z,w,H,x-side*blade);
 if(id%2){
   for(const s of [-1,1]){
     box(s*w*.359,3.241,.891,.027,.463,.027,brown);
     lantern(m,s*w*.359,2.664,.891)
   }
 }
}

function pavement(T,scene,mat){
 const m=masonry(T,scene,mat),{box}=m;
 box(99.54,10.425,littleBourke,162.2,.07,5.368,asphalt);
 for(const side of [-1,1]){
   const z=littleBourke+side*3.974;
   box(99.172,10.444,z,161.812,.125,2.612,sidewalk);
   box(99.268,10.481,littleBourke+side*2.692,161.854,.063,.197,frame);
   for(let i=0;i<17;i++){
     const x=i*9.17+24.262;
     for(let j=0;j<6;j++)box(x+.088*j,10.463,littleBourke+side*2.211,.047,.006,.492,ink)
   }
 }
 for(const x of bollards){
   for(const s of [-1,1]){
     box(x,10.768,littleBourke+3.041*s,.151,.562,.151,iron);
     box(x,11.073,littleBourke+3.041*s,.159,.146,.162,honey)
   }
 }
 plate(T,scene,'Celestial Ave',alleyMouth.x-3.312,14.072,-798.133,0,2.587,.357);
 plate(T,scene,'Little Bourke St',19.591,13.77,-789.867,-PI*.5,2.991,.413);
 m.finish(false)
}

export function* littleBourkeStreet(T,scene,mat){
 pavement(T,scene,mat);
 const texts=lettering(T,scene);
 const line=(m,side,z,breaks,start)=>{
   for(let i=1;i<breaks.length;i++){
     const x=breaks[i-1],d=breaks[i]-x;
     front(m,texts,start+i-1,side,x+d*.5,z,d,i===1)
   }
 };
 const a=masonry(T,scene,mat);
 line(a,-1,-798.921,[18.1,27.95,36.71,44.5,54.27,60.11,68.881,78.7,87.684],0);
 a.finish();yield;
 const b=masonry(T,scene,mat);
 line(b,-1,-798.962,[87.684,97.36,105.07,114.42],8);
 line(b,-1,-798.944,[120.239,129.146,138.51,147.92,158.32,166.72],11);
 b.finish();yield;
 const c=masonry(T,scene,mat);
 line(c,1,-789.373,[18.08,27.417,39,47.88,58.21,67.24,76.59,87.96],16);
 c.finish();yield;
 const d=masonry(T,scene,mat);
 line(d,1,-789.493,[87.96,98.39,110.71,120.32,130.513,139.82,148.69,156.01,167.28],23);
 d.finish();texts.finish();yield;
 overhead(T,scene,mat)
}

import {masonry,glass,lamp} from './civic.js';
import {floor} from './riverWalk.js';
import {fronts} from './tramStreets.js';

const {PI,round,max}=Math;
const stone=[0xb39775,0x756052,0xaa6e51,0xd2be9e,0x77625b,0xa6835c,0x9a8b7d];
const colour=[0x472b29,0x3b573f,0x272b35,0x92402c,0x265759,0x272729,0x825121];
const sash=0x403735,pale=0xe2d2ac,iron=0x242322,black=0x181819,brass=0xc6a36d;
const backdrop=[9,8,10,8,6,7,5,6,5,10,2,6,3,7,3,10,8,6,2,8,3,8,7,1,8,11,6,11,0,1,4,0];

const titles=[
 'Degraves Coffee','North & Co.','Backbeat Records','Good Day Shoes','Park Lane Books','Small Hours',
 'Palace Arcade','Bluebird Travel','Corner Flowers','The Music Room','Coffee & Cake','Printer’s Lane',
 'South City Pharmacy','Colonnade','Watch Repairs','Music Hall','Porter & Finch','News & Lotto',
 'Station Bakery','Luggage','Corner Optics','Town Tailors','Jazz Upstairs','Noodle House',
 'Linen House','Dinner at Eight','Bourke Street Books','Plum Blossom','Lotus Tea','Flower Drum Lane',
 'Silk Road','Golden Fortune'
];
// Set the type once. All the projecting blades, fascia and hanging signs
// can then share a sheet, even on a long view up the tram lines.
function shopNames(T,scene){
 const canvas=document.createElement('canvas');
 const w=256,h=48,c=canvas.getContext('2d');
 canvas.width=w*4;canvas.height=h*8;
 c.textAlign='center';c.textBaseline='middle';
 for(const [i,t] of titles.entries()){
   const x=i%4*w,y=(i>>2)*h;
   c.fillStyle=['#442123','#203d38','#292627','#96321d','#155258','#2b2420','#744127'][i%7];
   c.fillRect(x,y,w,h);
   c.fillStyle=i%3?'#fff0cb':'#ffba72';
   c.font=['bold 25px Georgia','bold 23px Arial','italic 27px Georgia','23px Georgia'][i%4];
   c.fillText(i%4===1?t.toUpperCase():t,x+128,y+25,w-16);
   if(i%3===2){
     c.strokeStyle='#dbae71';c.lineWidth=1.5;c.strokeRect(x+4,y+4,w-8,h-8)
   }
 }
 const positions=[],uv=[],indices=[];
 function paint(id,x,y,z,angle,width,height){
   const a=width*.5*Math.cos(angle),b=width*.5*Math.sin(angle);
   const start=positions.length/3,i=id%titles.length;
   for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
     positions.push(x+a*u,y+height*(v-.5),z-u*b);
     uv.push((i%4+.5+.478*u)/4,1-((i>>2)+.938-v*.876)/8)
   }
   indices.push(start,start+1,start+2,start,start+2,start+3)
 }
 function finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map})))
 }
 return {paint,finish}
}

function shop(m,names,id,side,x,z,w){
 const {at,box,bar,face}=m;
 const yaw=-side*PI*.5;
 at(x,floor,z,yaw);
 const sand=stone[(id*13+5)%7],ink=colour[id%7];
 const half=w*.5,canopy=2.579+id%4*.339;
 const h=4.08+(id%5)*.123;
 const count=max(2,round(w/3.066));
 const d=w/count;
 box(0,1.991,-1.814,w,4.292,3.258,iron);
 box(0,.226,0,w,.47,.35,ink);
 box(0,3.691,0,w,1.071,.29,ink);
 for(let j=0;j<count;j++){
   const left=-half+j*d,x=left+d*.5;
   m.window(left,left+d,.364,3.224,.093,w,backdrop[id]);
   box(left,1.743,.141,.114,3.33,.144,iron);
   box(x,2.613,.154,d,.126,.144,ink);
   if(!j){
     box(x,.093,.241,1.468,.173,.306,sash);
     for(const s of [-1,1]){
       box(x+s*.708,1.384,.236,.079,2.516,.105,iron);
       box(x+s*.114,1.217,.327,.038,.522,.067,brass)
     }
   }
   const u=x+d*.414;
   box(u,h+2.453,-.143,.476,4.83,.542,sand);
   face([x-d*.311,h+.873,-.126],[x+d*.311,h+.873,-.126],
     [x+d*.311,h+3.478,-.126],[x-d*.311,h+3.478,-.126],glass+0x241f1d);
   box(x,h+2.248,-.061,.121,2.706,.105,sash);
   box(x,h+2.903,-.043,d*.673,.103,.14,sash);
   box(x,h+3.726,.014,d*.82,.212,.372,id%2?pale:stone[6])
 }
 box(0,6.341,-1.967,w,4.641,3.504,sand);
 box(0,h+.64,-.071,w,.162,.672,stone[6]);
 box(0,h+4.154,-.014,w,.267,.766,stone[1]);
 if(id%3===0)box(0,h+4.407,.054,w,.213,.874,pale);
 // Pressed metal awnings, rods and independent fluorescent strips.
 box(0,h-.183,canopy*.5,w,.207,canopy+.56,ink);
 box(0,h-.31,canopy,w,.532,.172,ink);
 box(0,h+.004,canopy,w,.123,.187,id%3===2?pale:iron);
 for(const s of [-1,1]){
   box(half*s,1.996,.287,.33,4.21,.634,sash);
   bar(s*w*.401,h+1.263,0,s*w*.402,h-.117,canopy,.029,iron,4);
   box(s*w*.269,h-.315,canopy*.49,w*.281,.052,.176,lamp+0xffce95)
 }
 const blade=half-1.452;
 box(blade,h-.718,1.883,.115,.668,2.429,ink);
 for(const s of [-1,1])names.paint(id,x-side*1.877,floor+h-.716,z+side*blade+s*.067,s>0?0:PI,2.371,.592);
 names.paint(id,x-side*(canopy+.098),floor+h-.274,z,yaw,Math.min(w-.26,5.942),.488)
}

export function* arcades(T,scene,mat){
 const names=shopNames(T,scene);
 for(const [start,end,west,east] of fronts){
   for(const side of [-1,1]){
     const x=side<0?-west:east;
     if(!x)continue;
     const m=masonry(T,scene,mat);
     const count=max(1,round((start-end)/(side<0?11.172:9.63)));
     const w=(start-end)/count;
     for(let i=0;i<count;i++){
       const z=start-w*(i+.5);
       const id=(round(-start/9.43)+i*(side<0?11:7)+(side+1)*3)%titles.length;
       shop(m,names,id,side,x,z,w)
     }
     m.finish();
     yield
   }
 }
 names.finish()
}

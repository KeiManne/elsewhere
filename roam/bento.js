import {scenery} from './boardwalk.js';

const {sin,cos,PI}=Math;

// A felt-tip note inside the lid. Lou can read it upside down from his
// side of the counter. The player sees it as the lid swings through 90°.
function note(T,lid){
 const paper=document.createElement('canvas');paper.width=512;paper.height=320;
 const g=paper.getContext('2d'),ink='#282736',red='#bf3023';
 const pulp=g.createLinearGradient(0,0,0,320);
 pulp.addColorStop(0,'#fff4d7');pulp.addColorStop(.68,'#f6e8c6');pulp.addColorStop(1,'#ba906b');
 g.fillStyle=pulp;g.fillRect(0,0,512,320);
 g.strokeStyle='#bca384';g.lineWidth=2;g.strokeRect(10,10,492,300);
 g.lineJoin=g.lineCap='round';
 const draw=(d,w,col=ink)=>{g.lineWidth=w;g.strokeStyle=col;g.stroke(new Path2D(d))};
 g.save();g.translate(133,147);g.rotate(-.25);
 draw('M-49 -19 C-93 -16 -92 30 -58 31 L51 32 C91 28 86 -19 50 -20Z',7);
 draw('M-63 2 Q-102 -14 -68 -26 L63 -27 Q94 -20 63 -6',8);
 draw('M-81 -13 L-79 9 M77 -14 L79 8 M-57 3 Q-43 -9 -30 3 T-3 3 T24 3 T51 3',5);
 draw('M91 -4 C95 104 -92 133 -95 2 C-98 -115 85 -123 91 -4 M-53 -78 L58 81',12,red);
 g.restore();
 // Write "Lou" and sign off with a heart and an R.
 draw('M303 125 C334 89 348 31 320 52 C298 70 300 128 263 142 C271 126 303 151 332 128 M356 92 C325 92 326 152 354 129 Q380 97 355 93 Q355 109 389 98 M392 88 C355 167 402 129 421 89 C404 149 425 126 437 115',8);
 draw('M335 196 C325 154 279 176 329 228 C386 178 356 158 335 196Z',7,red);
 draw('M401 171 L377 225 M381 186 C428 140 460 172 394 196 Q412 195 433 228 M265 263 Q356 245 459 251',7);
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const print=new T.Mesh(new T.PlaneGeometry(.233,.149),new T.MeshStandardMaterial({map,roughness:.9}));
 print.position.set(0,-.0037,-.083);print.rotation.set(PI/2,0,PI);lid.add(print)
}

export function takeaway(T,scene){
 const box=new T.Group(),lid=new T.Group(),card=new T.MeshStandardMaterial({roughness:.69});
 const tray=scenery(T,box,card),flap=scenery(T,lid,card);
 const red=0xaf2f1c,stock=0xf0daa7;
 tray.box(0,.005,0,.242,.01,.162,0x26150f);
 for(const s of [-1,1]){
   tray.box(s*.12,.036,0,.007,.067,.164,red);
   tray.box(0,.036,s*.08,.242,.067,.006,0xbd3a22);
   tray.box(s*.12,.069,0,.0072,.001,.166,stock);
   tray.box(0,.069,s*.08,.242,.001,.0062,stock);
   tray.box(0,.021,s*.083,.242,.003,.001,0xc8914e);
   flap.box(s*.121,-.009,-.082,.006,.022,.164,stock);
   flap.box(s*.12,.002,-.082,.009,.005,.168,red)
 }
 // A real rice edge around the filling, with individual grains and
 // black sesame. All eight rolls share one set of instanced meshes.
 let seed=41;
 const random=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
 for(const z of [-.033,.033])for(let x=-.081;x<.1;x+=.054){
   const y=.057+random()*.004,yaw=random()*6.28;
   tray.tube(x,.011,z,x,y,z,.0515,0x202a1b);
   tray.tube(x,y-.007,z,x,y+.0006,z,.047,0xe7d1a4);
   for(let i=0;i<63;i++){
     const a=i*2.4+random()*.12,r=.015+.007*random();
     tray.oval(x+r*cos(a),y+random()*.0017,z+r*sin(a),.0026,.0017,.0014,
       i%9===0?0x28221a:i%3?0xfff5db:0xe9d3b1,0,a+random())
   }
   const filling=x>0?0xec6b38:0xac2924;
   tray.tube(x,y+.0008,z,x,y+.0022,z,.026,filling);
   for(let j=0;j<4;j++){
     const a=yaw+1.57*j,color=[0x92a743,0xedd177,filling,x>0?0xff9b5e:0xc54539][j];
     tray.box(x+.007*cos(a),y+.002,z+.007*sin(a),.009,.004,.012,color,.12,a*.7)
   }
 }
 flap.box(0,0,-.082,.244,.006,.171,0xfdf1d4);
 flap.box(0,.004,-.083,.079,.003,.17,red);
 flap.box(0,.004,-.168,.079,.003,.011,0x852719);
 flap.tube(0,.005,-.083,0,.006,-.083,.062,0xe4bc67);
 for(let i=0;i<3;i++)flap.box(0,.006,-.068-i*.014,.028,.0015,.005,red);
 lid.position.set(0,.072,.081);box.add(lid);scene.add(box);note(T,lid);
 // The contact shadow travels with the carton as it slides over the board.
 const pad=document.createElement('canvas');pad.width=128;pad.height=96;
 const pen=pad.getContext('2d');pen.shadowColor='black';pen.shadowBlur=7;
 pen.fillRect(11,12,106,72);
 const shade=new T.Mesh(new T.PlaneGeometry(.292,.224),new T.MeshBasicMaterial({
   map:new T.CanvasTexture(pad),transparent:true,depthWrite:false,opacity:.64
 }));
 shade.rotation.x=-PI/2;shade.position.y=.0003;box.add(shade);
 tray.finish();flap.finish();box.rotation.y=PI/2;box.visible=false;
 return {box,lid}
}

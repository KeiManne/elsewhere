import {teaFurniture} from './teaFurniture.js';
import {counterMesh} from './counterMesh.js';
import {front,seat,rim} from './teaMotion.js';

const {sin,cos,PI}=Math,tau=PI*2;
const copper=0xb06134,bronze=0x6d341c,edge=0xf2b064,brass=0xc2873c,ebony=0x321d1a;
const tin=1,wood=2,glaze=3,table=4,leaf=5,liquid=6,hide=7;

// A second set of curves closes the spout on the inside. Its last ring,
// 327 mm along and 134 up, is also the start of the pouring stream.
function tube(T,m,points,col,kind,n=18){
 const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
 const v=new T.Vector3(),d=new T.Vector3(),s=new T.Vector3();
 m.grid(n,points.length-1,(u,f,i,j)=>{
   if(!i){
     curve.getPoint(f,v);curve.getTangent(f,d);
     s.set(-d.y,d.x,0).normalize()
   }
   const a=u*tau,r=points[j][3],b=r*cos(a);
   m.vertex(v.x+s.x*b,v.y+s.y*b,v.z+r*sin(a),points[j][4]??col,1,kind,u,f)
 },true)
}

export function beatCopper(T,parent,metal){
 const m=counterMesh(T,parent,metal);
 // Shoulder, folded seam, lip, rolled lid. Lathe strips meet at the
 // solder bead. Keeping two rings either side gives it a narrow glint.
 m.lathe(0,0,0,[
   [-.171,.003,ebony],[-.171,.096,ebony],[-.17,.108,bronze],[-.166,.11,brass],
   [-.162,.112,bronze],[-.147,.109,ebony],[-.144,.11,brass],[-.141,.118,copper],
   [-.137,.121,edge],[-.132,.12,bronze],[-.116,.136,copper],[-.098,.156,copper],
   [-.081,.17,copper],[-.065,.18,copper],[-.038,.19,copper],[-.027,.191,bronze],
   [-.025,.193,edge],[-.022,.194,brass],[-.019,.192,bronze],[-.015,.193,copper],
   [.003,.194,bronze],[.011,.194,copper],[.016,.192,bronze],[.019,.194,brass],
   [.022,.193,edge],[.024,.191,bronze],[.031,.19,copper],[.057,.182,copper],
   [.084,.168,copper],[.101,.155,copper],[.119,.132,copper],[.127,.115,copper],
   [.13,.11,bronze],[.133,.108,ebony],[.141,.109,copper],[.143,.113,brass],
   [.147,.115,edge],[.15,.114,brass],[.152,.107,ebony],[.153,.104,bronze],
   [.156,.109,brass],[.16,.108,edge],[.161,.097,copper],[.168,.086,copper],
   [.181,.061,copper],[.188,.036,brass],[.19,.032,bronze],[.192,.008,ebony]
 ],80,tin,.94);
 m.lathe(0,0,0,[[.187,.027,bronze],[.193,.029,edge],[.196,.015,ebony],[.201,.012,ebony],
   [.214,.021,ebony],[.218,.021,brass],[.222,.019,bronze],[.224,.001,ebony]],36,wood);
 // Tapering goose neck with a blackened mouth and a turned lip.
 tube(T,m,[
   [.14,-.03,0,.047,bronze],[.16,-.025,0,.052,edge],[.182,-.019,0,.049,bronze],
   [.206,-.008,0,.041],[.224,.013,0,.034],[.238,.042,0,.028],
   [.249,.079,0,.024],[.264,.107,0,.02],[.285,.123,0,.017],
   [.306,.131,0,.016],[.315,.133,0,.017,bronze],[.319,.1336,0,.019,brass],
   [.324,.134,0,.02,edge],[.327,.134,0,.019,brass]
 ],copper,tin,32);
 m.grid(32,3,(u,v,i,j)=>{
   const r=[.019,.015,.013,.001][j];
   m.vertex(.327-[0,0,.009,.017][j],.134+r*cos(tau*u),r*sin(tau*u),[brass,bronze,ebony,0x100808][j],1,tin)
 },true);
 for(const sign of [-1,1]){
   tube(T,m,[[.17,.05,.026],[.177,.062,.023],[.179,.101,.015],[.174,.164,.01],
     [.155,.225,.009],[.121,.272,.008],[.085,.297,.008],[.056,.297,.008]]
     .map(([x,y,r])=>[x*sign,y,0,r]),bronze,tin,14);
   for(const side of [-1,1]){
     const ax=.173*sign;
     m.grid(18,4,(u,v,i,j)=>{
       const r=[.02,.022,.021,.011,.001][j],a=u*tau;
       m.vertex(ax+r*cos(a),.073+r*sin(a),side*(.011+.018*v),j===1?edge:brass,1,tin)
     },true)
   }
 }
 const handle=[[-.096,.009,bronze],[-.089,.018,brass],[-.083,.019,edge],[-.078,.019,bronze],
   [-.076,.02,ebony],[-.062,.021,0x693528],[0,.018,0x50281a],[.062,.021,0x6e3b23],
   [.076,.02,ebony],[.078,.019,bronze],[.083,.019,edge],[.089,.018,brass],[.096,.009,bronze]];
 tube(T,m,handle.map(([x,r,c])=>[x,.297,0,r,c]),ebony,wood,24);
 const o=m.build();o.castShadow=o.receiveShadow=true;
 return o
}

function pottery(m,x,y,z,light){
 const clay=light?0xd8a561:0x8e4b31,body=light?0x236266:0x853620;
 const line=light?0x13383a:0x3a201b,cream=0xffe5b8;
 m.lathe(x,y,z,[[0,.002,ebony],[0,.038,ebony],[.003,.042,clay],[.006,.043,clay],[.01,.042,bronze],
   [.012,.041,clay],[.016,.042,clay],[.02,.044,line],[.023,.047,body],[.027,.049,body],
   [.034,.053,cream],[.036,.054,line],[.04,.055,body],[.047,.058,body],[.066,.063,body],
   [.074,.065,body],[.076,.0655,line],[.078,.066,cream],[.081,.0666,body],[.084,.067,line],
   [.087,.0674,body],[.094,.068,body],[.097,.0684,line],[.099,.069,cream],[.102,.0695,cream],
   [.104,.07,line],[.111,.071,clay],[.114,.072,cream],[.117,.071,cream],[.119,.069,cream],
   [.119,.067,clay],[.118,.065,cream],[.116,.064,cream],[.099,.063,cream],[.064,.057,clay],
   [.037,.047,clay],[.026,.033,bronze],[.025,.002,bronze]],62,glaze);
}

export function brassTray(T,board,metal){
 const m=counterMesh(T,board,metal);
 teaFurniture(m,tin,wood);
 m.lathe(.472,rim,.537,[[-.039,.003,ebony],[-.032,.447,bronze],[-.023,.462,bronze],
   [-.016,.476,brass],[.003,.476,edge],[.006,.473,edge],[.007,.469,brass],[.007,.463,bronze],
   [.004,.462,ebony],[.003,.456,brass],[0,.451,copper],[0,.436,bronze],[0,.422,brass],
   [0,.419,ebony],[0,.403,brass],[0,.401,bronze],[0,.387,copper],[0,.081,copper],
   [0,.075,bronze],[0,.069,edge],[0,.066,bronze],[0,.001,copper]],96,table);
 pottery(m,.59,rim,.785,false);
 m.lathe(.59,rim,.785,[[.1,.061,0x41210d],[.103,.063,0xd7822e],[.101,.058,0x612610],[.101,0,0x311008]],42,liquid);
 const tray=m.build();tray.castShadow=tray.receiveShadow=true;
 const cup=new T.Group();board.add(cup);cup.position.set(seat,rim+.004,front);
 const clay=counterMesh(T,cup,metal);
 pottery(clay,0,0,0,true);
 const wall=clay.build();wall.castShadow=wall.receiveShadow=true;
 const tea=counterMesh(T,cup,metal);
 // Raise the edge a little at the glazed wall. Mint leaves have a
 // central rib, serrations, and a curl at the tip.
 tea.lathe(0,0,0,[[.002,.064,0xc87518],[.001,.063,0xf3b74b],[0,.061,0x812e08],[0,.056,0x622007],
   [0,.049,0x511806],[0,.041,0x662009],[0,.017,0x73270a],[0,0,0x471405]],56,liquid);
 for(const [x,z,a,l,b] of [[-.032,.015,.812,.039,1],[-.019,-.028,-.19,.034,.87],[.026,.018,2.87,.024,.81],[.033,-.014,2.65,.016,.66]]){
   tea.grid(10,22,(u,v,i,j)=>{
     const w=u*2-1;
     const r=.298*l*w*Math.pow(sin(PI*v),.75)*(j%2?1:.825);
     const d=l*(v-.5);
     const curl=.0015+.00176*w*w+.0022*v*v+.0012*sin(4*v+6*a);
     tea.vertex(x+r*cos(a)-d*sin(a),curl,z+d*cos(a)+r*sin(a),i===5?0xa0a441:0x5f7b27,b*(.86+.18*sin(j*1.85)),leaf,u,v)
   })
 }
 const surface=tea.build();surface.receiveShadow=true;
 return {cup,surface}
}

export const finishes={tin,wood,glaze,table,leaf,liquid,hide};


// The sight glass runs from 28 to 73 percent of the bottle's height.
// Use the same turned body for the pump, the skiff and the tea tray.
export function flaskBody(T,material){
 const group=new T.Group(),m=counterMesh(T,group,material);
 const ink=0x062739,sky=0x1783ae,blue=0x0f547b,pale=0x91d6c9;
 m.lathe(0,0,0,[
   [0,.001,ebony],[0,.235,ebony],[.012,.258,bronze],[.022,.26,brass],[.032,.256,bronze],
   [.041,.253,ink],[.093,.253,ink],[.097,.259,brass],[.108,.256,bronze],[.111,.251,blue],
   [.129,.259,blue],[.169,.279,sky],[.23,.302,blue],[.272,.312,blue],
   [.308,.316,ink],[.318,.318,pale],[.331,.32,pale],[.339,.32,ink],[.346,.321,blue],
   [.372,.323,sky],[.477,.329,blue],[.573,.325,blue],[.607,.322,sky],
   [.616,.321,ink],[.62,.321,pale],[.638,.32,pale],[.645,.319,ink],
   [.658,.317,sky],[.69,.312,blue],[.731,.301,blue],[.753,.29,ink],[.766,.284,brass],
   [.778,.28,ink],[.825,.249,sky],[.872,.198,blue],[.899,.155,blue],[.913,.135,ink],
   [.929,.127,sky],[.942,.124,brass],[.961,.124,ink],[.98,.126,blue],[1.014,.128,blue],
   [1.044,.131,ink],[1.052,.156,bronze],[1.061,.16,brass],[1.069,.16,edge],
   [1.081,.157,bronze],[1.11,.158,brass],[1.12,.152,edge],[1.121,.12,ink],
   [1.114,.114,ink],[.952,.11,ebony],[.946,.001,0x0e1015]],40,glaze);
 // A leather carrying loop, doubled back and pinned on the shoulder.
 tube(T,m,[[-.121,1.017,0,.015],[-.175,1.038,0,.016],[-.27,1.047,0,.018],
   [-.356,1.014,0,.019],[-.39,.936,0,.019],[-.384,.865,0,.019],[-.356,.827,0,.018],
   [-.316,.806,0,.019],[-.261,.783,0,.018]],0x744333,hide,10);
 for(const s of [-1,1]){
   tube(T,m,[[.268,.026,ebony],[.283,.027,edge],[.297,.019,bronze],[.69,.019,bronze],
     [.704,.027,edge],[.721,.023,ebony]].map(([h,r,c])=>[s*.044,h,.323,r,c]),bronze,tin,10)
 }
 tube(T,m,[[0,.278,.316,.041],[0,.717,.316,.041]],0x122122,wood,12);
 const mesh=m.build();mesh.receiveShadow=mesh.castShadow=true;return mesh
}

import {lamp} from './civic.js';
import {subway} from './timesStreet.js';

const green=0x154032,black=0x12161a,steel=0x979b96,tile=0xd6cab4;

export function fortySecond(street,light,rig,signs){
 const {at,box,turn,bar}=rig,{x,z,run,width,length,count,depth}=subway;
 const w=width/2,d=run/count,h=depth/count;
 at(x,0,z);
 const name={bg:'#0e1016',color:'#fcfcf4',scale:.683,glow:1,weight:700};
 const line={bg:'#0e1016',color:'#ede6cf',scale:.742,glow:1,weight:500};
 // A shallow channel stops the sunken train entrance punching through
 // the street when seen in profile from either end of the block.
 box(0,-depth-.072,length*.5,width+.29,.151,length+.08,0x5a5550);
 for(let i=0;i<count;i++){
   const y=-h*(i+1);
   box(0,y-.109,(i+.5)*d,width+.06,.216,d+.002,0x6c6562);
   box(0,y,(i+1)*d-.039,width,.014,.058,0xa49376);
   for(let r=0;r<2;r++)box(0,y,(i+1)*d-.102-r*.029,width,.009,.016,0x302e2b)
 }
 box(0,-.081,0,width,.163,.161,0x675e56);
 box(0,.012,-.168,width,.021,.256,0xcaa549);
 for(let j=-15;j<=15;j++)for(let k=0;k<2;k++)box(j*.136,.027,-.102-.112*k,.049,.007,.052,0xe7bd64);
 for(const s of [-1,1]){
   const side=s*(w+.036);
   street.box(x+side,z+length/2,.14,length);
   box(side,-depth*.456,length/2,.202,depth+.261,length,0x303033);
   for(let j=0;j<22;j++){
     const u=(j+.5)*length/22;
     box(side-s*.099,-1.296,u,.049,2.619,length/22-.011,tile)
   }
   for(let j=0;j<13;j++)box(side-s*.131,-j*.201-.119,length*.5,.024,.008,length,steel);
   for(const [y,c] of [[-.1,green],[-.34,0x255247],[-.53,0xb8986a]])box(side-s*.136,y,length*.5,.043,.081,length,c);
   box(side,.153,length*.5,.137,.139,length,green);
   for(let j=0;j<=7;j++)box(side,.69,length*j/7,.085,1.297,.086,green);
   for(let j=0;j<59;j++)box(side,.685,length*(j+.5)/59,.026,1.076,.026,green);
   box(side,1.262,length*.5,.135,.119,length+.16,green);
   box(side,1.214,length*.5,.141,.016,length+.16,steel);
   for(const atZ of [0,run+.705,length]){
     turn(side,0,atZ,[[0,.181],[.196,.178],[.227,.123],[.643,.099],[1.287,.098],[1.33,.123],[1.383,.086]],green,8)
   }
   const rail=side-.243*s;
   for(let i=0;i<6;i++){
     const f=i/5;
     bar(rail,-depth*f+.23,f*run,rail,-depth*f+.834,f*run,.029,steel,6)
   }
   bar(rail,.836,-.17,rail,-depth+.832,run,.046,steel,8);
   bar(rail,-depth+.832,run,rail,-depth+.83,length-.628,.046,steel,8);
   turn(side,1.209,0,[[0,.107],[.561,.066],[.599,.173],[.726,.161]],green,9);
   turn(side,1.913,0,[[0,.113],[.067,.197],[.226,.221],[.329,.158],[.383,0]],lamp+0x40c598,12);
   box(side,2.044,0,.116,2.006,.123,green);
   signs.word('Times Square',x+side,1.47,z+3.29,s*Math.PI/2,2.997,.426,name);
   box(side-.045*s,1.47,3.29,.078,.49,3.046,black);
   for(let k=0;k<11;k++)box(side-.145*s,-depth*.5,length+k*.295,.051,depth-.59,.054,green)
 }
 // End wall, ticket machines and gates lead into the express passage.
 street.box(x,z+length+.03,width+.26,.325);
 box(0,-depth-.123,length+2.379,width+.226,.254,5.193,0x584f4c);
 box(0,-.233,length+2.336,width+.53,.217,5.045,0x292728);
 for(const s of [-1,1]){
   box(s*w,-1.442,length+2.358,.201,2.816,5.296,0x9a8f82);
   box(.952*s,-.416,length+1.852,.09,.069,3.774,lamp+0xfff2d3);
   light.source(x+1.113*s,-.566,z+length+1.48,1.18,.859,[0,0,0],null,[4.21,4.043,3.119])
 }
 // The opening looks through to the train. Carry the tunnel past the
 // carriage and recess the lit platform edge on this side of the track.
 box(0,-1.627,length+8.487,24,3.297,.249,0x1a2023);
 box(0,-depth-.341,length+6.257,24,.386,4.477,0x121212);
 // The far side stays visible through the carriage. Ribbed iron and
 // glazed mosaic sit at different depths behind the rails.
 for(let j=-19;j<=19;j++){
   box(j*.467,-1.585,length+8.342,.46,2.712,.062,j%6?0x998e71:0x706456)
 }
 for(const [y,h,c] of [[-.491,.146,green],[-.596,.04,0xa6804e],[-1.973,.234,green],[-2.42,.597,0x242930]]){
   box(0,y,length+8.297,18.472,h,.07,c)
 }
 for(let j=-4;j<=4;j++){
   box(j*3.706+1.853,-1.462,length+7.996,.161,2.993,.247,black);
   box(j*3.706+1.853,-1.466,length+7.862,.299,2.916,.065,0x325543);
   box(j*3.706,-.404,length+8.057,2.918,.074,.231,lamp+0xffefce)
 }
 for(const v of [5.163,6.641])box(0,-depth-.064,length+v,26,.155,.113,steel);
 for(let j=-1;j<=1;j++)signs.word('42 ST',x+j*3.706,-1.189,z+length+8.266,Math.PI,2.291,.787,
   {bg:'#123835',color:'#f6eedb',weight:700,font:'Georgia',glow:0,track:3,scale:.68});
 light.source(x,-.55,z+length+7.712,4.019,.741,[0,0,0],null,[5.07,4.71,3.82]);
 box(0,-.136,length+6.617,width+9,.12,4.38,0x111416);
 for(let j=0;j<8;j++){
   for(let k=-2;k<=2;k++)box(k*.858,-depth+.003,length+j*.543,.85,.013,.537,(j+k)%3?0x635854:0x726766)
 }
 box(0,-depth-.013,length+4.125,width,.072,.256,0xc9971d);
 box(0,-depth+.024,length+3.862,width,.021,.13,0xe8e3da);
 for(const s of [-1,1]){
   box(s*(w-.215),-1.374,length+3.665,.303,2.66,.412,green);
   box(s*(w-.215),-2.213,length+3.665,.341,.849,.448,black)
 }
 for(const i of [-1.5,-.5,.5,1.5]){
   const u=1.071*i;
   box(u,-depth+.086,length+.078,.312,.172,1.184,0x303031);
   box(u,-depth+.512,length+.078,.314,.839,1.189,steel);
   box(u,-depth+.983,length+.078,.335,.13,1.212,black);
   for(const s of [-1,1]){
     box(u+.149*s,-depth+.646,length+.076,.036,.738,1.129,0xb7b9b0);
     box(u,-depth+.519,length+.078+.596*s,.267,.747,.014,0x646b6b)
   }
   box(u,-depth+.684,length-.531,.238,.344,.023,black);
   box(u,-depth+.764,length-.545,.171,.088,.014,lamp+0x27bc8d);
   turn(u,-depth+1.046,length-.391,[[0,.112],[.012,.112],[.012,.084],[.017,.083,lamp+0x237584],[.017,0,0x23303a]],steel,12);
   if(i< -1)continue;
   bar(u,-depth+.695,length-.043,u-.211,-depth+.695,length-.043,.126,0x3c4444,12);
   for(let j=0;j<3;j++){
     const a=2*Math.PI*j/3;
     bar(u,-depth+.695,length-.043,u-.761,-depth+.695+.314*Math.cos(a),length-.043+.336*Math.sin(a),.034,steel,7)
   }
 }
 box(0,.58,length+.019,width+.491,1.575,.16,green);
 for(let i=-14;i<=14;i++)box(i*.156,.668,length-.086,.019,1.272,.071,0x204137);
 box(0,1.375,length+.019,width+.654,.103,.203,0x273732);
 box(0,-.437,length-.059,width+.073,.462,.171,black);
 signs.word('Flinders Street   •   Melbourne',x,-.435,z+length-.152,Math.PI,4.12,.398,line);
 box(0,3.327,0,width+.433,.879,.164,green);
 signs.word('Times Sq   42 St',x,3.326,z-.088,Math.PI,width+.296,.764,name);
 signs.word('Broadway   •   Seventh Avenue',x,3.326,z+.086,0,width+.296,.764,line);
 for(const s of [-1,1])bar(s*w,2.113,0,s*(w-.843),2.941,0,.048,green,7);
 box(0,2.884,0,width-.179,.036,.159,lamp+0xffead8);
 light.source(x,2.699,z,3.219,.658,[0,0,0],null,[4.851,4.647,4.3]);
 at(0,0,0)
}

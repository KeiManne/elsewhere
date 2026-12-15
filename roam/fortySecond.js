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
 box(0,-1.415,length+8.487,width+15,2.462,.18,0x1a2023);
 box(0,-.136,length+6.617,width+9,.12,4.38,0x111416);
 box(0,-depth-.013,length+4.125,width,.072,.256,0xc9971d);
 box(0,-depth+.024,length+3.862,width,.021,.13,0xe8e3da);
 for(const s of [-1,1]){
   box(s*(w-.215),-1.374,length+3.665,.303,2.66,.412,green);
   box(s*(w-.215),-2.213,length+3.665,.341,.849,.448,black)
 }
 for(const i of [-1.5,-.5,.5,1.5]){
   const u=1.071*i;
   box(u,-depth+.499,length+.078,.314,.997,1.189,steel);
   box(u,-depth+.996,length+.078,.335,.103,1.24,black);
   box(u,-depth+.851,length-.53,.209,.113,.024,lamp+0x2be7a5);
   if(i> -1)for(let j=0;j<3;j++){
     const a=2*Math.PI*j/3;
     bar(u,-depth+.695,length-.043,u-.761,-depth+.695+.314*Math.cos(a),length-.043+.336*Math.sin(a),.034,steel,7)
   }
 }
 box(0,.58,length+.019,width+.491,1.575,.16,green);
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

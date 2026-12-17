// The deck faces the cook. The cover is propped behind the playing LP
// for the stools, where a customer can see it over the platter.
const {sin,cos,PI}=Math;
const x=-.194,y=1.068,z=-5.518;
const black=0x151419,bronze=0xb28249,chrome=0xc3bcb1;
const stand=-.238,angle=-.265,back=-5.694;
export const votives=[[-.389,.061],[-.31,.079],[-.23,.057]];

export function deck(stock,room,light,sources){
 const {box,bar,turn}=stock;
 // Shock feet, lower wood case, felt, brushed top plate and the
 // polished lip of the platter. The record itself is a smooth disc.
 for(const s of [-1,1])for(const t of [-1,1]){
   const a=x+.181*s,b=z+.109*t;
   turn(a,y,b,[[0,.026],[.016,.027],[.019,.023,chrome],[.026,.023]],black,14)
 }
 room.box(x,y+.045,z,.437,.041,.344,0x53301f);
 box(x,y+.066,z,.439,.01,.346,0x1c1818);
 box(x,y+.076,z,.437,.011,.344,0x574b43);
 box(x,y+.082,z,.434,.002,.341,0x958b7e);
 for(const a of [-.205,.205])for(const b of [-.158,.158]){
   turn(x+a,y+.083,z+b,[[0,.003],[.001,.003],[.001,0]],0x2b201f,10)
 }
 const cx=x+.044;
 turn(cx,y+.082,z,[[0,.151],[.007,.156],[.009,.156,chrome],[.017,.154],[.018,.156,chrome],[.02,.153],[.02,0]],black,68);
 for(let i=0;i<144;i++){
   const a=i*PI/72;
   box(cx+.155*sin(a),y+.095,z+.155*cos(a),.0031,.005,.001,0xab9e89,a)
 }
 // Recessed start switch, red cue lamp, speed trim and tone arm.
 box(x-.171,y+.083,z-.141,.047,.007,.026,black);
 box(x-.171,y+.087,z-.141,.043,.003,.021,chrome);
 box(x-.156,y+.089,z-.141,.003,.001,.014,0x514e4d);
 light.oval(x-.168,y+.09,z-.117,.004,.002,.002,0xff1209);
 box(x-.185,y+.085,z-.039,.012,.004,.108,black);
 box(x-.185,y+.09,z-.043,.025,.008,.009,chrome);
 for(let i=0;i<21;i++)box(x-.173,y+.083,z-.089+i*.005,i%5?.004:.009,.001,.0009,black);
 turn(x-.154,y+.083,z+.097,[[0,.05],[.009,.049],[.012,.043,chrome],[.016,.042],[.017,.036,bronze],
   [.022,.034],[.036,.031],[.037,.025,chrome],[.042,.022],[.043,0]],black,36);
 for(const s of [-1,1])bar(x-.154+s*.018,y+.117,z+.097,x-.154+s*.018,y+.139,z+.097,.004,chrome,8);
 bar(x-.171,y+.136,z+.142,x-.09,y+.129,z-.068,.0048,chrome,16);
 bar(x-.173,y+.137,z+.147,x-.16,y+.136,z+.111,.018,0x28262a,24);
 bar(x-.09,y+.129,z-.068,x-.064,y+.12,z-.093,.004,chrome,12);
 box(x-.063,y+.12,z-.092,.014,.008,.027,black,-.782);
 box(x-.061,y+.113,z-.096,.012,.009,.019,0xd5732f,-.782);
 bar(x-.061,y+.112,z-.094,x-.06,y+.106,z-.096,.0007,chrome);
 bar(cx,y+.095,z,cx,y+.114,z,.0038,chrome,14);
 // Sleeve, oak lip and paper inner peeking out of the open side.
 box(stand,y+.171,back-.002,.316,.316,.005,0xc3986c,angle);
 box(stand+.009,y+.173,back-.001,.314,.303,.002,0xe3d6bc,angle);
 box(stand,y+.012,back,.323,.022,.025,0x512818,angle);
 // Used wax collects under the slightly tilted wicks.
 for(const [a,h] of votives){
   const b=-5.279+(h-.06)*.527;
   turn(a,y,b,[[0,.028],[.003,.031],[.009,.031,0xd69749],[h-.016,.03,0xffcb74],[h-.006,.03,0xffdc8b],
     [h,.029,0xffe7a1],[h-.003,.024,0xffd184],[h-.006,0,0xfbc47b]],bronze,22);
   bar(a,y+h-.007,b,a+.002,y+h+.006,b,.0014,black);
   light.oval(a+.002,y+h+.009,b,.0041,.009,.0041,0xffa02c);
   light.oval(a+.003,y+h+.016,b,.0027,.006,.0027,0xffe675);
   sources.push(a,y+h+.045,b,.048,.019,.004)
 }
}

export function vinyl(m,food){
 // The sleeve shares its paper and ink with the two-sided counter
 // material. Keep the open top edge just clear of the record.
 m.grid(9,9,(u,v)=>{
   const a=(u-.5)*.314;
   m.vertex(stand+a*cos(angle),y+.014+.314*v,back+.001-a*sin(angle),0xffffff,
     .87+.117*v-.331*(1-v)**6,food.sleeve,u,v)
 });
 const c=0x14141a;
 m.lathe(x+.044,y+.102,z,[[0,.149,c],[.001,.15,c],[.002,.15,c],[.0023,.145,c],
   [.002,.051,c],[.0026,.049,c],[.003,0,c]],96,food.record)
}

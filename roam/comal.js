// The meat, grill and stack of tortillas are visible from the pass.
// Keep the housings in the room bake and the little fittings in the
// existing counter batches.
const {PI,sin,cos}=Math,tau=PI*2;
const coal=0x241b18,soot=0x493b35,silver=0xbfb9ad,cream=0xffedd1;
const pit=-1.931,shaft=-7.895;

export function grill(rack,cook,fire,fittings,sources){
 const {bar,turn,box}=fittings;
 // Two radiant elements behind a vertical spit. Double edges around
 // the enamel pan catch light from the hot side.
 rack.box(pit,1.067,shaft,.815,.139,.659,0x837f7c);
 rack.box(pit,1.163,-8.153,.799,.346,.12,0x4e4641);
 rack.box(pit,1.479,-8.232,.808,.748,.114,0x655855);
 rack.box(pit,1.849,-8.066,.841,.06,.464,0x777472);
 rack.box(pit,1.873,-7.913,.134,.082,.153,silver);
 for(const s of [-1,1]){
   rack.box(pit+s*.383,1.476,-8.089,.054,.694,.259,0x958475,0,-s*.229);
   const x=pit+.196*s;
   cook.box(x,1.492,-8.149,.329,.627,.043,coal);
   for(let n=0;n<3;n++){
     const y=1.292+n*.207;
     fire.box(x,y,-8.119,.307,.182,.016,0xf95419);
     for(let i=-5;i<=5;i++)box(x,y+.016*i,-8.108,.303,.004,.005,i%2?0x782607:0xaa3311);
     for(let i=-3;i<=3;i++)box(x+.044*i,y,-8.103,.004,.19,.007,soot)
   }
   for(let j=-2;j<=2;j++)box(pit+s*.361,1.479+j*.148,-7.944,.009,.009,.007,silver)
 }
 sources.push(pit,1.512,-7.996,.342,.068,.014,pit+.238,1.423,-7.938,.151,.032,.004);
 bar(pit,1.139,shaft,pit,1.862,shaft,.012,silver,12);
 turn(pit,1.134,shaft,[[0,.257],[.035,.253],[.038,.251,silver],[.032,.246],[.005,.241],[.004,0,soot]],0x9a938b,36);
 for(let j=0;j<3;j++){
   const x=pit-.314+.131*j;
   bar(x,1.071,-7.57,x,1.071,-7.543,.031,silver,20);
   bar(x,1.071,-7.541,x,1.071,-7.522,.025,coal,20);
   box(x,1.087,-7.521,.003,.014,.003,cream)
 }
 // Shallow iron plancha, a splash rail, drain and turned gas knobs.
 cook.box(1.425,1.03,-7.995,2.695,.072,.737,coal);
 rack.box(1.418,1.182,-8.283,2.669,.225,.051,0x706864);
 for(let i=0;i<28;i++)box(.134+.094*i,1.204,-8.256,.061,.069,.002,0x352c2a);
 for(let i=0;i<28;i++)box(1.622+.04*i,1.076,-7.985,.016,.021,.603,0x594e46);
 for(let i=0;i<8;i++){
   const x=.192+.352*i;
   bar(x,.925,-7.615,x,.925,-7.574,.039,soot,18);
   bar(x,.925,-7.571,x,.925,-7.544,.032,coal,16);
   bar(x,.925,-7.544,x+.011*sin(13*i),.948,-7.543,.0023,cream)
 }
 for(const x of [.084,1.594,2.751])rack.box(x,1.114,-8.001,.014,.114,.671,0xa7a299);
 const steel=0x85817e;
 for(const [x,z,r] of [[.716,-7.936,.182],[1.163,-7.916,.15],[-1.23,-7.965,.158]]){
   const y=x<0?.992:1.065,h=x<0?.164:.053;
   turn(x,y,z,[[0,r*.77],[.01,r*.85],[h-.009,r],[h-.004,r+.003,steel],[h,r,silver],
     [h-.003,r-.004,coal],[.014,r*.792,soot],[.011,0,coal]],x<0?steel:0x392422,32);
   const s=x===.716?-1:1;
   bar(x+.044*s,y+h-.018,z+.79*r,x+.118*s,y+h+.033,z+1.23*r,.018,steel);
   bar(x+.116*s,y+h+.029,z+1.19*r,x+.232*s,y+h+.064,z+1.89*r,.017,coal,10);
   for(let i=0;i<36;i++){
     const d=r*(.17+.59*(i%11)/11);
     cook.oval(x+d*cos(i*3.738),y+.024+.017*sin(i*.39)**2,z+d*sin(i*3.738),.025,.018,.031,
       [0x883115,0xc75823,0x542619,0xb36b25,0xf4c375][i%5],.34*i,i)
   }
 }
 // Stacked bowls, wire basket and the utensil pot beside the grill.
 for(let i=0;i<6;i++)turn(-.826,.993+i*.031,-8.055,[[0,.052],[.033,.087],[.058,.103],[.062,.101,silver],[.058,.096],[.008,0,soot]],steel,24);
 turn(-.403,.993,-7.966,[[0,.067],[.002,.073],[.197,.084],[.201,.087,silver],[.205,.08],[.137,.071,coal],[.132,0,coal]],0x696664,24);
 for(let i=0;i<6;i++){
   const x=-.404+.048*sin(i*6.93),z=-7.966+.048*cos(i*6.93);
   const a=x+.058*sin(i*6.93),b=1.247+.099*(1+cos(13.849*i))/2;
   bar(x,1.118,z,a,b,z,.008,silver);
   bar(a,b,z,a+.036*sin(i*6.93),b+.091,z,.013,i%3?coal:0x905331)
 }
 for(let i=0;i<2;i++){
   const x=1.741+.857*i;
   for(let j=0;j<3;j++)turn(x,1.085+.005*j,-8.113,[[0,.076],[.004,.081],[.005,0]],j===2?0xe7b463:0xa36d34,21)
 }
 // Charred onion rings, seared mushrooms and ember glow along the hot plancha.
 fire.box(2.14,1.064,-7.94,.78,.006,.12,0xd84714);
 for(let i=0;i<14;i++){
   const px=1.92+(i%5)*.11+.025*sin(i*7.1),pz=-7.88-.075*Math.floor(i/5)+.018*cos(i*9.3);
   cook.oval(px,1.086,pz,.024,.012,.028,[0x6b3a1f,0x8d4924,0xdfae5b,0x522918][i%4],.4*i,i)
 }
}

export function squeezeBottles(stock){
 const {turn,bar}=stock;
 const tops=[0xb33713,0xedc458,0x95340d,0xefe3c2,0x7b752d];
 for(let i=0;i<5;i++){
   const x=-2.178+i*.099,z=-6.125+.075*sin(i*11.23),y=1.011;
   const c=tops[i],h=.149+.017*sin(13.961*i),fill=h*(.57+.41*sin(i*13.368));
   turn(x,y,z,[[0,.034],[.003,.042],[.009,.043],[fill,.043],[fill+.005,.043,c],
     [h-.011,.042,0xe6d4ad],[h,.037,0xf1dfb7],[h+.003,.025,cream],[h+.006,.027,coal],
     [h+.02,.027,coal],[h+.022,.022,0x4b3b31],[h+.022,.012,coal],[h+.029,.01,cream],
     [h+.067,.003,0xe8debd],[h+.067,0,soot]],c,28);
   for(let j=0;j<22;j++){
     const a=x+.026*cos(j/11*PI),b=z+.026*sin(j/11*PI);
     bar(a,y+h+.006,b,a,y+h+.018,b,.00144,0x564542,4)
   }
 }
 // The towel and a narrow stack of clean red trays.
 for(let j=0;j<6;j++){
   turn(-2.533,1.01+.016*j,-5.975,[[0,.089],[.005,.106],[.021,.138],[.024,.14,0xfa4524],[.024,.136],[.005,0]],0xbe2518,28)
 }
 for(let j=0;j<4;j++){
   stock.box(-1.797,1.016+.011*j,-5.842,.257,.012,.149,0xd6c7b5,.054*j);
   stock.box(-1.882,1.0215+.011*j,-5.837,.009,.002,.146,0x9b3119,.054*j)
 }
}

// The tip of the spoon stays in the pan. Both hands are driven by
// points on the utensils, in metres from the front edge of the grill.
export function utensils(ware,pan){
 const {bar,turn}=ware;
 if(pan){
   turn(0,0,0,[[0,.018],[.005,.029],[.012,.033],[.013,.03],[.004,0,soot]],silver,14,1.27);
   bar(0,.009,.017,0,.016,.21,.007,silver,8);
   bar(0,.016,.198,0,.02,.411,.013,0x652911,10,.019);
   for(let i=0;i<3;i++)bar(0,.016,.201+.011*i,0,.016,.206+.011*i,.014,0x9e8664);
   bar(0,.02,.404,0,.02,.411,.019,0x3d1e11)
 }else{
   for(let i=-5;i<=5;i++){
     const x=i*.037;
     bar(x,0,-.125,x,0,.125,.0022,silver,4);
     for(const s of [-1,1])bar(x,0,.125*s,x,.075,.134*s,.0021,silver,4)
   }
   for(let j=-3;j<=3;j++)bar(-.185,0,.04*j,.185,0,.04*j,.0024,0x827b75);
   for(const s of [-1,1]){
     for(let k=0;k<3;k++)bar(-.188,.071-.023*k,s*.134,.188,.071-.023*k,s*.134,.0026,silver);
     bar(s*.187,.071,.134,s*.187,.071,-.134,.0026,silver);
     bar(s*.144,.069,.134,s*.147,.085,.172,.006,silver);
     bar(s*.147,.085,.172,s*.147,.093,.249,.014,coal,9)
   }
   for(let j=-4;j<=4;j++){
     const x=.037*j;
     bar(x,.028,-.104,x-.005,.022,.092,.019,j%3===0?0x91331a:0xc17c29,7,.013);
     for(let k=0;k<5;k++)bar(x,.028,k*.036-.083,x-.002,.027,k*.036-.077,.0197,0x682119)
   }
 }
 return ware.finish()
}

// The changing diameter and broken edge of each slice leave little
// pockets of shade. Leave a notch where the blade has just passed.
export function pastor(m,food){
 const slices=29;
 m.grid(41,slices*4,(u,v,i,j)=>{
   const a=tau*u,k=Math.floor(j/4),b=j%4;
   const r=.097+.123*sin(v*1.882+.137);
   const t=r*(.941+.032*sin(7*a+v)+.016*cos(27*a+j*.071)+.032*sin(k*15.24)-.141*cos(a+.527)**24);
   const d=t*(b===0?.918:b===1?.972:1);
   const y=1.193+v*.476+.011*sin(3*a+v*.99)+.0044*sin(9*a+v*7);
   m.vertex(pit+d*sin(a),y,shaft+d*cos(a),0xffffff,
     (b===0?.26:b===1?.62:1.24)*(.65+.376*sin(31*a+k)),food.pork,u,.05+v*.82)
 });
 m.lathe(pit,1.646,shaft,[[0,.209,0x73320d],[.032,.128,0xbf611e],[.036,.081,0x79320d],
   [.062,.091,0xe8a836],[.12,.088,0xd78426],[.131,.067,0xc79334],[.133,0,0xa25112]],26,food.pineapple)
}

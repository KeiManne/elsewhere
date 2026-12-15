import {lamp} from './civic.js';

const {PI,sin,cos}=Math;
const steel=0x838282,stone=0x85817b,iron=0x303233,black=0x151619;
const red=0xad2928,ochre=0xeda829;

function monuments(rig,street,signs,light){
 const {at,box,bar,turn}=rig;
 // The two static bronzes read first as silhouettes. The northern
 // memorial sits against a stone cross between the plaza and the steps.
 for(const [x,z,north] of [[-19.69,-114.27,true],[-19.49,-86.841,false]]){
   const plinth=north?1.734:1.42;
   street.box(x,z,2.84,2.39);rig.pad(x,z,2.814,2.389);
   at(x,0,z);
   box(0,.114,0,2.834,.229,2.381,stone);
   box(0,.394,0,2.358,.351,1.943,0x61605c);
   box(0,.516+plinth*.5,0,1.706,plinth,1.639,0x96928d);
   box(0,plinth+.512,0,1.846,.161,1.718,0x635e56);
   box(0,1.235,.844,1.208,.742,.063,0x47382a);
   signs.word(north?'FATHER DUFFY':'GEORGE M. COHAN',x,1.269,z+.88,0,1.106,.168,
     {bg:'#47382a',color:'#cebb86',glow:0,weight:500,font:'Georgia'});
   if(north){
     box(0,3.295,-.751,1.048,5.742,.62,0x696760);
     box(0,4.914,-.754,2.574,.773,.616,0x696760);
     for(let i=0;i<32;i++){
       const a=2*PI/32*i,b=a+2*PI/32;
       bar(.957*cos(a),4.914+.957*sin(a),-.732,.957*cos(b),4.914+.957*sin(b),-.732,.166,0x6f6c64,8)
     }
   }
   const B=north?0x47534b:0x3f3934;
   const shoe=0x302e28;
   at(x,plinth+.584,z+.116);
   box(0,.062,0,1.167,.125,.866,0x353732);
   for(const s of [-1,1]){
     const v=s>0?.118:0;
     turn(.184*s,.166,.067+v,[[-.053,.106],[.039,.124],[.147,.071],[.174,0]],shoe,8,1.91);
     bar(.184*s,.226,v,.167*s,1.453,-.063,.093,B,9,.171);
     bar(.164*s,.563,v*.83,.174*s,.816,v*.74,.117,B,7,.154)
   }
   turn(0,0,0,[[north?.618:1.131,.43],[1.156,.324],[1.341,.318],[1.544,.277],[1.971,.395],[2.067,.269],[2.096,.121],[2.134,0]],B,13,.728);
   turn(0,0,.034,[[2.01,.104],[2.142,.108],[2.19,.153],[2.336,.163],[2.447,.131],[2.482,.091],[2.484,0]],B,9,1.165);
   turn(0,2.419,.019,[[0,.174],[.044,.195],[.094,.131],[.11,.0]],shoe,11);
   bar(-.32,1.916,0,-.41,1.577,.077,.134,B,9,.107);
   bar(-.41,1.577,.077,-.267,1.364,.177,.112,B,8,.076);
   bar(.33,1.94,.027,.404,1.564,.049,.142,B,9,.117);
   bar(.404,1.564,.049,north?.3:.519,north?1.327:1.186,.235,.114,B,9,.078);
   for(const s of [-1,1]){
     bar(s*.232,2.022,.128,.069*s,1.536,.219,.061,B);
     bar(s*.15,1.336,.189,.236*s,north?.652:1.185,.238,.038,B)
   }
   if(!north)turn(.562,1.159,.252,[[-.19,.159],[-.11,.171],[0,.174],[.024,.245],[.063,.214],[.065,0]],shoe,10);
   light.source(x+.226,.238,z+1.19,1.19,.862,[0,0,0],null,[7.61,5.71,3.98])
 }
 at(0,0,0)
}

function bench(rig,street,x,z,l,a,ink=0x625f5a){
 const {at,box}=rig;
 at(x,0,z,a);rig.pad(x,z,1.017,l-.264,a);
 for(let i=.431;i<l;i+=.624)street.post(x+sin(a)*(i-l*.5),z+cos(a)*(i-l*.5),.584);
 const num=Math.ceil(l/2.24),span=l/num;
 box(0,.219,0,.958,.438,l-.23,0x242323);
 for(let i=0;i<num;i++){
   const u=-l/2+(i+.5)*span;
   box(0,.346,u,1.202,.319,span-.014,ink);
   box(0,.491,u,1.183,.062,span-.016,0x858080);
   for(const s of [-1,1]){
     box(.517*s,.184,u,.033,.025,span-.007,lamp+0xffeaba);
     box(.533*s,.166,u,.117,.017,span-.003,stone)
   }
 }
}

// Surveyed plazas have different widths on the two sides of 45th.
function furniture(rig,street,signs){
 const {at,box,bar,turn}=rig;
 for(const pos of [[-9.682,-119,10.15,0],[-24.92,-104,8.36,-.253],[-41.54,-103.6,9.68,.255],
   [-12.13,-48.167,10.6,-.114],[-25.62,-30.73,7.82,.227],[-17.56,-14.03,9.317,.021],
   [8.916,36,9.65,0],[17.83,54.67,8.345,.203],[11.98,117.11,12.443,.097],[24.56,139.33,12.98,.174],
   [23.164,181.66,7.46,.237],[43.66,203.79,10.186,.282],[51.51,222,8.641,.281]])bench(rig,street,...pos);
 // Paired waste and recycling bins, with a recessed opening and a metal cap.
 for(const [x,z] of [[-7.18,-100],[-9.13,-131],[-9.66,-48.76],[-14.098,-8.794],[9.878,21.8],
   [8.43,69.51],[10.048,99.52],[10.445,138.614],[13.21,179.452],[32.36,208.29],[48.44,197.277]]){
   const a=x>0?PI/2:-PI/2;
   at(x,0,z,a);street.box(x,z,.912,1.68);rig.pad(x,z,1.466,.597,a);
   for(const s of [-1,1]){
     const u=s*.372;
     box(u,.524,0,.704,1.036,.62,0x343639);
     box(u,1.037,0,.71,.038,.657,steel);
     box(u,.344,.327,.642,.526,.045,s<0?0x24282c:0x224562);
     box(u,.847,.34,.56,.221,.054,black);
     box(u,.776,.348,.491,.064,.052,0x7f7c73);
     signs.word(s>0?'CANS  +  BOTTLES':'LITTER',x+sin(a)*.361,.607,z-sin(a)*u,a,.52,.085,
       {bg:s<0?'#24282c':'#224562',glow:0,scale:.666})
   }
 }
 // Moveable folding seats and café tables. Their feet sit on the
 // paving, with two cross braces under each seat.
 for(const [x,z] of [[-34.438,-109],[-34.23,-106],[-29.323,-99.11],[-29.368,-96.06],[-24.33,-48.3],
   [-21.985,-45.33],[15.765,59.81],[16.107,62.37],[23.912,107.87],[25.63,111.06],[24.07,113.62],
   [41.484,182.08],[42.702,185.77],[44.261,189.607],[48.313,207.966],[46.713,210.284]]){
   const ink=x<0?red:x>28?ochre:0x4c8061;
   at(x,0,z);street.post(x,z,.464);rig.pad(x,z,.49,.49,0,.466);
   turn(0,0,0,[[0,.217],[.035,.222],[.081,.048],[.681,.039],[.71,.301],[.742,.319],[.747,.0]],ink,12);
   for(const a of [.19+z,2.49+z,4.447+z]){
     const X=x+.827*sin(a),Z=z+.827*cos(a);
     at(X,0,Z,a);street.post(X,Z,.293);rig.pad(X,Z,.358,.351,a,.387);
     for(const s of [-1,1]){
       bar(.185*s,.011,-.212,.185*s,.47,.227,.021,ink,5);
       bar(.184*s,.013,.212,.184*s,.47,-.209,.021,ink,5);
       bar(.185*s,.441,.206,.185*s,.916,.29,.018,ink,5)
     }
     for(let i=-1;i<2;i++){
       box(0,.449,.132*i,.433,.023,.124,ink);
       box(0,.803+.082*i,.284+i*.013,.465,.066,.025,ink)
     }
   }
 }
 for(const [x,z,a] of [[13.74,66.922,-.238],[-15.362,-38.02,.008],[13.685,179.343,-.27],[-36.96,-118.93,1.839],[21.14,149.14,-.19]]){
   at(x,0,z,a);street.post(x,z,.324);
   turn(0,0,0,[[0,.299],[.481,.263],[.581,.148],[1.566,.173],[2.436,.198],[2.604,.195],[2.697,.231],[2.795,.173],[2.911,.0]],0x19232a,8,.682);
   box(0,1.66,.099,.253,1.038,.166,0x222025);
   box(0,1.636,.189,.21,.399,.025,lamp+0xc2eeff);
   box(0,2.328,.126,.297,.287,.112,0x2b4f7c);
   box(0,.358,0,.554,.075,.263,steel)
 }
 at(0,0,0)
}

function safety(rig,street,light){
 const {at,box,bar,turn}=rig;
 // A metal sleeve and a reflected band at knee height on the kerb edge.
 function pin(x,z){
   if(street.blocked(x,z)||!street.under(x,z))return;
   at(x,0,z);street.post(x,z,.106);
   turn(0,0,0,[[0,.141],[.05,.135],[.076,.104],[.681,.099],[.688,.101],[.769,.101,0x9b8c77],
     [.784,.099],[.973,.103],[.984,.091],[.994,0]],steel,7)
 }
 for(const [x,z,u,v] of [[-6.624,-139,-6.25,-88],[-7,-62,-7,-52],[-11.685,-37,-12.278,-9],
    [8.512,21,7.65,67],[8.736,102,9.008,149],[10.131,179,9.383,201],[-8.196,178,-8.193,225]]){
   const n=Math.round((v-z)/1.84);
   for(let j=0;j<=n;j++)if(j%9!==4&&j%9!==5)pin(x+(u-x)*j/n,z+(v-z)*j/n)
 }
 // Line up the gaps with the plaza footpaths on each block. The path
 // through the chairs on the west side is well east of the kerb's end.
 for(const [z,l,r,gap] of [[-147.63,-49,-28.9,-44],[-82.73,-36,-22,-31],
   [-65.28,-31,-13,-20.5],[-3.69,-22,-12,-19.4],[13.617,9,18,12],
   [77.16,14,26,19],[92.816,15,30,20],[157.603,14,39,18.6],[172.26,12,49.6,18.6],[239.78,32,54,37]]){
   for(let u=l;u<r;u+=1.938)if(Math.abs(u-gap)>1.93)pin(u,z)
 }
 for(const [x,z] of [[-8.3,-108.178],[-11.986,-28.452],[-10.84,52.64],[8.757,41.032],[9.145,121.44],
   [8.94,191.03],[9.335,222.997],[-8.722,201.11],[-8.692,141.237],[-9.621,115.214],[10.713,-104.52]]){
   at(x,0,z);street.post(x,z,.17);
   turn(0,0,0,[[0,.157],[.32,.119],[.44,.072],[7.661,.044],[7.74,.05]],iron,8);
   const d=x>0?-1:1;
   bar(0,7.529,0,1.544*d,7.927,0,.041,steel);
   bar(0,7.167,0,1.1*d,7.761,0,.033,steel);
   box(1.54*d,7.863,0,.778,.144,.324,steel);
   box(1.54*d,7.783,0,.581,.033,.267,lamp+0xffe8b5);
   light.source(x+1.544*d,7.614,z,1.954,1.37,[0,0,0],null,[16.11,12.87,8.591]);
   box(.46*d,4.722,0,.862,2.132,.036,z<0?0x692232:0x192f59);
   bar(0,5.816,0,.916*d,5.816,0,.026,iron,5);
   bar(0,3.631,0,.916*d,3.631,0,.026,iron,5)
 }
 at(0,0,0)
}

export function* broadwayPlaza(rig,street,light,signs){
 monuments(rig,street,signs,light);yield;
 furniture(rig,street,signs);
 safety(rig,street,light)
}

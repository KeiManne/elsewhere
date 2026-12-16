// One Light, in picture order. Repeated visits supply only ordinary player saves.
const drive=()=>key('KeyW');
const desert=()=>{press('R');step(6);key('KeyW')};
const orbit=()=>click('#launch');
const quarters=()=>{
 for(const [code,t] of [['S',192],['D',294],['W',69],['D',108]]){
   key('Key'+code);skip(t);key('Key'+code,false);skip(20)
 }
 step(6);test(prompted().includes('Tove'),'bunks '+prompted());press('E')
};
const page={go:'liner',setup:quarters,roll:0};
const reading={...page,flags:{'km.talk.Tove.I wrote a poem':'1'}};
const marks=['altima','valley-block','circuit-box','liner-blade'];
const evening={go:'house',porch:true,save:[...marks,'coordinates']};
const redSteps={go:'dunes',save:['water-errand','water-flask'],setup:()=>{
 press('R');step(5);press('A',22);step(44);
 key('KeyW');skip(539);step(26);key('KeyW',false);click('#switch');step(29);
 test(prompted().includes('Give Ama'),'flask '+prompted());press('E')
}};
const ferry=()=>{
 pan(304,-47);step(82);press('W',106);step(20);
 test(prompted().includes('Fastlane'),'doors');press('E');until(()=>prompted().startsWith('Go downstairs'),530);
 step(58);pan(-123);press('W',82);pan(327);press('W',180);pan(327,44);
 test(prompted().includes('paper ferry'),'fan');click('#interact');step(280);click('#reply');
 until(()=>prompted().includes('Start the fan'),120);step(116);click('#interact')
};
const crest=()=>{
 const up=n=>{key('ArrowUp');skip(n);key('ArrowUp',false);skip(20)};
 press('X',39);step(20);up(50);press('D',18);step(20);up(32);
 pan(150);test(prompted().includes('Yui'),'Yui');click('#interact');step(25);click('#reply');step(32);
 pan(-150);press('A',18);step(20);up(285);press('F');step(36);
 pan(449,79);up(52);press('G');step(20);
 test(JSON.parse(localStorage.getItem('km.valley.v1')).some(([i,b])=>i===40847&&b===15),'springboard '+localStorage.getItem('km.valley.v1'));
 pan(0,-66);press('V');key('KeyW')
};
const jump={go:'valley',setup:crest,roll:1,during:i=>{
 if(i===7)key('Space');if(i===100){key('Space',false);key('KeyW',false)}
}};
const envelope=()=>{
 for(const [code,n] of [['S',192],['D',107],['S',22]]){
   key('Key'+code);skip(n);key('Key'+code,false);skip(25)
 }
 pan(-1122);step(24);test(prompted().includes('postcard'),'card');press('E')
};
const stamp={go:'liner',setup:envelope,roll:16};
const delivery={go:'house',save:[...marks,'liner-sent','coordinates']};
const flame=()=>{
 press('A',53);step(33);press('W',90);step(31);
 test(prompted().includes('Sit at the counter'),'counter');press('E');
 until(()=>!$('.supper').hidden,280);skip(180);click('.supper button');step(3)
};
const ringside=()=>{key('KeyW');until(()=>prompted().includes('Spar'),120);key('KeyW',false);step(4);press('E')};
const flag=()=>{
 key('KeyW');skip(215);
 let left=1680;
 while(left-->0&&prompted()!=='Race again'){
   if($('#racehud .effect').textContent.startsWith('Tap ')){key('Space');skip(2);key('Space',false)}
   else if(prompted())press('E');
   skip(3)
 }
 test(left>0,'finish')
};
const away={go:'dunes',save:[...marks,'coordinates'],setup:()=>{land();skip(389);press('V');key('KeyW')}};

const fox={go:'valley',flags:{'km.yui.gift':'yes'},save:['vale-bell','grove-fox'],
  setup:()=>{press('D',18);step(20);press('W',82);step(20);pan(150);test(prompted().includes('Yui'),'grove');click('#interact');step(1);test($('#subtitles span').textContent.includes('listen'),'fox '+$('#subtitles').textContent)}};

const ford={
  setup:()=>{press('D',49);step(17);press('W',50);step(22);press('K',13);step(23)},during:i=>{if(i===18)key('KeyX');if(i===63)key('KeyX',false)},roll:5};


const launchBike=()=>{click('#garage .ride button:last-child');key('KeyW');skip(1176)};
const trick=i=>{if($('#racehud .effect').textContent.startsWith('Tap '))key('Space');else if(i>60)key('Space',false)};
const control=()=>{click('#bag');click('[data-item=shuttle]');click('.inspect .action');step(12);test(prompted().includes('End flight'),'test flight')};


module.exports=[
 {...page,name:'foilstudy',seconds:2.53,roll:4,samples:24,
  lens:t=>({loc:[42.549-.568*t,7.702+.071*t,34.366-.262*t],aim:[43.196-.062*t,7.347-.08*t,34.788-.114*t],focus:.859+.483*t,iris:.026,fov:25.117-2.73*t})},
 {...page,name:'orbitpage',seconds:6.13,roll:1,samples:24,
  lens:t=>({loc:[41.097+.21*t,8.142+.064*t,35.004-.361*t],aim:[43.547-.118*t,7.863+.137*t,34.883-.198*t],fov:29.998-6.062*t,focus:2.552-.256*t,iris:.034})},
 {...evening,name:'reading',seconds:3.14,roll:7,
  lens:t=>({loc:[-144.8-2.34*t,14.586-.23*t,117.53-4.842*t],aim:[-146.785+.225*t,14.427+.545*t,122.456],focus:6.24+3.041*t,fov:27+3.7*t})},
 {...evening,name:'sliver',seconds:4.62,roll:46,
  lens:t=>({loc:[-146.141+3.891*t,14.572+6.261*t,103.883-52.781*t],aim:[-146.348-.274*t,15.012+4.372*t,119.328],fov:40.861+.728*t})},
 {name:'scarf',go:'dunes',seconds:2.4,setup:desert,roll:219,
  lens:t=>({fov:45-.7*t,roll:.012*t})},
 {...redSteps,name:'carved',seconds:2.68,roll:36,
  lens:t=>({loc:[-102.869+2.388*t,2.615-.731*t,-72.601-.617*t],aim:[-98.43-.311*t,1.608+.101*t,-78.021],fov:31.7-4.2*t})},
 {...redSteps,name:'teapot',seconds:2.56,during:i=>{if(!i)click('#reply')},roll:24,samples:16,
  lens:t=>({loc:[-98.854+1.059*t,1.454-.146*t,-76.808-.083*t],aim:[-98.26+.121*t,1.278-.029*t,-77.693],focus:1.014-.226*t,iris:.014,fov:33.44-6.125*t})},
 {...redSteps,name:'saltwind',seconds:3.13,roll:69,samples:24,
  lens:t=>({loc:[-98.921+.213*t,1.934-.044*t,-77.317-.053*t],aim:[-98.804+.024*t,1.842+.056*t,-78.004],focus:.724-.117*t,iris:.0113,fov:24.9-5.672*t})},
 {name:'ridge',go:'dunes',seconds:3.96,setup:drive,roll:11,
  lens:(t,c)=>({loc:[-12.4+15*t,31.2+1.4*t,151-17*t],aim:[.5,28-1.6*t,117-28*t],fov:32+5*t})},
 {name:'sail',go:'dunes',seconds:3.95,setup:drive,roll:41,
  lens:(t,c)=>({delta:[-4+1.8*t,5.513-3*t,11.96-4.1*t],yaw:-.156+.077*t,pitch:-.116+.133*t,fov:43})},
 {go:'dunes',name:'bellow',seconds:2.733,
  setup:()=>{press('R');step(6);key('KeyW')},roll:1,
  lens:(t,c)=>({fov:41.7+5*t,pitch:.041+.178*t,yaw:.011+.055*t})},
 {go:'beach',name:'coastline',seconds:3.86,roll:51,
  lens:t=>({loc:[-59.318+14.173*t,7.646+6.134*t,36.922-21.683*t],aim:[-14.826+1.616*t,6.449+.128*t,4.829-12.014*t],fov:43.861-6.721*t})},
 {go:'beach',name:'lapel',seconds:1.482,roll:78,
  setup:()=>key('KeyW'),
  lens:(t,c)=>({loc:[3.347+.649*t,1.408-.786*t,c.loc[2]-2.771-1.185*t],aim:[1.254+.441*t,.846-.11*t,c.loc[2]-6.776],fov:47.52+6.691*t,roll:-.051+.082*t})},
 {go:'beach',name:'flare',seconds:1.373,roll:75,
  setup:()=>key('KeyW'),
  lens:(t,c)=>({loc:[3.416-.954*t,.399+.323*t,c.loc[2]-10.007-1.321*t],aim:[1.391-.168*t,.659+.122*t,c.loc[2]-6.75],fov:47.397+2.38*t,roll:.026-.068*t})},
 {go:'gym',name:'corner',seconds:2.48,setup:ringside,roll:0},
 {go:'jazz',name:'sax',seconds:1.899,setup:()=>{move('W',21);move('A',41);step(17);test(prompted().includes('Ren'),'bar');press('E')},roll:135,samples:16,
  lens:t=>({loc:[-3.352+.276*t,1.594-.338*t,.35-.277*t],aim:[-3.027+.123*t,1.42-.161*t,-1.016+.062*t],fov:35.331+5.35*t,focus:1.659-.923*t,iris:.011})},
 {go:'garage',name:'channel',setup:ferry,seconds:1.72,roll:34,samples:16,
  lens:t=>{
 const p=(34+Math.floor(103*t+.001)-11.04)/170.82,x=8.867+3.773*p*p*(3-2*p);
 return {loc:[x-.353+.076*t,5.151-.023*t,43.199+.006*t],aim:[x-.012+.025*t,5.061+.014*t,42.96],focus:.434-.065*t,iris:.0035,fov:43.408+6.3*t,roll:.022-.054*t}
}},
 {go:'melbourne',name:'waterline',seconds:3.079,roll:60,
  lens:t=>({loc:[-36.667-21.732*t,3.159+4.21*t,-21.264-5.671*t],aim:[-117.97,22.546+2.141*t,-83.186-6.03*t],fov:43.19-.714*t})},
 {name:'clockface',go:'melbourne',seconds:2.12,
  lens:t=>({loc:[-8.266-6.77*t,12.48+2.145*t,-203.33-1.64*t],aim:[-32.8,23.724-.53*t,-189.283],roll:.028-.026*t,fov:46.31-4.612*t})},
 {go:'melbourne',name:'lanterns',seconds:2.272,
  lens:t=>({loc:[5.612+7.745*t,11.669+.856*t,-792.238-1.391*t],aim:[22.68,15.78+1.09*t,-794.219],fov:41+3.18*t})},
 {go:'taqueria',returnTo:'melbourne',name:'stoop',seconds:2.66,
  setup:()=>skip(690),
  lens:t=>({loc:[116.747+.291*t,11.94+.25*t,-822.634-2.980*t],aim:[119.604+.161*t,11.975+.431*t,-827.787+.04*t],fov:34.916+5.691*t})},
 {go:'taqueria',name:'masa',seconds:4.12,setup:flame,roll:33},
 {go:'garage',name:'rollcamera',setup:ferry,seconds:1.933,roll:83,samples:16,
  lens:t=>({loc:[8.796-.182*t,5.634+.177*t,43.129-.419*t],aim:[7.817-.102*t,5.755-.044*t,43.771+.219*t],fov:28.87+2.786*t,iris:.009,focus:.97+.273*t})},
 {go:'nyc',name:'taxi',seconds:2.85,roll:102,
  lens:t=>({loc:[5.64-.257*t,.759-.32*t,22.386-5.445*t],aim:[.709-.81*t,2.039+.317*t,-.852+1.416*t],fov:39.315-.8*t})},
 {go:'nyc',name:'upwards',seconds:3.68,roll:113,
  lens:t=>({loc:[-6.863-.539*t,1.621+6.762*t,95.072-12.471*t],aim:[12.047-.342*t,4.934+65.311*t*t,65.796+4.655*t],fov:48.045+4.295*t,roll:.025-.184*t})},
 {...fox,name:'chimes',seconds:1.8,roll:1,
  lens:t=>({loc:[1.699-.261*t,7.36-.163*t,15.303-.716*t],aim:[2.602-.284*t,6.917+.096*t,11.81+.159*t],fov:49.575+4.27*t})},
 {...fox,name:'tinkle',seconds:3.08,roll:47,samples:16,
  lens:t=>({loc:[2.055+.374*t,6.493+.11*t,13.993-.044*t],aim:[1.982-.011*t,6.622+.033*t,12.231+.136*t],fov:41.715-3.4*t,focus:1.596-.049*t,iris:.008})},
 {...ford,name:'open',go:'valley',seconds:2.355,
  lens:t=>({loc:[5.124-.689*t,7.286-.114*t,14.74-.14*t],aim:[4.556,5.837-.19*t,13.194-.17*t],fov:41.26})},
 {...ford,name:'brook',go:'valley',seconds:2.66,
  lens:t=>({loc:[4.712-.49*t,6.806-.215*t,14.946-.272*t],aim:[4.46,5.71-.27*t,13.43],fov:44.23})},
 {...jump,name:'kite',seconds:2.3,
  lens:(t,c)=>({loc:[c.loc[0]+4.68*t,c.loc[1]+3.55+2.68*t,c.loc[2]+1.55+4.219*t],aim:[c.loc[0]+4.57,c.loc[1]-2.582,c.loc[2]-.983*t],fov:43.716+8.955*t})},
 {...jump,name:'bound',seconds:2.17,
  lens:(t,c)=>({delta:[-.651+.95*t,-1.683+2.935*t,1.52-.622*t],pitch:.364-.435*t,yaw:.207- .081*t,fov:53.79+4.211*t,roll:-.034+.062*t})},
 {name:'rubber',go:'circuit',seconds:2.1,
  setup:()=>{key('KeyW');step(76);press('Space',5)},roll:67,
  lens:(t,c)=>({loc:[5.843-.344*t,1.523-.61*t,c.loc[2]-16.25+20*t],aim:[.028,.938,c.loc[2]-6.782],fov:39.89+4.132*t,roll:-.058+.074*t})},
 {name:'box',go:'circuit',seconds:2.4,
  setup:()=>{key('KeyW');step(76);press('Space',5)},roll:57,
  lens:t=>({loc:[-5.352+2.08*t,2.202-.713*t,-36.01-.62*t],aim:[.06,1.04,4.54-63.94*t],fov:42.72+4.95*t,roll:.062-.12*t})},
 {go:'circuit',name:'skid',seconds:2.84,roll:0,
  setup:()=>{key('KeyW');skip(212);key('Space')},during:i=>{if(i===10)key('KeyD');if(i===24)key('KeyD',false);if(i===60)key('Space',false)}},
 {name:'lastlap',go:'circuit',seconds:2.93,roll:0,
  setup:()=>{click('#garage .ride button:last-child');key('KeyW');skip(1325);let j=1180;while(j-->0&&$('.lap b').textContent[0]!=='2'){if(prompted())press('E');skip(3)}test(j>0,'lap')}},
 {go:'circuit',name:'causeway',seconds:3.98,roll:0,
  setup:()=>{click('#garage .ride button:last-child');key('KeyW');skip(1092)}},
 {name:'dive',go:'circuit',seconds:3.35,roll:0,
  setup:()=>{click('#garage .ride button:last-child');key('KeyW');skip(1176)},
  lens:t=>({delta:[1.192-.288*t,-1.081+.435*t,-.031+.633*t],fov:42.87+8.97*t,pitch:.169-.202*t,roll:-.098+.188*t})},
 {go:'circuit',name:'airtime',seconds:2.09,roll:72,setup:launchBike,during:trick,
  lens:t=>({delta:[.494,-1.766+.579*t,-.319],pitch:.244-.178*t,roll:.111-.215*t,fov:36.34+17.206*t})},
 {go:'circuit',name:'victory',seconds:2.73,roll:0,setup:()=>{click('#garage .ride button:last-child');
 key('KeyW');skip(215);
 let left=1680;
 while(left-->0&&prompted()!=='Race again'){
   if($('#racehud .effect').textContent.startsWith('Tap ')){key('Space');skip(2);key('Space',false)}
   else if(prompted())press('E');
   skip(3)
 }
 test(left>0,'finish')
}},
 {go:'liner',name:'bayflight',seconds:5.426,roll:18,setup:control},
 {go:'liner',name:'ringrun',seconds:3.556,roll:265,setup:control,
  lens:t=>({delta:[.816-.819*t,-.849+.435*t,1.035-.966*t],pitch:.093-.037*t,yaw:.079-.07*t,fov:49.8+3*t,roll:-.16+.372*t})},
 {go:'liner',name:'fern',seconds:3.95,roll:0,
  setup:()=>{press('E');step(55);pan(1122);key('KeyW');skip(321);key('KeyW',false);step(25);test(prompted().includes('seal'),'seal');press('E');step(51);key('KeyW')}},
 {...stamp,name:'nightmail',seconds:2.54,samples:16,
  lens:t=>({loc:[12.659-.52*t,9.019-.39*t,46.641-.23*t],aim:[12.29-.15*t,7.801,47.67-.099*t],focus:1.6-.266*t,iris:.021,fov:34.3-3.1*t})},
 {...stamp,name:'cancellation',seconds:1.756,roll:46,samples:16,
  lens:t=>({loc:[11.363-.175*t,8.045+.217*t,47.029-.169*t],aim:[11.95-.396*t,7.848-.017*t,47.633],focus:.844-.003*t,iris:.018,fov:37.7-3.69*t})},
 {go:'liner',name:'postage',seconds:3.94,roll:0,setup:envelope},
 {go:'liner',name:'packet',seconds:2.20,roll:53,
  lens:t=>({fov:32.8277+14.35*(1-t)**2}),
  setup:()=>{for(const [code,n] of [['S',192],['D',237],['S',61],['D',171],['W',46],['D',10]]){
 key('Key'+code);skip(n);key('Key'+code,false);skip(24)
}step(8);test(prompted().includes('mail run'),'watch');press('E')}},
 {...delivery,name:'keepsake',seconds:3.44,roll:12,samples:16,
  lens:t=>{
 const u=t*t*(2-t);
 return {loc:[-3.219+.424*u,1.536+.197*u,3.629-1.376*u],aim:[-3.219+.096*u,1.536-.197*u,4.114],focus:.485+1.45*u,roll:.067*(1-u)**2,iris:.005+.017*u,fov:23.6+13.5*u}
}},
 {...evening,name:'morningstar',seconds:4.39,roll:35,
  lens:t=>({loc:[-143.057+8.137*t,16.486+12.879*t,102.661-28.791*t],aim:[-146.09-1.03*t,18.13+3.786*t,120.163],fov:42.647+8.92*t})},
 {go:'dunes',name:'skyborne',seconds:2.69,roll:7,
  setup:()=>click('#launch'),
  lens:(t,c)=>({delta:[-1.673+1.724*t,-1.732+1.756*t,-.618+.44*t],yaw:-.161+.152*t,pitch:.147-.193*t,fov:43.19+3.42*t,roll:.059-.093*t})},
 {name:'hull',go:'dunes',seconds:2.81,setup:orbit,roll:379,
  lens:t=>({delta:[.76-.346*t,-.866-.161*t,.428-.663*t],pitch:.121+.135*t,yaw:.037,fov:45.83+2.45*t})},
 {name:'arc',go:'dunes',seconds:2.2,setup:orbit,roll:442,
  lens:t=>({delta:[.524,-1.573,-.58],pitch:.276,fov:53.23-.673*t})},
 {go:'dunes',name:'belljar',seconds:2.78,roll:167,
  setup:()=>weather(),
  lens:(t,c)=>({delta:[-2.372+2.583*t,-1.826+1.399*t,.856-.75*t],yaw:-.163+.141*t,pitch:.189-.161*t,fov:41.563+5.23*t,roll:-.123+.168*t})},
 {name:'shelf',go:'dunes',seconds:2.46,
  setup:()=>weather(),roll:266,
  lens:t=>({delta:[2.45+1.01*t,-1.37+.16*t,1.28],yaw:.198+.044*t,pitch:.105,fov:43.4})},
 {go:'dunes',name:'wings',seconds:3.438,save:[...marks,'coordinates'],
  setup:()=>land(),roll:101,
  lens:(t,c)=>({delta:[-3.25+2.33*t,-2.643+2.13*t,-.353+.422*t],yaw:-.241+.167*t,pitch:.236-.201*t,fov:39.31+12.662*t,roll:.119-.147*t})},
 {...away,name:'shadow',seconds:2.386,roll:9,
  lens:t=>({loc:[.793+1.681*t,.129+.376*t,-4.382+7.147*t],aim:[0,.315+.759*t,-5.714+8.113*t],fov:30.55+9.341*t})},
 {...away,name:'lookdown',seconds:3.38,roll:2,
  lens:t=>({loc:[1.329-2.894*t,7.372+10.38*t,-3.985+4.929*t],aim:[-.755+.261*t,.521,-2.941+8.151*t],fov:46.537+6.09*t})},
 {...away,name:'runner',seconds:2.29,roll:2,
  lens:(t,c)=>({loc:[-2.432+.511*t,1.179-.083*t,c.loc[2]+6.983-.819*t],aim:[.136-.214*t,.972+.291*t,c.loc[2]+3.965],fov:33.517-5.061*t})},
 {go:'valley',name:'mabel',seconds:2.42,
  setup:()=>{pan(372,9);press('W',54);step(20);test(prompted().includes('calf'),'calf');click('#interact')}},
 {name:'podium',go:'circuit',seconds:2.14,roll:28,setup:flag,
  lens:t=>({delta:[.148-.171*t,-.447+.228*t,.143-.179*t],fov:41.27-2.961*t,pitch:.152-.101*t,roll:.029-.031*t})},
 {...away,name:'rim',seconds:3.273,roll:5,
  lens:(t,c)=>({loc:[-1.615+1.241*t,1.087-.456*t,c.loc[2]-.649+1.335*t],aim:[.114-.128*t,1.962+.307*t,c.loc[2]+5.017],fov:37.917+5.946*t})},
 {name:'find',go:'dunes',seconds:1.8867,save:[...marks,'coordinates'],
  setup:()=>{land();step(389);key('KeyW')},roll:105,during:i=>{if(i===107)key('KeyW',false)},
  lens:t=>({loc:[.362-.251*t,1.69-.094*t,3.33+1.022*t],aim:[.024,.876+.02*t,5.362],fov:28.37+.61*t})},
 {...reading,name:'wink',seconds:4.93,roll:0,samples:16,
  lens:t=>({loc:[42.178-.357*t,8.277-.18*t,33.853+.539*t],aim:[43.502,8.031-.03*t,34.932],fov:29.98+1.39*t,focus:1.715+.07*t,iris:.014})}
];

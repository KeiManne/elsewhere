// Offline bubble layer baked into the mint watering sound.
export function teaStream(rate){
 const out=new Float32Array(Math.ceil(1.32*rate));
 let seed=80933;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const tau=2*Math.PI;
 for(let drop=0;drop<259;drop++){
   const at=drop<257?(drop+rand())/249:drop===257?1.083:1.214,t=Math.min(1,at);
   const env=drop>=257?.69:Math.min(1,t*19)*Math.min(1,(1.044-at)*16);
   const freq=(511+387*t)*(.64+3.16*rand()**2),fall=(52+freq*.057)*(1+rand());
   const a=(.045+.21*rand()**2)*env,offset=Math.floor(at*rate);
   let phase=0;
   for(let i=0,n=Math.min(out.length-offset,Math.ceil(rate*6/fall));i<n;i++){
     const age=i/rate;
     phase+=tau*freq*(1+age*6)/rate;
     out[offset+i]+=a*Math.sin(phase)*Math.min(1,age*1170)*Math.exp(-age*fall)
   }
 }
 let prev=0,s1=0,s2=0,spray=0;
 const decay=Math.exp(-420/rate);
 for(let i=0;i<out.length;i++){
   const t=i/rate,v=out[i],rush=Math.max(0,Math.min(1,t*7,(1.076-t)*8));
   const f=2*decay*Math.cos(tau*(681+462*t)/rate);
   const n=rand()-.5;
   const source=.008*v+.0013*rush*n;
   const layer=source+f*s1-decay*decay*s2;
   s2=s1;s1=layer;
   spray+=(n-spray)*(1-Math.exp(-34000/rate));
   out[i]=Math.tanh(.66*v+.42*layer+.18*rush*(spray-.48*prev));
   prev=spray
 }
 return out
}

// Each layer names a cut in sfx/sprites.json, its gain, playback rate,
// delay in seconds, pan relative to the object and optional duration cap.
// Small timing differences keep the contact and the settling sound apart.
export const cues={
 switch:[['click',.143,1.08],['key',.052,1.13,.019]],
 latch:[['latch',.17],['click',.125,.69,.048],['cloth',.055,.94,.095]],
 shutter:[['key',.16,1.22],['latch',.19,1.28,.082],['knock',.062,1.59,.119]],
 laptop:[['click',.108,.92],['ink',.163,.96,.004,0,.154]],
 keys:[['key',.099,1.2],['key',.084,1.1,.077],['key',.08,1.24,.143],['click',.118,1.17,.282]],
 edit:[['key',.12],['click',.084,1.3,.106]],
 paper:[['paper',.149,1.2]],
 unfold:[['cloth',.09,1.35],['paper',.164,1.09,.069]],
 card:[['card',.147]],
 deal:[['card',.127,1,0,-.23],['card',.107,1.16,.083,.21],['card',.129,1.02,.175,-.22],['card',.105,1.19,.262,.22]],
 marker:[['card',.079,1.35,0,0,.093],['paper',.072,1.42,.013,0,.108]],
 stamp:[['ink',.226,.92],['paper',.069,1.5,.042],['click',.086,1.07,.136]],
 tapeHum:[['glass',.082,1.38,0,0,.24],['brass',.054,1.62,.018,0,.34]],
 tapePick:[['latch',.145,1.18],['jingle',.112,1.08,.032,-.12],['brass',.138,1.24,.068,.12,.68],['card',.096,1.22,.145]],
 medalBronze:[['ink',.21,.94],['brass',.145,1.06,.048,-.08,.64],['jingle',.088,1.12,.112,.1]],
 medalGold:[['ink',.22,.92],['brass',.168,1.18,.042,-.14,.78],['china',.118,1.36,.115,.14],['brass',.142,1.48,.195,0,.86]],
 journal:[['card',.12,1.31],['knock',.089,1.37,.07]],
 compass:[['ratchet',.086,.94],['click',.148,.92,.043]],
 receipt:[['ratchet',.082,1.16],['paper',.097,1.38,.086],['card',.124,1.15,.223]],
 stubs:[['ratchet',.11,.82],['card',.08,1.11,.111],['latch',.132,1.42,.25],['click',.093,1.33,.304]],
 needle:[['click',.067,1.4],['paper',.039,.67,.041],['key',.026,1.5,.228]],
 escapement:[['key',.058,1.47,0,0,.048],['click',.042,1.58,.02]],
 windClock:[['ratchet',.102,.83],['ratchet',.083,1.08,.159],['click',.104,1.17,.346]],
 knock:[['knock',.201,.87],['knock',.18,.95,.181]],
 crateReply:[['knock',.15,1.14,0,.14],['knock',.12,1.24,.093,.14],['knock',.132,1.17,.288,.14],['cloth',.057,.93,.361,.11]],
 lid:[['click',.19,.89,0,-.09],['key',.139,1.28,.467,.28],['key',.082,1.34,.627,.37]],
 cup:[['knock',.158,.92],['china',.084,.91,.006]],
 saucers:[['china',.115,.87],['china',.087,1.04,.075],['knock',.087,.87,.092]],
 tea:[['ink',.138,.86],['china',.081,.8,.011],['glass',.041,.84,.078]],
 glass:[['knock',.107,1.14],['glass',.097,.86,.014],['china',.04,.99,.088]],
 shopBell:[['track',.104,1.19,0,-.12],['jingle',.086,.84,.037,.1],['brass',.066,1.06,.077,.11,.62],['jingle',.039,.79,.196,.13]],
 deskBell:[['click',.15,1.08],['brass',.095,1.11,.006,0,.73]],
 bell:[['brass',.163,.82],['knock',.068,1.01]],
 cowbell:[['bolt',.091,1.17],['brass',.065,1.23,.017,0,.433],['jingle',.055,.79,.118]],
 tramBell:[['brass',.165,.93],['brass',.13,.89,.259]],
 cooler:[['ink',.15,.8],['click',.153,.82,.083],['glass',.064,.75,.131],['jingle',.039,.73,.216]],
 can:[['latch',.136,.91],['bolt',.091,1.53,.038],['jingle',.043,.71,.094]],
 stopper:[['click',.113,.81],['drop',.123,.74,.039],['china',.053,.84,.088]],
 spigot:[['latch',.158,.86],['track',.079,1.19,.052],['drop',.093,.92,.394]],
 pour:[['stream',.155],['drop',.072,1,.969]],
 mint:[['mint',.151]],
 sip:[['sip',.118,1.08],['breath',.038,1.2,.098,0,.51],['drop',.062,.62,.209]],
 fillFlask:[['click',.107],['stream',.155,.88,.041],['drop',.073,.78,.74],['click',.122,.77,1.432]],
 drip:[['trickle',.107,.83],['drop',.065,.94,1.448,.16]],
 raindrop:[['drop',.084,1.43,0,0,.079]],
 mist:[['air',.057,.84],['trickle',.067,1.1,.38]],
 plate:[['track',.096,1.36,0,0,.207],['knock',.139,.83,.104],['china',.128,.9,.111]],
 sauce:[['glass',.113,.83],['drop',.126,.75,.117],['drop',.096,1.12,.21],['knock',.106,.93,.455]],
 lime:[['bite',.067,1.38,0,0,.173],['drop',.107,1.29,.091],['drop',.078,1.42,.175],['drop',.062,1.16,.29]],
 fruit:[['bite',.146,.89],['cloth',.083,1.62,.126,0,.156]],
 swim:[['splash',.24,.94],['drop',.073,.73,.175,-.09]],
 cow:[['cow',.136]],
 clap:[['clap',.194]],
 encore:[['applause',.158],['clap',.12,1.07,.02,-.41],['clap',.084,.93,.258,.38],['clap',.071,1.12,.857,.28]],
 runner:[['track',.133,1.23],['click',.093,.77,.291,-.21],['click',.081,.81,.316,.22]],
 liftSlide:[['track',.159,1.24],['air',.051,1.34,.028,0,.326],['door',.129,1.19,.293]],
 liftRide:[['door',.161,.83],['engine',.079,1.38,.034,0,.96],['track',.068,.66,.372],['click',.099,.79,.916]],
 fan:[['click',.103],['breeze',.064,1.34,.051,0,3.15],['track',.07,.72,.117]],
 stool:[['track',.106,1.37],['knock',.127,.8,.145]],
 tray:[['track',.116,1.14],['paper',.059,1.24,.142],['click',.121,.77,.295]],
 sleeveSlide:[['paper',.088,1.18],['card',.094,.87,.11]],
 sleeve:[['cloth',.134,1.32,0,0,.242]],
 wing:[['cloth',.128,1.56,0,0,.186],['swish',.06,1.46,.078]],
 cord:[['swish',.097,1.63,0,0,.134],['twang',.086,1.27,.055]],
 bowstring:[['twang',.179,.82],['coil',.091,1.26,.003,0,.264],['swish',.149,1.23,.024]],
 swing:[['swish',.163,1.17,0,-.16],['cloth',.081,1.39,.035,.18]],
 swish:[['swish',.16]],
 glove:[['bag',.188,1.18],['cloth',.103,1.42,.007,0,.16]],
 leather:[['clap',.136,.83],['bag',.256,1.09,.004],['cloth',.102,1.21,.017]],
 bagThud:[['bag',.273,.86],['clap',.102,.74,.006],['jingle',.044,.63,.117]],
 weight:[['bag',.186,.71],['bolt',.148,.82,.016]],
 smack:[['crack',.181,.83],['bag',.214,.94,.006],['clap',.098,.82,.049]],
 dribble:[['ink',.127,.81],['bag',.131,1.26,.006,0,.176]],
 pads:[['bag',.165],['bag',.115,1.1,.14],['bag',.129,.89,.27],['cloth',.089,1,.412]],
 tumble:[['cloth',.162,.84],['bag',.21,.76,.046],['grit',.076,.87,.123]],
 jump:[['bag',.113,1.38],['swish',.118,.93,.028]],
 springboard:[['knock',.21,.8],['coil',.147,1.26,.012],['swish',.097,.87,.077]],
 rock:[['crack',.178,.86],['bag',.141,1.21,.012],['chips',.141,1.09,.046]],
 timber:[['knock',.217,.89],['crack',.114,1.29,.006],['grit',.056,.83,.047]],
 scoop:[['grit',.141,.88],['swish',.137,.93,.036]],
 turf:[['grass',.183,.97],['grit',.109,.81,.046]],
 crateBreak:[['knock',.183,.72],['crack',.172,.79,.014],['chips',.151,.92,.058]],
 stow:[['cloth',.121,1.22],['click',.089,.85,.079]],
 stake:[['grit',.157,.74],['knock',.184,.89,.032],['bolt',.054,.84,.047]],
 hoist:[['latch',.145,.83],['ratchet',.133,.65,.026],['track',.16,.71,.074],['shut',.118,.94,.391]],
 // Street, collisions and the circuit. The stiffer surfaces shed more debris.
 'car-open':[['handle',.186],['cloth',.102,.91,.095]],
 'car-shut':[['door',.269],['click',.097,.77,.072]],
 carKeys:[['jingle',.117,.92],['latch',.121,1.09,.076]],
 starter:[['starter',.214]],
 horn:[['honk',.138,1.03,0,0,.412]],
 ferry:[['honk',.122,.38,0,-.33],['honk',.061,.33,.086,-.29],['honk',.031,.36,.48,.41]],
 mooring:[['door',.154,.77],['track',.112,.92,.035],['jingle',.06,.63,.172]],
 railJoint:[['door',.143,1.27,0,0,.135],['bolt',.064,1.18,.008,0,.162],['ink',.081,.89,.026,0,.118]],
 railDoor:[['door',.173,.91],['latch',.137,.89,.021],['bolt',.084,.91,.051,0,.186]],
 carriage:[['passBy',.087,1.43],['door',.044,.82,.129],['door',.041,.93,.302]],
 passing:[['passBy',.133,1.32]],
 scrape:[['grit',.146,1.36],['track',.107,1.43,.013,0,.229]],
 plastic:[['click',.179,.68],['ink',.118,1.26,.027],['key',.078,.83,.082]],
 bodywork:[['door',.265,.89],['shut',.134,1.18,.015],['bolt',.079,1.05,.081]],
 post:[['door',.231,.91],['bolt',.169,1.07,.008],['coil',.083,.84,.029]],
 masonry:[['bag',.227,.76],['crack',.147,.71,.004],['chips',.122,.86,.058]],
 pop:[['bang',.206,1.09],['bag',.169,.96,.004]],
 rattle:[['bang',.142,1.27,0,0,.194],['latch',.099,1.51,.046]],
 boom:[['bang',.251,.81],['thunder',.213,1.32,.015,0,.996]],
 countdown:[['knock',.206,.86],['bolt',.142,1.19,.007,0,.179]],
 startGate:[['shut',.208,1.23],['honk',.149,1.07,.013,0,.343],['air',.072,1.47,.065]],
 checkpoint:[['latch',.134],['ratchet',.091,1.12,.044]],
 finish:[['honk',.112,.86,0,0,.279],['crowd',.137,1,.068,0,1.36]],
 raceHorn:[['honk',.112,.61,0,0,.37],['honk',.107,.57,.52,0,.645]],
 skid:[['skid',.139,1.05],['grit',.123,.84,.052]],
 draft:[['passBy',.084,1.58],['swish',.121,.85,.033]],
 charge:[['ratchet',.139,1.13],['latch',.134,1.29,.033],['air',.079,1.48,.058,0,.167]],
 turbo:[['rev',.211,1.16],['air',.105,1.28,.032],['swish',.093,1.05,.121]],
 roulette:[['ratchet',.113,.83,0,-.17],['key',.118,1.34,.162,.19],['click',.114,1.19,.271,-.16],['click',.086,.96,.414,.16]],
 // Flight, airlocks and deck machinery.
 servo:[['latch',.124,1.14],['track',.091,1.52,.019],['click',.073,1.27,.167]],
 cartridge:[['latch',.145],['click',.14,.88,.058],['bolt',.068,1.36,.103]],
 survey:[['click',.142,1.09],['ratchet',.103,1.27,.044],['latch',.081,.93,.141]],
 postRun:[['key',.127,.91],['ratchet',.091,1.28,.088],['click',.122,.91,.251]],
 warning:[['door',.161,1.25],['bolt',.131,.82,.011],['bolt',.117,.78,.179]],
 pullUp:[['bolt',.167,1.17],['click',.139,.83,.015],['bolt',.15,1.26,.17]],
 shield:[['bolt',.167,1.13],['shut',.171,.96,.113,-.21],['thunder',.16,1.15,.127,.19,.67]],
 buffet:[['wind',.193,1.47,0,0,.622],['track',.142,.83,.043]],
 ringIce:[['chips',.176,1.33,0,-.39],['grit',.077,.87,.141,.17],['chips',.112,1.65,.266,.51],['bag',.109,.65,.028]],
 pressure:[['bolt',.09,.88],['air',.127,.96,.014,-.34],['air',.067,.82,.139,.34],['bag',.099,.72,.308]],
 seal:[['shut',.165,.83],['air',.148,.86,.03],['door',.176,.97,.79]],
 gear:[['door',.157,.79],['bolt',.105,1.04,.024,-.35],['bolt',.094,.86,.079,.33],['shut',.129,.83,.101]],
 vane:[['coil',.074,1.33,0,0,.194],['bolt',.044,1.23,.091]],
 suitAir:[['breath',.082,1.15,0,-.06],['click',.04,1.32,.95],['breath',.066,.83,1.011,.08]],
 ignition:[['shut',.117,.74],['rev',.133,.7,.092,-.19],['wind',.217,.79,.253,.141],['thunder',.112,1.23,.512]],
 windup:[['latch',.084,.75],['rev',.131,.71,.017],['wind',.127,1.3,.16]],
 flyby:[['rev',.099,1.16,0,-.23],['passBy',.196,1.57,.025],['wind',.109,1.59,.225,.21]],
 cloud:[['wind',.172,.91],['air',.058,.9,.133]],
 skiffBrush:[['door',.158,.88],['grit',.179,.73,.011],['chips',.087,.83,.054]],
 skiffLand:[['bag',.186,.67],['shut',.093,.87,.023,-.23],['sand',.157,.89,.065,.19]],
 burrow:[['thunder',.181,.92],['sand',.066,.54,.611],['grit',.071,.6,1.03]],
 breakSand:[['thunder',.218,1.21],['wind',.148,1.16,.054],['grit',.146,.74,.127],['chips',.098,.64,.327]],
 singing:[['sandSong',.192]],
 arrive:[['wind',.129,.72],['sand',.062,.66,.53],['cloth',.052,.78,1.04]],
 loss:[['thunder',.199,.93],['bag',.156,.56],['wind',.097,.85,.217]],
 // Liner and its cargo.
 deckHit:[['door',.198,.75],['shut',.129,.81,.02],['bolt',.107,.83,.081]],
 clutch:[['latch',.154],['track',.114,.91,.056]],
 releaseAir:[['air',.119,1.37],['click',.086,.89,.289]],
 snapRing:[['crack',.161,1.14],['coil',.142,.89,.007],['bolt',.099,.81,.055]],
 brace:[['bolt',.137,.9],['latch',.151,1.11,.045]],
 plating:[['shut',.176,1.21],['crack',.153,1.06,.01],['bolt',.098,1.24,.086]],
 gust:[['wind',.194,1.08],['air',.131,.85,.055]],
 squall:[['bang',.188,.76],['thunder',.175,1.17,.023],['wind',.176,1.2,.042]],
 fuse:[['air',.069,.74],['grit',.057,.9,.225],['grit',.09,1.16,.653],['air',.141,1.53,.963]],
 bolt:[['bolt',.126,1.27]],
 ratchet:[['ratchet',.128],['click',.084,.9,.061]],
 washer:[['jingle',.099,1.11],['key',.094,1.18,.037],['click',.068,1.31,.107]],
 token:[['click',.091,1.11],['jingle',.097,.95,.018],['knock',.083,1.45,.062]],
 parcelThrow:[['swish',.155,1.17],['paper',.093,1.26,.025]],
 parcelCatch:[['bag',.193,1.22],['paper',.105,1.27,.016],['bolt',.063,1.21,.047]],
 prompt:[['cloth',.046,1.43,0,0,.158]],
 reply:[['card',.063,1.22]],
 accept:[['click',.094,1.06],['cloth',.049,1.37,.044,0,.155]]
};

// Centre of the first impact and the loose material under the toe. These
// also shape the real-time fallback before the corresponding bank arrives.
export const floors={
 wetStone:[139,1810],bluestone:[155,957],stone:[167,1370],wood:[172,611],shopStep:[126,465],
 metal:[234,1660],grate:[258,2180],sand:[101,1250],shore:[109,693],grass:[137,1910],
 salt:[182,2370],iceStep:[177,2620],moonBoot:[98,379],mat:[117,511],canvas:[143,712]
};
// Frequency and decay for a short, damped contact in the shared grain.
// This path runs on the audio thread, and never replays a hit after load.
const contact={
 click:[617,.093],key:[1397,.087],ink:[202,.185],card:[1452,.143],latch:[1247,.172],knock:[309,.142],
 paper:[1397,.301],cloth:[813,.292],brass:[773,.57],jingle:[2441,.182],china:[897,.244],glass:[1568,.206],
 ratchet:[1787,.176],bag:[127,.258],door:[104,.31],bolt:[694,.244],shut:[237,.344],track:[353,.39],
 air:[1234,.892],wind:[157,1.284],clap:[1363,.125],applause:[713,1.66],twang:[1524,.138],swish:[722,.307],grit:[1761,.231],
 breath:[485,1.037],coil:[472,.615],crack:[1275,.134],chips:[1446,.526],thunder:[96,1.75],bang:[318,.32],
 stream:[857,1.201],trickle:[933,1.29],drop:[1368,.071],splash:[753,.41],bite:[1952,.263],sip:[728,.428],
 starter:[181,.78],honk:[368,.604],passBy:[471,1.32],skid:[836,.79],rev:[244,.572],handle:[349,.362],
 engine:[143,1.1],breeze:[324,3.16],crowd:[512,1.3],mint:[731,1.32],cow:[148,1.78],sandSong:[113,2.19]
};
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function effects(master,grain,samples){
 const ctx=master.context,recent=new Map();
 let foot=-1,crowd=-1,side=1;
 function cut(name,level,rate,at,pan,limit=Infinity,brightness=0){
   const take=samples?.hit(name);
   const src=ctx.createBufferSource(),amp=ctx.createGain(),g=amp.gain;
   const speed=rate*(.968+Math.random()*.064);
   const hit=level*(.933+.119*Math.random());
   let offset,length;
   if(take){
     src.buffer=take.buffer;offset=take.offset;
     src.playbackRate.value=speed;
     length=Math.min(limit,take.length/speed);
     if(brightness){
       const low=ctx.createBiquadFilter();
       low.type='lowpass';low.frequency.value=brightness;low.Q.value=.38;
       src.connect(low);low.connect(amp)
     }else src.connect(amp);
     const end=at+length;
     g.setValueAtTime(0,at);g.linearRampToValueAtTime(hit,at+.0017);
     g.setValueAtTime(hit,end-Math.min(.23*length,limit<take.length/speed?.092:.014));
     g.linearRampToValueAtTime(0,end)
   }else{
     const floor=floors[name],hz=(floor?floor[0]:contact[name][0])*speed;
     const band=ctx.createBiquadFilter();
     length=Math.min(limit,(floor?.17:contact[name][1])/speed);
     src.buffer=grain;offset=Math.random()*.22;
     band.type='bandpass';band.Q.value=hz<440?1.68:.86;
     band.frequency.setValueAtTime(hz,at);band.frequency.exponentialRampToValueAtTime(hz*.48,at+length);
     src.connect(band);band.connect(amp);
     const v=hit*Math.min(4.8,Math.sqrt(2300/hz));
     g.setValueAtTime(0,at);
     g.linearRampToValueAtTime(v,at+(length>.36?length*.14:.004));
     g.exponentialRampToValueAtTime(Math.max(.000001,v*.009),at+length*.94);
     g.linearRampToValueAtTime(0,at+length)
   }
   if(pan&&ctx.createStereoPanner){
     const stereo=ctx.createStereoPanner();stereo.pan.value=clamp(pan,-1,1);amp.connect(stereo);stereo.connect(master)
   }else amp.connect(master);
   src.start(at,offset);src.stop(at+length);
   return !!take
 }
 function play(kind,strength=1,pan=0,after=0){
   if(!(strength>0)||!Number.isFinite(strength))return;
   const now=ctx.currentTime+after,v=Math.min(strength,1.65);
   const npc=kind==='running'||kind==='boards'||kind==='shopStep';
   if(npc||floors[kind]){
     if(npc){
       if(now-crowd<.052)return;
       crowd=now
     }else{
       if(now-foot<.091||v<.03)return;
       foot=now;side*=-1
     }
     const id=kind==='running'?'stone':kind==='boards'?'wood':kind;
     const balance=pan||(npc?0:side*.153);
     const level=(npc?.166:.226)*v*(npc||side<0?1:.946);
     const rate=(npc?1.076:1.034-.049*v)*(1+.023*side);
     const tone=(npc?2880:4200+v*2490)*(.86+.25*Math.random());
     if(!cut(id,level,rate,now,balance,Infinity,tone)){
       const toe=floors[id][1],soft=id==='grass'||id==='sand'||id==='shore';
       cut(soft?'grit':'key',level*(soft?.81:.44),toe/1490,now+.042+Math.random()*.034,balance,soft?.21:.116)
     }
     return
   }
   if(kind==='laneReturn'){
     cut('bluestone',.081*v,.91,now+.021,pan*.64,.146,1600);
     cut('bluestone',.049*v,.83,now+.073,-pan*.48,.185,1200);
     return
   }
   if(kind==='corona'){
     // The last ratchet lines up with Gale's strike, also on the fast round.
     const span=1.285*v;
     cut('air',.126,.91/span,now,.21,span);
     cut('ratchet',.091,.76,now+span*.54,-.18);
     cut('bolt',.128,1.08,now+span*.81,.16,.24);return
   }
   const layers=cues[kind];
   if(!layers)return;
   // Loose parts often settle on the same frame. Keep the first contact.
   if(['bolt','washer','token','stow','crateBreak','plating','raindrop'].includes(kind)){
     if(now-recent.get(kind)<.043)return;
     recent.set(kind,now)
   }
   for(const [id,gain,rate=1,delay=0,side=0,limit] of layers){
     const pitch=kind==='charge'?.83+.29*v:1;
     cut(id,gain*v,rate*pitch,now+delay,pan+side,limit)
   }
 }
 return play
}

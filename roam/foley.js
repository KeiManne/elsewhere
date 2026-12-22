// The short sounds share a noise recording generated once on the audio clock.
// The splash and the hollow sound above the tea come from the same
// stream. Use a single buffer so each little bubble needs no audio nodes.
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
export function effects(master,grain){
 const ctx=master.context;
 const surfaces={
   wetStone:[83,743,.149,.227],bluestone:[91,937,.153,.22],sand:[114,1080,.24,.67],shore:[94,685,.14,.32],grass:[141,2440,.16,.42],stone:[108,1570,.11,.32],
   metal:[161,2360,.08,.29],grate:[208,3010,.073,.34],wood:[123,580,.15,.37],salt:[145,2060,.16,.57]
 };
 let last=0,crowd=0,side=1,mint,take=0;
 function play(kind,strength=1,sidePan=0){
   const now=ctx.currentTime;
   if(kind==='hoist'){
     voice(0,.098,867,217,.3*strength,1.6,0,.003);
     voice(.043,.413,66,159,.1*strength,.34,0,.053,.163);
     voice(.373,.22,319,77,.19*strength,1.31,.13,.013);
     voice(.361,.76,1351,1339,.047*strength,15,-.18,.003);return
   }
   function voice(delay,length,start,end,volume,q,pan=0,attack=.009,hold=0){
     // An exponential gain ramp cannot end at zero.
     if(!(volume>0))return;
     const at=now+delay,env=ctx.createGain(),tone=!q;
     const src=tone?ctx.createOscillator():ctx.createBufferSource();
     const filter=tone?src:ctx.createBiquadFilter();
     if(!tone){src.buffer=grain;filter.type='bandpass';filter.Q.value=q;src.connect(filter)}
     filter.frequency.setValueAtTime(start,at);filter.frequency.exponentialRampToValueAtTime(end,at+length);
     filter.connect(env);env.gain.setValueAtTime(.0001,at);
     env.gain.exponentialRampToValueAtTime(volume,at+attack);
     if(hold)env.gain.exponentialRampToValueAtTime(volume*.87,at+attack+hold);
     env.gain.exponentialRampToValueAtTime(.0001,at+length);
     if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;env.connect(p);p.connect(master)}else env.connect(master);
     if(tone)src.start(at);else src.start(at,Math.random()*.26);
     src.stop(at+length+.012)
   }
   if(kind==='fuse'){
     for(let n=0;n<5;n++)voice(n*.29,.419,1301+n*455,4200+n*619,(.114+n*.028)*strength,1.9,sidePan,.063,.148);
     voice(0,.117,2201,572,.32*strength,2,sidePan);return
   }
   if(kind==='pullUp'||kind==='shield'){
     const heat=kind==='shield',hz=heat?734:1024;
     for(const t of [0,.155]){
       voice(t,.119,hz,hz,.065,0,0,.005,.052);
       voice(t,.078,hz*2,hz*2,.018,0,0,.002,.024)
     }
     if(heat){
       // Heat shields buckle close to the star. The vibration travels
       // from one engine mount to the other through the cabin.
       const side=Math.sin(now*7)>0?.69:-.69;
       voice(.071,.52,177,66,.53*strength,1.04,side,.063,.083);
       voice(.164,.49,486,288,.239*strength,8.71,-side,.117,.084);
       voice(.27,.16,2941,841,.23*strength,2.48,side,.002);
       voice(.29,.42,105,36,.32*strength,.74,0,.023)
     }
     return
   }
   if(kind==='buffet'){
     voice(0,.39,144,45,.39*strength,1.8,sidePan,.047,.064);
     voice(.068,.32,689,211,.21*strength,1.7,-sidePan,.058);
     voice(.12,.37,1830,467,.14*strength,1.37,sidePan,.083);return
   }
   if(kind==='ringIce'){
     // Ice spatter transmitted through the fuselage, crossing ear to ear.
     for(let n=0;n<14;n++){
       const hit=n*.037+.021*Math.sin(n*1.3),pan=.82*Math.sin(n*5.56);
       const f=3600+2100*Math.sin(n*.85);
       voice(hit,.047,f,471,.22*strength,3.6,pan,.001);
       voice(hit+.006,.115,.091*f,.054*f,.058*strength,6,pan,.002)
     }
     voice(.036,.76,119,46,.32*strength,1.07,-.07,.027);return
   }
   if(kind==='bowstring'){
     voice(0,.19,263,99,.13*strength,0,sidePan,.003);
     voice(.007,.24,1196,571,.12*strength,11,sidePan,.003);
     voice(.021,.23,4130,563,.28*strength,.7,sidePan);return
   }
   if(kind==='shutter'){
     // First curtain, release and mirror return.
     voice(0,.063,6347,737,.226*strength,1.37,.11,.001);
     voice(.01,.049,417,174,.125*strength,0,.09,.002);
     voice(.084,.108,4163,2091,.131*strength,2.12,-.12,.002);
     voice(.111,.124,740,193,.079*strength,.55,-.041,.001);return
   }
   if(kind==='pop'||kind==='rattle'||kind==='boom'){
     const big=kind==='boom',fast=kind==='rattle',speed=.95+Math.random()*.1;
     voice(0,fast?.095:.16,5200*speed,540,fast?.52:.78,.72,sidePan);
     voice(0,big?.42:.21,big?135:218,41,big?.29:.18);
     voice(.015,big?.52:.19,big?930:1480,83,big?.81:.49,.65);
     voice(.093,big?.54:.23,1900,312,fast?.09:.19,1,-.43);
     return
   }
   if(kind==='swing'){
     voice(0,.29,313,2150,.29,.78,-.22);voice(.046,.31,1372,156,.39,1.3,.45);return
   }
   if(kind==='knock'||kind==='crateReply'){
     const reply=kind==='crateReply';
     for(const delay of reply?[0,.081,.284]:[0,.179]){
       const k=(reply?1.43:1)*(delay?.95:1),side=reply?.21:-.13;
       // The board rings under the knuckle. A lighter knock answers
       // from inside the box, followed by a short intake of breath.
       voice(delay,.16,219*k,152*k,.106,0,side,.003);
       voice(delay,.105,1430*k,413*k,.29,1.2,side,.002);
       voice(delay+.003,.163,537*k,498*k,.18,6,side,.004)
     }
     if(reply){
       voice(.37,.23,514,1012,.027,0,.14,.03,.044);
       voice(.365,.31,1710,3480,.063,.91,.17,.052,.039)
     }
     return
   }
   if(kind==='fruit'){
     for(let i=0;i<8;i++)voice(.022*i,.07,3620-i*193,962,.109,.83,.04);
     voice(.157,.184,374,116,.039);return
   }
   if(kind==='swim'){
     const rise=.8+Math.random()*.38,big=strength>.7;
     voice(0,big?.58:.38,492*rise,126,.24*strength,.63,sidePan,.052);
     voice(.024,.29,1170*rise,2170,.105*strength,.57,sidePan,.079);
     for(let i=0;i<(big?5:2);i++){
       const f=243+Math.random()*530;
       voice(.035+i*.05,.053,f,f*1.58,.069*strength,7.4,sidePan,.008)
     }
     return
   }
   if(kind==='spigot'){
     voice(0,.19,340,145,.078);
     voice(.025,.46,634,215,.093,1.25,sidePan,.12);
     voice(.397,.086,1260,746,.062);return
   }
   if(kind==='raindrop'){
     const f=967+397*Math.sin(37*now);
     voice(0,.023,3126,1248,.093*strength,1.52,sidePan,.001);
     voice(.003,.037,f,f*1.56,.041*strength,0,sidePan,.001);return
   }
   if(kind==='drip'){
     voice(0,1.71,2260,986,.036,1.35,sidePan,.19,.66);
     for(let i=0;i<18;i++){
       const f=630+290*Math.sin(i*3.72);
       voice(i*.102+.018*Math.sin(1.76*i),.078,f,f*1.67,.017,0,.244*Math.sin(i*1.35),.003)
     }
     return
   }
   if(kind==='fillFlask'){
     voice(0,.16,376,144,.078);
     voice(.04,1.43,2740,986,.113,.65,sidePan,.26);
     for(let i=0;i<10;i++){
       const at=.18+i*.13+.024*Math.cos(i*16),f=361+i*27;
       voice(at,.096,f,f*1.46,.041,0,.12);
       voice(at,.12,1470,413,.082,.79,.17)
     }
     voice(1.41,.17,313,126,.056);return
   }
   if(kind==='sip'){
     // Lip air, two short water transients and a low swallow.
     voice(0,.218,1780,3070,.037*strength,.88,0,.037,.126);
     voice(.062,.086,894,1595,.046*strength,2.2,.043,.011);
     voice(.141,.078,675,1225,.048*strength,2.5,-.033,.006);
     voice(.223,.149,374,155,.095*strength,1.79,0,.027);
     voice(.348,.42,745,548,.029*strength,1.1,0,.063,.058);
     return
   }
   if(kind==='tea'){
     // The lid and bail trail the weight of the body on the wood.
     voice(0,.129,193,98,.072*strength,0,sidePan,.002);
     voice(.002,.1,820,301,.18*strength,.76,sidePan,.003);
     for(const at of [.013,.073]){
       const k=at<.05?1:.35;
       voice(at,.052,4483,2217,.18*k*strength,.77,sidePan,.002);
       voice(at,.17,2230,2193,.016*k*strength,0,sidePan,.001);
       voice(at+.004,.126,3021,3009,.008*k*strength,0,sidePan,.001)
     }
     return
   }
   if(kind==='stopper'){
     voice(0,.16,272,102,.06);
     voice(.019,.41,880,687,.037,0,sidePan);
     return
   }
   if(kind==='laneReturn'){
     // The heel reaches the near wall before it carries down the lane.
     voice(.012,.083,962,481,.081*strength,1.1,.68*sidePan,.004);
     voice(.027,.147,611,264,.054*strength,1,-.54*sidePan,.005);
     voice(.079,.17,399,163,.036*strength,.8,.48*sidePan,.007);
     return
   }
   if(kind==='suitAir'){
     // Air moving through the regulator after a few strides. No
     // outdoor wind on the moon and no steady noise floor at rest.
     voice(0,.82,417,793,.051*strength,.88,-.09,.251,.135);
     voice(.074,.596,1190,1587,.018*strength,.81,.06,.237);
     voice(.93,1.38,698,236,.062*strength,.92,.086,.195,.18);
     voice(.96,.084,1384,533,.022*strength,1.39,-.084,.002);
     return
   }
   if(kind==='moonBoot'){
     // Through the suit, a low double footfall and the buckle settling.
     voice(0,.24,133,48,.12*strength,0,-.14);
     voice(.035,.13,431,125,.15*strength,.7,.17);
     voice(.099,.099,924,775,.017*strength,2,-.23);return
   }
   if(kind==='skiffBrush'){
     // Duct hits the ridge first, then sand rattles along that side.
     voice(0,.32,153,44,.19*strength,0,sidePan,.005);
     voice(.008,.25,1480,205,.49*strength,.69,sidePan,.012);
     voice(.038,.61,635,73,.4*strength,.81,sidePan,.042);
     for(let i=0;i<5;i++)voice(.045+i*.043,.155,2380-i*180,591,.18*strength/(1+i*.47),1.4,sidePan*(1-i*.18));
     return
   }
   if(kind==='skiffLand'){
     voice(0,.36,111,38,.114*strength);
     voice(.012,.43,490,96,.33*strength,.64,-.37,.032);
     voice(.037,.46,1150,164,.21*strength,.71,.43,.052);
     voice(.114,.24,204,145,.027*strength,0,.19);return
   }
   if(kind==='burrow'){
     // A low beating pair travels through the bed before the ridge breaks.
     voice(0,1.87,41,54,.102*strength,0,0,.57);
     voice(.048,1.7,82,103,.041*strength,0,-.11,.48);
     voice(.067,1.82,96,387,.31*strength,.67,.17,.73);return
   }
   if(kind==='breakSand'){
     voice(0,1.48,93,34,.137*strength,0,sidePan,.068);
     voice(.021,1.34,264,68,.48*strength,.61,sidePan,.116);
     voice(.113,1.24,1420,213,.189*strength,.68,sidePan,.28);
     voice(.39,.89,2810,833,.075*strength,.75,sidePan*.53,.13);return
   }
   if(kind==='carriage'){
     // The low part of the wheels on the rail carries through the glass.
     voice(0,.628,228,94,.146*strength,.92,sidePan,.121);
     for(const delay of [.103,.238]){
       voice(delay,.167,172,91,.054*strength,0,sidePan,.009);
       voice(delay,.118,419,280,.178*strength,1.9,sidePan,.007)
     }
     return
   }
   if(kind==='latch'){
     voice(0,.059,3660,1780,.205*strength,2.4,sidePan,.005);
     voice(.046,.111,1130,319,.22*strength,1.58,sidePan,.003);
     voice(.051,.142,187,76,.048*strength,0,sidePan,.006);
     voice(.106,.348,691,309,.048*strength,3,-.38,.088);return
   }
   if(kind==='passing'){
     // The tyre wash arrives before the exhaust note drops behind you.
     voice(0,.66,2640,490,.137*strength,.64,sidePan,.129);
     voice(.054,.71,318,102,.15*strength,1.27,sidePan,.134);
     voice(.038,.53,118,71,.028*strength,0,sidePan,.16);return
   }
   if(kind==='scrape'){
     voice(0,.19,1120,460,.24*strength,.71,sidePan);
     voice(.013,.135,3310,1780,.15*strength,1.3,sidePan);
     return
   }
   if(kind==='plastic'||kind==='bodywork'||kind==='post'||kind==='masonry'){
     const soft=kind==='plastic',ring=kind==='post',car=kind==='bodywork';
     const side=Math.min(.87,Math.max(-.87,sidePan));
     const k=Math.max(.08,Math.min(1,strength)),d=.099+.21*k;
     // First contact, the chassis taking the load, then loose trim settling.
     voice(0,d,soft?218:ring?147:112,soft?74:36,(soft?.094:.22)*k,0,side);
     voice(0,d*.7,soft?1074:1980,soft?320:109,(soft?.39:.74)*k,.71,side);
     if(ring||car){
       voice(.014,ring?.53:.26,ring?788:428,ring?712:359,.047*k,0,side);
       voice(.023,.17,3940,902,.38*k,1.12,side)
     }
     if(k>.22){
       voice(.058,.156,722,154,.29*k,.86,side*.66);
       voice(.125,.13,2420,660,.177*k,1.27,side*.45)
     }
     return
   }
   if(kind==='flyby'){
     // As the engine clears the listener, two close harmonics drop in pitch.
     const k=strength;
     voice(0,.83,470,116,.36*k,3.2,sidePan);
     voice(.08,.65,719,154,.34*k,5.7,sidePan);
     voice(.14,.57,1045,220,.26*k,9.2,sidePan);
     voice(.19,.8,174,47,.13*k,0,sidePan*.73);
     voice(.22,.68,2614,287,.19*k,1.1,sidePan);
     return
   }
   if(kind==='postRun'){
     // The freight transponder comes through the radio as the sun cuts out.
     voice(0,.22,2300,830,.047*strength,1.7,sidePan);
     for(const [i,hz] of [523,659,392].entries()){
       voice(.024+i*.114,i===2?.48:.16,hz,hz*.996,.034*strength,0,sidePan*(1-i))
     }
     return
   }
   if(kind==='cloud'){
     voice(0,.98,290,83,.31*strength,.69,-.29);voice(.13,1.26,2020,280,.16*strength,.52,.4);
     return
   }
   if(kind==='pressure'){
     for(const side of [-1,1]){
       const d=side>0?.13:0;
       voice(d,.91,3570,831,.094*strength,1.25,.47*side,.062);
       voice(d+.026,.42,635,167,.12*strength,1.76,.38*side)
     }
     voice(.32,.86,121,83,.036*strength);return
   }
   if(kind==='gear'){
     // Stagger the four struts, then let the suspension ring through the seat.
     for(const [i,pan] of [-.45,.45,-.31,.31].entries()){
       voice(.026*i,.18,1780-i*106,305,.13*strength,2.1,pan);
       voice(.026*i,.13,132-i*8,61,.05*strength,0,pan)
     }
     voice(.046,.63,98,44,.079*strength);
     voice(.106,.38,990,360,.083*strength,4.2,-.09);
     return
   }
   if(kind==='vane'){
     voice(0,.16,1024,553,.066*strength,5.1,sidePan);
     voice(.08,.27,702,472,.029*strength,3.6,sidePan);return
   }
   if(kind==='iceStep'){
     voice(0,.18,3910,761,.12*strength,.8,sidePan);
     voice(.029,.26,742,160,.18*strength,1.6,sidePan);
     return
   }
   if(kind==='ignition'){
     for(const side of [-1,1]){
       const d=side<0?.016:.185;
       voice(d,.174,1210,307,.17*strength,1.25,.55*side,.005);
       voice(d+.09,1.42,133,484,.132*strength,2.17,.46*side,.241,.24);
       voice(d+.28,1.66,57,120,.056*strength,0,.34*side,.214,.065)
     }
     voice(.54,.91,159,37,.126*strength,0,0,.026);
     return
   }
   if(kind==='windup'){
     voice(0,1.14,127,51,.11*strength);voice(.42,.64,255,1711,.29*strength,.86);return
   }
   if(kind==='smack'){
     voice(0,.28,242,37,.27);voice(.014,.36,2206,123,.62,.86);
     voice(.15,.66,362,1382,.061);voice(.16,.83,495,2291,.029);
     voice(.96,.52,1818,1825,.037);voice(.97,.48,2723,2717,.019);return
   }
   if(kind==='cord'){
     voice(0,.122,1210,4620,.043*strength,1.12,sidePan,.037);
     voice(.056,.07,1844,339,.145*strength,.8,sidePan,.002);return
   }
   if(kind==='mat'||kind==='canvas'){
     const canvas=kind==='canvas';
     voice(0,.102,canvas?152:104,54,.069*strength,0,sidePan,.004);
     voice(.006,.087,canvas?1190:735,320,.156*strength,.68,sidePan,.002);
     if(canvas)voice(.018,.206,149,78,.04*strength,0,sidePan);return
   }
   if(kind==='deskBell'){
     // A spring click and a slightly mistuned pair of modes in the bowl.
     voice(0,.056,2610,529,.19*strength,.94,sidePan,.002);
     for(const [hz,gain,len] of [[1239,.092,.86],[1245,.052,.697],[2519,.034,.382],[3641,.021,.184]]){
       voice(.003,len,hz,hz*.999,gain*strength,0,sidePan,.002,.015)
     }
     return
   }
   if(kind==='washer'){
     // The edge touches first. Paper softens each of the two little rebounds.
     for(const [at,v] of [[0,1],[.075,.58],[.116,.27]]){
       voice(at,.055,2140,673,.33*strength*v,.68,sidePan,.002);
       voice(at,.103,3520,3484,.063*strength*v,0,sidePan,.001)
     }
     voice(.077,.198,1130,3910,.103*strength,1.32,sidePan,.04);return
   }
   if(kind==='bell'){
     for(const [hz,gain] of [[742,.065],[1168,.035],[1669,.027],[2316,.016]]){
       voice(0,1.29,hz,hz*.996,gain*strength,0,sidePan)
     }
     voice(0,.087,4200,960,.18*strength,1,sidePan);return
   }
   if(kind==='running'||kind==='boards'){
     // Crowd footsteps have their own limit. They cannot swallow the
     // player's next heel strike or alternate between the player's feet.
     if(now-crowd<.052)return;
     crowd=now;
     const f=kind==='boards'?164:136;
     voice(0,.114,f,49,.11*strength,0,sidePan,.003);
     voice(.006,.14,2371,593,.36*strength,.83,sidePan,.003);
     voice(.043,.088,830,524,.22*strength,.71,sidePan);
     return
   }
   if(kind==='horn'){
     for(const hz of [391,493,782,1173])voice(0,.37,hz,hz*.988,(hz<700?.052:.021)*strength,0,sidePan,.024);
     voice(.073,.51,652,498,.12*strength,1.4,sidePan,.085);return
   }
   if(kind==='deckHit'){
     voice(0,.257,131,48,.233*strength,0,sidePan,.004);
     voice(.002,.109,3760,581,.29*strength,.8,sidePan,.001);
     // A second, quieter thump comes back from the fastening rails.
     for(const [hz,pan] of [[239,-.27],[359,.26],[526,.18],[902,-.13]]){
       voice(.006,.481,hz,hz*.979,.048*strength,0,pan,.003);
     }
     voice(.096,.25,137,73,.096*strength,.2,sidePan,.007);
     return
   }
   if(kind==='tumble'){
     voice(0,.22,126,44,.125*strength,0,sidePan);
     voice(.014,.19,1060,260,.45*strength,.63,sidePan);
     voice(.082,.28,3700,820,.13*strength,.78,sidePan);
     return
   }
   // Bay 02. The rising corona is a timing cue. Match its length to
   // Gale's wind-up. The reflected crack comes back from the port wall.
   if(kind==='corona'){
     const span=1.285*strength;
     voice(0,span+.13,149,719,.038,0,-.18,span*.89);
     voice(0,span+.19,208,6183,.32,2.15,.19,span*.94);
     voice(.19,span-.07,141,79,.13,0,.04,span*.76);
     return
   }
   if(kind==='squall'){
     voice(0,.119,7890,942,.63,.73,-.11,.002);
     voice(.003,.72,1408,67,.76,.62,.16,.007);
     voice(.014,.67,108,31,.24);
     voice(.079,.69,1597,110,.28,1.19,-.81,.018);
     voice(.23,1.16,420,56,.26,.98,.76,.067);return
   }
   if(kind==='gust'){
     voice(0,1.29,3061,121,.48*strength,.76,-.41,.136);
     voice(.07,.99,3602,71,.41*strength,1.36,.48,.164);
     voice(.12,.94,497,64,.054*strength,0,0,.165);return
   }
   if(kind==='releaseAir'){
     voice(0,.42,3123,578,.33,1.4,-.18,.034);
     voice(.03,.38,318,672,.052,0,.22,.037);return
   }
   if(kind==='clutch'){
     voice(0,.082,966,490,.24*strength,1.38,sidePan,.003);
     voice(.075,.58,521,1878,.12*strength,3.5,sidePan,.37);return
   }
   if(kind==='snapRing'||kind==='brace'||kind==='plating'){
     const heavy=kind==='snapRing',plate=kind==='plating',k=.95+.11*Math.random();
     voice(0,.083,6390,1427,.47*strength,.91,sidePan,.002);
     voice(.005,.28,1523*k,93,.61*strength,.74,-sidePan,.003);
     voice(.008,.31,231*k,46,.15*strength,0,sidePan,.003);
     if(plate){
       for(let i=0;i<3;i++)voice(.057+i*.08,.16,1961*k,681*k,.29*strength/(i+1),4.1,sidePan,.003)
     }else{
       voice(.015,heavy?.81:.39,921*k,727*k,.036*strength,0,-.34);
       voice(.016,heavy?.42:.26,1325*k,1256*k,.027*strength,0,.41)
     }
     return
   }
   if(kind==='leather'||kind==='bagThud'){
     const sack=kind==='bagThud',pitch=[1.1,.973,1.025,.945,1.046][++take%5];
     // The wrist strap snaps before the soft body of the pad compresses.
     voice(0,.079,4621*pitch,1340,.305*strength,.44,sidePan,.0013);
     voice(.003,.127,1310*pitch,492,.57*strength,.612,sidePan,.002,.004);
     voice(.004,sack?.314:.211,(sack?130:186)*pitch,64,.177*strength,0,sidePan,.005);
     voice(.036,.284,866,330,.178*strength,.537,-sidePan*.73,.015);
     voice(.077,.47,626,271,.097*strength,.7,sidePan*.33,.026);
     if(sack){
       voice(.051,.49,273,69,.103*strength,.86,sidePan,.021);
       for(const offset of [.12,.155,.306])voice(offset,.16,4806*pitch,2121,.098*strength,4,sidePan,.003)
     }
     return
   }
   if(kind==='dribble'){
     voice(0,.119,184,78,.181*strength,0,sidePan,.002);
     voice(.008,.139,332,153,.209*strength,6,sidePan,.005);
     voice(0,.047,2361,790,.178*strength,.77,sidePan,.002);return
   }
   if(kind==='wing'){
     voice(0,.155,468,143,.179*strength,.78,sidePan,.036);
     voice(.032,.184,2111,556,.121*strength,1.22,sidePan,.051);
     voice(.118,.122,703,1456,.068*strength,1.3,sidePan,.042);return
   }
   if(kind==='sleeveSlide'){
     voice(0,.187,811,1890,.092*strength,3.4,sidePan,.05);
     voice(.104,.203,3116,2907,.127*strength,16,sidePan,.002);return
   }
   if(kind==='weight'){
     voice(0,.225,141,42,.193*strength,0,sidePan,.002);
     voice(0,.133,1143,136,.37*strength,.73,sidePan,.003);
     voice(.017,.193,2856,2323,.129*strength,9.3,sidePan,.004);return
   }
   if(kind==='sleeve'){
     voice(0,.181,782,2842,.091*strength,.71,sidePan,.061);
     voice(.012,.183,1775,1107,.087*strength,1.4,sidePan,.053);return
   }
   if(kind==='glove'){
     voice(0,.164,164,53,.15*strength);
     voice(.006,.14,996,123,.39*strength,.66);
     voice(0,.093,3617,625,.18*strength,.76);return
   }
   if(kind==='pads'){
     for(const offset of [0,.13,.27,.39])voice(offset,.18,592,84,.32,.62);
     return
   }
   if(kind==='loss'){
     voice(0,.82,114,23,.34);
     voice(0,.37,560,61,.36,.65);
     voice(.026,1.14,104,34,.27,1.5);
     voice(.12,1.64,191,86,.08);
     voice(.14,1.65,196,89,.062);
     voice(.26,1.6,1133,1104,.016);
     return
   }
   if(kind==='arrive'){
     voice(0,1.87,98,97,.051);voice(.23,1.56,147,146,.046,0,-.32);
     voice(.48,1.76,220,220,.022,0,.27);voice(.77,1.25,440,438,.008);
     return
   }
   if(kind==='mint'){
     if(!mint){
       const data=teaStream(ctx.sampleRate);
       mint=ctx.createBuffer(1,data.length,ctx.sampleRate);
       mint.copyToChannel(data,0)
     }
     const stream=ctx.createBufferSource(),level=ctx.createGain();
     stream.buffer=mint;level.gain.value=.39*strength;stream.connect(level);
     if(ctx.createStereoPanner){
       const pan=ctx.createStereoPanner();
       pan.pan.value=sidePan;level.connect(pan);pan.connect(master)
     }else level.connect(master);
     stream.start(now);return
   }
   if(kind==='pour'){
     // The bottle gulps as air gets back in. The resonant pitch rises with the level.
     for(let i=0;i<7;i++){
       const t=i*.14,hz=435+i*68;
       voice(t,.22,hz,hz*2,.078*strength,2.6,.09);
       voice(t+.04,.123,144+i*9,232+i*18,.019*strength);
       voice(t+.013,.18,2380,3210,.043*strength,.91,.12)
     }
     return
   }
   if(kind==='glass'){
     for(const hz of [1124,1820,3220]){
       voice(0,.25,hz,hz*.996,.021*strength);
       voice(.087,.39,hz*1.15,hz*1.13,.016*strength)
     }
     voice(0,.115,224,83,.093*strength);return
   }
   if(kind==='car-open'){
     // The latch releases before the rubber seal peels away.
     voice(0,.064,2870,1592,.34*strength,1.6,sidePan,.003);
     voice(.023,.136,1110,251,.38*strength,1.21,sidePan,.003);
     voice(.03,.15,177,79,.078*strength,0,sidePan,.004);
     voice(.13,.32,498,359,.079*strength,3,sidePan,.065);return
   }
   if(kind==='car-shut'){
     voice(0,.174,667,87,.46*strength,.6,sidePan,.077);
     voice(.057,.234,122,61,.23*strength,0,sidePan,.005);
     voice(.063,.207,352,168,.77*strength,1.16,sidePan,.004);
     voice(.077,.124,2241,692,.41*strength,.81,sidePan,.002);
     voice(.11,.16,1402,443,.135*strength,2.83,sidePan,.003);
     voice(.179,.24,220,84,.12*strength,1,-sidePan,.012);return
   }
   if(kind==='starter'){
     for(let i=0;i<3;i++)voice(.07*i,.125,421,207,.17*strength,1.4,.01);
     voice(.14,.41,42,121,.125*strength,0,0,.055,.097);
     voice(.14,.49,188,451,.225*strength,1.44,0,.045,.073);
     voice(.327,.52,109,44,.11*strength,0,0,.034);return
   }
   if(kind==='mooring'){
     voice(0,.31,118,48,.146*strength);
     voice(.012,.155,1654,219,.25*strength,.86,-.29);
     voice(.07,.27,427,416,.047*strength);
     for(const delay of [.151,.189,.241]){
       voice(delay,.075,3618,2041,.087*strength,1.3,.46);
       voice(delay,.24,1047,1042,.012*strength)
     }
     return
   }
   if(kind==='ferry'){
     // Air reaches the second horn a fraction late. The last call
     // returns off the far bank, low-passed and on the other shoulder.
     for(const [hz,dt,amp,pos] of [[117.8,0,.066,-.62],[143.3,.073,.038,-.58],[118.2,.49,.012,.57]]){
       for(const [i,v] of [1,.75,.54,.26,.08].entries()){
         const f=(i+1)*hz;
         voice(dt+i*.008,1.93,f*.992,f*.982,amp*v*strength,0,pos,.091,.74)
       }
     }
     voice(0,1.61,640,308,.044*strength,.78,-.62,.053,.68);return
   }
   if(kind==='needle'){
     voice(0,.049,1580,270,.12,1.18);
     for(const d of [.029,.083,.22,.294,.46])voice(d,.023,3600,768,.067,.69);
     voice(0,.72,1920,777,.041,.64);return
   }
   if(kind==='escapement'){
     voice(0,.048,3730,1120,.064*strength,1.72,sidePan,.001);
     voice(.017,.047,1783,884,.047*strength,2.33,sidePan,.002);
     voice(.006,.036,607,521,.009*strength,0,sidePan,.001);
     return
   }
   if(kind==='windClock'){
     for(let i=0;i<6;i++){
       voice(i*.07,.052,2800,1185,.094,1.39,sidePan);
       voice(i*.07+.019,.044,896,374,.024,0,sidePan)
     }
     return
   }
   if(kind==='seal'){
     voice(0,.22,184,53,.104*strength);
     voice(.032,.94,4185,461,.31*strength,.86,-.34,.052);
     voice(.091,.96,2509,472,.243*strength,1.14,.29,.069);
     voice(.12,.94,77,113,.048*strength,0,0,.374);
     voice(.79,.44,117,39,.072*strength);
     return
   }
   if(kind==='stool'){
     voice(0,.181,610,183,.085*strength,.83,-.11,.038);
     voice(.013,.104,178,96,.044*strength,0,-.07);
     voice(.076,.219,1274,428,.048*strength,1.11,.09,.026);
     voice(.17,.16,186,82,.046*strength);return
   }
   if(kind==='tray'){
     voice(0,.38,510,1625,.131*strength,.87,sidePan,.087);
     voice(.055,.33,179,196,.027*strength);
     voice(.284,.185,508,101,.061*strength,1.12,sidePan);
     voice(.29,.105,123,72,.077*strength);return
   }
   if(kind==='mist'){
     voice(0,1.27,6421,2965,.133*strength,.78,sidePan,.156);
     voice(.426,1.06,2174,527,.117*strength,.51,-sidePan,.287);
     for(let i=0;i<6;i++){
       const pitch=783+275*Math.sin(i*1.71);
       voice(.61+.156*i+.07*Math.cos(i*2.24),.076,pitch,pitch*1.94,.016*strength,0,sidePan)
     }
     return
   }
   if(kind==='lid'){
     voice(0,.119,1662,532,.326,.63,-.09);
     voice(.012,.071,743,245,.131,0,-.09);
     voice(.467,.073,2860,1040,.432,1.45,.3);
     voice(.627,.06,3170,1610,.126,1.61,.39);return
   }
   if(kind==='card'||kind==='deal'){
     // One dry brush across the felt, then the edge hits the table.
     for(let i=0;i<(kind==='deal'?4:1);i++){
       const pan=kind==='deal'?-.23+.46*(i%2):sidePan,t=i*.067;
       voice(t,.093,1420+172*i,4850,.142,.76,pan,.017);
       voice(t+.062,.074,278,84,.096,0,pan,.002);
       voice(t+.061,.046,3390,718,.091,1.2,pan,.002)
     }
     return
   }
   if(kind==='marker'){
     // The fibre tip drags on the cup, then lifts at the edge of each stroke.
     voice(0,.119,2283,4130,.112,1.68,sidePan,.012,.036);
     voice(.022,.078,1112,792,.031,4.35,sidePan);return
   }
   if(kind==='paper'){
     voice(0,.129,770,2770,.22,.69,-.35);
     voice(.064,.152,3160,809,.157,.98,.29);
     voice(.148,.105,1450,481,.166,.67,.19);return
   }
   if(kind==='clap'){
     voice(0,.085,1330,475,.42*strength,.76,sidePan,.002);
     voice(.008,.128,3860,1150,.255*strength,1.07,sidePan,.003);
     voice(.057,.24,1820,725,.124*strength,.88,-sidePan*.87,.018);return
   }
   if(kind==='encore'){
     // A short answer from the band, followed by the next table clapping.
     for(const [i,hz] of [294,349,440,587].entries()){
       voice(.107*i,.69,hz,hz*.998,.044*strength,0,sidePan,.014);
       voice(.107*i,.31,hz*2,hz*2.002,.014*strength,0,sidePan)
     }
     for(let i=0;i<8;i++)voice(.49+i*.147+.029*Math.sin(i*4),.184,1760+i*136,513,.167*strength,.99,-.47+.33*Math.sin(i),.003);
     return
   }
   if(kind==='runner'){
     // Rubber rollers in the aluminium track, then the two soft stops.
     voice(0,.281,312,132,.082*strength,0,0,.018);
     for(const side of [-.37,.37]){
       voice(0,.322,1810,514,.163*strength,1.45,side,.048);
       voice(.263+.021*side,.116,581,112,.209*strength,.98,side,.003)
     }
     return
   }
   if(kind==='liftSlide'){
     for(const edge of [-.28,.28]){
       voice(0,.36,350,740,.096*strength,2.3,edge,.108);
       voice(.12,.239,2150,550,.124*strength,3.1,edge,.05)
     }
     voice(.302,.166,196,68,.123*strength,0,sidePan);
     voice(.313,.134,3060,216,.29*strength,.89,sidePan);return
   }
   if(kind==='liftRide'){
     // The cable takes the load before the motor climbs through the cabin.
     voice(0,.242,124,54,.094*strength);
     voice(.033,1.07,63,123,.046*strength,0,0,.26);
     voice(.054,.967,197,407,.111*strength,2.5,-.21,.24);
     voice(.536,.485,601,109,.137*strength,1.71,.23,.193);
     voice(.917,.11,226,88,.065*strength);return
   }
   if(kind==='shopBell'){
     voice(0,.45,930,322,.11*strength,.85,-.21);
     for(const [delay,hz] of [[.025,1244],[.165,932]]){
       voice(delay,.74,hz,hz*.999,.046*strength,0,.14);
       voice(delay,.3,hz*2.03,hz*2.02,.008*strength,0,.16)
     }
     return
   }
   if(kind==='cooler'){
     // Plastic bail takes the weight, then two cubes hit the lid.
     voice(0,.16,288,104,.11*strength,0,sidePan);
     voice(.008,.11,2800,590,.31*strength,.92,sidePan);
     voice(.104,.24,1240,1192,.027*strength,0,sidePan);
     voice(.113,.183,2900,1250,.17*strength,2.3,sidePan);
     voice(.186,.15,1974,1852,.019*strength,0,sidePan);return
   }
   if(kind==='receipt'){
     for(let i=0;i<8;i++)voice(.029*i,.064,2100,990,.08,.97,-.38);
     voice(.24,.18,1450,4070,.12,.88,-.31);return
   }
   if(kind==='stubs'){
     // A rubber roller under load, followed by the cutter and its return.
     const s=1.86*strength;
     voice(0,.304,262,376,.026*s,0,sidePan,.029,.181);
     voice(.013,.251,747,1101,.012*s,0,sidePan,.023,.151);
     for(let j=0;j<10;j++)voice(.023*j,.056,1760,975,.058*s,1.18,sidePan,.004);
     voice(.262,.097,348,116,.118*s,.8,sidePan,.002);
     voice(.263,.108,3960,1870,.146*s,.93,sidePan,.001);
     voice(.306,.064,1867,740,.081*s,2.1,sidePan,.001);
     return
   }
   if(kind==='roulette'){
     for(let i=0;i<8;i++){
       const pan=Math.sin(i*1.28)*.44;
       voice(i*.046+i*i*.006,.08,1160,584,.026,0,pan);
       voice(i*.046+i*i*.006,.055,3040,1100,.069,1.1,pan)
     }
     return
   }
   if(kind==='stamp'){voice(0,.095,185,58,.12);voice(.019,.16,1512,274,.21,.84);return}
   if(kind==='laptop'){
     // Thin aluminium contacts the rubber stop, then the desk resonates.
     voice(0,.043,3560,1200,.14*strength,1.33,sidePan,.001);
     voice(.003,.073,419,256,.087*strength,.23,sidePan,.001);
     voice(.008,.148,142,96,.152*strength,0,sidePan,.002);
     return
   }
   if(kind==='keys'){
     const base=1+Math.random()*.21;
     for(const delay of [0,.073,.138,.296]){
       voice(delay,.034,2240*base,1020,.105*strength,1.43,sidePan,.002);
       voice(delay+.003,.069,delay>.29?313:506,247,.033*strength,0,sidePan,.003)
     }
     return
   }
   if(kind==='fan'){
     voice(0,.048,2371,544,.143,1.37,0,.003);
     voice(.037,3.2,116,181,.044*strength,0,0,.34,1.821);
     voice(.103,3.04,437,884,.117*strength,1.046,-.11,.52,1.853);
     for(let j=0;j<5;j++)voice(.34+j*.428,.18,4460,1387,.035*strength,1.21,.14*Math.sin(j),.016);
     return
   }
   if(kind==='cup'){
     voice(0,.052,2366,821,.098,1.18,sidePan,.002);
     voice(0,.42,942,930,.073*strength,0,sidePan,.003);
     voice(.014,.19,2106,2109,.038*strength,0,sidePan,.002);
     return
   }
   if(kind==='edit'){
     voice(0,.272,665,663,.047*strength,0,sidePan);
     voice(.124,.531,997,991,.053*strength,0,sidePan);
     return
   }
   if(kind==='shopStep'){
     // A heel on the floorboards, muffled by the shop window.
     voice(0,.142,202,68,.124*strength,0,sidePan,.006);
     voice(.003,.087,1493,462,.34*strength,1.8,sidePan,.003);
     voice(.029,.218,404,191,.24*strength,2.1,sidePan,.012);
     return
   }
   if(kind==='switch'){voice(0,.053,1090,570,.025);voice(.006,.054,2160,1130,.03,1);return}
   if(!surfaces[kind]||now-last<.102||strength<.03)return;
   last=now;side*=-1;
   const [heel,hz,duration,amount]=surfaces[kind],v=Math.min(1.5,strength),k=.84+Math.random()*.31;
   if(kind==='wetStone'){
     // A sole displaces a thin film, then breaks suction as it lifts.
     voice(0,.139,heel*k,43,.071*v,0,side*.15,.014);
     voice(.005,.105,hz*k,246,.156*v,.93,side*.175);
     voice(.011,.086,3114*k,937,.081*v,.72,side*.21,.004);
     voice(.074+.02*Math.random(),.089,794*k,2553,.044*v,2.1,side*.21,.017);
     return
   }
   if(kind==='bluestone'){
     const load=v*(side>0?.91:1.05);
     voice(0,.152,heel*k,47,.074*load,0,side*.14,.016);
     voice(.007,duration,hz*k,237,.144*load,.83,side*.17);
     voice(.055+.022*Math.random(),.162,1547*k,571,.056*load,1.3,side*.13,.037);
     return
   }
   voice(0,.117,heel*k,49,.062*v,0,side*.19);
   voice(.004,duration,hz*k,hz*.29,.22*v,.7,side*.19);
   voice(.049,duration*.73,hz*1.8,hz*1.07,amount*.22*v,1.2,side*.19);
   if(kind==='sand'||kind==='grass'){
     for(let i=0;i<6;i++)voice(.02+Math.random()*.098,.035,1200+Math.random()*3100,460,.037*v,2,side*.28)
   }
   if(kind==='grate'){
     voice(.014,.157,674*k,592*k,.029*v,0,side*.19);
     voice(.047,.231,924*k,884*k,.019*v,0,side*.24)
   }
   if(kind==='metal'){voice(.01,.24,427*k,401*k,.021*v);voice(.014,.29,739*k,702*k,.008*v)}
 }
 return play
}

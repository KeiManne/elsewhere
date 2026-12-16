// Both formats follow the same game routes. Change the lens and camera path
// for portrait while keeping every action on the same frame.
const sources=[...require('./shots.cjs'),...require('./window.cjs'),...require('./scouts.cjs')(false)]
const from=name=>sources.find(s=>s.name===name)
const shop=()=>{
 const act=(s,n,stop)=>{
  const keys=s.split('').map(x=>'Key'+x);for(const k of keys)key(k);
  for(let i=0;i<n;i++){step(1);if(stop&&prompted().includes(stop))break}
  for(const k of keys)key(k,false);if(stop)test(prompted().includes(stop),stop+' at '+prompted())
 };
 window.drawNow=false;
 try{
  act('E',1);step(156);act('W',61);act('WD',11);act('W',36);act('WA',19);act('W',190,'Afterglow');
  act('E',1);step(270);test(prompted().includes('Hold up'),'till '+prompted());act('E',1)
 }finally{window.drawNow=true}
 step(2)
}

const filmed=[
 {...from('sail'),name:'blind',seconds:1.9,samples:16,roll:107,
  lens:(t,c)=>({loc:[4.381-6.566*t,c.loc[1]-2.764+11.739*t*t,c.loc[2]-13.668+7.749*t],aim:[.217-1.03*t,c.loc[1]-3.837+17.229*t*t,c.loc[2]-10.352-14.978*t],fov:52.445-6.991*t,roll:.128-.271*t})},
 {name:'desk',go:'house',seconds:2.2,samples:16,roll:8,save:from('blast').save,
  lens:t=>{const f=Math.max(0,Math.min(1,(t-.091)/.508)),a=f*f*(3-2*f)
   return {loc:[1.701-.193*t,1.468-.09*t,1.717-.355*t],aim:[1.211,1.197-.022*t,.685],focus:(1.225-.412*t)+.672*(1-a),iris:.025,roll:-.046+.028*t,fov:29.68+4.873*t}}},
 {...from('delayed'),name:'pullaway',seconds:1.8,samples:16,roll:57,
  lens:(t,c)=>({loc:[-1.672+.747*t,.237+.24*t,33.457-13.82*t+.14*t*t],aim:[-4.472+2.658*t,.636-.01*t,c.loc[2]-6.817],fov:37.22+22.947*t,roll:.113-.182*t})},
 {...from('box'),name:'gift',seconds:1.7,samples:16,roll:46,
  lens:(t,c)=>({loc:[-3.236-1.748*t,.611+.336*t,-34.3-6.138*t*t],aim:[.378,.968,c.loc[2]-7.62],fov:41.728+13.63*t,roll:.15-.266*t})},
 {...from('mantleblue'),name:'gleam',seconds:1.9,roll:2,
  lens:t=>({loc:[2.58+.628*t,4.947+.859*t,17.919-1.142*t],aim:[.35,5.603+.886*t,20.107],fov:47.455-12.58*t,roll:-.174+.26*t})},
 {...from('flare'),name:'hood',seconds:1.5,roll:41,
  lens:(t,c)=>({delta:[0,-1.267,-7.953],pitch:.046-.037*t,fov:55.71+10.49*t})},
 {name:'relay',go:'circuit',seconds:1.3,samples:16,roll:0,setup:()=>{click('#garage .ride button:last-child');key('KeyW');skip(576)},
  lens:(t,c)=>{
  const d=36.828-30.044*t
  return {loc:[143.208-.5285*d-2.732*(1-t)**2,6.76+d*.119+.451*(1-t),-111.77-.836*d],aim:[143.208,6.7617,-111.77],pitch:-.108*t*t-.015,yaw:.033*(1-t)-.016*t,fov:58.4-2.4*t,roll:.052-.081*t}
 }},
 {name:'freezer',go:'garage',seconds:2.25,roll:20,setup:shop,
  lens:t=>({loc:[10.57+2.625*t,.396+.109*t,-6.63],aim:[14.667,1.36-.64*t,-6.41],fov:51.22+21*t,roll:-.069+.134*t,focus:4.472-2.724*t,blur:.14})},
 {name:'counter',go:'garage',seconds:1.96,roll:0,setup:shop,
  during:i=>{
   if(i)return
   skip(114);key('KeyW');until(()=>prompted().includes('downstairs'),120);key('KeyW',false)
   window.drawNow=false
   try{packingFloor();key('KeyW');key('KeyX');skip(43)}finally{window.drawNow=true}
  },
  lens:t=>({loc:[9.32-.149*t,-2.399+.136*t,-2.471-.524*t],aim:[11.11,-2.288-.146*t,-2.913-.557*t],roll:.084-.203*t,fov:53.1+2.615*t})},
 {...from('bound'),name:'leap',seconds:1.6,roll:14,
  lens:(t,c)=>({loc:[c.loc[0]+.81*t,c.loc[1]-1.764+4.981*t*t,-11.88+1.868*t],aim:[c.loc[0]+3.818,c.loc[1]-1.122,-9.402],fov:46.61+14.33*t,roll:.102-.562*t*t})},
 {...from('cancellation'),name:'sent',
  lens:t=>{
   const r=Math.max(0,(t*52.5-37.28)/19.53), dx=2.36*r*r*(3-2*r)
   return {loc:[11.493-.086*t-dx,8.222+.157*t,47.118-.027*t-.108*dx],aim:[11.887-.114*t-dx,7.884-.055*t,47.686-.108*dx],fov:31.547-4.25*t,roll:.003-.128*t,focus:.733+.142*t,iris:.008,stage:'print',t}
  }},
 {...from('arc'),name:'intercept',samples:16,roll:497,
  lens:t=>({delta:[1.513-2.637*t,-.813-.227*t,-15.34-3.741*t],pitch:.169-.043*t,yaw:.104-.226*t,fov:45.331+8.43*t,roll:-.009+.116*t,stage:'intercept',t})},
 {name:'squall',go:'cantina',seconds:2.6,samples:24,roll:0,save:['liner-watch','liner-blade'],
  setup:()=>{
   const walk=(c,n)=>{press(c,n);step(24)};
   walk('W',30);walk('D',36);walk('W',45);test(prompted().includes('Gale'),'at '+prompted());
   click('#interact');step(4);click('#reply');step(6);
   test(prompted().includes('Challenge'),'at '+prompted());click('#interact');step(4);press('W',24);
  },
  lens:t=>{
  const x=-13.173-.318*t, z=-3.119-.977*t
  return {loc:[x,1.627+1.148*t,z],aim:[-13.638-.153*t,2.041+.703*t,-4.955+.161*t],roll:.046-.081*t,fov:37.591-11.842*t,focus:Math.hypot(x+13.601,z+4.838,.54-.56*t),iris:.0247,stage:'squall',t}
 }},
 {...from('arc'),name:'bank',seconds:1.6,samples:16,roll:531,
  lens:t=>({delta:[.615-.967*t,-1.221-.46*t,-.384+.42*t],pitch:.243+.045*t,yaw:-.04+.081*t,fov:59.84-8.471*t,roll:-.93+2.266*t*t*(3-2*t),stage:'bank',t})},
 // The storm runs at half speed after the strike. Keep the camera on the 30 fps timeline.
 {name:'stormlight',go:'cantina',seconds:2.54,samples:16,roll:49,save:['liner-watch','liner-blade'],
  setup:()=>{
   const walk=(c,n)=>{press(c,n);step(24)};
   walk('W',30);walk('D',36);walk('W',45);test(prompted().includes('Gale'),'at '+prompted());
   click('#interact');step(4);click('#reply');step(6);
   test(prompted().includes('Challenge'),'at '+prompted());click('#interact');step(4);press('W',33);
  },
  during:i=>{if(i>=64)window.filmRate=.5},
  lens:t=>{
  const a=Math.max(0,Math.min(1,(t-.351)/.329)),q=a*a*(3-2*a)
  return {loc:[-9.715-1.668*t-1.751*q,1.279-.868*t-.195*q,-3.742+.887*t],aim:[-13.61,1.538-.74*t-.864*q,-3.908+.374*t+.768*q],roll:-.139+.117*t+.136*q,fov:42.91+16.62*t,stage:'stormlight',t}
 }},
 {...from('bound'),name:'leaves',seconds:1.6,
  lens:(t,c)=>({loc:[c.loc[0]+2.249-1.25*t,c.loc[1]+3.83*t,-10.62+1.913*t],aim:[c.loc[0]+4.118,c.loc[1]-1.693,-9.402],fov:57.92+13.146*t,roll:.11+.722*t})},
 {...from('blast'),name:'pads',seconds:2.17,roll:222},
 {...from('find'),name:'ink',seconds:2.8,samples:16,roll:154,
  lens:t=>{const m=t*t*(3-2*t)
   return {loc:[-.328+.288*t,1.747-.424*t,4.147+.616*t],aim:[.014-.193*m,.918+.034*t,5.284-.156*t],fov:28.331+5.751*t,roll:.039-.163*t,stage:'reach',focus:1.426-.881*t,iris:.007,t}}},
 {...from('dodge'),name:'tumble',seconds:68/30,roll:113,
  frame:(t,c,v)=>{
    const p=Math.min(1,t/.62),r=1-p*p*(3-2*p)
    return {...v,roll:v.roll+3.13*r,fov:v.fov-9.2*r+8.17*Math.sin(Math.PI*p),yaw:.695*r,pitch:-.027+.03*r+Math.cos(t*5)*.017}
  }},
 {name:'rider',go:'circuit',seconds:1.2,roll:0,setup:()=>{click('#garage .ride button:last-child');key('KeyW');skip(526)},
  lens:t=>({pitch:.129-.078*t,yaw:.038-.051*t,fov:47.15+16.855*t,roll:.132-.157*t})},
 {...from('arc'),name:'still',seconds:1.3,samples:16,roll:502,
  lens:t=>({delta:[.272-.497*t,-.837-.711*t,.257-.55*t],pitch:.183+.1*t,yaw:.046-.118*t,fov:47-4.141*t,roll:-.057+.146*t,stage:'intercept',t:.274+.203*t})},
 {...from('find'),name:'whisper',seconds:1.2,samples:16,roll:165,
  lens:t=>({loc:[-.019-.017*t,1.293-.025*t,4.547+.038*t],aim:[-.019-.01*t,.921,5.264],fov:36.11+.014*t,roll:-.012,stage:'whisper',t,focus:.807-.034*t,iris:.005})},
]

// In portrait the camera sees more of the set above and below, including the
// edge of the car and the ground under the landing gear. Preserve the cut times.
const phone={
 blind:(t,c,v)=>{
  const entry=Math.pow(Math.max(0,1-t*3.1),2)
  return {...v,fov:74+5*t,pitch:.027-.49*entry-.188*Math.exp(-((t-.16)**2)*194),yaw:-.31*entry}
 },
 desk:(t,c,v)=>({...v,fov:67+10*t}),
 pullaway:(t,c,v)=>({...v,fov:64+24*t,yaw:-.167*Math.max(0,1-t*3.3)}),
 rush:(t,c,v)=>({...v,fov:71-4*t}),
 gift:(t,c,v)=>({...v,fov:73+4*t}),
 gleam:(t,c,v)=>({...v,fov:78}),
 hood:(t,c,v)=>({...v,delta:[0,-1.185,-9.905+.911*t],pitch:-.093+.124*t,fov:70}),
 relay:(t,c,v)=>({...v,fov:72+7*t*t,pitch:v.pitch+.038*t}),
 freezer:(t,c,v)=>({...v,fov:79}),
 counter:(t,c,v)=>({...v,fov:89,yaw:-.177+.156*t}),
 leap:(t,c,v)=>({...v,fov:78-5*t}),
 sent:(t,c,v)=>({...v,fov:56-5*t}),
 intercept:(t,c,v)=>({...v,fov:76}),
 squall:(t,c,v)=>({...v,fov:61-13*t,yaw:-.193*t*t}),
 bank:(t,c,v)=>({...v,fov:71+12*t}),
 stormlight:(t,c,v)=>({...v,fov:86+8*t}),
 leaves:(t,c,v)=>({...v,fov:73}),
 pads:(t,c,v)=>({...v,fov:97-21*t,yaw:-.318+.207*(1-t)**4+.237*t*t,pitch:-.064-.2*t}),
 ink:(t,c,v)=>({...v,fov:64+21*t,yaw:.068-.115*t}),
 ice:(t,c,v)=>({...v,fov:56}),
 tumble:(t,c,v)=>{
   const p=Math.min(1,t/.62),r=1-p*p*(3-2*p)
   return {...v,roll:v.roll+3.13*r,fov:80+9*Math.sin(Math.PI*p),yaw:.695*r-.14*t,pitch:-.027+.03*r+Math.cos(t*5)*.017}
 },
 rider:(t,c,v)=>({...v,fov:65}),
 still:(t,c,v)=>({...v,fov:69}),
 whisper:(t,c,v)=>({...v,fov:81}),
 victory:()=>({fov:63}),
 flare:(t,c,v)=>({...v,loc:[4.617-2.86*t,.441+.39*t,c.loc[2]-11.981-1.591*t],aim:[1.37,.684,c.loc[2]-8.452],fov:75.3-7.6*t,yaw:-.071-.169*t}),
 shelf:(t,c,v)=>({...v,fov:58,yaw:v.yaw+.005+.134*t,pitch:.075}),
 blast:(t,c,v)=>({...v,fov:97-21*t,yaw:-.318+.207*(1-t)**4+.237*t*t,pitch:-.064-.2*t})
}

module.exports=portrait=>{
 const existing=require('./lookup.cjs')(portrait)
 const pickup=['rush','victory','ice','blast'].map(from)
 const reused=['bayflight','airtime','fern','upwards','skyborne','hull','shelf','flare','sail','rim','box']
 // Only the Times Square tilt uses Look Up’s widescreen lens. The other
 // wide archive shots come from One Light, including its full dune crest.
 const archive=reused.map(n=>portrait||n==='upwards'?existing.find(s=>s.name===n):from(n))
 const rolls=[...filmed,...pickup,...archive]
 if(!portrait)return rolls
 return rolls.map(shot=>{
  if(!phone[shot.name])return shot
  const take={...shot,frame:phone[shot.name]}
  if(shot.name==='ice')take.setup=()=>{
   move('L',5);move('W',21);move('A',41);step(17);test(prompted().includes('Ren'),'bar')
  }
  return take
 })
}

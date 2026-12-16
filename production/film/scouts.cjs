// Camera tests for the two shooting scripts. Reuse the playable routes and stage each take through the controls.
const set=[...require('./shots.cjs'),...require('./window.cjs')];
const from=name=>set.find(o=>o.name===name);
const seals=['altima','valley-block','circuit-box','liner-blade'];
const shots=[
 // The sandworm clears the prow.
 {...from('sail'),name:'dodge',roll:112,seconds:2.4,
  lens:(t,c)=>({loc:[-3.412+.625*t,21.565-13.735*t,c.loc[2]-16.454+16.417*t],aim:[3.11+2.33*t,16.993-9.553*t,c.loc[2]-33.321],fov:60.18+9.72*t,roll:.164-.131*t})},
 {...from('sail'),name:'wake',roll:69,seconds:2.83,
  lens:t=>({delta:[-1.971+3.218*t,-.307+1.87*t,3.665-.934*t],yaw:-.105+.149*t,pitch:-.078+.196*t,roll:.087-.101*t,fov:48.6+12.33*t})},
 // Passing traffic crosses both ends of the plate. Use frames 19 through 46.
 {...from('flare'),name:'axle',seconds:2.86,roll:39,
  lens:(t,c)=>({loc:[3.615-.843*t,.191+.084*t,c.loc[2]-11.67+3.173*t*t*t],aim:[1.451+.612*t,.529-.158*t,c.loc[2]-7.46-.68*t*t],fov:42.35+11*(t*t),roll:-.09+.17*t})},
 // The water level rises as the riverbank breaks.
 {...from('open'),name:'rush',
  lens:t=>({loc:[6.472-1.132*t,5.869+.576*t,13.984-.266*t],aim:[4.48,5.933+.236*t,13.35],fov:46.93+18.756*t,roll:.106-.147*t})},
 {...from('skid'),name:'asphalt',
  lens:(t,c)=>({delta:[-1.13+.774*t,-1.702+.64*t,-.79+.83*t],yaw:-.089+.119*t,pitch:.165-.045*t,roll:.092-.19*t,fov:46.92+9*t})},
 // Two visits to the same desk, before and after reading the notice.
 {...from('afterhours'),name:'letter',roll:9,save:seals,
  lens:t=>({loc:[1.675-.134*t,1.657-.308*t,1.759-.562*t],aim:[1.202,1.175+.024*t,.677],focus:1.27-.577*t,fov:25.82+3.27*t,roll:-.051+.051*t})},
 // The printed moon lands at 59% of frame width and 41% of height. Match it in orbit.
 {...from('afterhours'),name:'chart',seconds:1.9,roll:12,
  lens:t=>({loc:[1.51+.116*t,1.364-.023*t,1.31-.155*t],aim:[1.203+.111*t*t,1.179+.005*t,.677-.065*t*t],focus:.7-.068*t,fov:36.7-17.35*t})},
 {...from('arc'),name:'postflight',seconds:3.1,roll:554,
  lens:(t,c)=>({loc:[c.loc[0]-4.31+4.91*t,c.loc[1]-2.31+1.887*t,c.loc[2]-19.62+26.581*t],aim:[-1180,1130,-5320],roll:.847*(1-t*t*(3-2*t)),yaw:.0445-.0525*t,pitch:-.1318+.2428*t,fov:35.78+16.263*t})},
 {...from('sliver'),name:'lighthouse',
  lens:t=>({loc:[-145.266+13.53*t,14.983+16.416*t*t,111.554-94.795*t*t],aim:[-146.5,14.95+7.334*t,119.482],fov:31.6+.171*t,roll:-.108*t})},
 {...from('setdown'),name:'blast',
  lens:t=>({loc:[1.073+.763*t,.224-.098*t,-1.031-1.549*t],aim:[3.618,1.089+6.781*(1-t)**5,-3.837-5.673*(1-t)**3],fov:65.72,roll:.11-.122*t})}
];

// The phone cut of the camera test has the same five actions and exposure times.
const portrait={
 dodge:(t,c,v)=>{
   const u=Math.min(1,t*2);
   return {...v,yaw:.548-.764*u*u*(3-2*u)+.216*t*t,pitch:-.107+.159*t,fov:69+18*t}
 },
 letter:(t,c,v)=>({...v,fov:64.1+26.8*t}),
 chart:(t,c,v)=>{
   const a=Math.max(0,(t-.421)/.579),push=a*a*(3-2*a);
   return {...v,fov:85.1-55.44*push,yaw:-.007-.04*t*t,pitch:-.012*push}
 },
 postflight:(t,c,v)=>({...v,fov:52.5+22.4*t,yaw:-.026-.036*t,pitch:-.085+.155*t}),
 blast:(t,c,v)=>({...v,fov:97-21*t,yaw:-.203+.252*(1-t)**4+.121*t*t,pitch:-.064-.20*t})
};
module.exports=tall=>tall?shots.filter(s=>portrait[s.name]).map(s=>({...s,frame:portrait[s.name]})):shots;

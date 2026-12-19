import {fieldRecord} from './fieldLog.js';

// Flight space is compressed. Keep the collision radii, star chart and
// ray intersections in a single frame. Axial tilts are in degrees.
export const earth=4,sun=13;
export const neighbours=[
 ['Earth','earth',38200,0,0,1480,23.4,'The lights come on before you see the coast.','Melbourne and New York are accepting arrivals.'],
 ['Moon','luna',41100,1050,-5170,403,6.7,'Follow the rim of the near-side basin.','There’s a little patch of blue above the ridge.'],
 ['Mars','mars',42300,1050,37600,803,25.2,'Something is still transmitting from the red dust.','A weather station. It reports zero chance of rain.'],
 ['Jupiter','jupiter',62400,-3200,-54900,6450,3.1,'Pick out the storm below the equator.','The storm rolls right past the edge of the cockpit.'],
 ['Saturn','saturn',-32800,3200,-103900,5120,26.7,'Cross the rings on the sunlit side.','Ice knocks against the hull like rain on a tin roof.'],
 ['Uranus','uranus',-124400,-3300,44700,3070,97.8,'Look for a pole facing the Sun.','We had the camera the right way up all along.'],
 ['Neptune','neptune',68700,2100,139400,2890,28.3,'The last blue disc on the chart.','From here, the Sun fits behind a rivet.'],
 ['Mercury','mercury',-16000,1160,11100,571,.03,'Keep the Sun behind you on the way in.','The whole horizon is one long shadow.'],
 ['Venus','venus',-19800,-500,-20500,1360,177.4,'The lander can get through the cloud.','Every bearing came back yellow.'],
 ['Sun','sol',0,0,0,8920,7.25,'Autopilot holds outside the corona. Fly any closer and you’ll burn up.','The heat shield is already ticking.']
].map(([name,key,x,y,z,r,tilt,hint,log],i)=>({name,key,x,y,z,r,tilt,hint,log,index:i+earth,ground:[1,2,7,8].includes(i)}));

export const inOrbit=b=>b.r*(b.index===sun?1.68:b.index===8?1.32:1.19);
export function cruiseSpeed(range,boost){
 // A 7 second crossing for the long leg. Slow rapidly at the edge
 // of the destination's gravity well, then follow the limb.
 return Math.min(boost?46000:24800,Math.max(1300,range*(boost?.96:.64)))
}
export function impactSpeed(speed,inward,star){
 if(star)return 'burn';
 const closing=speed*Math.max(0,inward);
 return closing>89?'crash':closing>28?'skip':'capture'
}
export function rangeText(km){
 return km>=10000?(km/1000).toFixed(1)+'k km':Math.round(Math.max(0,km)).toLocaleString('en-US')+' km'
}
export function courseNote(b,api){
 return api.has('sol-'+b.key)?fieldRecord(b.key,api)||b.log:b.hint
}

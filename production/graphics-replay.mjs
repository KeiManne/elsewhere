// Feed the recorded game intervals to the proposed selector without
// issuing a resize. Keep the first frame after a scene change separate.
// node production/graphics-replay.mjs /tmp/tour/*.json
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {monitor} from '../roam/graphics.js';
function summary(file){
 const {sha256,trace,display,render,graphics='auto'}=JSON.parse(readFileSync(file));
 const control=monitor(),times=[],switches=[],decisions=[];
 for(let i=1;i<trace.length;i++){
   const [t,,,,,area]=trace[i],prev=trace[i-1];
   const dt=+(t-prev[0]).toFixed(2);
   if(prev[5]!==area){
     switches.push({at:t,area,dt});
     control.reset();continue
   }
   times.push(dt);
   const level=control.sample(dt);
   if(level)decisions.push({t,level})
 }
 times.sort((a,b)=>a-b);
 const p=q=>times[Math.max(0,Math.ceil(q*times.length)-1)];
 return {shot:basename(file,'.json'),sha256,graphics,display:display||[[0,...render]],frames:times.length,p50:p(.5),p75:p(.75),p95:p(.95),p99:p(.99),max:p(1),over50:times.filter(x=>x>50).length,switches,decisions}
}
console.log(JSON.stringify(process.argv.slice(2).map(summary),null,2))
